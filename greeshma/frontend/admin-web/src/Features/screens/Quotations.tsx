import { useState } from 'react';
import { ArrowLeft, FileDown } from 'lucide-react';
import { AdminProfileControl } from '../components/AdminProfileControl';
import { downloadPdf, type PdfReportOptions } from '../../utils/pdf';
import '../../styles/quotationSettings.css';

type QuotationStatus = 'Sent on WhatsApp' | 'Paid' | 'Pending';
export type Quotation = {
  id: string;
  remedy: string;
  astrologer: string;
  customer: string;
  amount: number;
  status: QuotationStatus;
};

const initialQuotations: Quotation[] = [
  {
    id: 'Q-1042',
    remedy: 'Shani Shanti',
    astrologer: 'Acharya Ravi',
    customer: 'Priya S.',
    amount: 2100,
    status: 'Sent on WhatsApp',
  },
  {
    id: 'Q-1041',
    remedy: 'Navagraha',
    astrologer: 'Pt. Meena Devi',
    customer: 'Kavya M.',
    amount: 5100,
    status: 'Paid',
  },
  {
    id: 'Q-1040',
    remedy: 'Rudrabhishek',
    astrologer: 'Guru Sai',
    customer: 'Anil R.',
    amount: 3100,
    status: 'Pending',
  },
];

const filters = ['All', 'Sent on WhatsApp', 'Paid', 'Pending'] as const;
type QuotationFilter = (typeof filters)[number];

const formatAmount = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
const formatPdfAmount = (amount: number) => `INR ${amount.toLocaleString('en-IN')}`;

export function buildQuotationPdfOptions(quotation: Quotation): PdfReportOptions {
  const formattedAmount = formatPdfAmount(quotation.amount);

  return {
    title: `Quotation ${quotation.id}`,
    subtitle: 'Remedy Quotation Statement',
    summary: [
      { label: 'Quotation ID', value: quotation.id },
      { label: 'Amount', value: formattedAmount },
      { label: 'Status', value: quotation.status },
    ],
    columns: [
      { header: 'Quotation', widthRatio: 1.0 },
      { header: 'Remedy', widthRatio: 1.6 },
      { header: 'Astrologer', widthRatio: 1.5 },
      { header: 'Customer', widthRatio: 1.3 },
      { header: 'Status', widthRatio: 1.4 },
      { header: 'Amount', widthRatio: 1.1, align: 'right' },
    ],
    rows: [
      [
        quotation.id,
        quotation.remedy,
        quotation.astrologer,
        quotation.customer,
        quotation.status,
        formattedAmount,
      ],
    ],
    totalsRow: ['Total', '', '', '', '', formattedAmount],
  };
}

export default function Quotations({
  onBack,
  onLogout,
}: {
  onBack: () => void;
  onLogout: () => void;
}) {
  const [filter, setFilter] = useState<QuotationFilter>('All');
  const [quotations, setQuotations] = useState(initialQuotations);
  const [notice, setNotice] = useState('');
  const visibleQuotations = quotations.filter((quotation) => (
    filter === 'All' || quotation.status === filter
  ));
  const paidCount = quotations.filter((quotation) => quotation.status === 'Paid').length;
  const pendingCount = quotations.filter((quotation) => quotation.status === 'Pending').length;
  const sentCount = quotations.filter((quotation) => quotation.status === 'Sent on WhatsApp').length;

  const markAsPaid = (quotationId: string) => {
    setQuotations((current) => current.map((quotation) => (
      quotation.id === quotationId ? { ...quotation, status: 'Paid' } : quotation
    )));
  };

  const downloadQuotationPdf = (quotation: Quotation) => {
    downloadPdf(`quotation-${quotation.id}.pdf`, buildQuotationPdfOptions(quotation));
    setNotice(`Downloaded PDF for ${quotation.id}.`);
  };

  return (
    <section className="quotation-screen">
      <header className="quotation-page-header">
        <div className="quotation-title">
          <button className="quotation-back-button" type="button" aria-label="Back to dashboard" onClick={onBack}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <div>
            <div className="quotation-breadcrumb">
              <span>AstroConnect</span>
              <span aria-hidden="true">/</span>
              <span>Operations</span>
            </div>
            <h1>Quotations</h1>
          </div>
        </div>
        <div className="quotation-header-actions">
          <div className="live-pill-btn tabular-nums">
            <span className="live-dot live-dot--pulse" aria-hidden="true" />
            <span>86 live calls</span>
          </div>
          <AdminProfileControl onLogout={onLogout} />
        </div>
      </header>

      <div className="quotation-content">
        <section className="quotation-summary-grid" aria-label="Quotation summary">
          {[
            { label: 'Total quotations', value: quotations.length },
            { label: 'Awaiting payment', value: pendingCount },
            { label: 'Paid', value: paidCount },
            { label: 'Sent via WhatsApp', value: sentCount },
          ].map(({ label, value }) => (
            <article className="quotation-summary-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <span className="quotation-summary-caption">Current quotation records</span>
            </article>
          ))}
        </section>

        <div className="quotation-filters" role="tablist" aria-label="Filter quotations">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={filter === item}
              className={`quotation-filter${filter === item ? ' quotation-filter--active' : ''}`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {notice && (
          <p className="quotation-notice" role="status" aria-live="polite">
            {notice}
          </p>
        )}

        <section className="quotation-table-card" aria-label="Quotation records">
          <div className="quotation-table-heading">
            <div>
              <h2>Recent quotations</h2>
              <p>{visibleQuotations.length} records in the current view</p>
            </div>
          </div>
          {visibleQuotations.length > 0 && (
            <div className="quotation-table-scroll">
              <table className="quotation-table">
                <thead>
                  <tr>
                    <th scope="col">Quotation</th>
                    <th scope="col">Remedy</th>
                    <th scope="col">Astrologer</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="quotation-pdf-header">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleQuotations.map((quotation) => (
                    <tr key={quotation.id}>
                      <td className="quotation-code">{quotation.id}</td>
                      <td className="quotation-table-remedy">{quotation.remedy}</td>
                      <td>{quotation.astrologer}</td>
                      <td>{quotation.customer}</td>
                      <td className="quotation-amount">{formatAmount(quotation.amount)}</td>
                      <td>
                        {quotation.status === 'Pending' ? (
                          <button
                            className="quotation-status quotation-status--pending quotation-status-button"
                            onClick={() => markAsPaid(quotation.id)}
                            type="button"
                            aria-label={`Mark ${quotation.id} as paid`}
                          >
                            Mark as paid
                          </button>
                        ) : (
                          <span className={`quotation-status ${quotation.status === 'Paid'
                            ? 'quotation-status--paid'
                            : 'quotation-status--sent'}`}
                          >
                            {quotation.status}
                          </span>
                        )}
                      </td>
                      <td className="quotation-pdf-cell">
                        <button
                          type="button"
                          className="quotation-pdf-button"
                          onClick={() => downloadQuotationPdf(quotation)}
                          aria-label={`Download PDF for ${quotation.id}`}
                          title={`Download ${quotation.id} PDF`}
                        >
                          <FileDown size={14} aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {visibleQuotations.length === 0 && (
            <p className="quotation-empty">No quotations match this filter.</p>
          )}
        </section>

        <div className="quotation-list" aria-live="polite">
          {visibleQuotations.map((quotation) => (
            <article className="quotation-card" key={quotation.id}>
              <div className="quotation-card-top">
                <div className="quotation-remedy">
                  <span className="quotation-code">{quotation.id}</span>
                  <h2>{quotation.remedy}</h2>
                </div>
                <strong className="quotation-amount">{formatAmount(quotation.amount)}</strong>
              </div>
              <div className="quotation-card-bottom">
                <p>{quotation.astrologer} <span aria-hidden="true">→</span> {quotation.customer}</p>
                <div className="quotation-card-actions">
                  {quotation.status === 'Pending' ? (
                    <button
                      className="quotation-status quotation-status--pending quotation-status-button"
                      onClick={() => markAsPaid(quotation.id)}
                      type="button"
                      aria-label={`Mark ${quotation.id} as paid`}
                    >
                      Pending
                    </button>
                  ) : (
                    <span className={`quotation-status ${quotation.status === 'Paid'
                      ? 'quotation-status--paid'
                      : 'quotation-status--sent'}`}
                    >
                      {quotation.status}
                    </span>
                  )}
                  <button
                    type="button"
                    className="quotation-pdf-button"
                    onClick={() => downloadQuotationPdf(quotation)}
                    aria-label={`Download PDF for ${quotation.id}`}
                    title={`Download ${quotation.id} PDF`}
                  >
                    <FileDown size={14} aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
