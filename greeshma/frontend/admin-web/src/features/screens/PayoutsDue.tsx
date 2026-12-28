import React, { useState } from 'react';
import { AdminProfileControl } from '../components/AdminProfileControl';
import { downloadCsv } from '../../utils/csv.js';
import { downloadPdf } from '../../utils/pdf';
import { dateOffset, filterRowsByPeriod, REPORT_PERIODS, type ReportPeriod } from '../../utils/periodFilter';
import '../../styles/finance.css';

type Payout = {
  id: string;
  name: string;
  date: string;
  minutes: number;
  rate: number;
  amount: number;
  status: 'Pending' | 'Paid';
};

const initialPayouts: Payout[] = [
  { id: 'ravi', name: 'Acharya Ravi', date: dateOffset(0), minutes: 11640, rate: 6, amount: 69840, status: 'Pending' },
  { id: 'meena', name: 'Pt. Meena Devi', date: dateOffset(3), minutes: 6880, rate: 5, amount: 34400, status: 'Pending' },
  { id: 'kiran', name: 'Sri Kiran', date: dateOffset(12), minutes: 1536, rate: 4, amount: 6144, status: 'Pending' },
];

const formatRupees = (amount: number) => amount.toLocaleString('en-IN');

export default function PayoutsDue({
  onBack,
  onLogout,
}: {
  onBack: () => void;
  onLogout: () => void;
}) {
  const [payouts, setPayouts] = useState<Payout[]>(initialPayouts);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => initialPayouts.map(({ id }) => id));
  const [period, setPeriod] = useState<ReportPeriod>('Today');
  const [notice, setNotice] = useState('');
  const visiblePayouts = filterRowsByPeriod(payouts, period);
  const pendingPayouts = payouts.filter(({ status }) => status === 'Pending');
  const allSelected = pendingPayouts.length > 0 && selectedIds.length === pendingPayouts.length;
  const selectedTotal = payouts
    .filter(({ id }) => selectedIds.includes(id))
    .reduce((total, payout) => total + payout.amount, 0);

  const togglePayout = (id: string) => {
    setSelectedIds((current) => (
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    ));
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : pendingPayouts.map(({ id }) => id));
  };

  const processSelected = () => {
    const selected = payouts.filter(({ id }) => selectedIds.includes(id) && pendingPayouts.some((item) => item.id === id));
    if (!selected.length) return;
    const confirmed = window.confirm(
      `Mark ${selected.length} payout${selected.length === 1 ? '' : 's'} (₹${formatRupees(selectedTotal)}) as paid in this demo? This does not transfer money.`,
    );
    if (!confirmed) return;
    setPayouts((current) => current.map((payout) => (
      selectedIds.includes(payout.id) ? { ...payout, status: 'Paid' } : payout
    )));
    setSelectedIds([]);
    setNotice(`${selected.length} payout${selected.length === 1 ? '' : 's'} marked paid in this demo. No money was transferred.`);
  };

  const downloadPayoutSheet = () => {
    const rowsToExport = selectedIds.length
      ? payouts.filter(({ id }) => selectedIds.includes(id))
      : pendingPayouts;
    if (!rowsToExport.length) {
      setNotice('There are no pending payouts to download.');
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
    const rowsToExport = selectedIds.length
      ? payouts.filter(({ id }) => selectedIds.includes(id))
      : pendingPayouts;
    if (!rowsToExport.length) {
      setNotice('There are no pending payouts to download.');
      return;
    }
    const exportTotal = rowsToExport.reduce((sum, item) => sum + item.amount, 0);
    downloadPdf('payout-sheet.pdf', {
      title: 'Payout Sheet',
      subtitle: 'Cycle: 14 Dec - 20 Dec | Verified bank accounts',
      summary: [
        { label: 'Astrologers', value: String(rowsToExport.length) },
        { label: 'Total amount', value: `INR ${formatRupees(exportTotal)}` },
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
        `INR ${rate}`,
        status,
        `INR ${formatRupees(amount)}`,
      ]),
      totalsRow: [
        'Total',
        rowsToExport.reduce((sum, item) => sum + item.minutes, 0).toLocaleString('en-IN'),
        '',
        '',
        `INR ${formatRupees(exportTotal)}`,
      ],
      note: 'Sample payouts only. Downloading or marking paid does not initiate a bank transfer.',
    });
    setNotice(`Downloaded ${rowsToExport.length} payout${rowsToExport.length === 1 ? '' : 's'} as PDF.`);
  };

  return (
    <div className="finance-screen">
      <header className="payout-header">
        <button className="back-button" onClick={onBack} type="button" aria-label="Back to Finance">
          ←
        </button>
        <div className="payout-title">
          <h1>Payouts due</h1>
          <p>Cycle: 14 Dec – 20 Dec</p>
        </div>
        <AdminProfileControl onLogout={onLogout} />
      </header>

      <main className="payout-content">
        <div className="selection-row">
          <label className="checkbox-label select-all-label">
            <input checked={allSelected} disabled={!pendingPayouts.length} onChange={toggleAll} type="checkbox" />
            <span>Select all ({pendingPayouts.length} pending)</span>
          </label>
          <label className="period-filter payout-period-filter">Period
            <select onChange={(event) => {
              const nextPeriod = REPORT_PERIODS.find((option) => option === event.target.value);
              if (nextPeriod) setPeriod(nextPeriod);
            }} value={period}>
              {REPORT_PERIODS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <span className="verified-label">Verified bank accounts</span>
        </div>

        <div className="payout-list">
          {visiblePayouts.length ? visiblePayouts.map((payout) => {
            const checked = selectedIds.includes(payout.id);
            return (
              <label className="payout-card" key={payout.id}>
                <input
                  checked={checked}
                  disabled={payout.status === 'Paid'}
                  onChange={() => togglePayout(payout.id)}
                  type="checkbox"
                />
                <span className="payout-details">
                  <strong>{payout.name}</strong>
                  <span>{payout.minutes.toLocaleString('en-IN')} min · ₹{payout.rate}/min · {payout.status}</span>
                </span>
                <strong className="payout-amount">₹{formatRupees(payout.amount)}</strong>
              </label>
            );
          }) : <p>No payouts for this period.</p>}
        </div>
      </main>

      <div className="payout-footer">
        <div className="payout-totals">
          <span>{selectedIds.length} astrologers selected</span>
          <span>Total <strong>₹{formatRupees(selectedTotal)}</strong></span>
        </div>
        <p className="sample-data-note">Sample payouts only. Marking paid here does not initiate a bank transfer.</p>
        <button className="button button-gold process-button" disabled={!selectedIds.length} onClick={processSelected} type="button">
          <span aria-hidden="true">▣</span>
          Mark selected as paid
        </button>
        <button className="button button-outline download-button" onClick={downloadPayoutPdf} type="button">
          <span aria-hidden="true">▤</span>
          Download payout PDF
        </button>
        <button className="button button-outline download-button" onClick={downloadPayoutSheet} type="button">
          Download payout CSV
        </button>
        {notice && <p className="finance-notice" role="status">{notice}</p>}
      </div>
    </div>
  );
}
