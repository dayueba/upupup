# 设计文档

## 概述

日常习惯追踪应用是一个基于Web的单页应用，采用前后端分离架构。前端使用现代JavaScript/TypeScript框架构建响应式用户界面，后端提供RESTful API服务，使用PostgreSQL数据库存储用户数据和习惯记录。

应用的核心设计理念是"每天都是新的开始"，通过简洁的界面和即时反馈帮助用户建立积极的日常习惯，摆脱手机依赖。

## 架构

### 系统架构
```
┌─────────────────┐    HTTP/HTTPS    ┌─────────────────┐
│   前端应用       │ ◄──────────────► │   后端API服务    │
│  (React/Vue)    │                  │   (Node.js)     │
└─────────────────┘                  └─────────────────┘
                                              │
                                              │ SQL
                                              ▼
                                     ┌─────────────────┐
                                     │  PostgreSQL     │
                                     │     数据库       │
                                     └─────────────────┘
```

### 技术栈
- **前端**: React/Vue.js + TypeScript
- **后端**: Node.js + Express + TypeScript  
- **数据库**: PostgreSQL
- **ORM**: Prisma 或 TypeORM
- **认证**: JWT (可选，如需用户系统)

## 组件和接口

### 前端组件结构
```
src/
├── components/
│   ├── HabitList.tsx          # 习惯列表组件
│   ├── HabitItem.tsx          # 单个习惯项组件
│   ├── ProgressSummary.tsx    # 进度摘要组件
│   ├── HistoryView.tsx        # 历史记录视图
│   └── HabitManager.tsx       # 习惯管理组件
├── services/
│   ├── habitService.ts        # 习惯相关API调用
│   └── storageService.ts      # 本地存储服务
├── types/
│   └── habit.ts              # 类型定义
└── utils/
    └── dateUtils.ts          # 日期工具函数
```

### 后端API接口

#### 习惯管理
- `GET /api/habits` - 获取所有可用习惯
- `POST /api/habits` - 创建自定义习惯
- `PUT /api/habits/:id` - 更新习惯信息
- `DELETE /api/habits/:id` - 删除自定义习惯

#### 每日记录
- `GET /api/daily/:date` - 获取指定日期的记录
- `POST /api/daily/:date/complete` - 标记习惯完成
- `DELETE /api/daily/:date/complete` - 取消习惯完成

#### 历史记录
- `GET /api/history` - 获取历史记录概览
- `GET /api/history/:date` - 获取特定日期详情

## 数据模型

### 数据库表结构

#### habits 表 (习惯定义)
```sql
CREATE TABLE habits (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    scientific_source VARCHAR(500),
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### daily_records 表 (每日记录)
```sql
CREATE TABLE daily_records (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    habit_id INTEGER REFERENCES habits(id),
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date, habit_id)
);
```

#### daily_snapshots 表 (每日快照)
```sql
CREATE TABLE daily_snapshots (
    id SERIAL PRIMARY KEY,
    date DATE UNIQUE NOT NULL,
    total_habits INTEGER NOT NULL,
    completed_habits INTEGER NOT NULL,
    completion_rate DECIMAL(5,2),
    snapshot_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### TypeScript 类型定义

```typescript
interface Habit {
  id: number;
  title: string;
  description: string;
  category: string;
  scientificSource?: string;
  isDefault: boolean;
  isActive: boolean;
}

interface DailyRecord {
  id: number;
  date: string;
  habitId: number;
  completedAt?: Date;
  habit?: Habit;
}

interface DailySnapshot {
  id: number;
  date: string;
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
  snapshotData: Record<string, any>;
}

interface DailyProgress {
  date: string;
  records: DailyRecord[];
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
}
```

## 正确性属性

*属性是应该在系统所有有效执行中保持为真的特征或行为——本质上是关于系统应该做什么的正式陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

基于需求分析和预工作评估，以下是核心正确性属性：

### 属性 1: 每日任务重置一致性
*对于任何*日期变更，系统应当为新日期创建全新的任务列表，所有任务状态重置为未完成，且不包含前一天的完成状态
**验证需求: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**

### 属性 2: 完成状态切换往返
*对于任何*习惯项目，连续两次点击应当使完成状态回到初始状态（未完成→已完成→未完成）
**验证需求: Requirements 2.1, 2.2**

### 属性 3: 完成状态立即持久化
*对于任何*习惯项目状态变更，数据库中的记录应当立即反映新的完成状态
**验证需求: Requirements 2.3, 6.1**

### 属性 4: UI状态一致性
*对于任何*任务列表显示，已完成和未完成的习惯项目应当在UI中有明确的视觉区分
**验证需求: Requirements 2.4, 2.5**

### 属性 5: 历史记录完整性
*对于任何*日期查询，返回的历史记录应当包含该日期的完整任务完成情况，且按日期正确组织
**验证需求: Requirements 3.1, 3.2**

### 属性 6: 快照数据一致性
*对于任何*每日快照，保存的完成任务数量和总任务数量应当与实际的每日记录数据完全匹配
**验证需求: Requirements 3.3, 3.4**

### 属性 7: 习惯信息完整性
*对于任何*习惯项目，显示时应当包含标题、描述和科学依据等必需信息
**验证需求: Requirements 4.2**

### 属性 8: 自定义习惯往返
*对于任何*用户创建的自定义习惯，保存后重新查询应当返回相同的习惯信息
**验证需求: Requirements 4.4**

### 属性 9: 习惯状态管理一致性
*对于任何*习惯项目，启用/禁用状态的变更应当立即反映在用户的每日任务列表中
**验证需求: Requirements 4.5**

### 属性 10: 错误处理恢复性
*对于任何*数据库操作失败，系统应当显示适当的错误信息并保持数据的一致状态
**验证需求: Requirements 6.2**

### 属性 11: 数据完整性约束
*对于任何*数据变更操作，数据库约束（如唯一性、外键关系）应当始终得到维护
**验证需求: Requirements 6.3**

## 错误处理

### 数据库错误处理
- **连接失败**: 显示友好错误信息，提供重试机制
- **查询超时**: 实现查询超时处理，避免长时间等待
- **数据约束违反**: 捕获约束错误，提供具体的错误提示

### 网络错误处理
- **API调用失败**: 实现重试机制和降级策略
- **网络中断**: 提供离线模式支持，本地缓存关键数据
- **请求超时**: 设置合理的超时时间，提供用户反馈

### 用户输入错误处理
- **无效日期**: 验证日期格式和范围
- **空值处理**: 对必填字段进行验证
- **数据格式错误**: 提供输入格式提示和验证

### 业务逻辑错误处理
- **重复操作**: 防止重复提交和状态冲突
- **并发访问**: 处理多用户同时操作的情况
- **数据不一致**: 实现数据同步和修复机制

## 测试策略

### 双重测试方法

本项目采用单元测试和基于属性的测试相结合的综合测试策略：

- **单元测试**验证具体示例、边界情况和错误条件
- **基于属性的测试**验证应该在所有输入中保持的通用属性
- 两者结合提供全面覆盖：单元测试捕获具体错误，属性测试验证一般正确性

### 单元测试要求

单元测试将覆盖：
- 特定的功能示例和边界情况
- 组件间的集成点
- 错误处理路径
- API端点的具体行为

### 基于属性的测试要求

- **测试库**: 使用 fast-check (JavaScript/TypeScript) 进行基于属性的测试
- **测试配置**: 每个属性测试运行最少100次迭代以确保随机性覆盖
- **属性标记**: 每个基于属性的测试必须使用注释明确引用设计文档中的正确性属性
- **标记格式**: 使用格式 '**Feature: daily-habit-tracker, Property {number}: {property_text}**'
- **实现要求**: 每个正确性属性必须由单个基于属性的测试实现

### 测试数据生成策略

- **智能生成器**: 编写约束到输入空间的智能生成器
- **边界值测试**: 包含边界条件和极端情况
- **真实数据模拟**: 生成接近真实使用场景的测试数据

### 测试覆盖目标

- **功能覆盖**: 所有API端点和核心业务逻辑
- **属性覆盖**: 所有11个正确性属性的完整实现
- **错误路径覆盖**: 所有错误处理分支的验证