import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: Record<string, any>;
}

/**
 * Custom error class for API errors
 */
export class CustomApiError extends Error implements ApiError {
  public statusCode: number;
  public code: string;
  public details?: Record<string, any>;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: Record<string, any>
  ) {
    super(message);
    this.name = 'CustomApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Database error handler
 */
export function handleDatabaseError(error: any): CustomApiError {
  console.error('Database error:', error);

  // Prisma specific errors
  if (error.code) {
    switch (error.code) {
      case 'P2002':
        return new CustomApiError(
          'A record with this data already exists',
          409,
          'DUPLICATE_RECORD',
          { constraint: error.meta?.target }
        );
      
      case 'P2025':
        return new CustomApiError(
          'Record not found',
          404,
          'RECORD_NOT_FOUND',
          { operation: error.meta?.cause }
        );
      
      case 'P2003':
        return new CustomApiError(
          'Foreign key constraint failed',
          400,
          'FOREIGN_KEY_CONSTRAINT',
          { field: error.meta?.field_name }
        );
      
      case 'P2014':
        return new CustomApiError(
          'Invalid ID provided',
          400,
          'INVALID_ID',
          { relation: error.meta?.relation_name }
        );
      
      case 'P1001':
        return new CustomApiError(
          'Database connection failed',
          503,
          'DATABASE_CONNECTION_ERROR'
        );
      
      case 'P1008':
        return new CustomApiError(
          'Database operation timed out',
          408,
          'DATABASE_TIMEOUT'
        );
      
      default:
        return new CustomApiError(
          'Database operation failed',
          500,
          'DATABASE_ERROR',
          { code: error.code }
        );
    }
  }

  // Generic database errors
  if (error.message?.includes('connection')) {
    return new CustomApiError(
      'Database connection error',
      503,
      'DATABASE_CONNECTION_ERROR'
    );
  }

  if (error.message?.includes('timeout')) {
    return new CustomApiError(
      'Database operation timed out',
      408,
      'DATABASE_TIMEOUT'
    );
  }

  return new CustomApiError(
    'Database operation failed',
    500,
    'DATABASE_ERROR',
    { originalError: error.message }
  );
}

/**
 * Validation error handler
 */
export function handleValidationError(error: ZodError): CustomApiError {
  const details = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    code: err.code,
  }));

  return new CustomApiError(
    'Validation failed',
    400,
    'VALIDATION_ERROR',
    { errors: details }
  );
}

/**
 * Network/HTTP error handler
 */
export function handleNetworkError(error: any): CustomApiError {
  if (error.code === 'ECONNREFUSED') {
    return new CustomApiError(
      'Connection refused',
      503,
      'CONNECTION_REFUSED'
    );
  }

  if (error.code === 'ETIMEDOUT') {
    return new CustomApiError(
      'Request timed out',
      408,
      'REQUEST_TIMEOUT'
    );
  }

  if (error.code === 'ENOTFOUND') {
    return new CustomApiError(
      'Service not found',
      503,
      'SERVICE_NOT_FOUND'
    );
  }

  return new CustomApiError(
    'Network error occurred',
    503,
    'NETWORK_ERROR',
    { originalError: error.message }
  );
}

/**
 * Business logic error handler
 */
export function handleBusinessLogicError(error: Error): CustomApiError {
  const message = error.message.toLowerCase();

  if (message.includes('not found')) {
    return new CustomApiError(
      error.message,
      404,
      'RESOURCE_NOT_FOUND'
    );
  }

  if (message.includes('already exists') || message.includes('duplicate')) {
    return new CustomApiError(
      error.message,
      409,
      'RESOURCE_CONFLICT'
    );
  }

  if (message.includes('unauthorized') || message.includes('permission')) {
    return new CustomApiError(
      error.message,
      403,
      'FORBIDDEN'
    );
  }

  if (message.includes('invalid') || message.includes('malformed')) {
    return new CustomApiError(
      error.message,
      400,
      'INVALID_INPUT'
    );
  }

  return new CustomApiError(
    error.message,
    500,
    'BUSINESS_LOGIC_ERROR'
  );
}

/**
 * Main error handling middleware
 */
export function errorHandler(
  error: Error | ApiError | ZodError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  let apiError: CustomApiError;

  // Handle different types of errors
  if (error instanceof ZodError) {
    apiError = handleValidationError(error);
  } else if (error instanceof CustomApiError) {
    apiError = error;
  } else if (error.name === 'PrismaClientKnownRequestError' || error.name === 'PrismaClientUnknownRequestError') {
    apiError = handleDatabaseError(error);
  } else if (error.message?.includes('ECONNREFUSED') || error.message?.includes('ETIMEDOUT')) {
    apiError = handleNetworkError(error);
  } else {
    apiError = handleBusinessLogicError(error);
  }

  // Send error response
  res.status(apiError.statusCode).json({
    success: false,
    error: apiError.code,
    message: apiError.message,
    ...(apiError.details && { details: apiError.details }),
    ...(process.env.NODE_ENV === 'development' && {
      stack: apiError.stack,
      originalError: error.message !== apiError.message ? error.message : undefined,
    }),
  });
}

/**
 * 404 handler for unmatched routes
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.path} not found`,
  });
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler<T extends Request, U extends Response>(
  fn: (req: T, res: U, next: NextFunction) => Promise<any>
) {
  return (req: T, res: U, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Request timeout middleware
 */
export function requestTimeout(timeoutMs: number = 30000) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          error: 'REQUEST_TIMEOUT',
          message: 'Request timed out',
        });
      }
    }, timeoutMs);

    res.on('finish', () => {
      clearTimeout(timeout);
    });

    res.on('close', () => {
      clearTimeout(timeout);
    });

    next();
  };
}

/**
 * Rate limiting error handler
 */
export function rateLimitHandler(req: Request, res: Response): void {
  res.status(429).json({
    success: false,
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests, please try again later',
  });
}

/**
 * CORS error handler
 */
export function corsErrorHandler(req: Request, res: Response): void {
  res.status(403).json({
    success: false,
    error: 'CORS_ERROR',
    message: 'Cross-origin request blocked',
  });
}