import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Settings,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  Lock,
  User as UserIcon,
  Mail,
  Calendar,
  KeyRound,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { accountApi } from '../services/api';

const AccountSettingsPage = ({ onReplayTour }) => {
  const { user, clearClientSession } = useAuth();
  const { t } = useTranslation();

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [ackChecked, setAckChecked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setError('');

    if (!ackChecked) {
      setError(t('account.errAck'));
      return;
    }
    if (confirmation.trim() !== 'DELETE') {
      setError(t('account.errConfirm'));
      return;
    }
    if (!password) {
      setError(t('account.errPassword'));
      return;
    }

    setDeleting(true);
    try {
      await accountApi.deleteAccount(password, confirmation.trim());
      clearClientSession();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : err.message || t('common.error')
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Header Banner */}
      <div className="glass-panel" style={styles.headerBanner}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={styles.iconBox} aria-hidden="true">
            <Settings size={24} color="#818cf8" />
          </div>
          <div>
            <h1 style={styles.title}>{t('account.title')}</h1>
            <p style={styles.subtitle}>{t('account.subtitle')}</p>
          </div>
        </div>
        <div style={styles.securityBadge}>
          <ShieldCheck size={15} color="#34d399" aria-hidden="true" />
          <span>{t('account.protectedBadge')}</span>
        </div>
      </div>

      {/* Account Information Card */}
      <section className="glass-panel" style={styles.card} aria-labelledby="account-info-heading">
        <h2 id="account-info-heading" style={styles.sectionTitle}>{t('account.infoTitle')}</h2>
        <div style={styles.infoGrid}>
          <div style={styles.infoItem}>
            <UserIcon size={16} color="#cbd5e1" aria-hidden="true" />
            <div>
              <div style={styles.infoLabel}>{t('account.username')}</div>
              <div style={styles.infoValue}>{user?.username || '—'}</div>
            </div>
          </div>

          <div style={styles.infoItem}>
            <Mail size={16} color="#cbd5e1" aria-hidden="true" />
            <div>
              <div style={styles.infoLabel}>{t('account.email')}</div>
              <div style={styles.infoValue}>{user?.email || '—'}</div>
            </div>
          </div>

          <div style={styles.infoItem}>
            <KeyRound size={16} color="#cbd5e1" aria-hidden="true" />
            <div>
              <div style={styles.infoLabel}>{t('account.userId')}</div>
              <div style={{ ...styles.infoValue, fontFamily: 'var(--font-code)', fontSize: '0.82rem' }}>
                {user?.id || '—'}
              </div>
            </div>
          </div>

          <div style={styles.infoItem}>
            <Calendar size={16} color="#cbd5e1" aria-hidden="true" />
            <div>
              <div style={styles.infoLabel}>{t('account.createdAt')}</div>
              <div style={styles.infoValue}>
                {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString()
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        <div style={styles.securityNote}>
          <Lock size={15} color="#38bdf8" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{t('account.securityNote')}</span>
        </div>
      </section>

      {/* Guided Tour Replay Card */}
      <section className="glass-panel" style={styles.card} aria-labelledby="tour-replay-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
          <div style={{ maxWidth: '580px' }}>
            <h2 id="tour-replay-heading" style={styles.sectionTitle}>{t('account.tourTitle')}</h2>
            <p style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: '0.25rem' }}>
              {t('account.tourDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={onReplayTour}
            className="btn-secondary"
          >
            <Compass size={16} aria-hidden="true" />
            <span>{t('account.replayTour')}</span>
          </button>
        </div>
      </section>

      {/* Danger Zone: Delete Account */}
      <section className="glass-panel" style={styles.dangerCard} aria-labelledby="danger-zone-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <AlertTriangle size={20} color="#fca5a5" aria-hidden="true" />
          <h2 id="danger-zone-heading" style={{ ...styles.sectionTitle, color: '#fecaca' }}>
            {t('account.dangerTitle')}
          </h2>
        </div>

        <p style={styles.dangerDesc}>{t('account.dangerDesc')}</p>

        <form onSubmit={handleDeleteAccount} style={styles.form}>
          {error && (
            <div style={styles.errorAlert} role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div style={styles.field}>
            <label htmlFor="delete-account-password" style={styles.label}>
              {t('account.currentPassword')}
            </label>
            <input
              id="delete-account-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('account.passwordPlaceholder')}
              autoComplete="current-password"
              className="input-field"
              style={{ maxWidth: '380px' }}
              required
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="delete-account-confirm" style={styles.label}>
              {t('account.typeDelete')}
            </label>
            <input
              id="delete-account-confirm"
              type="text"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE"
              className="input-field"
              style={{ maxWidth: '380px' }}
              required
            />
          </div>

          <label htmlFor="delete-account-ack" style={styles.checkboxRow}>
            <input
              id="delete-account-ack"
              type="checkbox"
              checked={ackChecked}
              onChange={(e) => setAckChecked(e.target.checked)}
              style={{ marginTop: '3px', width: '18px', height: '18px', flexShrink: 0 }}
            />
            <span>{t('account.ackText')}</span>
          </label>

          <div>
            <button
              type="submit"
              disabled={deleting}
              style={{
                ...styles.deleteBtn,
                opacity: deleting ? 0.65 : 1,
                cursor: deleting ? 'not-allowed' : 'pointer',
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
              <span>{deleting ? t('account.deleting') : t('account.deleteBtn')}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

const styles = {
  container: {
    padding: '1.75rem',
    maxWidth: '960px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  headerBanner: {
    padding: '1.35rem 1.75rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  iconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    background: 'rgba(99, 102, 241, 0.16)',
    border: '1px solid rgba(129, 140, 248, 0.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  subtitle: {
    fontSize: '0.84rem',
    color: '#cbd5e1',
    marginTop: '0.2rem',
  },
  securityBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.78rem',
    fontWeight: '600',
    color: '#6ee7b7',
    background: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(52, 211, 153, 0.35)',
    padding: '0.35rem 0.7rem',
    borderRadius: '999px',
  },
  card: {
    padding: '1.4rem 1.6rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  sectionTitle: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '0.9rem',
  },
  infoItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.6rem',
    padding: '0.75rem',
    borderRadius: '8px',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
  },
  infoLabel: {
    fontSize: '0.72rem',
    color: '#cbd5e1',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  infoValue: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#f9fafb',
    marginTop: '0.15rem',
    wordBreak: 'break-all',
  },
  securityNote: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.55rem',
    padding: '0.75rem 0.9rem',
    borderRadius: '8px',
    background: 'rgba(56, 189, 248, 0.1)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#e2e8f0',
    fontSize: '0.82rem',
    lineHeight: 1.45,
  },
  dangerCard: {
    padding: '1.4rem 1.6rem',
    border: '1px solid rgba(248, 113, 113, 0.45)',
    background: 'rgba(127, 29, 29, 0.16)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
  },
  dangerDesc: {
    fontSize: '0.84rem',
    color: '#f1f5f9',
    lineHeight: 1.5,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    marginTop: '0.25rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  label: {
    fontSize: '0.82rem',
    fontWeight: '600',
    color: '#f1f5f9',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.55rem',
    fontSize: '0.82rem',
    color: '#e2e8f0',
    cursor: 'pointer',
    lineHeight: 1.45,
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.7rem 0.9rem',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid rgba(248, 113, 113, 0.5)',
    color: '#fecaca',
    fontSize: '0.82rem',
  },
  deleteBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 1.15rem',
    minHeight: '44px',
    borderRadius: '8px',
    border: '1px solid rgba(248, 113, 113, 0.65)',
    background: '#b91c1c',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '0.85rem',
  },
};

export default AccountSettingsPage;
