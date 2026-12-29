import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from '../../auth/adminAuth';
import { AdminProfileControl } from '../components/AdminProfileControl';
import { downloadCsv } from '../../utils/csv.js';
import { downloadPdf } from '../../utils/pdf';
import '../../styles/finance.css';
 
type FinanceTab = 'Overview' | 'Payouts' | 'GST';
type FinanceRules = {
  baseRatePerMin: number;
  gstPercent: number;
  platformSplitPercent: number;
  newUserOfferPrice: number;
};
type DraftFinanceRules = { [Key in keyof FinanceRules]: number | string };
type LedgerEntry = {
  id: string;
  date: string;
  user: string;
  baseAmount: number;
};
 
type Payout = {
  id: string;
  name: string;
  minutes: number;
  rate: number;
  amount: number;
  status: 'Pending' | 'Paid';
};
 
const tabs: FinanceTab[] = ['Overview', 'Payouts', 'GST'];
const EMPTY_SUMMARY = {
  base: 0,
  gst: 0,
  platform: 0,
  astrologers: 0,
  total: 0,
};
 
function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
 
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const formatRupees = (value: number) => `₹${Number(value).toLocaleString('en-IN', {
  minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  maximumFractionDigits: 2,
})}`;
const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('en-IN');
 
function getPeriodRows(rows: LedgerEntry[], period: string): LedgerEntry[] {
  const today = dateOffset(0);
  if (period === 'Today') return rows.filter((row) => row.date === today);
  if (period === 'Last 7 days') {
    const earliest = dateOffset(6);
    return rows.filter((row) => row.date >= earliest && row.date <= today);
  }
  if (period === 'This month') {
    const monthStart = `${today.slice(0, 7)}-01`;
    return rows.filter((row) => row.date >= monthStart && row.date <= today);
  }
  return rows;
}
 
function summarize(rows: LedgerEntry[], rules: FinanceRules) {
  const base = roundMoney(rows.reduce((total, row) => total + row.baseAmount, 0));
  const gst = roundMoney(base * rules.gstPercent / 100);
  const platform = roundMoney(base * rules.platformSplitPercent / 100);
  const astrologers = roundMoney(base - platform);
  return { base, gst, platform, astrologers, total: roundMoney(base + gst) };
}
 
export default function Finance({
  activeTab,
  onTabChange,
  onLogout,
}: {
  activeTab: FinanceTab;
  onTabChange: (tab: FinanceTab) => void;
  onLogout: () => void;
}) {
  const [rules, setRules] = useState<FinanceRules | null>(null);
  const [draftRules, setDraftRules] = useState<DraftFinanceRules | null>(null);
  const [editingRules, setEditingRules] = useState(false);
  const [period, setPeriod] = useState('Today');
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [finance, payoutResult, settings] = await Promise.all([
          fetch('/api/admin/finance', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<Record<string, unknown>>),
          fetch('/api/admin/payouts', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<{ items: Array<Record<string, unknown>> }>),
          fetch('/api/admin/settings', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<Record<string, unknown>>),
        ]);
        if (cancelled) return;

        const recentLedger = Array.isArray(finance.recentLedger)
          ? finance.recentLedger
          : [];
        setLedger(recentLedger.map(toLedgerEntry));
        const nextPayouts = payoutResult.items.map(toPayout);
        setPayouts(nextPayouts);
        setSelectedIds(nextPayouts.filter((p) => p.status === 'Pending').map((p) => p.id));

        const nextRules: FinanceRules = {
          baseRatePerMin: Number(settings.baseRatePerMin),
          gstPercent: Number(settings.gstPercent),
          platformSplitPercent: Number(settings.platformSplitPercent),
          newUserOfferPrice: Number(settings.newUserOfferPrice),
        };
        if (Object.values(nextRules).some((value) => !Number.isFinite(value))) {
          throw new Error('Backend settings response is missing finance values.');
        }
        setRules(nextRules);
        setDraftRules(nextRules);
      } catch (err) {
        if (!cancelled) {
          setNotice(err instanceof Error ? err.message : 'Unable to load finance data.');
        }

      } finally {
        if (!cancelled) setLoading(false);
      }

      function toLedgerEntry(raw: Record<string, unknown>): LedgerEntry {
        const user = raw.user as { name?: string } | undefined;
        const createdAt = String(raw.createdAt ?? '');
        return {
          id: String(raw.id ?? ''),
          date: createdAt ? createdAt.slice(0, 10) : dateOffset(0),
          user: String(user?.name ?? raw.userName ?? 'Unknown user'),
          baseAmount: Number(raw.baseAmount ?? 0),
        };
      }

      function toPayout(raw: Record<string, unknown>): Payout {
        const astrologer = raw.astrologer as { name?: string } | undefined;
        const status = String(raw.status ?? 'PENDING').toUpperCase();
        return {
          id: String(raw.id ?? ''),
          name: String(astrologer?.name ?? raw.name ?? 'Unknown astrologer'),
          minutes: 0,
          rate: 0,
          amount: Number(raw.amount ?? 0),
          status: status === 'PAID' ? 'Paid' : 'Pending',
        };
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const reportRows = useMemo(() => getPeriodRows(ledger, period), [period, ledger]);
  const todayTotals = useMemo(
    () => rules ? summarize(getPeriodRows(ledger, 'Today'), rules) : EMPTY_SUMMARY,
    [rules, ledger],
  );
  const reportTotals = useMemo(
    () => rules ? summarize(reportRows, rules) : EMPTY_SUMMARY,
    [reportRows, rules],
  );
  const sharesTotal = todayTotals.total || 1;
  const chartStops = [
    todayTotals.astrologers / sharesTotal * 100,
    (todayTotals.astrologers + todayTotals.platform) / sharesTotal * 100,
  ];
 
  const pendingPayouts = payouts.filter((payout) => payout.status === 'Pending');
  const allSelected = pendingPayouts.length > 0
    && pendingPayouts.every((payout) => selectedIds.includes(payout.id));
  const selectedPayouts = pendingPayouts.filter((payout) => selectedIds.includes(payout.id));
  const selectedTotal = selectedPayouts.reduce((total, payout) => total + payout.amount, 0);
  const pendingTotal = pendingPayouts.reduce((total, payout) => total + payout.amount, 0);
 
  const saveRules = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draftRules) return;
    const nextRules: FinanceRules = {
      baseRatePerMin: Number(draftRules.baseRatePerMin),
      gstPercent: Number(draftRules.gstPercent),
      platformSplitPercent: Number(draftRules.platformSplitPercent),
      newUserOfferPrice: Number(draftRules.newUserOfferPrice),
    };
    if (Object.values(nextRules).some((value) => !Number.isFinite(value) || value < 0)
      || nextRules.gstPercent > 100
      || nextRules.platformSplitPercent > 100) {
      setNotice('Enter valid non-negative rates. GST and platform split cannot exceed 100%.');
      return;
    }
    try {
      const headers = getAdminAuthHeaders();
      headers.set('Content-Type', 'application/json');
      await parseBackendResponse(await fetch('/api/admin/settings', {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          baseRatePerMin: nextRules.baseRatePerMin,
          gstPercent: nextRules.gstPercent,
          platformSplitPercent: nextRules.platformSplitPercent,
          newUserOfferPrice: nextRules.newUserOfferPrice,
        }),
      }));
      setRules(nextRules);
      setEditingRules(false);
      setNotice('Rate rules updated in the backend.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save rate rules.');
    }
  };
 
  const formatPdfRupees = (value: number) => `INR ${Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

  const exportReport = (targetPeriod = period) => {
    if (!rules) return;
    const targetRows = getPeriodRows(ledger, targetPeriod);
    if (!targetRows.length) {
      setNotice(`No GST records are available to export for ${targetPeriod}.`);
      return;
    }
    const rows = targetRows.map((row) => {
      const gst = roundMoney(row.baseAmount * rules.gstPercent / 100);
      return [row.id, row.date, row.user, row.baseAmount, gst, roundMoney(row.baseAmount + gst)];
    });
    downloadCsv(
      `gst-report-${targetPeriod.toLowerCase().replace(/ /g, '-')}.csv`,
      ['Transaction ID', 'Date', 'Customer', 'Taxable amount (INR)', 'GST amount (INR)', 'Total paid (INR)'],
      rows,
    );
    setNotice(`GST report CSV downloaded for ${targetPeriod}.`);
  };

  const exportReportPdf = (targetPeriod = period) => {
    if (!rules) return;
    const targetRows = getPeriodRows(ledger, targetPeriod);
    if (!targetRows.length) {
      setNotice(`No GST records are available to export for ${targetPeriod}.`);
      return;
    }
    const summaryTotals = summarize(targetRows, rules);
    downloadPdf(`gst-report-${targetPeriod.toLowerCase().replace(/ /g, '-')}.pdf`, {
      title: 'GST Report',
      subtitle: `Period: ${targetPeriod} | Rate: ${rules.gstPercent}% GST`,
      summary: [
        { label: 'Taxable amount', value: formatPdfRupees(summaryTotals.base) },
        { label: `GST (${rules.gstPercent}%)`, value: formatPdfRupees(summaryTotals.gst) },
        { label: 'Total paid', value: formatPdfRupees(summaryTotals.total) },
      ],
      columns: [
        { header: 'Date', widthRatio: 1.1 },
        { header: 'Transaction', widthRatio: 1.1 },
        { header: 'Customer', widthRatio: 1.5 },
        { header: 'Taxable', widthRatio: 1.1, align: 'right' },
        { header: 'GST', widthRatio: 1.0, align: 'right' },
        { header: 'Total', widthRatio: 1.2, align: 'right' },
      ],
      rows: targetRows.map((row) => {
        const gst = roundMoney(row.baseAmount * rules.gstPercent / 100);
        return [
          formatDate(row.date),
          row.id,
          row.user,
          formatPdfRupees(row.baseAmount),
          formatPdfRupees(gst),
          formatPdfRupees(roundMoney(row.baseAmount + gst)),
        ];
      }),
      totalsRow: [
        'Total',
        `${targetRows.length} txns`,
        '',
        formatPdfRupees(summaryTotals.base),
        formatPdfRupees(summaryTotals.gst),
        formatPdfRupees(summaryTotals.total),
      ],
      note: 'Generated from backend ledger records.',
    });
    setNotice(`GST report PDF downloaded for ${targetPeriod}.`);
  };
 
  const togglePayout = (id: string) => {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  };
 
  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : pendingPayouts.map((payout) => payout.id));
  };
 
  const processSelected = async () => {
    if (!selectedPayouts.length) return;
 
    const confirmed = window.confirm(
      `Mark ${selectedPayouts.length} payout${selectedPayouts.length === 1 ? '' : 's'} (${formatRupees(selectedTotal)}) as paid?\n\nThis does not transfer money.`,
    );
    if (!confirmed) return;
 
    try {
      await Promise.all(selectedPayouts.map(async (payout) => {
        const headers = getAdminAuthHeaders();
        headers.set('Content-Type', 'application/json');
        await parseBackendResponse(await fetch(`/api/admin/payouts/${payout.id}`, {
          method: 'PATCH',
          headers,
          credentials: 'include',
          body: JSON.stringify({ status: 'PAID' }),
        }));
      }));
      setPayouts((current) => current.map((payout) =>
        selectedIds.includes(payout.id) && payout.status === 'Pending'
          ? { ...payout, status: 'Paid' }
          : payout));
      setSelectedIds([]);
      setNotice(`${selectedPayouts.length} payout${selectedPayouts.length === 1 ? '' : 's'} marked as paid.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update payouts.');
    }
  };
 
  const downloadPayoutSheet = () => {
    const rowsToExport = selectedIds.length ? selectedPayouts : pendingPayouts;
    if (!rowsToExport.length) {
      setNotice('No pending payouts are available to download.');
      return;
    }

    downloadCsv(
      'payout-sheet.csv',
      ['Astrologer', 'Minutes', 'Rate per minute (INR)', 'Amount (INR)', 'Status'],
      rowsToExport.map(({ name, minutes, rate, amount, status }) => [name, minutes, rate, amount, status]),
    );
    setNotice(`Downloaded ${rowsToExport.length} payout${rowsToExport.length === 1 ? '' : 's'} as CSV.`);
  };

  const downloadPayoutPdf = () => {
    const rowsToExport = selectedIds.length ? selectedPayouts : pendingPayouts;
    if (!rowsToExport.length) {
      setNotice('No pending payouts are available to download.');
      return;
    }
    const exportTotal = rowsToExport.reduce((sum, item) => sum + item.amount, 0);
    downloadPdf('payout-sheet.pdf', {
      title: 'Payout Sheet',
      subtitle: 'Cycle: 14 Dec - 20 Dec | Verified bank accounts',
      summary: [
        { label: 'Astrologers', value: String(rowsToExport.length) },
        { label: 'Pending total', value: formatPdfRupees(pendingTotal) },
        { label: 'Sheet total', value: formatPdfRupees(exportTotal) },
      ],
      columns: [
        { header: 'Astrologer', widthRatio: 2.0 },
        { header: 'Minutes', widthRatio: 1.0, align: 'right' },
        { header: 'Rate / min', widthRatio: 1.0, align: 'right' },
        { header: 'Status', widthRatio: 1.0 },
        { header: 'Amount', widthRatio: 1.2, align: 'right' },
      ],
      rows: rowsToExport.map(({ name, minutes, rate, status, amount }) => [
        name,
        minutes.toLocaleString('en-IN'),
        formatPdfRupees(rate),
        status,
        formatPdfRupees(amount),
      ]),
      totalsRow: [
        'Total',
        rowsToExport.reduce((sum, item) => sum + item.minutes, 0).toLocaleString('en-IN'),
        '',
        '',
        formatPdfRupees(exportTotal),
      ],
      note: 'Generated from backend payout records.',
    });
    setNotice(`Downloaded ${rowsToExport.length} payout${rowsToExport.length === 1 ? '' : 's'} as PDF.`);
  };
 
  if (loading || !rules || !draftRules) {
    return (
      <div className="finance-screen">
        <p role="status">{loading ? 'Loading finance data...' : notice}</p>
      </div>
    );
  }

  return (
    <div className="finance-screen">
      <header className="finance-header">
        <h1>Finance</h1>
        <AdminProfileControl onLogout={onLogout} />
      </header>
 
      <div className="finance-tabs" role="tablist" aria-label="Finance sections">
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab}
            className={`finance-tab${activeTab === tab ? ' finance-tab-active' : ''}`}
            key={tab}
            onClick={() => onTabChange(tab)}
            role="tab"
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && <p role="status">Loading finance data...</p>}
 
      <main className="finance-content">
        {activeTab === 'Overview' ? (
          <>
            <section className="panel revenue-panel">
              <h2>Revenue split (today)</h2>
              <p className="panel-subtitle">Taxable billing and GST calculated from the sample ledger</p>
              <div className="revenue-breakdown">
                <div
                  className="revenue-donut"
                  role="img"
                  aria-label={`Total billed ${formatRupees(todayTotals.total)}: Astrologers ${formatRupees(todayTotals.astrologers)}, Platform ${formatRupees(todayTotals.platform)}, GST ${formatRupees(todayTotals.gst)}`}
                  style={{
                    background: `conic-gradient(#006f69 0 ${chartStops[0]}%, #d09a16 ${chartStops[0]}% ${chartStops[1]}%, #6b30d8 ${chartStops[1]}% 100%)`,
                  }}
                >
                  <div className="donut-center">
                    <span>Total billed</span>
                    <strong>{formatRupees(todayTotals.total)}</strong>
                  </div>
                </div>
                <ul className="revenue-legend">
                  <li><span className="legend-dot legend-astrologers" />Astrologers <strong>{formatRupees(todayTotals.astrologers)}</strong></li>
                  <li><span className="legend-dot legend-platform" />Platform <strong>{formatRupees(todayTotals.platform)}</strong></li>
                  <li><span className="legend-dot legend-gst" />GST ({rules.gstPercent}%) <strong>{formatRupees(todayTotals.gst)}</strong></li>
                </ul>
              </div>
              <p className="calculation-note">
                Taxable amount {formatRupees(todayTotals.base)} + GST {formatRupees(todayTotals.gst)} = total billed {formatRupees(todayTotals.total)}.
              </p>
            </section>
 
            <section className="panel rate-panel">
              <div className="panel-heading">
                <h2>Active rate rules</h2>
                <button
                  className="text-button"
                  onClick={() => {
                    setDraftRules(rules);
                    setEditingRules((editing) => !editing);
                    setNotice('');
                  }}
                  type="button"
                >
                  {editingRules ? 'Cancel' : 'Edit'}
                </button>
              </div>
              {editingRules ? (
                <form className="rate-form" onSubmit={saveRules}>
                  <label>Base rate per minute (₹)
                    <input min="0" onChange={(event) => setDraftRules({ ...draftRules, baseRatePerMin: event.target.value })} step="0.01" type="number" value={draftRules.baseRatePerMin} />
                  </label>
                  <label>GST (%)
                    <input min="0" max="100" onChange={(event) => setDraftRules({ ...draftRules, gstPercent: event.target.value })} step="0.01" type="number" value={draftRules.gstPercent} />
                  </label>
                  <label>Platform share (%)
                    <input min="0" max="100" onChange={(event) => setDraftRules({ ...draftRules, platformSplitPercent: event.target.value })} step="0.01" type="number" value={draftRules.platformSplitPercent} />
                  </label>
                  <label>New user offer (₹/min)
                    <input min="0" onChange={(event) => setDraftRules({ ...draftRules, newUserOfferPrice: event.target.value })} step="0.01" type="number" value={draftRules.newUserOfferPrice} />
                  </label>
                  <button className="button button-gold" type="submit">Save rates</button>
                </form>
              ) : (
                <p>
                  Rate {formatRupees(rules.baseRatePerMin)}/min | GST {rules.gstPercent}% | Platform share {rules.platformSplitPercent}% | New user offer {formatRupees(rules.newUserOfferPrice)}/min
                </p>
              )}
            </section>
 
            <section className="panel gst-panel">
              <div className="panel-heading">
                <h2>GST report</h2>
                <span className="today-badge">Today</span>
              </div>
              <p>Collected GST: {formatRupees(todayTotals.gst)} ({rules.gstPercent}% of {formatRupees(todayTotals.base)})</p>
              <div className="export-actions">
                <button className="button button-gold export-button" onClick={() => exportReportPdf('Today')} type="button">
                  <span aria-hidden="true">▤</span>
                  Export report PDF
                </button>
                <button className="button button-outline export-button" onClick={() => exportReport('Today')} type="button">
                  Export CSV
                </button>
              </div>
              <p className="sample-data-note">Exports use backend ledger records.</p>
            </section>
          </>
        ) : activeTab === 'Payouts' ? (
          <section className="panel payouts-section">
            <div className="panel-heading">
              <div>
                <h2>Payouts due</h2>
                <p>Cycle: 14 Dec – 20 Dec</p>
              </div>
              <span className="verified-label">Verified bank accounts</span>
            </div>
 
            <div className="gst-summary">
              <div><span>Pending payouts</span><strong>{pendingPayouts.length}</strong></div>
              <div><span>Total pending amount</span><strong>{formatRupees(pendingTotal)}</strong></div>
              <div><span>Selected amount</span><strong>{formatRupees(selectedTotal)}</strong></div>
            </div>
 
            <div className="selection-row">
              <label className="checkbox-label select-all-label">
                <input
                  type="checkbox"
                  checked={allSelected}
                  disabled={!pendingPayouts.length}
                  onChange={toggleAll}
                />
                <span>Select all ({pendingPayouts.length} pending)</span>
              </label>
            </div>
 
            <div className="payout-list">
              {payouts.map((payout) => (
                <label className="payout-card" key={payout.id}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(payout.id)}
                    disabled={payout.status === 'Paid'}
                    onChange={() => togglePayout(payout.id)}
                  />
                  <span className="payout-details">
                    <strong>{payout.name}</strong>
                    <span>
                      {payout.minutes.toLocaleString('en-IN')} min · ₹{payout.rate}/min · {payout.status}
                    </span>
                  </span>
                  <strong className="payout-amount">{formatRupees(payout.amount)}</strong>
                </label>
              ))}
            </div>
 
            <div className="payout-footer">
              <div className="payout-totals">
                <span>{selectedPayouts.length} astrologers selected</span>
                <span>Total <strong>{formatRupees(selectedTotal)}</strong></span>
              </div>
              <p className="sample-data-note">
                Payout status updates are saved to the backend.
              </p>
              <button
                className="button button-gold process-button"
                type="button"
                disabled={!selectedPayouts.length}
                onClick={processSelected}
              >
                <span aria-hidden="true">▣</span>
                Mark selected as paid
              </button>
              <button
                className="button button-outline download-button"
                type="button"
                disabled={!pendingPayouts.length}
                onClick={downloadPayoutPdf}
              >
                <span aria-hidden="true">▤</span>
                Download payout PDF
              </button>
              <button
                className="button button-outline download-button"
                type="button"
                disabled={!pendingPayouts.length}
                onClick={downloadPayoutSheet}
              >
                Download payout CSV
              </button>
            </div>
          </section>
        ) : (
          <section className="panel gst-report-panel">
            <div className="panel-heading">
              <div>
                <h2>GST report</h2>
                <p>Taxable amount + GST = total paid</p>
              </div>
              <label className="period-filter">Period
                <select onChange={(event) => setPeriod(event.target.value)} value={period}>
                  {['Today', 'Last 7 days', 'This month', 'All time'].map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            </div>
            <div className="gst-summary">
              <div><span>Taxable amount</span><strong>{formatRupees(reportTotals.base)}</strong></div>
              <div><span>GST ({rules.gstPercent}%)</span><strong>{formatRupees(reportTotals.gst)}</strong></div>
              <div><span>Total paid</span><strong>{formatRupees(reportTotals.total)}</strong></div>
            </div>
            {reportRows.length ? (
              <div className="report-table-wrap">
                <table className="report-table">
                  <thead><tr><th>Date</th><th>Transaction</th><th>Taxable</th><th>GST</th><th>Total</th></tr></thead>
                  <tbody>
                    {reportRows.map((row) => {
                      const gst = roundMoney(row.baseAmount * rules.gstPercent / 100);
                      return (
                        <tr key={row.id}>
                          <td>{formatDate(row.date)}</td>
                          <td>{row.id}</td>
                          <td>{formatRupees(row.baseAmount)}</td>
                          <td>{formatRupees(gst)}</td>
                          <td>{formatRupees(row.baseAmount + gst)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p>No GST records for this period.</p>}
            <div className="export-actions">
              <button className="button button-gold export-button" disabled={!reportRows.length} onClick={() => exportReportPdf()} type="button">
                <span aria-hidden="true">▤</span>
                Export filtered report PDF
              </button>
              <button className="button button-outline export-button" disabled={!reportRows.length} onClick={() => exportReport()} type="button">
                Export CSV
              </button>
            </div>
            <p className="sample-data-note">This report uses backend ledger records.</p>
          </section>
        )}
        {notice && <p className="finance-notice" role="status">{notice}</p>}
      </main>
    </div>
  );
}
 