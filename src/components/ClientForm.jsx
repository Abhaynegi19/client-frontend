import { useState } from 'react';

const empty = { company: '', name: '', email: '', phone: '', amountDue: '', dueDate: '', notes: '' };

const DEFAULT_DAYS = 30;
const TERMS = [7, 15, 30, 45];

// Local YYYY-MM-DD, `days` from today (avoids UTC off-by-one issues)
const dueIn = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function ClientForm({ client, onSave, onClose }) {
  const [form, setForm] = useState(
    client
      ? { ...empty, ...client, amountDue: client.amountDue ?? '', dueDate: client.dueDate ? client.dueDate.slice(0, 10) : '' }
      : { ...empty, dueDate: dueIn(DEFAULT_DAYS) }
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // If an amount is entered and there is no due date yet, fill one in automatically
  const setAmount = (e) => {
    const amountDue = e.target.value;
    setForm({ ...form, amountDue, dueDate: form.dueDate || (Number(amountDue) > 0 ? dueIn(DEFAULT_DAYS) : '') });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({ ...form, amountDue: Number(form.amountDue) || 0, dueDate: form.dueDate || null });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <h2>{client ? 'Edit client' : 'Add client'}</h2>

        <div className="grid">
          <label>Company name
            <input value={form.company} onChange={set('company')} required autoFocus />
          </label>
          <label>Contact name
            <input value={form.name} onChange={set('name')} required />
          </label>
          <label>Email
            <input type="email" value={form.email} onChange={set('email')} required />
          </label>
          <label>Phone number
            <input value={form.phone} onChange={set('phone')} required />
          </label>
          <label>Payment to collect (₹)
            <input type="number" min="0" step="any" value={form.amountDue} onChange={setAmount} placeholder="0" />
          </label>
          <div className="field">
            <label>Due date
              <input type="date" value={form.dueDate} onChange={set('dueDate')} />
            </label>
            <div className="chips" role="group" aria-label="Set due date from today">
              {TERMS.map((d) => (
                <button key={d} type="button" className={`chip ${form.dueDate === dueIn(d) ? 'on' : ''}`} onClick={() => setForm({ ...form, dueDate: dueIn(d) })}>
                  {d} days
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="hint">When a payment is marked as paid, the next due date (one month later) and the same amount are set automatically. You can change them here anytime.</p>

        <label>Notes
          <textarea rows="2" value={form.notes} onChange={set('notes')} />
        </label>

        {error && <p className="form-error">{error}</p>}

        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save client'}</button>
        </div>
      </form>
    </div>
  );
}
