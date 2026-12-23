import { useEffect, useRef, useState } from 'react';
import './App.css';

type LegalDocument = 'privacy-policy' | 'terms-and-conditions';
type DialogState =
  | { type: 'legal'; document: LegalDocument }
  | { type: 'contact' }
  | { type: 'app' }
  | { type: 'pricing' };

const astrologers = [
  { name: 'Acharya Ravi', level: 'Expert', rating: '4.9', calls: '1,420', image: '/images/acharya-ravi.png', alt: 'Acharya Ravi' },
  { name: 'Pt. Meena Devi', level: 'Senior', rating: '4.7', calls: '860', image: '/images/meena-devi.png', alt: 'Pt. Meena Devi' },
  { name: 'Sri Kiran', level: 'Associate', rating: '4.5', calls: '240', image: '/images/sri-kiran.png', alt: 'Sri Kiran' },
  { name: 'Guru Sai', level: 'Expert', rating: '4.8', calls: '1,210', image: '/images/guru-sai.png', alt: 'Guru Sai' },
  { name: 'Dr. Ananya Sharma', level: 'Senior', rating: '4.8', calls: '980', image: '/images/ananya-sharma.png', alt: 'Dr. Ananya Sharma' },
];

type Step =
  | {
      title: string;
      image: string;
      alt: string;
      imageFit?: 'cover' | 'contain';
      action?: boolean;
    }
  | {
      title: string;
      illustrationIndex: number;
      rate?: string;
    };

const steps: Step[] = [
  {
    title: 'Download the App',
    image: '/images/download-app.png',
    alt: 'Download the AstroConnect app',
    action: true,
  },
  { title: 'Sign up with birth details', illustrationIndex: 0 },
  {
    title: 'Pick an astrologer',
    image: '/images/pick-astrologer.png',
    alt: 'Astrologer helping a user choose a consultation',
  },
  { title: 'Call or chat', illustrationIndex: 2, rate: '₹10/min' },
  {
    title: 'Get WhatsApp remedies',
    image: '/images/whatsapp-remedies.png?v=2',
    alt: 'WhatsApp logo',
    imageFit: 'contain',
  },
];

const pricingRows = [
  { label: 'New user offer', value: 'First 5 minutes only ₹5 (flat)' },
  { label: 'After offer', value: '₹10 per minute' },
  { label: 'First call payment', value: '₹5 flat for 5 minutes' },
];

const faqs = [
  {
    question: 'How does the new user offer work?',
    answer: 'New users get their first 5 minutes for ₹5.',
  },
  {
    question: 'Can I choose between a call and a chat?',
    answer: 'Yes, audio call or chat.',
  },
  {
    question: 'What birth details do I need to provide?',
    answer: 'Date, time and place of birth.',
  },
  {
    question: 'How will I receive my remedies?',
    answer: 'On WhatsApp after consultation.',
  },
];

const legalDocuments: Record<LegalDocument, { title: string; sections: { title: string; text: string }[] }> = {
  'privacy-policy': {
    title: 'Privacy Policy',
    sections: [
      {
        title: '1. Information we collect',
        text: 'We collect your name, mobile number, birth details (date, time, place), and consultation details.',
      },
      {
        title: '2. How we use it',
        text: 'We use your information to create your Kundali, connect you with astrologers, send remedies on WhatsApp, and improve our service.',
      },
      {
        title: '3. Sharing',
        text: 'Your birth details are shared only with the astrologer you consult. We do not sell your data.',
      },
      {
        title: '4. Payments',
        text: 'Payments are processed securely. We do not store your card details.',
      },
      {
        title: '5. Your rights',
        text: 'You can ask us anytime to delete your data.',
      },
      {
        title: '6. Contact',
        text: 'Contact on WhatsApp.',
      },
    ],
  },
  'terms-and-conditions': {
    title: 'Terms & Conditions',
    sections: [
      {
        title: '1. Service',
        text: 'AstroConnect connects users with astrologers for call/chat consultations.',
      },
      {
        title: '2. Offer and pricing',
        text: 'New users get their first 5 minutes for ₹5. After that, consultations cost ₹10/min.',
      },
      {
        title: '3. Payments and refunds',
        text: 'Pay before your consultation. A refund is available only if the consultation did not happen due to a technical issue.',
      },
      {
        title: '4. User responsibility',
        text: 'Please provide correct birth details. Consultations are guidance, not medical, legal, or financial advice.',
      },
      {
        title: '5. Misuse',
        text: 'Abusive behavior can result in your account being blocked.',
      },
      {
        title: '6. Contact',
        text: 'Contact on WhatsApp.',
      },
    ],
  },
};

const zodiacSigns = [
  { sign: '♈', x: 170, y: 34 },
  { sign: '♉', x: 238, y: 52 },
  { sign: '♊', x: 285, y: 102 },
  { sign: '♋', x: 302, y: 170 },
  { sign: '♌', x: 285, y: 238 },
  { sign: '♍', x: 238, y: 288 },
  { sign: '♎', x: 170, y: 306 },
  { sign: '♏', x: 102, y: 288 },
  { sign: '♐', x: 55, y: 238 },
  { sign: '♑', x: 38, y: 170 },
  { sign: '♒', x: 55, y: 102 },
  { sign: '♓', x: 102, y: 52 },
];

function HeroZodiacWheel() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-cloud hero-cloud--left" />
      <div className="hero-cloud hero-cloud--right" />
      <span className="hero-sparkle hero-sparkle--one">✦</span>
      <span className="hero-sparkle hero-sparkle--two">✧</span>
      <span className="hero-sparkle hero-sparkle--three">✦</span>
      <svg className="zodiac-wheel" viewBox="0 0 340 340" role="img">
        <circle cx="170" cy="170" r="151" className="wheel-ring wheel-ring--outer" />
        <circle cx="170" cy="170" r="112" className="wheel-ring" />
        <circle cx="170" cy="170" r="76" className="wheel-ring wheel-ring--inner" />
        {zodiacSigns.map(({ sign, x, y }, index) => (
          <g key={sign}>
            <line
              x1="170"
              y1="19"
              x2="170"
              y2="58"
              className="wheel-spoke"
              transform={`rotate(${index * 30} 170 170)`}
            />
            <text x={x} y={y} className="wheel-sign" textAnchor="middle" dominantBaseline="middle">
              {sign}
            </text>
          </g>
        ))}
        <g className="wheel-star">
          {[0, 45, 90, 135].map((angle) => (
            <line
              key={angle}
              x1="170"
              y1="125"
              x2="170"
              y2="215"
              transform={`rotate(${angle} 170 170)`}
            />
          ))}
          <circle cx="170" cy="170" r="4" />
        </g>
      </svg>
      <div className="verified-float">
        <span className="verified-check" aria-hidden="true">✓</span>
        <span>Verified<br />astrologers</span>
      </div>
    </div>
  );
}

function StepIllustration({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 150 112" className="step-illustration" aria-hidden="true">
        <path d="M12 101c16-15 26-15 39 0M18 97c-2-12-9-18-15-20m20 19c4-12 11-17 18-19" className="illustration-leaf" />
        <rect x="28" y="21" width="72" height="70" rx="8" className="calendar-body" />
        <rect x="28" y="21" width="72" height="20" rx="8" className="calendar-top" />
        <path d="M46 16v13M81 16v13" className="calendar-ring" />
        <path d="M40 52h9m10 0h9m10 0h9m-37 12h9m10 0h9m10 0h9m-37 12h9m10 0h9" className="calendar-date" />
        <rect x="79" y="66" width="54" height="34" rx="4" className="letter-body" transform="rotate(-8 79 66)" />
        <path d="m81 68 27 16 24-22" className="letter-fold" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 150 112" className="step-illustration" aria-hidden="true">
        <path d="M13 105c16-17 25-16 40 0m-34-4c-2-13-8-19-15-22m20 21c4-12 11-17 19-20" className="illustration-leaf" />
        <path d="M46 110c3-24 13-38 34-40 24 2 35 18 39 40" className="sage-robe" />
        <path d="M63 40c0-22 34-25 39-2l-4 22-17 14-18-16z" className="sage-hair" />
        <ellipse cx="82" cy="45" rx="18" ry="22" className="sage-face" />
        <path d="M64 46c1-21 11-30 24-27 11 2 17 10 16 24-8-1-12-7-15-14-6 10-14 14-25 17z" className="sage-hair" />
        <path d="M72 55c4 11 15 13 21 0-5 5-15 5-21 0z" className="sage-beard" />
        <path d="M74 43h2m12 0h2" className="sage-feature" />
        <path d="M69 34c8 2 17 2 27-1" className="sage-mark" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg viewBox="0 0 150 112" className="step-illustration" aria-hidden="true">
        <path d="M12 101c16-15 26-15 39 0m-35-4c-2-12-9-18-15-20m20 19c4-12 11-17 18-19" className="illustration-leaf" />
        <g transform="rotate(-10 71 55)">
          <rect x="42" y="8" width="54" height="91" rx="11" className="phone-frame" />
          <rect x="47" y="17" width="44" height="72" rx="6" className="phone-screen" />
          <path d="M55 49c5-5 9-5 13 0l-4 6c4 7 8 10 14 12l5-5c5 4 7 8 2 13-3 3-8 2-13 0-11-5-21-15-24-25-2-5 0-9 3-11 5-4 9-2 12 3z" className="phone-call" />
          <circle cx="69" cy="94" r="2" className="phone-button" />
        </g>
        <path d="M88 24h43a12 12 0 0 1 0 24h-8l-9 8v-8H88a12 12 0 0 1 0-24z" className="chat-bubble" />
        <circle cx="101" cy="36" r="2.5" className="chat-dot" />
        <circle cx="112" cy="36" r="2.5" className="chat-dot" />
        <circle cx="123" cy="36" r="2.5" className="chat-dot" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 150 112" className="step-illustration" aria-hidden="true">
      <path d="M10 103c16-16 27-15 41 0m-35-4c-2-12-9-18-15-20m20 19c4-12 11-17 18-19" className="illustration-leaf" />
      <circle cx="70" cy="54" r="36" className="whatsapp-halo" />
      <circle cx="70" cy="52" r="27" className="whatsapp-circle" />
      <path d="M55 75l3-10a19 19 0 1 1 8 8z" className="whatsapp-tail" />
      <path d="M62 43c2-2 4-1 5 1l2 4-3 3c2 4 5 6 9 8l3-3 4 2c2 1 3 3 1 5-2 3-5 3-9 1-7-3-14-10-16-16-1-2 1-4 4-5z" className="whatsapp-phone" />
      <path d="M108 68h24l-4 9h-16z" className="lamp-base" />
      <path d="M110 68c1-14 16-14 17 0z" className="lamp-flame" />
      <path d="M117 53c0-5 5-6 3-11 7 6 4 9 4 12" className="lamp-glow" />
    </svg>
  );
}

function SiteHeader({
  onGetApp,
  onOpenPricing,
}: {
  onGetApp: () => void;
  onOpenPricing: () => void;
}) {
  return (
    <header className="site-header">
      <div className="header-inner page-width">
        <a className="brand" href="#" aria-label="AstroConnect home">
          <span className="brand-logo">
            <img src="/logo.png" alt="" />
          </span>
          <span>AstroConnect</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#astrologers">Astrologers</a>
          <a
            href="#pricing"
            onClick={(event) => {
              event.preventDefault();
              onOpenPricing();
            }}
          >
            Pricing
          </a>
          <a href="#testimonials">Testimonials</a>
          <a href="#faqs">FAQs</a>
        </nav>
        <button type="button" className="button button-outline header-app" onClick={onGetApp}>
          Get the App
        </button>
      </div>
    </header>
  );
}

function SiteFooter({
  onOpenLegal,
  onContact,
  onGetApp,
}: {
  onOpenLegal: (document: LegalDocument) => void;
  onContact: () => void;
  onGetApp: () => void;
}) {
  return (
    <footer className="site-footer">
      <div className="footer-inner page-width">
        <span>© 2026 AstroConnect</span>
        <nav aria-label="Footer navigation">
          <a
            href="#download-app"
            onClick={(event) => {
              event.preventDefault();
              onGetApp();
            }}
          >
            Download App
          </a>
          <span className="footer-divider">|</span>
          <a
            href="#privacy-policy"
            onClick={(event) => {
              event.preventDefault();
              onOpenLegal('privacy-policy');
            }}
          >
            Privacy Policy
          </a>
          <span className="footer-divider">|</span>
          <a
            href="#terms-and-conditions"
            onClick={(event) => {
              event.preventDefault();
              onOpenLegal('terms-and-conditions');
            }}
          >
            Terms &amp; Conditions
          </a>
          <span className="footer-divider">|</span>
          <a
            href="#whatsapp-contact"
            onClick={(event) => {
              event.preventDefault();
              onContact();
            }}
          >
            Contact on WhatsApp
          </a>
        </nav>
      </div>
    </footer>
  );
}

function ActionDialog({
  type,
  onClose,
}: {
  type: 'contact' | 'app';
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const isContact = type === 'contact';

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const copyPhoneNumber = async () => {
    setCopied(false);
    setCopyError(false);
    try {
      await navigator.clipboard.writeText('9100000000');
      setCopied(true);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <div
      className="legal-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="legal-dialog action-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-dialog-title"
      >
        <button
          ref={closeButtonRef}
          className="legal-dialog-x action-dialog-x"
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
        <div className={`action-dialog-icon${isContact ? ' action-dialog-icon--contact' : ''}`}>
          {isContact ? (
            <img src="/images/whatsapp-remedies.png?v=2" alt="" />
          ) : (
            <span aria-hidden="true">✦</span>
          )}
        </div>
        {isContact ? (
          <>
            <h2 id="action-dialog-title">Contact on WhatsApp</h2>
            <p>Message us on WhatsApp, we will help you.</p>
            <div className="contact-number-row">
              <strong>+91 91000 00000</strong>
              <button className="contact-copy-button" type="button" onClick={copyPhoneNumber}>
                Copy
              </button>
            </div>
            {copied && <span className="contact-copy-feedback" role="status">Copied!</span>}
            {copyError && (
              <span className="contact-copy-error" role="status">
                Could not copy. Please copy the number manually.
              </span>
            )}
            <a
              className="button whatsapp-chat-button"
              href="https://wa.me/919100000000"
              target="_blank"
              rel="noopener noreferrer"
            >
              Chat on WhatsApp
            </a>
          </>
        ) : (
          <>
            <h2 id="action-dialog-title">Something Exciting Is Coming!</h2>
            <p>Our app is almost ready. Very soon you can talk to verified astrologers anytime, anywhere.</p>
            <span className="action-dialog-offer">First 5 min only ₹5 for new users</span>
            <button className="button button-primary action-dialog-close" type="button" onClick={onClose}>
              Can't Wait!
            </button>
          </>
        )}
      </section>
    </div>
  );
}

function PricingDialog({ onClose }: { onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  return (
    <div
      className="legal-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="legal-dialog pricing-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pricing-dialog-title"
      >
        <button
          ref={closeButtonRef}
          className="legal-dialog-x action-dialog-x"
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
        <header className="pricing-dialog-header">
          <div>
            <h2 id="pricing-dialog-title">Pricing</h2>
            <p>Simple and clear, no hidden charges</p>
          </div>
        </header>
        <div className="pricing-rows">
          {pricingRows.map((row) => (
            <div className="pricing-row" key={row.label}>
              <span className="pricing-row-dot" aria-hidden="true">•</span>
              <strong>{row.label}</strong>
              <span>{row.value}</span>
            </div>
          ))}
        </div>
        <p className="pricing-note">You pay only for the minutes you talk, including GST.</p>
        <button className="button button-primary pricing-close" type="button" onClick={onClose}>
          Close
        </button>
      </section>
    </div>
  );
}

function LegalDialog({
  document,
  onClose,
}: {
  document: LegalDocument;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const content = legalDocuments[document];

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  return (
    <div
      className="legal-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="legal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-dialog-title"
      >
        <header className="legal-dialog-header">
          <h2 id="legal-dialog-title">{content.title}</h2>
          <button
            ref={closeButtonRef}
            className="legal-dialog-x"
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className="legal-dialog-content">
          {content.sections.map((section) => (
            <section key={section.title}>
              <h3>{section.title}</h3>
              <p>{section.text}</p>
            </section>
          ))}
        </div>
        <div className="legal-dialog-footer">
          <button className="button button-primary legal-dialog-close" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openDialog, setOpenDialog] = useState<DialogState | null>(null);

  useEffect(() => {
    if (!openDialog) {
      return;
    }

    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDialog(null);
      }
    };

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = rootOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDialog]);

  const openGetApp = () => setOpenDialog({ type: 'app' });
  const openContact = () => setOpenDialog({ type: 'contact' });
  const openPricing = () => setOpenDialog({ type: 'pricing' });
  const openLegal = (document: LegalDocument) => setOpenDialog({ type: 'legal', document });

  return (
    <div className="landing-page">
      <SiteHeader onGetApp={openGetApp} onOpenPricing={openPricing} />

      <main className="page-width">
        <section className="hero">
          <div className="hero-copy">
            <span className="offer-pill">NEW USER OFFER · First 5 min for ₹5</span>
            <h1>Talk to verified astrologers in minutes</h1>
            <p>Explore your Kundali and connect by call or chat.</p>
            <button type="button" className="button button-primary hero-button" onClick={openGetApp}>
              Get the App
            </button>
          </div>
          <HeroZodiacWheel />
        </section>

        <section className="content-section how-section" id="how-it-works">
          <h2>How it works</h2>
          <div className="steps-grid">
            {steps.map((step, index) => {
              const isImageStep = 'image' in step;
              const containsImage = isImageStep && step.imageFit === 'contain';
              const opensApp = 'action' in step && Boolean(step.action);
              const cardContent = (
                <>
                  <div className={`step-art${containsImage ? ' step-art--whatsapp' : ''}`}>
                    {isImageStep ? (
                      <img
                        className={`step-image${containsImage ? ' step-image--contain' : ''}`}
                        src={step.image}
                        alt={step.alt}
                      />
                    ) : (
                      <StepIllustration index={step.illustrationIndex} />
                    )}
                  </div>
                  <div className="step-copy">
                    <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                    <h3>{step.title}</h3>
                    {'rate' in step && step.rate && <span className="rate-pill">{step.rate}</span>}
                  </div>
                </>
              );

              return opensApp ? (
                <button
                  className="step-card step-card--interactive"
                  key={step.title}
                  type="button"
                  onClick={openGetApp}
                >
                  {cardContent}
                </button>
              ) : (
                <article className="step-card" key={step.title}>
                  {cardContent}
                </article>
              );
            })}
          </div>
        </section>

        <section className="content-section astrologers-section" id="astrologers">
          <h2>Top-rated Astrologers</h2>
          <div className="astrologers-grid">
            {astrologers.map((astrologer) => (
              <article className="astrologer-card" key={astrologer.name}>
                <img
                  className="astrologer-avatar"
                  src={astrologer.image}
                  alt={astrologer.alt}
                />
                <div className="astrologer-info">
                  <h3>{astrologer.name}</h3>
                  <div className="astrologer-meta">
                    <span className="level-pill">{astrologer.level}</span>
                    <span className="rating"><span aria-hidden="true">★</span> {astrologer.rating}</span>
                  </div>
                  <p>{astrologer.calls} calls</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="content-section testimonials-section" id="testimonials">
          <h2>Testimonials</h2>
          <div className="testimonials-grid">
            <blockquote className="testimonial-card">
              <span className="quote-mark" aria-hidden="true">“</span>
              <p>"The consultation was very clear and helpful. The remedies were easy to follow."</p>
              <cite>– Priya</cite>
            </blockquote>
            <blockquote className="testimonial-card">
              <span className="quote-mark" aria-hidden="true">“</span>
              <p>"Got simple and practical suggestions for my career. Very positive experience."</p>
              <cite>– Arjun</cite>
            </blockquote>
            <blockquote className="testimonial-card">
              <span className="quote-mark" aria-hidden="true">“</span>
              <p>"The astrologer patiently answered all my questions and gave effective pooja remedies."</p>
              <cite>– Neha</cite>
            </blockquote>
          </div>
        </section>

        <section className="faq-section" id="faqs">
          <div className="faq-heading">
            <h2>Frequently<br />asked questions</h2>
            <div className="faq-decoration" aria-hidden="true">
              <span>✦</span><span>✧</span><span>✦</span>
              <i />
            </div>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <article className={`faq-item${isOpen ? ' faq-item--open' : ''}`} key={faq.question}>
                  <button
                    className="faq-question"
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                  >
                    <span>{faq.question}</span>
                    <span className="faq-toggle" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && <p className="faq-answer">{faq.answer}</p>}
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter onOpenLegal={openLegal} onContact={openContact} onGetApp={openGetApp} />
      {openDialog?.type === 'legal' && (
        <LegalDialog document={openDialog.document} onClose={() => setOpenDialog(null)} />
      )}
      {(openDialog?.type === 'contact' || openDialog?.type === 'app') && (
        <ActionDialog type={openDialog.type} onClose={() => setOpenDialog(null)} />
      )}
      {openDialog?.type === 'pricing' && <PricingDialog onClose={() => setOpenDialog(null)} />}
    </div>
  );
}
