import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { platformApi } from '../services/api';
import {
  UserCheck,
  Flame,
  Code,
  Database,
  GitBranch,
  Trash2,
  ExternalLink,
  FileCode,
  Link as LinkIcon,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Key,
} from 'lucide-react';

const MyProfilesPage = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  const [activePlatformTab, setActivePlatformTab] = useState('codeforces');

  // Input states
  const [cfHandle, setCfHandle] = useState('');
  const [cfApiKey, setCfApiKey] = useState('');
  const [cfApiSecret, setCfApiSecret] = useState('');

  const [lcHandle, setLcHandle] = useState('');
  const [ccHandle, setCcHandle] = useState('');
  const [acHandle, setAcHandle] = useState('');

  const [ghRepoUrl, setGhRepoUrl] = useState('');
  const [ghAccessToken, setGhAccessToken] = useState('');
  const [disconnecting, setDisconnecting] = useState(false);
  const [ghSyncStatus, setGhSyncStatus] = useState(null);
  const [ghSyncing, setGhSyncing] = useState(false);

  // Status & UI state
  const [platformStatuses, setPlatformStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [error, setError] = useState('');

  const fetchStatuses = async () => {
    setLoading(true);
    setError('');
    try {
      const statuses = await platformApi.getAllStatuses();
      setPlatformStatuses(statuses);

      const cf = statuses.find((s) => s.platform === 'codeforces');
      if (cf) setCfHandle(cf.handle || '');

      const lc = statuses.find((s) => s.platform === 'leetcode');
      if (lc) setLcHandle(lc.handle || '');

      const cc = statuses.find((s) => s.platform === 'codechef');
      if (cc) setCcHandle(cc.handle || '');

      const ac = statuses.find((s) => s.platform === 'atcoder');
      if (ac) setAcHandle(ac.handle || '');

      const gh = statuses.find((s) => s.platform === 'github');
      if (gh) {
        setGhRepoUrl(gh.handle || '');
        try {
          const st = await platformApi.getGitHubSyncStatus();
          setGhSyncStatus(st);
          setGhSyncing(st?.state === 'syncing');
        } catch {
          setGhSyncStatus(null);
        }
      } else {
        setGhSyncStatus(null);
      }
    } catch (err) {
      console.error('Failed to load platform statuses:', err);
      setPlatformStatuses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatuses();
  }, []);

  // Poll live GitHub batch sync progress while background sync is running
  useEffect(() => {
    if (!ghSyncing) return undefined;
    const timer = setInterval(async () => {
      try {
        const st = await platformApi.getGitHubSyncStatus();
        setGhSyncStatus(st);
        if (st.state !== 'syncing') {
          setGhSyncing(false);
          if (st.state === 'completed') {
            setSyncMessage(st.message || t('profiles.ghSyncCompleted'));
          } else if (st.state === 'failed') {
            setError(st.message || t('profiles.ghSyncFailed'));
          }
          await fetchStatuses();
        }
      } catch {
        // Keep polling gracefully on transient error
      }
    }, 1200);
    return () => clearInterval(timer);
  }, [ghSyncing, t]);

  const handleSyncGitHub = async () => {
    setGhSyncing(true);
    setError('');
    setSyncMessage('');
    try {
      const st = await platformApi.syncGitHub(true);
      setGhSyncStatus(st);
      if (st.state !== 'syncing') {
        setGhSyncing(false);
        setSyncMessage(st.message || t('profiles.ghSyncCompleted'));
        await fetchStatuses();
      }
    } catch (err) {
      setGhSyncing(false);
      setError(err.response?.data?.detail || err.message || t('profiles.ghStartFailed'));
    }
  };

  const handleConnect = async (e, platform) => {
    e.preventDefault();
    setConnecting(true);
    setSyncMessage('');
    setError('');

    try {
      if (platform === 'codeforces') {
        if (!cfHandle.trim()) return;
        const res = await platformApi.connectCodeforces(
          cfHandle.trim(),
          cfApiKey.trim() || null,
          cfApiSecret.trim() || null
        );
        setSyncMessage(t('profiles.connectSuccess', { platform: 'Codeforces', handle: res.handle }));
      } else if (platform === 'leetcode') {
        if (!lcHandle.trim()) return;
        const res = await platformApi.connectLeetCode(lcHandle.trim());
        setSyncMessage(t('profiles.connectSuccess', { platform: 'LeetCode', handle: res.handle }));
      } else if (platform === 'codechef') {
        if (!ccHandle.trim()) return;
        const res = await platformApi.connectCodeChef(ccHandle.trim());
        setSyncMessage(t('profiles.connectSuccess', { platform: 'CodeChef', handle: res.handle }));
      } else if (platform === 'atcoder') {
        if (!acHandle.trim()) return;
        const res = await platformApi.connectAtCoder(acHandle.trim());
        setSyncMessage(t('profiles.connectSuccess', { platform: 'AtCoder', handle: res.handle }));
      } else if (platform === 'github') {
        if (!ghRepoUrl.trim()) return;
        const res = await platformApi.connectGitHub(
          ghRepoUrl.trim(),
          ghAccessToken.trim() || null
        );
        setSyncMessage(t('profiles.ghRepoConnectedMsg', { handle: res.handle }));
      }
      await fetchStatuses();
    } catch (err) {
      let msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        msg = msg.map((m) => m.msg || m.message || JSON.stringify(m)).join(', ');
      } else if (typeof msg === 'object' && msg !== null) {
        msg = msg.message || JSON.stringify(msg);
      }
      if (!msg) {
        msg = err.message || t('profiles.connectFailed', { platform });
      }
      setError(msg);
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (platform) => {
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
      setSyncMessage(syncRes.message || t('profiles.syncSuccess', { platform }));
      await fetchStatuses();
    } catch (err) {
      let msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        msg = msg.map((m) => m.msg || m.message || JSON.stringify(m)).join(', ');
      } else if (typeof msg === 'object' && msg !== null) {
        msg = msg.message || JSON.stringify(msg);
      }
      if (!msg) {
        msg = err.message || t('profiles.syncFailed', { platform });
      }
      setError(msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnectGitHub = async () => {
    if (!window.confirm(t('profiles.confirmDisconnectGh'))) return;
    setDisconnecting(true);
    setError('');
    setSyncMessage('');
    try {
      await platformApi.disconnectGitHub();
      setGhRepoUrl('');
      setGhAccessToken('');
      setSyncMessage(t('profiles.ghDisconnected'));
      await fetchStatuses();
    } catch (err) {
      setError(err.response?.data?.detail || t('profiles.ghDisconnectFailed'));
    } finally {
      setDisconnecting(false);
    }
  };

  const getStatus = (plat) => platformStatuses.find((s) => s.platform === plat);
  const cfStatus = getStatus('codeforces');
  const lcStatus = getStatus('leetcode');
  const ccStatus = getStatus('codechef');
  const acStatus = getStatus('atcoder');
  const ghStatus = getStatus('github');


  return (
    <div style={styles.container}>
      {/* Header Banner */}
      <div className="glass-panel" style={styles.headerBanner}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <UserCheck size={24} color="#818cf8" />
            <h1 style={styles.title}>{t('profiles.title')}</h1>
          </div>
          <p style={styles.subtitle}>
            {t('profiles.subtitle')} ({user?.username})
          </p>
        </div>

        <div style={styles.badge}>
          <ShieldCheck size={16} color="#6366f1" aria-hidden="true" />
          <span>{t('profiles.isolationBadge')}</span>
        </div>
      </div>

      {/* Overview Status Cards */}
      <div style={styles.overviewGrid}>
        <div className="glass-panel" style={styles.statusCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Flame size={20} color="#f59e0b" aria-hidden="true" />
            <span style={styles.cardTitle}>Codeforces</span>
          </div>
          {cfStatus ? (
            <div>
              <div style={styles.cardValue}>{cfStatus.handle}</div>
              <div style={styles.cardMeta}>
                {t('profiles.connectedSynced', { count: cfStatus.total_submissions_synced })} •{' '}
                {cfStatus.has_api_credentials ? t('profiles.fullAuth') : t('profiles.metadataLabel')}
              </div>
            </div>
          ) : (
            <div style={styles.notConnected}>{t('profiles.notConnected')}</div>
          )}
        </div>

        <div className="glass-panel" style={styles.statusCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code size={20} color="#fbbf24" aria-hidden="true" />
            <span style={styles.cardTitle}>LeetCode</span>
          </div>
          {lcStatus ? (
            <div>
              <div style={styles.cardValue}>{lcStatus.handle}</div>
              <div style={styles.cardMeta}>{t('profiles.connectedSynced', { count: lcStatus.total_submissions_synced })}</div>
            </div>
          ) : (
            <div style={styles.notConnected}>{t('profiles.notConnected')}</div>
          )}
        </div>

        <div className="glass-panel" style={styles.statusCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={20} color="#34d399" aria-hidden="true" />
            <span style={styles.cardTitle}>CodeChef</span>
          </div>
          {ccStatus ? (
            <div>
              <div style={styles.cardValue}>{ccStatus.handle}</div>
              <div style={styles.cardMeta}>{t('profiles.connectedSynced', { count: ccStatus.total_submissions_synced })}</div>
            </div>
          ) : (
            <div style={styles.notConnected}>{t('profiles.notConnected')}</div>
          )}
        </div>

        <div className="glass-panel" style={styles.statusCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code size={20} color="#38bdf8" aria-hidden="true" />
            <span style={styles.cardTitle}>AtCoder</span>
          </div>
          {acStatus ? (
            <div>
              <div style={styles.cardValue}>{acStatus.handle}</div>
              <div style={styles.cardMeta}>{t('profiles.connectedSynced', { count: acStatus.total_submissions_synced })} • {t('profiles.publicLabel')}</div>
            </div>
          ) : (
            <div style={styles.notConnected}>{t('profiles.notConnected')}</div>
          )}
        </div>

        <div className="glass-panel" style={styles.statusCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GitBranch size={20} color="#a78bfa" aria-hidden="true" />
            <span style={styles.cardTitle}>GitHub</span>
          </div>
          {ghStatus ? (
            <div>
              <div style={styles.cardValue} title={ghStatus.handle}>{ghStatus.handle}</div>
              <div style={styles.cardMeta}>
                {t('profiles.connectedSynced', { count: ghStatus.total_submissions_synced })} •{' '}
                {ghStatus.has_api_credentials ? t('profiles.privateToken') : t('profiles.publicLabel')}
              </div>
            </div>
          ) : (
            <div style={styles.notConnected}>{t('profiles.notConnected')}</div>
          )}
        </div>
      </div>

      {/* Main Connection & Management Panel */}
      <div className="glass-panel" style={styles.mainCard}>
        {/* Navigation Tabs */}
        <div style={styles.tabHeader}>
          <button
            onClick={() => setActivePlatformTab('codeforces')}
            style={{
              ...styles.tabBtn,
              ...(activePlatformTab === 'codeforces' ? styles.tabBtnActive : {}),
            }}
          >
            <Flame size={16} color="#f59e0b" /> Codeforces
            {cfStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('leetcode')}
            style={{
              ...styles.tabBtn,
              ...(activePlatformTab === 'leetcode' ? styles.tabBtnActive : {}),
            }}
          >
            <Code size={16} color="#fbbf24" /> LeetCode
            {lcStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('codechef')}
            style={{
              ...styles.tabBtn,
              ...(activePlatformTab === 'codechef' ? styles.tabBtnActive : {}),
            }}
          >
            <Database size={16} color="#34d399" /> CodeChef
            {ccStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('atcoder')}
            style={{
              ...styles.tabBtn,
              ...(activePlatformTab === 'atcoder' ? styles.tabBtnActive : {}),
            }}
          >
            <Code size={16} color="#38bdf8" /> AtCoder
            {acStatus && <span style={styles.activeDot} />}
          </button>

          <button
            onClick={() => setActivePlatformTab('github')}
            style={{
              ...styles.tabBtn,
              ...(activePlatformTab === 'github' ? styles.tabBtnActive : {}),
            }}
          >
            <GitBranch size={16} color="#a78bfa" /> GitHub
            {ghStatus && <span style={styles.activeDot} />}
          </button>
        </div>


        {/* Codeforces Form & Status */}
        {activePlatformTab === 'codeforces' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={styles.formHeader}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('profiles.cfSetupTitle')}
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                  {cfStatus
                    ? t('profiles.cfSetupConnected', { handle: cfStatus.handle })
                    : t('profiles.cfSetupEmpty')}
                </p>
              </div>

              {cfStatus && (
                <button
                  onClick={() => handleSync('codeforces')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('profiles.syncing') : t('profiles.syncSubmissions')}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnect(e, 'codeforces')} style={styles.form}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '200px' }}>
                <label htmlFor="prof-cf-handle" style={styles.label}>{t('profiles.cfHandleLabel')}</label>
                <input
                  id="prof-cf-handle"
                  type="text"
                  placeholder="e.g. tourist, Jyoascoder"
                  value={cfHandle}
                  onChange={(e) => setCfHandle(e.target.value)}
                  className="input-field"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '180px' }}>
                <label htmlFor="prof-cf-key" style={styles.label}>{t('profiles.apiKeyLabel')}</label>
                <input
                  id="prof-cf-key"
                  type="text"
                  placeholder="Codeforces API Key"
                  value={cfApiKey}
                  onChange={(e) => setCfApiKey(e.target.value)}
                  className="input-field"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '180px' }}>
                <label htmlFor="prof-cf-secret" style={styles.label}>{t('profiles.apiSecretLabel')}</label>
                <input
                  id="prof-cf-secret"
                  type="password"
                  placeholder="Codeforces API Secret"
                  value={cfApiSecret}
                  onChange={(e) => setCfApiSecret(e.target.value)}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-secondary" disabled={connecting} style={{ alignSelf: 'flex-end' }}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('profiles.validating') : cfStatus ? t('profiles.updateProfile') : t('profiles.connectProfile')}</span>
              </button>
            </form>
          </div>
        )}

        {/* LeetCode Form & Status */}
        {activePlatformTab === 'leetcode' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={styles.formHeader}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('profiles.lcSetupTitle')}
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                  {lcStatus
                    ? t('profiles.lcSetupConnected', { handle: lcStatus.handle })
                    : t('profiles.lcSetupEmpty')}
                </p>
              </div>

              {lcStatus && (
                <button
                  onClick={() => handleSync('leetcode')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('profiles.syncing') : t('profiles.syncSubmissions')}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnect(e, 'leetcode')} style={styles.form}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '400px', width: '100%' }}>
                <label htmlFor="prof-lc-handle" style={styles.label}>{t('profiles.lcUserLabel')}</label>
                <input
                  id="prof-lc-handle"
                  type="text"
                  placeholder="e.g. Pragnya, NebulaOfCodeRK"
                  value={lcHandle}
                  onChange={(e) => setLcHandle(e.target.value)}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-secondary" disabled={connecting} style={{ alignSelf: 'flex-end' }}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('profiles.validating') : lcStatus ? t('profiles.updateUsername') : t('profiles.connectPlatform', { platform: 'LeetCode' })}</span>
              </button>
            </form>
          </div>
        )}

        {/* CodeChef Form & Status */}
        {activePlatformTab === 'codechef' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={styles.formHeader}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('profiles.ccSetupTitle')}
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                  {ccStatus
                    ? t('profiles.ccSetupConnected', { handle: ccStatus.handle })
                    : t('profiles.ccSetupEmpty')}
                </p>
              </div>

              {ccStatus && (
                <button
                  onClick={() => handleSync('codechef')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('profiles.syncing') : t('profiles.syncSubmissions')}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnect(e, 'codechef')} style={styles.form}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '400px', width: '100%' }}>
                <label htmlFor="prof-cc-handle" style={styles.label}>{t('profiles.ccUserLabel')}</label>
                <input
                  id="prof-cc-handle"
                  type="text"
                  placeholder="e.g. admin, chef_user"
                  value={ccHandle}
                  onChange={(e) => setCcHandle(e.target.value)}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-secondary" disabled={connecting} style={{ alignSelf: 'flex-end' }}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('profiles.validating') : ccStatus ? t('profiles.updateUsername') : t('profiles.connectPlatform', { platform: 'CodeChef' })}</span>
              </button>
            </form>
          </div>
        )}

        {/* AtCoder Form & Status */}
        {activePlatformTab === 'atcoder' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={styles.formHeader}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('profiles.acSetupTitle')}
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                  {acStatus
                    ? t('profiles.acSetupConnected', { handle: acStatus.handle })
                    : t('profiles.acSetupEmpty')}
                </p>
              </div>

              {acStatus && (
                <button
                  onClick={() => handleSync('atcoder')}
                  disabled={syncing}
                  className="btn-primary"
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} aria-hidden="true" />
                  <span>{syncing ? t('profiles.syncing') : t('profiles.syncSubmissions')}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => handleConnect(e, 'atcoder')} style={styles.form}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '400px', width: '100%' }}>
                <label htmlFor="prof-ac-handle" style={styles.label}>{t('profiles.acHandleLabel')}</label>
                <input
                  id="prof-ac-handle"
                  type="text"
                  placeholder="e.g. tourist, rng_58"
                  value={acHandle}
                  onChange={(e) => setAcHandle(e.target.value)}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-secondary" disabled={connecting} style={{ alignSelf: 'flex-end' }}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('profiles.validating') : acStatus ? t('profiles.updateHandle') : t('profiles.connectPlatform', { platform: 'AtCoder' })}</span>
              </button>
            </form>
          </div>
        )}

        {/* GitHub Form & Status */}
        {activePlatformTab === 'github' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={styles.formHeader}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f3f4f6' }}>
                  {t('profiles.ghSetupTitle')}
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.2rem' }}>
                  {ghStatus
                    ? t('profiles.ghSetupConnected', { handle: ghStatus.handle })
                    : t('profiles.ghSetupEmpty')}
                </p>
              </div>

              {ghStatus && (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    onClick={handleSyncGitHub}
                    disabled={ghSyncing || disconnecting}
                    className="btn-primary"
                  >
                    <RefreshCw size={16} className={ghSyncing ? 'spin' : ''} aria-hidden="true" />
                    <span>{ghSyncing ? t('profiles.syncAndAnalyse') : t('profiles.syncGitHub')}</span>
                  </button>
                  <button
                    onClick={handleDisconnectGitHub}
                    disabled={disconnecting || ghSyncing}
                    className="btn-secondary"
                    style={{ color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                    title={t('profiles.disconnectRepo')}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>{disconnecting ? t('profiles.disconnecting') : t('profiles.disconnectRepo')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Connection Form */}
            <form onSubmit={(e) => handleConnect(e, 'github')} style={styles.form}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1.5, minWidth: '240px' }}>
                <label htmlFor="prof-gh-url" style={styles.label}>{t('profiles.ghRepoLabel')}</label>
                <input
                  id="prof-gh-url"
                  type="text"
                  placeholder="https://github.com/owner/repo or owner/repo"
                  value={ghRepoUrl}
                  onChange={(e) => setGhRepoUrl(e.target.value)}
                  className="input-field"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '200px' }}>
                <label htmlFor="prof-gh-token" style={styles.label}>{t('profiles.ghTokenLabel')}</label>
                <input
                  id="prof-gh-token"
                  type="password"
                  placeholder="ghp_xxx"
                  value={ghAccessToken}
                  onChange={(e) => setGhAccessToken(e.target.value)}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-secondary" disabled={connecting} style={{ alignSelf: 'flex-end' }}>
                <LinkIcon size={16} aria-hidden="true" />
                <span>{connecting ? t('profiles.validating') : ghStatus ? t('profiles.updateRepo') : t('profiles.connectRepo')}</span>
              </button>
            </form>

            {/* Status Information Card */}
            {ghStatus && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '10px',
                padding: '1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CheckCircle size={18} color="#34d399" aria-hidden="true" />
                    <span style={{ fontWeight: '600', color: '#f3f4f6', fontSize: '0.9rem' }}>
                      {t('profiles.repoConnected')}
                    </span>
                  </div>
                  <a
                    href={`https://github.com/${ghStatus.handle}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '0.8rem', color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                  >
                    <span>{t('profiles.viewOnGh')}</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.25rem' }}>
                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('profiles.targetRepo')}</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '600', color: '#e5e7eb', marginTop: '0.15rem' }}>
                      {ghStatus.handle}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('profiles.precomputedMode')}</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '600', color: '#34d399', marginTop: '0.15rem' }}>
                      {ghSyncing ? t('profiles.syncingBg') : t('profiles.batchMode')}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{t('profiles.uniqueProblemsLabel')}</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '600', color: '#a5b4fc', marginTop: '0.15rem' }}>
                      {t('profiles.problemsUnit', { count: ghSyncStatus?.unique_problems_count ?? ghStatus.total_submissions_synced })}
                    </div>
                  </div>
                </div>

                {/* Live Sync Progress & Counters */}
                {ghSyncStatus && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#cbd5e1', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span>
                        {t('profiles.ghDiscovered')}: <strong>{ghSyncStatus.files_discovered}</strong> ·{' '}
                        {t('profiles.ghAnalysed')}: <strong style={{ color: '#34d399' }}>{ghSyncStatus.files_analysed}</strong> ·{' '}
                        {t('profiles.ghSkipped')}: <strong style={{ color: '#93c5fd' }}>{ghSyncStatus.files_skipped}</strong> ·{' '}
                        {t('profiles.ghFailed')}: <strong style={{ color: ghSyncStatus.files_failed > 0 ? '#f87171' : '#9ca3af' }}>{ghSyncStatus.files_failed}</strong>
                      </span>
                      <span>{ghSyncStatus.progress_percent ?? 0}%</span>
                    </div>

                    <div style={{ width: '100%', height: '7px', borderRadius: '9999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                      <div style={{
                        width: `${Math.min(100, ghSyncStatus.progress_percent ?? 0)}%`,
                        height: '100%',
                        background: ghSyncStatus.state === 'failed' ? '#ef4444' : 'linear-gradient(90deg, #6366f1, #10b981)',
                        transition: 'width 0.3s ease',
                      }} />
                    </div>

                    {ghSyncStatus.current_file && ghSyncing && (
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                        {t('profiles.analysingFile')}: <code>{ghSyncStatus.current_file}</code>
                      </div>
                    )}

                    {ghSyncStatus.precomputed_algorithms?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.2rem' }}>
                        {ghSyncStatus.precomputed_algorithms.slice(0, 10).map((a) => (
                          <span key={a.algorithm} style={{
                            fontSize: '0.74rem',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '9999px',
                            background: 'rgba(99, 102, 241, 0.14)',
                            border: '1px solid rgba(99, 102, 241, 0.3)',
                            color: '#c7d2fe',
                          }}>
                            {a.algorithm}: <strong>{a.unique_solutions_count}</strong>
                            {a.most_used_approach ? ` (${a.most_used_approach})` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    {ghSyncStatus.failed_or_pending_files?.length > 0 && (
                      <div style={{
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        borderRadius: '6px',
                        padding: '0.55rem 0.75rem',
                        fontSize: '0.75rem',
                        color: '#fca5a5',
                      }}>
                        <strong>{t('profiles.pendingFailedTitle', { count: ghSyncStatus.failed_or_pending_files.length })}:</strong>
                        {ghSyncStatus.failed_or_pending_files.slice(0, 5).map((f) => (
                          <div key={f.file_path} style={{ marginTop: '0.2rem' }}>
                            • <code>{f.file_path}</code> [{f.status}] — {f.error_message || t('profiles.couldNotAnalyse')}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <p style={{ fontSize: '0.78rem', color: '#9ca3af', margin: 0, lineHeight: 1.5 }}>
                  {t('profiles.ghSyncHelp')}
                </p>
              </div>
            )}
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
  headerBanner: {
    padding: '1.5rem 2rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#f9fafb',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: '0.85rem',
    marginTop: '0.2rem',
  },
  badge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    color: '#818cf8',
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  overviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.25rem',
  },
  statusCard: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  cardTitle: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#f3f4f6',
  },
  cardValue: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#a5b4fc',
    fontFamily: 'var(--font-code)',
  },
  cardMeta: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    marginTop: '0.15rem',
  },
  notConnected: {
    fontSize: '0.85rem',
    color: '#6b7280',
    fontStyle: 'italic',
  },
  mainCard: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  tabHeader: {
    display: 'flex',
    gap: '0.75rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '0.75rem',
  },
  tabBtn: {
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
  tabBtnActive: {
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
  formHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  form: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '0.85rem',
    flexWrap: 'wrap',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#9ca3af',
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
  solutionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    maxHeight: '360px',
    overflowY: 'auto',
    paddingRight: '0.25rem',
  },
  solutionItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.65rem 0.85rem',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '8px',
    gap: '0.75rem',
  },
  solutionTitle: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#f3f4f6',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  solutionMeta: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    marginTop: '0.15rem',
  },
  langBadge: {
    background: 'rgba(167, 139, 250, 0.15)',
    color: '#c4b5fd',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px',
    fontFamily: 'var(--font-code)',
    fontSize: '0.7rem',
    textTransform: 'uppercase',
  },
};


export default MyProfilesPage;
