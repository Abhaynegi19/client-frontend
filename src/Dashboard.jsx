import { useEffect, useMemo, useState } from 'react';
import { api, inr, fmtDay, isOverdue, isPaidUp, clientStatus, amountOwed, monthName, monthLabel } from './api.js';
import ClientCard from './components/ClientCard.jsx';
import ClientForm from './components/ClientForm.jsx';
import ClientDetails from './components/ClientDetails.jsx';

export default function Dashboard() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null); // null | 'new' | client
  const [toast, setToast] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [summary, setSummary] = useState(null);
  const loadSummary = () => api.summary().then(setSummary).catch(() => {});

  const notify = (text, type = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    loadSummary();
    api.list().then(setClients).catch((e) => notify(e.message, 'error')).finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const owing = clients.filter((c) => !isPaidUp(c));
    return {
      total: clients.length,
      toCollect: owing.reduce((s, c) => s + amountOwed(c), 0),
      owing: owing.length,
      overdue: clients.filter(isOverdue).length,
      collected: clients.reduce((sum, c) => sum + (c.totalPaid || 0), 0),
    };
  }, [clients]);

  const dueCount = clients.filter((c) => clientStatus(c).canAct).length;
  const counts = { all: clients.length, due: dueCount, clear: clients.length - dueCount };

  const visible = clients.filter((c) => {
    const q = query.toLowerCase();
    const match = [c.company, c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q));
    const f = filter === 'all' || (filter === 'due' && clientStatus(c).canAct) || (filter === 'clear' && !clientStatus(c).canAct);
    return match && f;
  });

  const save = async (data) => {
    if (editing === 'new') {
      const created = await api.create(data);
      setClients((p) => [created, ...p]);
      notify('Client added');
    } else {
      const updated = await api.update(editing._id, data);
      setClients((p) => p.map((c) => (c._id === updated._id ? updated : c)));
      notify('Client updated');
    }
    setEditing(null);
  };

  const remove = async (client) => {
    if (!window.confirm(`Delete ${client.company}? This cannot be undone.`)) return;
    try {
      await api.remove(client._id);
      setClients((p) => p.filter((c) => c._id !== client._id));
      notify('Client deleted');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const remind = async (client) => {
    try {
      const updated = await api.remind(client._id);
      setClients((p) => p.map((c) => (c._id === updated._id ? updated : c)));
      notify(`Reminder sent to ${client.email}`);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const markPaid = async (client) => {
    if (!window.confirm(`Mark the ${monthName(client.dueDate)} payment of ${inr(client.amountDue)} from ${client.company} as paid?\n\nThe next due date and the same amount will be set automatically. You can change them later with Edit.`)) return;
    try {
      const updated = await api.paid(client._id);
      setClients((p) => p.map((c) => (c._id === updated._id ? updated : c)));
      loadSummary();
      notify(`${client.company} marked as paid. Next due ${fmtDay(updated.dueDate)}`);
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Clients</h1>
          <p className="sub">Track who owes you, and nudge them by email.</p>
        </div>
        <button className="btn primary big" onClick={() => setEditing('new')}>Add client</button>
      </header>

      <section className="stats">
        <div className="stat hero">
          <span className="label">Total to collect</span>
          <span className="value">{inr(stats.toCollect)}</span>
          <span className="meta">from {stats.owing} {stats.owing === 1 ? 'client' : 'clients'}</span>
        </div>
        <div className="stat">
          <span className="label">Collected this month</span>
          <span className="value green">{inr(summary?.thisMonth.total)}</span>
          <span className="meta">{summary ? `${monthLabel(summary.month)} · ${summary.thisMonth.count} ${summary.thisMonth.count === 1 ? 'payment' : 'payments'}` : '\u00a0'}</span>
        </div>
        <div className="stat">
          <span className="label">Overall collected</span>
          <span className="value">{inr(summary?.overall.total)}</span>
          <span className="meta">{summary ? `${summary.overall.count} ${summary.overall.count === 1 ? 'payment' : 'payments'} in total` : '\u00a0'}</span>
        </div>
        <div className="stat">
          <span className="label">Overdue</span>
          <span className={`value ${stats.overdue ? 'red' : ''}`}>{stats.overdue}</span>
          <span className="meta">{stats.overdue === 1 ? 'client' : 'clients'} past due date</span>
        </div>
      </section>

      <section className="tools">
        <div className="searchbox">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input className="search" placeholder="Search by company, name, email or phone" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search clients" />
        </div>
        <div className="seg">
          {[['all', 'All'], ['due', 'With dues'], ['clear', 'Paid up']].map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l} <span className="count">{counts[k]}</span></button>
          ))}
        </div>
      </section>

      {loading ? (
        <p className="empty">Loading clients…</p>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p>{clients.length ? 'No clients match your search.' : 'No clients yet.'}</p>
          {!clients.length && <button className="btn primary" onClick={() => setEditing('new')}>Add your first client</button>}
        </div>
      ) : (
        <section className="cards">
          {visible.map((c) => (
            <ClientCard key={c._id} client={c} onEdit={setEditing} onDelete={remove} onRemind={remind} onPaid={markPaid} onOpen={setViewing} />
          ))}
        </section>
      )}

      {viewing && <ClientDetails client={viewing} onClose={() => setViewing(null)} />}
      {editing && <ClientForm client={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </div>
  );
}
