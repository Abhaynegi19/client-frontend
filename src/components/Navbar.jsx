import { initials } from '../api.js';

export default function Navbar({ user, view, onView, onLogout }) {
  return (
    <nav className="nav">
      <div className="nav-in">
        <div className="brand">
          <span className="mark">CM</span>
          <span className="brand-name">Client Manager</span>
        </div>
        <div className="tabs" role="tablist">
          {[['clients', 'Clients'], ['reports', 'Reports']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={view === k} className={`tab ${view === k ? 'on' : ''}`} onClick={() => onView(k)}>{l}</button>
          ))}
        </div>
        <div className="nav-user">
          <div className="avatar" aria-hidden="true">{initials(user.name)}</div>
          <div className="who">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <button className="btn" onClick={onLogout}>Log out</button>
        </div>
      </div>
    </nav>
  );
}
