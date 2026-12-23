import { useState } from 'react';
import { DetailModal } from './DetailModal';

type AdminProfileControlProps = {
  onLogout: () => void;
};

export function AdminProfileControl({ onLogout }: AdminProfileControlProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="header-profile-chip"
        aria-label="Open admin profile Kamal Patel"
        onClick={() => setIsOpen(true)}
      >
        <span className="avatar-btn">KP</span>
        <span className="header-profile-name">Kamal Patel</span>
      </button>

      {isOpen && (
        <DetailModal title="Admin Profile" onClose={() => setIsOpen(false)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span className="avatar-btn" style={{ width: 44, height: 44, fontSize: 15 }}>
              KP
            </span>
            <div>
              <div className="row-name" style={{ fontWeight: 700 }}>
                Kamal Patel
              </div>
              <div className="subview-subtitle">AstroConnect Super Admin · Shift Active</div>
            </div>
          </div>
          <div className="list-rows">
            <div className="list-row">
              <span className="subview-subtitle">Role clearance</span>
              <span className="admin-badge">ADMIN</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Application mode</span>
              <span className="metric-sub">Admin Console</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Monitored channels</span>
              <span className="metric-sub">Audio, Chat, Video</span>
            </div>
          </div>
          <button type="button" className="primary-action-btn" onClick={onLogout}>
            Log out
          </button>
        </DetailModal>
      )}
    </>
  );
}