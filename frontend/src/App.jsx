import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, Terminal } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { platformApi } from './services/api';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import MyProfilesPage from './pages/MyProfilesPage';
import SubmissionsPage from './pages/SubmissionsPage';
import SearchPage from './pages/SearchPage';
import ChatPage from './pages/ChatPage';
import PracticePlanPage from './pages/PracticePlanPage';
import CodingReportPage from './pages/CodingReportPage';
import TopicMasterySection from './components/TopicMasterySection';
import SyncHistoryPage from './pages/SyncHistoryPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import PublicProfilesPage from './pages/PublicProfilesPage';
import OnboardingPage from './pages/OnboardingPage';
import Sidebar from './components/Sidebar';
import GuidedTour, { hasCompletedTour } from './components/GuidedTour';
import { SUPPORTED_LANGUAGES } from './i18n';

const VALID_TABS = new Set([
  'dashboard',
  'profiles',
  'submissions',
  'practice-plan',
  'topic-mastery',
  'coding-report',
  'sync-history',
  'search',
  'chat',
  'account',
  'public-search',
]);

const ONBOARDING_SEEN_KEY = 'coderecall_onboarding_seen';

const getInitialTab = () => {
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param && VALID_TABS.has(param)) return param;
  } catch {
    // ignore
  }
  return 'dashboard';
};

const MainApp = () => {
  const { user, loading } = useAuth();
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checkedUserId, setCheckedUserId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const checkingProfiles = Boolean(user && checkedUserId !== user.id);

  useEffect(() => {
    let isMounted = true;
    const checkUserOnboarding = async () => {
      if (!user) {
        setShowOnboarding(false);
        setCheckedUserId(null);
        setTourOpen(false);
        return;
      }
      try {
        const statuses = await platformApi.getAllStatuses();
        let onboardingSeen = false;
        try {
          onboardingSeen = localStorage.getItem(ONBOARDING_SEEN_KEY) === 'true';
        } catch {
          onboardingSeen = false;
        }
        if (isMounted && (!statuses || statuses.length === 0) && !onboardingSeen) {
          setShowOnboarding(true);
        } else if (isMounted) {
          setShowOnboarding(false);
          if (!hasCompletedTour()) {
            setTourOpen(true);
          }
        }
      } catch (err) {
        console.error('Failed to check user profiles for onboarding:', err);
        if (isMounted) setShowOnboarding(false);
      } finally {
        if (isMounted) setCheckedUserId(user.id);
      }
    };

    checkUserOnboarding();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleReplayTour = useCallback(() => {
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
    setTourOpen(true);
  }, []);

  if (loading || checkingProfiles) {
    return (
      <div style={styles.fullLoader} role="status" aria-live="polite">
        <div style={styles.spinner} aria-hidden="true" />
        <p style={{ color: '#cbd5e1', marginTop: '1rem' }}>{t('app.loadingSession')}</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (showOnboarding) {
    return (
      <OnboardingPage
        onComplete={() => {
          try {
            localStorage.setItem(ONBOARDING_SEEN_KEY, 'true');
          } catch {
            // ignore storage errors
          }
          setShowOnboarding(false);
          if (!hasCompletedTour()) {
            setTourOpen(true);
          }
        }}
      />
    );
  }

  return (
    <div className="app-layout">
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>

      {/* Mobile Top Bar */}
      <header className="mobile-topbar">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-controls="app-sidebar"
          aria-label={t('app.openMenu')}
          style={styles.menuBtn}
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
          <Terminal size={18} color="#818cf8" aria-hidden="true" />
          <span style={{ fontWeight: '700', color: '#f9fafb', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
            {t('app.brandTitle')}
          </span>
        </div>

        <select
          value={i18n.resolvedLanguage || i18n.language || 'en'}
          onChange={(e) => i18n.changeLanguage(e.target.value)}
          aria-label={t('app.uiLanguage')}
          style={styles.mobileLangSelect}
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.short}
            </option>
          ))}
        </select>
      </header>

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        {activeTab === 'dashboard' && <DashboardPage />}
        {activeTab === 'profiles' && <MyProfilesPage />}
        {activeTab === 'submissions' && <SubmissionsPage />}
        {activeTab === 'practice-plan' && <PracticePlanPage onNavigate={setActiveTab} />}
        {activeTab === 'topic-mastery' && (
          <div style={{ padding: '1.75rem', maxWidth: '1400px', margin: '0 auto' }}>
            <TopicMasterySection compact={false} />
          </div>
        )}
        {activeTab === 'coding-report' && <CodingReportPage onNavigate={setActiveTab} />}
        {activeTab === 'sync-history' && <SyncHistoryPage />}
        {activeTab === 'search' && <SearchPage />}
        {activeTab === 'chat' && <ChatPage />}
        {activeTab === 'account' && <AccountSettingsPage onReplayTour={handleReplayTour} />}
        {activeTab === 'public-search' && <PublicProfilesPage />}
      </main>

      <GuidedTour
        isOpen={tourOpen}
        onClose={() => setTourOpen(false)}
        onNavigate={setActiveTab}
      />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

const styles = {
  fullLoader: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0b0f19',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(99, 102, 241, 0.25)',
    borderTopColor: '#818cf8',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  menuBtn: {
    minWidth: '42px',
    minHeight: '42px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    background: 'rgba(255, 255, 255, 0.06)',
    color: '#f9fafb',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  mobileLangSelect: {
    minHeight: '38px',
    backgroundColor: '#1e293b',
    color: '#f9fafb',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '6px',
    padding: '0.2rem 0.45rem',
    fontSize: '0.78rem',
    fontWeight: '600',
  },
};

export default App;
