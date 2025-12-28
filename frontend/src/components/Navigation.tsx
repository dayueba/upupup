import { NavLink } from 'react-router-dom';
import './Navigation.css';

export function Navigation() {
  return (
    <nav className="navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <h1>Daily Habit Tracker</h1>
          <p>Building healthy habits, one day at a time.</p>
        </div>
        
        <div className="nav-links">
          <NavLink 
            to="/" 
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Today
          </NavLink>
          <NavLink 
            to="/history" 
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            History
          </NavLink>
          <NavLink 
            to="/manage" 
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Manage Habits
          </NavLink>
        </div>
      </div>
    </nav>
  );
}