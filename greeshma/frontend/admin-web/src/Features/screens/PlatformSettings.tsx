import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from '../../auth/adminAuth';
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

function requireNumber(value: unknown, field: string): number {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`Backend settings response is missing ${field}.`);
  }
  return number;
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`Backend settings response is missing ${field}.`);
  }
  return value;
}

function settingsFromDraft(draft: SettingsDraft): PlatformSettingsValues {
  return {
    baseRatePerMin: Number(draft.baseRatePerMin),
    gstPercent: Number(draft.gstPercent),
    astrologerSharePercent: Number(draft.astrologerSharePercent),
    gstInclusive: Boolean(draft.gstInclusive),
    newUserOfferPrice: Number(draft.newUserOfferPrice),
    newUserOfferMinutes: Number(draft.newUserOfferMinutes),
    firstCallOffer: String(draft.firstCallOffer).trim(),
    lowBalanceWarning: String(draft.lowBalanceWarning).trim(),
  };
}

function validateSettingsDraft(draft: SettingsDraft): string | null {
  const rawNumericValues = [
    draft.baseRatePerMin,
    draft.gstPercent,
    draft.astrologerSharePercent,
    draft.newUserOfferPrice,
    draft.newUserOfferMinutes,
  ];
  if (rawNumericValues.some((value) => String(value).trim() === '')) {
    return 'Enter a value for every numeric setting.';
  }

  const settings = settingsFromDraft(draft);
  const numericValues = [
    settings.baseRatePerMin,
    settings.gstPercent,
    settings.astrologerSharePercent,
    settings.newUserOfferPrice,
    settings.newUserOfferMinutes,
  ];
  if (numericValues.some((value) => !Number.isFinite(value) || value < 0)) {
    return 'Rates and percentages must be valid non-negative numbers.';
  }
  if (settings.gstPercent > 100 || settings.astrologerSharePercent > 100) {
    return 'GST and astrologer share cannot exceed 100%.';
  }
  const hasValidStep = (value: number, step: number) =>
    Math.abs(value / step - Math.round(value / step)) < 1e-8;
  if (!hasValidStep(settings.baseRatePerMin, 0.01)
    || !hasValidStep(settings.gstPercent, 0.01)
    || !hasValidStep(settings.newUserOfferPrice, 0.01)
    || !Number.isInteger(settings.astrologerSharePercent)
    || !Number.isInteger(settings.newUserOfferMinutes)) {
    return 'Use up to two decimal places for rates and whole numbers for share and offer minutes.';
  }
  if (settings.newUserOfferMinutes < 1) {
    return 'Offer minutes must be at least 1.';
  }
  if (!settings.firstCallOffer) {
    return 'Enter a first-call offer.';
  }
  if (!/^\d{1,2}:[0-5]\d$/.test(settings.lowBalanceWarning)) {
    return 'The low-balance alert time must use mm:ss format.';
  }
  return null;
}

function settingsAreEqual(left: PlatformSettingsValues, right: PlatformSettingsValues) {
  return (Object.keys(left) as (keyof PlatformSettingsValues)[])
    .every((key) => left[key] === right[key]);
}

export default function PlatformSettings({
  onBack,
  onLogout,
  liveCount,
}: {
  onBack: () => void;
  onLogout: () => void;
  liveCount: number;
}) {
  const [savedSettings, setSavedSettings] = useState<PlatformSettingsValues | null>(null);
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [notice, setNotice] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/admin/settings', {
          headers: getAdminAuthHeaders(),
          credentials: 'include',
        });
        const raw = await parseBackendResponse<Record<string, unknown>>(response);
        if (cancelled) return;
        const seconds = requireNumber(raw.lowBalanceWarningSeconds, 'lowBalanceWarningSeconds');
        const settings: PlatformSettingsValues = {
          baseRatePerMin: requireNumber(raw.baseRatePerMin, 'baseRatePerMin'),
          gstPercent: requireNumber(raw.gstPercent, 'gstPercent'),
          astrologerSharePercent: 100 - requireNumber(raw.platformSplitPercent, 'platformSplitPercent'),
          gstInclusive: requireBoolean(raw.rateIsGstInclusive, 'rateIsGstInclusive'),
          newUserOfferPrice: requireNumber(raw.newUserOfferPrice, 'newUserOfferPrice'),
          newUserOfferMinutes: requireNumber(raw.newUserOfferMinutes, 'newUserOfferMinutes'),
          firstCallOffer: `₹${requireNumber(raw.firstCallGuarantee, 'firstCallGuarantee')} for ${requireNumber(raw.firstCallGuaranteeMinutes, 'firstCallGuaranteeMinutes')} min+`,
          lowBalanceWarning: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`,
        };
        setSavedSettings(settings);
        setDraft(settings);
      } catch (err) {
        if (!cancelled) {
          setNotice(err instanceof Error ? err.message : 'Unable to load platform settings.');
        }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const updateDraft = <Key extends keyof SettingsDraft>(key: Key, value: SettingsDraft[Key]) => {
    setNotice('');
    setDraft((current) => current ? ({ ...current, [key]: value }) : current);
  };

  const normalizedDraft = draft ? settingsFromDraft(draft) : null;
  const validationError = isEditing && draft ? validateSettingsDraft(draft) : null;
  const hasValidChanges = isEditing
    && savedSettings !== null
    && normalizedDraft !== null
    && !settingsAreEqual(normalizedDraft, savedSettings)
    && validationError === null;

  const toggleEditing = () => {
    setNotice('');
    if (!savedSettings) return;
    if (isEditing) {
      setDraft(savedSettings);
      setIsEditing(false);
      return;
    }
    setDraft(savedSettings);
    setIsEditing(true);
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isEditing || !draft) return;
    const validationMessage = validateSettingsDraft(draft);
    if (validationMessage) {
      setNotice(validationMessage);
      return;
    }

    const nextSettings = settingsFromDraft(draft);
    try {
      const [minutes, seconds] = nextSettings.lowBalanceWarning.split(':').map(Number);
      const firstCallAmountMatch = nextSettings.firstCallOffer.match(/[\d.]+/);
      if (!firstCallAmountMatch) {
        throw new Error('First-call offer amount is missing.');
      }
      const firstCallAmount = Number(firstCallAmountMatch[0]);
      const headers = getAdminAuthHeaders();
      headers.set('Content-Type', 'application/json');
      await parseBackendResponse(await fetch('/api/admin/settings', {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          baseRatePerMin: nextSettings.baseRatePerMin,
          gstPercent: nextSettings.gstPercent,
          platformSplitPercent: 100 - nextSettings.astrologerSharePercent,
          rateIsGstInclusive: nextSettings.gstInclusive,
          newUserOfferPrice: nextSettings.newUserOfferPrice,
          newUserOfferMinutes: nextSettings.newUserOfferMinutes,
          firstCallGuarantee: firstCallAmount,
          firstCallGuaranteeMinutes: nextSettings.newUserOfferMinutes,
          lowBalanceWarningSeconds: minutes * 60 + seconds,
        }),
      }));
      setSavedSettings(nextSettings);
      setDraft(nextSettings);
      setIsEditing(false);
      setNotice('Settings saved to the backend.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  if (!savedSettings || !draft) {
    return (
      <section className="platform-settings-screen">
        <p role="status">{notice || 'Loading platform settings...'}</p>
      </section>
    );
  }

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
            <span>{liveCount} live calls</span>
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
                  required
                  disabled={!isEditing}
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
                  required
                  disabled={!isEditing}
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
                required
                disabled={!isEditing}
                value={draft.astrologerSharePercent}
                onChange={(event) => updateDraft('astrologerSharePercent', event.target.value)}
              />
            </label>
            <div className="settings-split-labels">
              <span>Astrologer: {draft.astrologerSharePercent}%</span>
              <span>Platform: {100 - Number(draft.astrologerSharePercent || 0)}%</span>
            </div>
            <label className={`settings-toggle-row${isEditing ? '' : ' settings-toggle-row--disabled'}`}>
              <span>
                <strong>Rate is GST-inclusive</strong>
                <small>Off · GST added on top at checkout</small>
              </span>
              <input
                aria-label="Rate is GST-inclusive"
                checked={Boolean(draft.gstInclusive)}
                onChange={(event) => updateDraft('gstInclusive', event.target.checked)}
                type="checkbox"
                disabled={!isEditing}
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
                  required
                  disabled={!isEditing}
                  value={draft.newUserOfferPrice}
                  onChange={(event) => updateDraft('newUserOfferPrice', event.target.value)}
                />
                <span>for</span>
                <input
                  aria-label="New user offer minutes"
                  min="1"
                  step="1"
                  type="number"
                  required
                  disabled={!isEditing}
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
                required
                disabled={!isEditing}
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
                required
                disabled={!isEditing}
                value={draft.lowBalanceWarning}
                onChange={(event) => updateDraft('lowBalanceWarning', event.target.value)}
              />
            </label>
          </section>
        </div>

        <footer className="settings-footer">
          {validationError
            ? <p className="settings-notice" role="alert">{validationError}</p>
            : notice && <p className="settings-notice" role="status">{notice}</p>}
          <div className="settings-footer-actions">
            <button className="settings-edit-button" type="button" onClick={toggleEditing}>
              {isEditing ? 'Cancel' : 'Edit'}
            </button>
            <button className="settings-save-button" type="submit" disabled={!hasValidChanges}>
              <Save size={15} aria-hidden="true" />
              Save changes
            </button>
          </div>
        </footer>
      </form>
    </section>
  );
}
