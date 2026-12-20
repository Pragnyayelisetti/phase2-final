import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { platformApi, submissionApi } from '../services/api';
import StatCard from '../components/StatCard';
import SubmissionsTable from '../components/SubmissionsTable';
import CodeViewerModal from '../components/CodeViewerModal';
import TopicMasterySection from '../components/TopicMasterySection';
import {
  Code,
  CheckCircle,
  RefreshCw,
  Link as LinkIcon,
  Tag,
  AlertCircle,
  Database,
  Flame,
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  // Platform State
  const [activePlatformTab, setActivePlatformTab] = useState('codeforces');
  const [cfHandleInput, setCfHandleInput] = useState('');
  const [cfApiKeyInput, setCfApiKeyInput] = useState('');
  const [cfApiSecretInput, setCfApiSecretInput] = useState('');

  const [lcHandleInput, setLcHandleInput] = useState('');
  const [ccHandleInput, setCcHandleInput] = useState('');
  const [acHandleInput, setAcHandleInput] = useState('');

  const [platformStatuses, setPlatformStatuses] = useState([]);
  const [statsData, setStatsData] = useState(null);

  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Submissions data
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [error, setError] = useState('');
  const [selectedSub, setSelectedSub] = useState(null);

  // Fetch statuses, stats & submissions
  const loadDashboardData = async () => {
    setLoadingSubs(true);
    setError('');
    try {
      // 1. Fetch all platform statuses
      try {
        const statuses = await platformApi.getAllStatuses();
        setPlatformStatuses(statuses);

        const cf = statuses.find((s) => s.platform === 'codeforces');
        if (cf) setCfHandleInput(cf.handle);

        const lc = statuses.find((s) => s.platform === 'leetcode');
        if (lc) setLcHandleInput(lc.handle);

        const cc = statuses.find((s) => s.platform === 'codechef');
        if (cc) setCcHandleInput(cc.handle);

        const ac = statuses.find((s) => s.platform === 'atcoder');
        if (ac) setAcHandleInput(ac.handle);
      } catch (err) {
        setPlatformStatuses([]);
      }

      // 2. Fetch platform stats
      try {
        const st = await platformApi.getStats();
        setStatsData(st);
      } catch (err) {
        setStatsData(null);
      }

      // 3. Fetch User Submissions
      const subsData = await submissionApi.getSubmissions();
      setSubmissions(subsData);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(t('dashboard.loadError'));
    } finally {
      setLoadingSubs(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Handle Connect Profile per platform
  const handleConnectPlatform = async (e, platform) => {
    e.preventDefault();
    setConnecting(true);
    setSyncMessage('');
    setError('');

    try {
      if (platform === 'codeforces') {
        if (!cfHandleInput.trim()) return;
        const res = await platformApi.connectCodeforces(
          cfHandleInput.trim(),
          cfApiKeyInput.trim() || null,
          cfApiSecretInput.trim() || null
        );
        setSyncMessage(t('dashboard.connectedSuccess', { platform: 'Codeforces', handle: res.handle }));
      } else if (platform === 'leetcode') {
        if (!lcHandleInput.trim()) return;
        const res = await platformApi.connectLeetCode(lcHandleInput.trim());
        setSyncMessage(t('dashboard.connectedSuccess', { platform: 'LeetCode', handle: res.handle }));
      } else if (platform === 'codechef') {
        if (!ccHandleInput.trim()) return;
        const res = await platformApi.connectCodeChef(ccHandleInput.trim());
        setSyncMessage(t('dashboard.connectedSuccess', { platform: 'CodeChef', handle: res.handle }));
      } else if (platform === 'atcoder') {
        if (!acHandleInput.trim()) return;
        const res = await platformApi.connectAtCoder(acHandleInput.trim());
        setSyncMessage(t('dashboard.connectedSuccess', { platform: 'AtCoder', handle: res.handle }));
      }
      await loadDashboardData();
    } catch (err) {
      let msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        msg = msg.map((m) => m.msg || m.message || JSON.stringify(m)).join(', ');
      } else if (typeof msg === 'object' && msg !== null) {
        msg = msg.message || JSON.stringify(msg);
      }
      if (!msg) {
        msg = err.message || t('dashboard.connectFailed', { platform });
      }
      setError(msg);
    } finally {
      setConnecting(false);
    }
  };

  // Handle Sync Submissions per platform
  const handleSyncPlatform = async (platform) => {
    setSyncing(true);
    setSyncMessage('');
    setError('');

    try {
      let syncRes;
      if (platform === 'codeforces') {
        syncRes = await platformApi.syncCodeforces();
      } else if (platform === 'leetcode') {
        syncRes = await platformApi.syncLeetCode();
      } else if (platform === 'codechef') {
        syncRes = await platformApi.syncCodeChef();
      } else if (platform === 'atcoder') {
        syncRes = await platformApi.syncAtCoder();
      }
      setSyncMessage(syncRes.message);
      await loadDashboardData();
    } catch (err) {
      let msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        msg = msg.map((m) => m.msg || m.message || JSON.stringify(m)).join(', ');
      } else if (typeof msg === 'object' && msg !== null) {
        msg = msg.message || JSON.stringify(msg);
      }
      if (!msg) {
        msg = err.message || t('dashboard.syncFailed', { platform });
      }
      setError(msg);
    } finally {
      setSyncing(false);
    }
  };

  const getStatusForPlatform = (plat) =>
    platformStatuses.find((s) => s.platform === plat);

  const cfStatus = getStatusForPlatform('codeforces');
  const lcStatus = getStatusForPlatform('leetcode');
  const ccStatus = getStatusForPlatform('codechef');
  const acStatus = getStatusForPlatform('atcoder');
  const ghStatus = getStatusForPlatform('github');

  const handleSyncGitHubFromDashboard = async () => {
    setSyncing(true);
    setSyncMessage('');
    setError('');
    try {
      const res = await platformApi.syncGitHub(false);
      setSyncMessage(res.message || t('dashboard.ghSyncedMsg'));
      await loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.detail || err.message || t('dashboard.ghSyncFailed'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Welcome Banner */}
      <div className="glass-panel" style={styles.welcomeBanner}>
        <div>
          <h1 style={styles.welcomeTitle}>
            {t('dashboard.welcome')}, <span style={styles.highlightName}>{user?.username}</span>
          </h1>
          <p style={styles.welcomeSubtitle}>
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div style={styles.userBadge}>
          <span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>{t('dashboard.authenticatedUserId')}</span>
          <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#a5b4fc', fontFamily: 'var(--font-code)' }}>
            {user?.id}
          </span>
        </div>
      </div>

      {/* Multi-Platform Connection Card */}
      <div className="glass-panel" style={styles.cfCard}>
        {/* Tab Header */}
        <div style={styles.platformTabHeader}>
          <button
            onClick={() => setActivePlatformTab('codeforces')}
            style={{
              ...styles.platformTabBtn,
              ...(activePlatformTab === 'codeforces' ? styles.platformTabBtnActive : {}),
            }}
          >
            <Flame size={16} color="#f59e0b" /> Codeforces
            {cfStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('leetcode')}
            style={{
              ...styles.platformTabBtn,
              ...(activePlatformTab === 'leetcode' ? styles.platformTabBtnActive : {}),
            }}
          >
            <Code size={16} color="#fbbf24" /> LeetCode
            {lcStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('codechef')}
            style={{
              ...styles.platformTabBtn,
              ...(activePlatformTab === 'codechef' ? styles.platformTabBtnActive : {}),
            }}
          >
            <Database size={16} color="#34d399" /> CodeChef
            {ccStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('atcoder')}
            style={{
              ...styles.platformTabBtn,
              ...(activePlatformTab === 'atcoder' ? styles.platformTabBtnActive : {}),
            }}
          >
            <Code size={16} color="#38bdf8" /> AtCoder
            {acStatus && <span style={styles.activeDot} />}
          </button>
        </div>

        {/* Codeforces Form */}
        {activePlatformTab === 'codeforces' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={styles.cfHeader}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('dashboard.cfConnection')}
                </h2>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  {cfStatus
                    ? t('dashboard.connectedCf', {
                        handle: cfStatus.handle,
                        count: cfStatus.total_submissions_synced,
                        mode: cfStatus.has_api_credentials ? t('dashboard.fullAuthActive') : t('dashboard.metadataOnlyLabel'),
                      })
                    : t('dashboard.cfPrompt')}
                </p>
              </div>

              {cfStatus && (
                <button
                  onClick={() => handleSyncPlatform('codeforces')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('dashboard.syncing') : t('dashboard.syncPlatform', { platform: 'Codeforces' })}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnectPlatform(e, 'codeforces')} style={styles.cfForm}>
              <input
                type="text"
                aria-label={t('profiles.cfHandleLabel')}
                placeholder={t('dashboard.cfHandlePh')}
                value={cfHandleInput}
                onChange={(e) => setCfHandleInput(e.target.value)}
                className="input-field"
                style={{ flex: 1, minWidth: '220px' }}
              />

              <input
                type="text"
                aria-label={t('dashboard.apiKeyOptional')}
                placeholder={t('dashboard.apiKeyOptional')}
                value={cfApiKeyInput}
                onChange={(e) => setCfApiKeyInput(e.target.value)}
                className="input-field"
                style={{ flex: 1, minWidth: '180px' }}
              />

              <input
                type="password"
                aria-label={t('dashboard.apiSecretOptional')}
                placeholder={t('dashboard.apiSecretOptional')}
                value={cfApiSecretInput}
                onChange={(e) => setCfApiSecretInput(e.target.value)}
                className="input-field"
                style={{ flex: 1, minWidth: '180px' }}
              />

              <button type="submit" className="btn-secondary" disabled={connecting}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('dashboard.validating') : cfStatus ? t('dashboard.updateProfile') : t('dashboard.connectProfile')}</span>
              </button>
            </form>
          </div>
        )}

        {/* LeetCode Form */}
        {activePlatformTab === 'leetcode' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={styles.cfHeader}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('dashboard.lcConnection')}
                </h2>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  {lcStatus
                    ? t('dashboard.connectedUser', { handle: lcStatus.handle, count: lcStatus.total_submissions_synced })
                    : t('dashboard.lcPrompt')}
                </p>
              </div>

              {lcStatus && (
                <button
                  onClick={() => handleSyncPlatform('leetcode')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('dashboard.syncing') : t('dashboard.syncPlatform', { platform: 'LeetCode' })}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnectPlatform(e, 'leetcode')} style={styles.cfForm}>
              <input
                type="text"
                aria-label={t('profiles.lcUserLabel')}
                placeholder={t('dashboard.usernamePlaceholder', { platform: 'LeetCode' })}
                value={lcHandleInput}
                onChange={(e) => setLcHandleInput(e.target.value)}
                className="input-field"
                style={{ maxWidth: '360px' }}
              />

              <button type="submit" className="btn-secondary" disabled={connecting}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('dashboard.validating') : lcStatus ? t('dashboard.updateUsername') : t('dashboard.connectPlatform', { platform: 'LeetCode' })}</span>
              </button>
            </form>
          </div>
        )}

        {/* CodeChef Form */}
        {activePlatformTab === 'codechef' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={styles.cfHeader}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('dashboard.ccConnection')}
                </h2>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  {ccStatus
                    ? t('dashboard.connectedUser', { handle: ccStatus.handle, count: ccStatus.total_submissions_synced })
                    : t('dashboard.ccPrompt')}
                </p>
              </div>

              {ccStatus && (
                <button
                  onClick={() => handleSyncPlatform('codechef')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('dashboard.syncing') : t('dashboard.syncPlatform', { platform: 'CodeChef' })}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnectPlatform(e, 'codechef')} style={styles.cfForm}>
              <input
                type="text"
                aria-label={t('profiles.ccUserLabel')}
                placeholder={t('dashboard.usernamePlaceholder', { platform: 'CodeChef' })}
                value={ccHandleInput}
                onChange={(e) => setCcHandleInput(e.target.value)}
                className="input-field"
                style={{ maxWidth: '360px' }}
              />

              <button type="submit" className="btn-secondary" disabled={connecting}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('dashboard.validating') : ccStatus ? t('dashboard.updateUsername') : t('dashboard.connectPlatform', { platform: 'CodeChef' })}</span>
              </button>
            </form>
          </div>
        )}

        {/* AtCoder Form */}
        {activePlatformTab === 'atcoder' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={styles.cfHeader}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('dashboard.acConnection')}
                </h2>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  {acStatus
                    ? t('dashboard.connectedAc', { handle: acStatus.handle, count: acStatus.total_submissions_synced })
                    : t('dashboard.acPrompt')}
                </p>
              </div>

              {acStatus && (
                <button
                  onClick={() => handleSyncPlatform('atcoder')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('dashboard.syncing') : t('dashboard.syncPlatform', { platform: 'AtCoder' })}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnectPlatform(e, 'atcoder')} style={styles.cfForm}>
              <input
                type="text"
                aria-label={t('profiles.acHandleLabel')}
                placeholder={t('dashboard.acHandlePh')}
                value={acHandleInput}
                onChange={(e) => setAcHandleInput(e.target.value)}
                className="input-field"
                style={{ maxWidth: '360px' }}
              />

              <button type="submit" className="btn-secondary" disabled={connecting}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('dashboard.validating') : acStatus ? t('dashboard.updateHandle') : t('dashboard.connectPlatform', { platform: 'AtCoder' })}</span>
              </button>
            </form>
          </div>
        )}

        {syncMessage && (
          <div style={styles.successAlert}>
            <CheckCircle size={16} />
            <span>{syncMessage}</span>
          </div>
        )}

        {error && (
          <div style={styles.errorAlert}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Statistics Cards Grid */}
      <div style={styles.statsGrid}>
        <StatCard
          title="Codeforces"
          value={statsData ? statsData.codeforces_count : 0}
          subtitle={t('dashboard.submissionsSynced')}
          icon={Flame}
          color="#f59e0b"
        />

        <StatCard
          title="LeetCode"
          value={statsData ? statsData.leetcode_count : 0}
          subtitle={t('dashboard.submissionsSynced')}
          icon={Code}
          color="#fbbf24"
        />

        <StatCard
          title="CodeChef"
          value={statsData ? statsData.codechef_count : 0}
          subtitle={t('dashboard.submissionsSynced')}
          icon={Database}
          color="#34d399"
        />

        <StatCard
          title="AtCoder"
          value={statsData ? (statsData.atcoder_count ?? 0) : 0}
          subtitle={t('dashboard.submissionsSynced')}
          icon={Code}
          color="#38bdf8"
        />

        <StatCard
          title={t('dashboard.sourceCodeRatio')}
          value={statsData ? `${statsData.with_source_code_count} / ${statsData.total_submissions}` : '0 / 0'}
          subtitle={`${statsData ? statsData.metadata_only_count : 0} ${t('dashboard.metadataOnly')}`}
          icon={CheckCircle}
          color="#10b981"
        />
      </div>

      {/* Precomputed Algorithm Counts (Updated on GitHub Sync, never on question open) */}
      {(statsData?.precomputed_algorithm_counts?.length > 0 || ghStatus) && (
        <div className="glass-panel" style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#f3f4f6' }}>
                {t('dashboard.precomputedTitle')}
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                {t('dashboard.precomputedSubtitle', { count: statsData?.github_solutions_count ?? 0 })}
                {statsData?.github_sync_status?.last_synced_at
                  ? ` · ${t('dashboard.lastSynced')} ${new Date(statsData.github_sync_status.last_synced_at).toLocaleString()}`
                  : ''}
              </p>
            </div>
            {ghStatus && (
              <button onClick={handleSyncGitHubFromDashboard} disabled={syncing} className="btn-secondary" style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}>
                <RefreshCw size={14} className={syncing ? 'spin' : ''} aria-hidden="true" />
                <span>{syncing ? t('dashboard.syncing') : t('dashboard.syncGitHub')}</span>
              </button>
            )}
          </div>

          {statsData?.precomputed_algorithm_counts?.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.7rem' }}>
              {statsData.precomputed_algorithm_counts.map((algo) => (
                <div
                  key={algo.algorithm}
                  style={{
                    background: 'rgba(15, 23, 42, 0.7)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '8px',
                    padding: '0.7rem 0.9rem',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: '600' }}>{algo.algorithm}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#a5b4fc', marginTop: '0.1rem' }}>
                    {algo.unique_solutions_count}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#34d399', marginTop: '0.15rem' }}>
                    {algo.most_used_approach || t('dashboard.analysedFallback')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.83rem', color: '#9ca3af' }}>
              {t('dashboard.noPrecomputedHint')}
            </p>
          )}
        </div>
      )}

      {/* R2 Topic Mastery Chart & Summary */}
      <TopicMasterySection compact={true} />

      {/* Submissions Section */}
      <div>
        <div style={styles.sectionHeader}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#f3f4f6' }}>
            {t('dashboard.recordsTitle')}
          </h2>
          <span style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
            {t('dashboard.showingRecords', { count: submissions.length })}
          </span>
        </div>

        <SubmissionsTable
          submissions={submissions}
          onSelectSubmission={(sub) => setSelectedSub(sub)}
          loading={loadingSubs}
          error={error}
        />
      </div>

      {/* Code Viewer Modal */}
      <CodeViewerModal
        submission={selectedSub}
        onClose={() => setSelectedSub(null)}
      />
    </div>
  );
};

const styles = {
  container: {
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  welcomeBanner: {
    padding: '1.5rem 2rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  welcomeTitle: {
    fontSize: '1.6rem',
    fontWeight: '800',
    color: '#f9fafb',
  },
  highlightName: {
    color: '#818cf8',
  },
  welcomeSubtitle: {
    color: '#9ca3af',
    fontSize: '0.9rem',
    marginTop: '0.2rem',
  },
  userBadge: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    background: 'rgba(15, 23, 42, 0.6)',
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.08)',
  },
  cfCard: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.2rem',
  },
  platformTabHeader: {
    display: 'flex',
    gap: '0.75rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '0.75rem',
  },
  platformTabBtn: {
    padding: '0.45rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid transparent',
    background: 'rgba(255, 255, 255, 0.03)',
    color: '#9ca3af',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    position: 'relative',
    transition: 'all 0.2s',
  },
  platformTabBtnActive: {
    background: 'rgba(99, 102, 241, 0.15)',
    color: '#a5b4fc',
    border: '1px solid rgba(99, 102, 241, 0.3)',
  },
  activeDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: '#10b981',
    marginLeft: '0.2rem',
  },
  cfHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  cfBadgeIcon: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    background: 'rgba(245, 158, 11, 0.15)',
    border: '1px solid rgba(245, 158, 11, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cfForm: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  successAlert: {
    background: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: '#34d399',
    padding: '0.65rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  errorAlert: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#f87171',
    padding: '0.65rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.25rem',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.85rem',
  },
};

export default DashboardPage;
