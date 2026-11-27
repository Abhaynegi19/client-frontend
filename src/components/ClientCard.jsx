import { useState } from 'react';
import { inr, fmtDate, fmtDay, monthShort, clientStatus, initials } from '../api.js';

const svg = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const MailIcon = () => (<svg {...svg}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>);
const PhoneIcon = () => (<svg {...svg}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>);
const CheckIcon = () => (<svg {...svg}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>);
const TrashIcon = () => (<svg {...svg}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>);
const ChevronIcon = () => (<svg {...svg}><path d="m9 6 6 6-6 6" /></svg>);

export default function ClientCard({ client, onEdit, onDelete, onRemind, onPaid, onOpen }) {
  const [busy, setBusy] = useState(null); // 'remind' | 'paid' | null
  const { status, label, paidUp, canAct } = clientStatus(client);
  const pending = client.pending || [];
  const pendingTotal = pending.reduce((s, c) => s + c.amount, 0);
  const hasAmount = client.amountDue > 0;
  const multi = !paidUp && pending.length > 1;

  const shown = !paidUp && pending.length ? pendingTotal : client.amountDue;
  const amountLabel = !hasAmount ? 'Nothing to collect' : multi ? `${pending.length} payments due` : paidUp ? 'Next payment' : 'Payment to collect';

  // Text on the payment-status button
  const months = pending.slice(0, 3).map((c) => monthShort(c.dueDate)).join(', ') + (pending.length > 3 ? ` +${pending.length - 3} more` : '');
  const ledgerClass = pending.some((c) => c.status === 'overdue') ? 'overdue' : pending.length ? 'due' : '';

  const run = (kind, fn) => async () => {
    setBusy(kind);
    await fn(client);
    setBusy(null);
  };

  return (
    <article className={`card clickable ${status}`} onClick={() => onOpen(client)}>
      <header>
        <div className="logo" aria-hidden="true">{initials(client.company)}</div>
        <div className="titles">
          <h3><button className="title-btn" onClick={() => onOpen(client)}>{client.company}</button></h3>
          <p className="contact">{client.name}</p>
        </div>
        <span className={`badge ${status}`}>{label}</span>
      </header>

      <div className="amount">
        <span className="meta">{amountLabel}</span>
        <span className="rupees">{inr(shown)}</span>
        {hasAmount && client.dueDate && <span className="meta">{multi ? 'Oldest due' : 'Due'} {fmtDay(client.dueDate)}</span>}
      </div>

      <button className={`ledger-btn ${ledgerClass}`} onClick={(e) => { e.stopPropagation(); onOpen(client); }}>
        <span>
          {pending.length ? `${pending.length} ${pending.length === 1 ? 'payment' : 'payments'} due` : 'Payment status'}
          <span className="ledger-sub">{pending.length ? months : 'See what is paid and upcoming'}</span>
        </span>
        <ChevronIcon />
      </button>

      {paidUp && client.lastPaidAt && (
        <p className="settled"><CheckIcon /> {inr(client.lastPaymentAmount)} received on {fmtDate(client.lastPaidAt)}</p>
      )}

      <ul className="details" onClick={(e) => e.stopPropagation()}>
        <li><MailIcon /><a href={`mailto:${client.email}`}>{client.email}</a></li>
        <li><PhoneIcon /><a href={`tel:${client.phone}`}>{client.phone}</a></li>
      </ul>
      {canAct && client.lastReminderAt && <p className="muted">Last reminder sent {fmtDate(client.lastReminderAt)}</p>}

      <footer onClick={(e) => e.stopPropagation()}>
        {canAct && (
          <>
            <button className="btn success" onClick={run('paid', onPaid)} disabled={!!busy}>
              <CheckIcon /> {busy === 'paid' ? 'Saving…' : 'Mark paid'}
            </button>
            <button className="btn" onClick={run('remind', onRemind)} disabled={!!busy}>
              {busy === 'remind' ? 'Sending…' : 'Email dues'}
            </button>
          </>
        )}
        <button className="btn" onClick={() => onEdit(client)}>Edit</button>
        <button className="btn ghost danger icon" onClick={() => onDelete(client)} aria-label={`Delete ${client.company}`} title="Delete">
          <TrashIcon />
        </button>
      </footer>
    </article>
  );
}
