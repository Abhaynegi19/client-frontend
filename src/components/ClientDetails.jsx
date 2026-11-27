import { useEffect, useState } from 'react';
import { api, inr, fmtDate, fmtDay, monthName, daysUntilDue, clientStatus, initials } from '../api.js';

const PILL = { paid: 'Paid', overdue: 'Overdue', due: 'Due', upcoming: 'Upcoming' };

const subText = (c) => {
  if (c.status === 'paid') return c.legacy ? `Paid on ${fmtDate(c.paidAt)}` : `Paid on ${fmtDate(c.paidAt)} · was due ${fmtDay(c.dueDate)}`;
  const n = daysUntilDue(c);
  if (c.status === 'overdue') return `Due ${fmtDay(c.dueDate)} · ${-n} ${-n === 1 ? 'day' : 'days'} late`;
  if (c.status === 'due') return n === 0 ? `Due today (${fmtDay(c.dueDate)})` : `Due ${fmtDay(c.dueDate)} · in ${n} ${n === 1 ? 'day' : 'days'}`;
  return `Due ${fmtDay(c.dueDate)}`;
};

export default function ClientDetails({ client, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.ledger(client._id).then(setData).catch((e) => setError(e.message));
  }, [client._id]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { status, label, paidUp } = clientStatus(client);
  const pending = client.pending || [];
  const pendingTotal = pending.reduce((s, c) => s + c.amount, 0);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-label={`${client.company} details`}>
        <header className="d-head">
          <div className={`logo ${status}`} aria-hidden="true">{initials(client.company)}</div>
          <div className="titles">
            <h2>{client.company}</h2>
            <p className="contact">{client.name} · {client.email} · {client.phone}</p>
          </div>
          <span className={`badge ${status}`}>{label}</span>
        </header>

        <div className="facts">
          <div className="fact">
            {pending.length > 0 && !paidUp ? (
              <>
                <span className="label">Due now</span>
                <strong>{inr(pendingTotal)}</strong>
                <span className="meta">{pending.length} {pending.length === 1 ? 'payment' : 'payments'}</span>
              </>
            ) : (
              <>
                <span className="label">{paidUp && client.amountDue > 0 ? 'Next payment' : 'To collect'}</span>
                <strong>{inr(client.amountDue)}</strong>
                {client.amountDue > 0 && client.dueDate && <span className="meta">Due {fmtDay(client.dueDate)}</span>}
              </>
            )}
          </div>
          <div className="fact">
            <span className="label">Total paid</span>
            <strong className="green">{data ? inr(data.paidTotal) : '—'}</strong>
          </div>
          <div className="fact">
            <span className="label">Payments made</span>
            <strong>{data ? data.paidCount : '—'}</strong>
          </div>
        </div>

        <div>
          <h3 className="d-title">Payment status</h3>
          {error && <p className="form-error">{error}</p>}
          {!data && !error && <p className="meta">Loading…</p>}
          {data && data.cycles.length === 0 && (
            <p className="history-empty">No payments yet. Add an amount and due date with Edit to start billing.</p>
          )}
          {data && data.cycles.length > 0 && (
            <ul className="ledger">
              {data.cycles.map((c) => (
                <li key={c.id} className={c.status}>
                  <div className="what">
                    <strong>{c.legacy ? 'Earlier payment' : monthName(c.dueDate)}</strong>
                    <span className="meta">{subText(c)}</span>
                  </div>
                  <div className="right">
                    <strong>{inr(c.amount)}</strong>
                    <span className={`pill ${c.status}`}>{PILL[c.status]}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {data && data.untracked > 0 && (
            <p className="meta" style={{ marginTop: 8 }}>
              Plus {inr(data.untracked)} paid earlier, before payment history was added (no dates available).
            </p>
          )}
          {data && data.pendingCount > 0 && (
            <p className="meta" style={{ marginTop: 8 }}>“Mark paid” settles the oldest due payment first.</p>
          )}
        </div>

        <div className="actions">
          <button className="btn" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
