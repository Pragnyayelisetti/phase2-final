import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  UserCheck,
  Database,
  MessageSquareCode,
  LogOut,
  Terminal,
  Search,
  Users,
  CalendarCheck,
  BarChart3,
  Brain,
  History,
  Settings,
  Globe,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../i18n';

const Sidebar = ({ activeTab, setActiveTab, isOpen = false, onClose }) => {
  const { logout, user } = useAuth();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const personalItems = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, tour: 'nav-dashboard' },
    { id: 'profiles', label: t('nav.profiles'), icon: UserCheck, tour: 'nav-profiles' },
    { id: 'submissions', label: t('nav.submissions'), icon: Database, tour: 'nav-submissions' },
    { id: 'practice-plan', label: t('nav.practicePlan'), icon: CalendarCheck, tour: 'nav-practice-plan', badge: '14d', badgeBg: 'linear-gradient(135deg, #059669, #047857)' },
    { id: 'topic-mastery', label: t('nav.topicMastery'), icon: Brain, tour: 'nav-topic-mastery', badge: 'R2', badgeBg: 'linear-gradient(135deg, #6d28d9, #4f46e5)' },
    { id: 'coding-report', label: t('nav.codingReport'), icon: BarChart3, badge: 'PDF', badgeBg: 'linear-gradient(135deg, #2563eb, #4f46e5)' },
    { id: 'sync-history', label: t('nav.syncHistory'), icon: History, badge: 'R3', badgeBg: 'linear-gradient(135deg, #0284c7, #0369a1)' },
    { id: 'search', label: t('nav.search'), icon: Search, badge: 'Vector', badgeBg: 'linear-gradient(135deg, #4f46e5, #0e7490)' },
    { id: 'chat', label: t('nav.chat'), icon: MessageSquareCode, tour: 'nav-chat', badge: 'RAG', badgeBg: 'linear-gradient(135deg, #be185d, #6d28d9)' },
    { id: 'account', label: t('nav.account'), icon: Settings, badge: 'R4', badgeBg: 'linear-gradient(135deg, #dc2626, #991b1b)' },
  ];

  const externalItems = [
    { id: 'public-search', label: t('nav.publicSearch'), icon: Users, badge: t('nav.badgePublic'), badgeBg: 'linear-gradient(135deg, #059669, #0e7490)' },
  ];

  const handleSelectTab = (id) => {
    setActiveTab(id);
    if (onClose) onClose();
  };

  const handleLanguageChange = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        id="app-sidebar"
        className={`app-sidebar ${isOpen ? 'is-open' : ''}`}
        aria-label={t('nav.personalSection')}
      >
        {/* Brand Header */}
        <div style={styles.brand}>
          <div style={styles.logoBadge} aria-hidden="true">
            <Terminal size={22} color="#818cf8" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={styles.brandTitle}>{t('app.brandTitle')}</div>
            <div style={styles.brandSubtitle}>{t('app.brandSubtitle')}</div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label={t('app.closeMenu')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* UI Language Selector */}
        <div style={styles.langBox}>
          <label htmlFor="sidebar-ui-language" style={styles.langLabel}>
            <Globe size={13} color="#38bdf8" aria-hidden="true" />
            <span>{t('app.uiLanguage')}</span>
          </label>
          <select
            id="sidebar-ui-language"
            value={i18n.resolvedLanguage || i18n.language || 'en'}
            onChange={handleLanguageChange}
            style={styles.langSelect}
            aria-label={t('app.uiLanguage')}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation Sections */}
        <nav style={styles.nav} aria-label={t('nav.mainNavigation')}>
          <div style={styles.sectionHeader}>{t('nav.personalSection')}</div>
          {personalItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={item.tour || undefined}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelectTab(item.id)}
                style={{
                  ...styles.navItem,
                  ...(isActive ? styles.navItemActive : {}),
                }}
              >
                <Icon size={17} color={isActive ? '#a5b4fc' : '#cbd5e1'} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span style={{ minWidth: 0 }}>{item.label}</span>
                {item.badge && (
                  <span style={{ ...styles.betaTag, background: item.badgeBg }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div style={{ ...styles.sectionHeader, marginTop: '1rem' }}>{t('nav.externalSection')}</div>
          {externalItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelectTab(item.id)}
                style={{
                  ...styles.navItem,
                  ...(isActive ? styles.navItemActive : {}),
                }}
              >
                <Icon size={17} color={isActive ? '#a5b4fc' : '#cbd5e1'} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span style={{ minWidth: 0 }}>{item.label}</span>
                {item.badge && (
                  <span style={{ ...styles.betaTag, background: item.badgeBg }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Footer & Logout */}
        <div style={styles.footer}>
          <div style={styles.userInfo}>
            <div style={styles.avatar} aria-hidden="true">
              {user?.username?.substring(0, 2).toUpperCase() || 'CP'}
            </div>
            <div style={{ overflow: 'hidden', minWidth: 0 }}>
              <div style={styles.userName}>{user?.username || t('nav.defaultUser')}</div>
              <div style={styles.userEmail}>{user?.email}</div>
            </div>
          </div>
          <button type="button" onClick={logout} style={styles.logoutBtn}>
            <LogOut size={16} aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
};

const styles = {
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.7rem',
    paddingBottom: '1rem',
    marginBottom: '0.85rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
  },
  logoBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    background: 'rgba(99, 102, 241, 0.18)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid rgba(129, 140, 248, 0.4)',
    flexShrink: 0,
  },
  brandTitle: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#f9fafb',
    lineHeight: 1.2,
  },
  brandSubtitle: {
    fontSize: '0.72rem',
    color: '#cbd5e1',
  },
  langBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
    marginBottom: '0.85rem',
    padding: '0.55rem 0.6rem',
    borderRadius: '8px',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
  },
  langLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.7rem',
    fontWeight: '600',
    color: '#cbd5e1',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  langSelect: {
    width: '100%',
    minHeight: '36px',
    backgroundColor: '#1e293b',
    color: '#f9fafb',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '6px',
    padding: '0.35rem 0.5rem',
    fontSize: '0.82rem',
    cursor: 'pointer',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
    flex: 1,
  },
  sectionHeader: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: '0.06em',
    padding: '0.3rem 0.45rem',
    marginBottom: '0.15rem',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.6rem 0.75rem',
    minHeight: '40px',
    borderRadius: '8px',
    backgroundColor: 'transparent',
    color: '#cbd5e1',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.86rem',
    fontWeight: '500',
    textAlign: 'left',
    width: '100%',
    transition: 'background-color 0.15s ease',
  },
  navItemActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.22)',
    color: '#ffffff',
    borderLeft: '3px solid #818cf8',
    fontWeight: '600',
  },
  betaTag: {
    marginLeft: 'auto',
    fontSize: '0.64rem',
    fontWeight: '700',
    padding: '0.12rem 0.4rem',
    borderRadius: '4px',
    color: '#ffffff',
    flexShrink: 0,
  },
  footer: {
    paddingTop: '0.9rem',
    marginTop: '0.75rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  avatar: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #4f46e5, #0284c7)',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '0.82rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userName: {
    fontSize: '0.84rem',
    fontWeight: '600',
    color: '#f9fafb',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    overflow: 'hidden',
  },
  userEmail: {
    fontSize: '0.72rem',
    color: '#cbd5e1',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    overflow: 'hidden',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    minHeight: '40px',
    padding: '0.5rem',
    borderRadius: '6px',
    background: 'rgba(239, 68, 68, 0.16)',
    color: '#fecaca',
    border: '1px solid rgba(248, 113, 113, 0.35)',
    fontSize: '0.82rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
};

export default Sidebar;
