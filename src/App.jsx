import { useState } from 'react';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import Auth from './components/Auth.jsx';
import Navbar from './components/Navbar.jsx';
import Dashboard from './Dashboard.jsx';
import Reports from './components/Reports.jsx';

function Gate() {
  const { user, ready, logout } = useAuth();
  const [view, setView] = useState('clients');

  if (!ready) return <div className="splash">Loading…</div>;
  if (!user) return <Auth />;
  return (
    <>
      <Navbar user={user} view={view} onView={setView} onLogout={logout} />
      {view === 'clients' ? <Dashboard key={user.id} /> : <Reports key={user.id} />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
