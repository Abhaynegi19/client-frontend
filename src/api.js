const TOKEN_KEY = 'cm_token';
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(url, options = {}) {
  const token = getToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token && !url.includes('/auth/login')) {
    clearToken();
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

const send = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  register: (body) => request('/api/auth/register', send('POST', body)),
  login: (body) => request('/api/auth/login', send('POST', body)),
  me: () => request('/api/auth/me'),

  list: () => request('/api/clients'),
  create: (body) => request('/api/clients', send('POST', body)),
  update: (id, body) => request(`/api/clients/${id}`, send('PUT', body)),
  remove: (id) => request(`/api/clients/${id}`, { method: 'DELETE' }),
  ledger: (id) => request(`/api/clients/${id}/ledger`),
  payments: (id) => request(`/api/clients/${id}/payments`),
  summary: () => request(`/api/reports/summary?tz=${encodeURIComponent(TZ)}`),
  monthly: (month) => request(`/api/reports/monthly?month=${month}&tz=${encodeURIComponent(TZ)}`),
  paid: (id) => request(`/api/clients/${id}/paid`, { method: 'POST' }),
  remind: (id) => request(`/api/clients/${id}/remind`, { method: 'POST' }),
};

export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';


export const initials = (s = '') =>
  s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

// '2026-11' -> 'November 2026'
export const monthLabel = (key, month = 'long') => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month, year: month === 'long' ? 'numeric' : undefined });
};

// ---- payment status (date-only comparison, safe across time zones) ----
const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const day = (d) => (d ? String(d).slice(0, 10) : '');

// Paid up = nothing owed, or already paid for the current period (until the next due date)
export const isPaidUp = (c) => !(c.amountDue > 0) || (!!c.paidUntil && day(c.paidUntil) > todayStr());
export const isOverdue = (c) => !isPaidUp(c) && !!c.dueDate && day(c.dueDate) < todayStr();

// The reminder ("Email dues") and "Mark paid" buttons open this many days before the due date.
// Keep in sync with REMIND_DAYS in server/routes/clients.js
export const REMIND_DAYS = 5;

export const daysUntilDue = (c) => {
  if (!c.dueDate) return null;
  const [y, m, d] = day(c.dueDate).split('-').map(Number);
  const t = new Date();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
};

// One place that decides the badge, colour and which buttons show
export const clientStatus = (c) => {
  const paidUp = isPaidUp(c);
  const n = daysUntilDue(c);
  const soonText = n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due in ${n} days`;
  const inWindow = c.amountDue > 0 && n !== null && n >= 0 && n <= REMIND_DAYS;
  if (paidUp && !inWindow) return { status: 'clear', label: 'Paid up', paidUp, canAct: false };
  if (paidUp) return { status: 'soon', label: soonText, paidUp, canAct: true };
  if (isOverdue(c)) return { status: 'overdue', label: 'Overdue', paidUp, canAct: true };
  return { status: 'due', label: inWindow ? soonText : 'Pending', paidUp, canAct: true };
};

// ---- cycle helpers ----
// Due dates are stored as UTC dates, so format them in UTC to avoid showing the wrong day
export const fmtDay = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
export const monthName = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'current';
export const monthShort = (d) =>
  new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

// What a client owes right now (sum of overdue / due cycles); 0 if paid up
export const amountOwed = (c) => {
  if (isPaidUp(c)) return 0;
  const p = c.pending || [];
  return p.length ? p.reduce((s, x) => s + x.amount, 0) : c.amountDue;
};
