import { useEffect, useMemo, useState } from 'react';
import { api, inr, fmtDate, monthLabel } from '../api.js';

const lastMonths = (current, n = 12) => {
  const [y, m] = current.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (n - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
};

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [month, setMonth] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.summary().then((s) => { setSummary(s); setMonth(s.month); }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!month) return;
    setReport(null);
    api.monthly(month).then(setReport).catch((e) => setError(e.message));
  }, [month]);

  const series = useMemo(() => {
    if (!summary) return [];
    const by = Object.fromEntries(summary.months.map((m) => [m.month, m]));
    return lastMonths(summary.month).map((k) => ({ month: k, total: by[k]?.total || 0, count: by[k]?.count || 0 }));
  }, [summary]);

  const max = Math.max(1, ...series.map((s) => s.total));
  const options = summary ? [...new Set([summary.month, ...summary.months.map((m) => m.month)])].sort().reverse() : [];

  const downloadCsv = () => {
    const rows = [
      ['Date', 'Client', 'Amount (INR)'],
      ...report.payments.map((p) => [new Date(p.paidAt).toLocaleDateString('en-IN'), p.clientName, p.amount]),
      [],
      ['', 'Total', report.total],
    ];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `payments-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (error) return <div className="page"><p className="form-error">{error}</p></div>;
  if (!summary) return <div className="page"><p className="meta">Loading reports…</p></div>;

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Reports</h1>
          <p className="sub">Payments collected, month by month.</p>
        </div>
      </header>

      <section className="stats stats-3">
        <div className="stat hero">
          <span className="label">Overall collected</span>
          <span className="value">{inr(summary.overall.total)}</span>
          <span className="meta">{summary.overall.count} {summary.overall.count === 1 ? 'payment' : 'payments'} in total</span>
        </div>
        <div className="stat">
          <span className="label">This month</span>
          <span className="value green">{inr(summary.thisMonth.total)}</span>
          <span className="meta">{monthLabel(summary.month)} · {summary.thisMonth.count} {summary.thisMonth.count === 1 ? 'payment' : 'payments'}</span>
        </div>
        <div className="stat">
          <span className="label">Monthly average</span>
          <span className="value">{inr(summary.months.length ? summary.overall.total / summary.months.length : 0)}</span>
          <span className="meta">across {summary.months.length} {summary.months.length === 1 ? 'month' : 'months'} with payments</span>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Last 12 months</h2>
        <div className="chart">
          {series.map((s) => (
            <button
              key={s.month}
              className={`bar-col ${s.month === month ? 'on' : ''}`}
              onClick={() => setMonth(s.month)}
              title={`${monthLabel(s.month)}: ${inr(s.total)}`}
              aria-label={`${monthLabel(s.month)}: ${inr(s.total)}`}
            >
              <span className="bar-track"><span className="bar" style={{ height: `${Math.max(2, (s.total / max) * 100)}%` }} /></span>
              <span className="bar-label">{monthLabel(s.month, 'short')}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 className="panel-title">Monthly report</h2>
            <p className="meta">{report ? `${report.count} ${report.count === 1 ? 'payment' : 'payments'} · ${inr(report.total)} collected` : 'Loading…'}</p>
          </div>
          <div className="panel-actions no-print">
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Select month">
              {options.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
            <button className="btn" onClick={downloadCsv} disabled={!report || !report.count}>Download CSV</button>
            <button className="btn" onClick={() => window.print()} disabled={!report}>Print</button>
          </div>
        </div>

        {report && report.count === 0 && <p className="history-empty">No payments were recorded in {monthLabel(month)}.</p>}

        {report && report.count > 0 && (
          <>
            <h3 className="d-title">By client</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Client</th><th className="num">Payments</th><th className="num">Collected</th></tr></thead>
                <tbody>
                  {report.byClient.map((c) => (
                    <tr key={c.client}><td>{c.clientName}</td><td className="num">{c.count}</td><td className="num">{inr(c.total)}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr><td>Total</td><td className="num">{report.count}</td><td className="num">{inr(report.total)}</td></tr></tfoot>
              </table>
            </div>

            <h3 className="d-title">All payments</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Date</th><th>Client</th><th className="num">Amount</th></tr></thead>
                <tbody>
                  {report.payments.map((p) => (
                    <tr key={p.id}><td>{fmtDate(p.paidAt)}</td><td>{p.clientName}</td><td className="num">{inr(p.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
