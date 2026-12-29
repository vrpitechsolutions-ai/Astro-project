import { useEffect, useState } from 'react';
import { ArrowLeft, FileDown } from 'lucide-react';
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from '../../auth/adminAuth';
import { AdminProfileControl } from '../components/AdminProfileControl';
import { downloadPdf, type PdfReportOptions } from '../../utils/pdf';
import '../../styles/quotationSettings.css';

type QuotationStatus = 'Sent on WhatsApp' | 'Paid' | 'Pending';
export type Quotation = {
  id: string;
  backendId?: string;
  remedy: string;
  astrologer: string;
  customer: string;
  amount: number;
  status: QuotationStatus;
};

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
  liveCount,
}: {
  onBack: () => void;
  onLogout: () => void;
  liveCount: number;
}) {
  const [filter, setFilter] = useState<QuotationFilter>('All');
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/admin/quotations?status=ALL&page=1&limit=20', {
          headers: getAdminAuthHeaders(),
          credentials: 'include',
        });
        const result = await parseBackendResponse<{
          data: Array<Record<string, unknown>>;
        }>(response);
        if (!cancelled) {
          setQuotations(result.data.map(toQuotation));
        }
      } catch (err) {
        if (!cancelled) {
          setNotice(err instanceof Error ? err.message : 'Unable to load quotations.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);
  const visibleQuotations = quotations.filter((quotation) => (
    filter === 'All' || quotation.status === filter
  ));
  const paidCount = quotations.filter((quotation) => quotation.status === 'Paid').length;
  const pendingCount = quotations.filter((quotation) => quotation.status === 'Pending').length;
  const sentCount = quotations.filter((quotation) => quotation.status === 'Sent on WhatsApp').length;

  const markAsPaid = async (quotationId: string) => {
    try {
      const quotation = quotations.find((item) => item.id === quotationId);
      if (!quotation?.backendId) throw new Error('Quotation backend ID is missing.');
      const headers = getAdminAuthHeaders();
      headers.set('Content-Type', 'application/json');
      await parseBackendResponse(await fetch(
        `/api/admin/quotations/${quotation.backendId}/status`,
        {
          method: 'PATCH',
          headers,
          credentials: 'include',
          body: JSON.stringify({ status: 'PAID' }),
        },
      ));
      setQuotations((current) => current.map((quotation) => (
        quotation.id === quotationId ? { ...quotation, status: 'Paid' } : quotation
      )));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update quotation.');
    }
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
            <span>{liveCount} live calls</span>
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

        {loading && <p role="status">Loading quotations...</p>}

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

function toQuotation(raw: Record<string, unknown>): Quotation {
  const status = String(raw.status ?? 'PENDING').toUpperCase();
  const astrologer = raw.astrologer as { name?: string } | undefined;
  const user = raw.user as { name?: string } | undefined;
  return {
    id: String(raw.quoteCode ?? raw.id ?? ''),
    backendId: String(raw.id ?? ''),
    remedy: String(raw.poojaName ?? raw.remedy ?? 'Remedy'),
    astrologer: String(astrologer?.name ?? raw.astrologerName ?? 'Unknown'),
    customer: String(user?.name ?? raw.customerName ?? 'Unknown'),
    amount: Number(raw.amount ?? 0),
    status:
      status === 'PAID'
        ? 'Paid'
        : status === 'SENT_WHATSAPP'
          ? 'Sent on WhatsApp'
          : 'Pending',
  };
}
