import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import '../../styles/quotationSettings.css';

type QuotationStatus = 'Sent on WhatsApp' | 'Paid' | 'Pending';
type Quotation = {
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

export default function Quotations({ onBack }: { onBack: () => void }) {
  const [filter, setFilter] = useState<QuotationFilter>('All');
  const [quotations, setQuotations] = useState(initialQuotations);
  const visibleQuotations = quotations.filter((quotation) => (
    filter === 'All' || quotation.status === filter
  ));

  const markAsPaid = (quotationId: string) => {
    setQuotations((current) => current.map((quotation) => (
      quotation.id === quotationId ? { ...quotation, status: 'Paid' } : quotation
    )));
  };

  return (
    <section className="quotation-screen">
      <header className="quotation-page-header">
        <div className="quotation-title">
          <button className="quotation-back-button" type="button" aria-label="Back to dashboard" onClick={onBack}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <h1>Quotations</h1>
        </div>
        <span className="admin-badge">ADMIN</span>
      </header>

      <div className="quotation-content">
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
              </div>
            </article>
          ))}
          {visibleQuotations.length === 0 && (
            <p className="quotation-empty">No quotations match this filter.</p>
          )}
        </div>
      </div>
    </section>
  );
}
