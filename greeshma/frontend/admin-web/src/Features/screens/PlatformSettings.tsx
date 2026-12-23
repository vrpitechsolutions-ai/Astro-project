import { useState, type FormEvent } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { AdminProfileControl } from '../components/AdminProfileControl';
import '../../styles/quotationSettings.css';

type PlatformSettingsValues = {
  baseRatePerMin: number;
  gstPercent: number;
  astrologerSharePercent: number;
  gstInclusive: boolean;
  newUserOfferPrice: number;
  newUserOfferMinutes: number;
  firstCallOffer: string;
  lowBalanceWarning: string;
};

type SettingsDraft = {
  [Key in keyof PlatformSettingsValues]: PlatformSettingsValues[Key] | string;
};

const STORAGE_KEY = 'astroconnect-admin-platform-settings';
const defaultSettings: PlatformSettingsValues = {
  baseRatePerMin: 10,
  gstPercent: 18,
  astrologerSharePercent: 50,
  gstInclusive: false,
  newUserOfferPrice: 5,
  newUserOfferMinutes: 5,
  firstCallOffer: '₹10 for 5 min+',
  lowBalanceWarning: '4:00',
};

function isPlatformSettings(value: unknown): value is PlatformSettingsValues {
  if (!value || typeof value !== 'object') return false;
  const settings = value as Partial<PlatformSettingsValues>;
  return typeof settings.baseRatePerMin === 'number'
    && typeof settings.gstPercent === 'number'
    && typeof settings.astrologerSharePercent === 'number'
    && typeof settings.gstInclusive === 'boolean'
    && typeof settings.newUserOfferPrice === 'number'
    && typeof settings.newUserOfferMinutes === 'number'
    && typeof settings.firstCallOffer === 'string'
    && typeof settings.lowBalanceWarning === 'string';
}

function loadSettings(): { value: PlatformSettingsValues; warning: string } {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { value: defaultSettings, warning: '' };
    const parsed: unknown = JSON.parse(stored);
    return isPlatformSettings(parsed)
      ? { value: parsed, warning: '' }
      : { value: defaultSettings, warning: 'Saved settings were invalid; defaults are shown.' };
  } catch (error) {
    return {
      value: defaultSettings,
      warning: error instanceof Error
        ? `Unable to load saved settings: ${error.message}`
        : 'Unable to load saved settings in this browser.',
    };
  }
}

export default function PlatformSettings({
  onBack,
  onLogout,
}: {
  onBack: () => void;
  onLogout: () => void;
}) {
  const [initialSettings] = useState(loadSettings);
  const [draft, setDraft] = useState<SettingsDraft>(initialSettings.value);
  const [notice, setNotice] = useState(initialSettings.warning);

  const updateDraft = <Key extends keyof SettingsDraft>(key: Key, value: SettingsDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const saveSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSettings: PlatformSettingsValues = {
      baseRatePerMin: Number(draft.baseRatePerMin),
      gstPercent: Number(draft.gstPercent),
      astrologerSharePercent: Number(draft.astrologerSharePercent),
      gstInclusive: Boolean(draft.gstInclusive),
      newUserOfferPrice: Number(draft.newUserOfferPrice),
      newUserOfferMinutes: Number(draft.newUserOfferMinutes),
      firstCallOffer: String(draft.firstCallOffer).trim(),
      lowBalanceWarning: String(draft.lowBalanceWarning).trim(),
    };
    const numericValues = [
      nextSettings.baseRatePerMin,
      nextSettings.gstPercent,
      nextSettings.astrologerSharePercent,
      nextSettings.newUserOfferPrice,
      nextSettings.newUserOfferMinutes,
    ];
    const warningTimeIsValid = /^\d{1,2}:[0-5]\d$/.test(nextSettings.lowBalanceWarning);

    if (numericValues.some((value) => !Number.isFinite(value) || value < 0)
      || nextSettings.gstPercent > 100
      || nextSettings.astrologerSharePercent > 100
      || !nextSettings.firstCallOffer
      || !warningTimeIsValid) {
      setNotice('Check the values: rates must be non-negative, percentages at most 100%, and the alert time must be mm:ss.');
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
      setDraft(nextSettings);
      setNotice('Settings saved on this device.');
    } catch {
      setNotice('Unable to save settings in this browser. Check your storage permissions and try again.');
    }
  };

  return (
    <section className="platform-settings-screen">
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
            <h1>Settings</h1>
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

      <form className="settings-form" onSubmit={saveSettings}>
        <div className="settings-content">
          <section className="settings-card">
            <h2>Pricing &amp; GST</h2>
            <div className="settings-field-grid">
              <label className="settings-field">
                <span>Base rate (₹/min)</span>
                <input
                  min="0"
                  step="0.01"
                  type="number"
                  value={draft.baseRatePerMin}
                  onChange={(event) => updateDraft('baseRatePerMin', event.target.value)}
                />
              </label>
              <label className="settings-field">
                <span>GST (%)</span>
                <input
                  min="0"
                  max="100"
                  step="0.01"
                  type="number"
                  value={draft.gstPercent}
                  onChange={(event) => updateDraft('gstPercent', event.target.value)}
                />
              </label>
            </div>
            <div className="settings-split-heading">
              <span>Revenue split</span>
              <strong>{draft.astrologerSharePercent}% / {100 - Number(draft.astrologerSharePercent || 0)}%</strong>
            </div>
            <label className="settings-field settings-field--split">
              <span>Astrologer share (%)</span>
              <input
                min="0"
                max="100"
                step="1"
                type="number"
                value={draft.astrologerSharePercent}
                onChange={(event) => updateDraft('astrologerSharePercent', event.target.value)}
              />
            </label>
            <div className="settings-split-labels">
              <span>Astrologer: {draft.astrologerSharePercent}%</span>
              <span>Platform: {100 - Number(draft.astrologerSharePercent || 0)}%</span>
            </div>
            <label className="settings-toggle-row">
              <span>
                <strong>Rate is GST-inclusive</strong>
                <small>Off · GST added on top at checkout</small>
              </span>
              <input
                aria-label="Rate is GST-inclusive"
                checked={Boolean(draft.gstInclusive)}
                onChange={(event) => updateDraft('gstInclusive', event.target.checked)}
                type="checkbox"
              />
            </label>
          </section>

          <section className="settings-card">
            <h2>First-call offers</h2>
            <label className="settings-field settings-field--full">
              <span>New user offer</span>
              <div className="settings-input-affix">
                <span>₹</span>
                <input
                  min="0"
                  step="0.01"
                  type="number"
                  value={draft.newUserOfferPrice}
                  onChange={(event) => updateDraft('newUserOfferPrice', event.target.value)}
                />
                <span>for</span>
                <input
                  aria-label="New user offer minutes"
                  min="1"
                  step="1"
                  type="number"
                  value={draft.newUserOfferMinutes}
                  onChange={(event) => updateDraft('newUserOfferMinutes', event.target.value)}
                />
                <span>min</span>
              </div>
            </label>
            <label className="settings-field settings-field--full">
              <span>New astrologer first-call</span>
              <input
                type="text"
                value={draft.firstCallOffer}
                onChange={(event) => updateDraft('firstCallOffer', event.target.value)}
              />
            </label>
          </section>

          <section className="settings-card">
            <h2>Call alerts</h2>
            <label className="settings-field settings-field--full">
              <span>Low-balance warning at (mm:ss)</span>
              <input
                inputMode="numeric"
                pattern="[0-9]{1,2}:[0-5][0-9]"
                type="text"
                value={draft.lowBalanceWarning}
                onChange={(event) => updateDraft('lowBalanceWarning', event.target.value)}
              />
            </label>
          </section>
        </div>

        <footer className="settings-footer">
          {notice && <p className="settings-notice" role="status">{notice}</p>}
          <button className="settings-save-button" type="submit">
            <Save size={15} aria-hidden="true" />
            Save changes
          </button>
        </footer>
      </form>
    </section>
  );
}
