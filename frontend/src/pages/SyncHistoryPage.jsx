import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  History,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Filter,
  Bot,
  MousePointerClick,
} from 'lucide-react';
import { syncHistoryApi } from '../services/api';

const STATUS_META = {
  success: {
    labelKey: 'syncHistory.statusSuccess',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#34d399',
    border: 'rgba(16, 185, 129, 0.35)',
    Icon: CheckCircle2,
  },
  partial: {
    labelKey: 'syncHistory.statusPartial',
    bg: 'rgba(245, 158, 11, 0.14)',
    color: '#fbbf24',
    border: 'rgba(245, 158, 11, 0.35)',
    Icon: AlertTriangle,
  },
  failed: {
    labelKey: 'syncHistory.statusFailed',
    bg: 'rgba(239, 68, 68, 0.14)',
    color: '#f87171',
    border: 'rgba(239, 68, 68, 0.35)',
    Icon: XCircle,
  },
  running: {
    labelKey: 'syncHistory.statusRunning',
    bg: 'rgba(99, 102, 241, 0.16)',
    color: '#a5b4fc',
    border: 'rgba(99, 102, 241, 0.4)',
    Icon: Loader2,
  },
};

const PLATFORM_LABELS = {
  codeforces: 'Codeforces',
  leetcode: 'LeetCode',
  codechef: 'CodeChef',
  atcoder: 'AtCoder',
  github: 'GitHub',
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const dt = new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso}Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

const SyncHistoryPage = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);

  const pageSize = 15;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, page_size: pageSize };
      if (platformFilter !== 'ALL') params.platform = platformFilter;
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const [histRes, statusRes] = await Promise.all([
        syncHistoryApi.getHistory(params),
        syncHistoryApi.getStatus(),
      ]);

      setItems(histRes?.items || []);
      setTotal(histRes?.total || 0);
      setTotalPages(histRes?.total_pages || 1);
      setSyncStatus(statusRes || null);
    } catch (err) {
      setError(
        err.response?.data?.detail || err.message || t('syncHistory.loadFailed')
      );
    } finally {
      setLoading(false);
    }
  }, [page, platformFilter, statusFilter, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePlatformChange = (val) => {
    setPlatformFilter(val);
    setPage(1);
  };

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const scheduler = syncStatus?.scheduler;

  return (
    <div style={styles.container}>
      {/* Header Banner */}
      <div className="glass-panel" style={styles.headerBanner}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={styles.iconBox}>
            <History size={24} color="#38bdf8" />
          </div>
          <div>
            <h1 style={styles.title}>{t('syncHistory.title')}</h1>
            <p style={styles.subtitle}>{t('syncHistory.subtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} aria-hidden="true" />
          <span>{loading ? t('syncHistory.refreshing') : t('syncHistory.refresh')}</span>
        </button>
      </div>

      {/* Scheduler Status Banner */}
      {scheduler && (
        <div className="glass-panel" style={styles.schedulerBanner}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: scheduler.running ? '#34d399' : '#f59e0b',
                boxShadow: scheduler.running ? '0 0 8px #34d399' : 'none',
              }}
            />
            <span style={{ fontWeight: '600', color: '#f3f4f6', fontSize: '0.9rem' }}>
              {t('syncHistory.schedulerLabel')}:{' '}
              <span style={{ color: scheduler.running ? '#34d399' : '#fbbf24' }}>
                {scheduler.running ? t('syncHistory.active') : scheduler.enabled ? t('syncHistory.standby') : t('syncHistory.disabled')}
              </span>
            </span>
            <span style={styles.metaChip}>
              <Clock size={12} aria-hidden="true" /> {t('syncHistory.everyMin', { minutes: scheduler.interval_minutes })}
            </span>
            {scheduler.next_run_at && (
              <span style={styles.metaChip}>
                {t('syncHistory.nextRun')}: {formatDateTime(scheduler.next_run_at)}
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
            {t('syncHistory.recordedRuns', { count: total })}
          </span>
        </div>
      )}

      {/* Linked Platform Cursor Summary */}
      {syncStatus?.platforms?.length > 0 && (
        <div style={styles.platformGrid}>
          {syncStatus.platforms.map((p) => {
            const st = STATUS_META[p.last_status] || null;
            return (
              <div key={p.platform} className="glass-panel" style={styles.platformCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '700', color: '#f3f4f6', fontSize: '0.95rem' }}>
                    {PLATFORM_LABELS[p.platform] || p.platform}
                  </span>
                  {st && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '999px',
                        background: st.bg,
                        color: st.color,
                        border: `1px solid ${st.border}`,
                      }}
                    >
                      {t(st.labelKey)}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#a5b4fc', fontFamily: 'var(--font-code)' }}>
                  {p.handle}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#9ca3af' }}>
                  {t('syncHistory.lastSynced')}: {p.last_synced_at ? formatDateTime(p.last_synced_at) : t('syncHistory.never')}
                </div>
                {p.last_cursor && (
                  <div
                    style={{
                      fontSize: '0.7rem',
                      color: '#64748b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={p.last_cursor}
                  >
                    {t('syncHistory.cursor')}: {p.last_cursor}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Main History Table Panel */}
      <div className="glass-panel" style={styles.tablePanel}>
        <div style={styles.toolbar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Filter size={15} color="#9ca3af" aria-hidden="true" />
            <select
              value={platformFilter}
              onChange={(e) => handlePlatformChange(e.target.value)}
              style={styles.selectInput}
              aria-label={t('syncHistory.allPlatforms')}
            >
              <option value="ALL">{t('syncHistory.allPlatforms')}</option>
              <option value="codeforces">Codeforces</option>
              <option value="leetcode">LeetCode</option>
              <option value="codechef">CodeChef</option>
              <option value="atcoder">AtCoder</option>
              <option value="github">GitHub</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={styles.selectInput}
              aria-label={t('syncHistory.allStatuses')}
            >
              <option value="ALL">{t('syncHistory.allStatuses')}</option>
              <option value="success">{t('syncHistory.statusSuccess')}</option>
              <option value="partial">{t('syncHistory.statusPartial')}</option>
              <option value="failed">{t('syncHistory.statusFailed')}</option>
              <option value="running">{t('syncHistory.statusRunning')}</option>
            </select>
          </div>

          <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
            {t('syncHistory.pageOf', { page, totalPages })}
          </span>
        </div>

        {error && (
          <div style={styles.errorBox} role="alert">
            <XCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={styles.stateBox} role="status">
            <Loader2 size={28} color="#818cf8" className="spin" aria-hidden="true" />
            <p style={{ color: '#9ca3af', marginTop: '0.65rem' }}>{t('syncHistory.loading')}</p>
          </div>
        ) : items.length === 0 ? (
          <div style={styles.stateBox}>
            <History size={34} color="#4b5563" aria-hidden="true" />
            <p style={{ color: '#d1d5db', fontWeight: '600', marginTop: '0.6rem' }}>
              {t('syncHistory.emptyTitle')}
            </p>
            <p style={{ color: '#9ca3af', fontSize: '0.82rem', marginTop: '0.25rem' }}>
              {t('syncHistory.emptyHint')}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.thRow}>
                  <th style={styles.th}>{t('syncHistory.colDate')}</th>
                  <th style={styles.th}>{t('syncHistory.colPlatform')}</th>
                  <th style={styles.th}>{t('syncHistory.colTrigger')}</th>
                  <th style={styles.th}>{t('syncHistory.colNew')}</th>
                  <th style={styles.th}>{t('syncHistory.colIndexed')}</th>
                  <th style={styles.th}>{t('syncHistory.colRetries')}</th>
                  <th style={styles.th}>{t('syncHistory.colStatus')}</th>
                  <th style={styles.th}>{t('syncHistory.colDetails')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const st = STATUS_META[row.status] || STATUS_META.failed;
                  const StIcon = st.Icon;
                  const isAuto = row.trigger_type === 'automatic';
                  const isExpanded = expandedRow === row.id;
                  const hasDetails = Boolean(row.error_message || row.last_cursor || row.duplicates_skipped > 0);
                  return (
                    <React.Fragment key={row.id}>
                      <tr style={styles.tr}>
                        <td style={styles.td}>{formatDateTime(row.started_at)}</td>
                        <td style={styles.td}>
                          <span className="badge badge-platform">
                            {PLATFORM_LABELS[row.platform] || row.platform}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.72rem',
                              fontWeight: '600',
                              padding: '0.2rem 0.5rem',
                              borderRadius: '6px',
                              background: isAuto
                                ? 'rgba(56, 189, 248, 0.14)'
                                : 'rgba(167, 139, 250, 0.14)',
                              color: isAuto ? '#38bdf8' : '#c4b5fd',
                              border: isAuto
                                ? '1px solid rgba(56, 189, 248, 0.3)'
                                : '1px solid rgba(167, 139, 250, 0.3)',
                            }}
                          >
                            {isAuto ? <Bot size={12} aria-hidden="true" /> : <MousePointerClick size={12} aria-hidden="true" />}
                            {isAuto ? t('syncHistory.automatic') : t('syncHistory.manual')}
                          </span>
                        </td>
                        <td style={{ ...styles.td, fontWeight: '600', color: '#f3f4f6' }}>
                          {row.submissions_stored ?? row.new_submissions_fetched ?? 0}
                        </td>
                        <td style={{ ...styles.td, color: '#34d399', fontWeight: '600' }}>
                          {row.submissions_indexed ?? 0}
                        </td>
                        <td style={styles.td}>
                          <span style={{ color: row.retry_attempts > 0 ? '#fbbf24' : '#9ca3af' }}>
                            {row.retry_attempts ?? 0}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.72rem',
                              fontWeight: '700',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '999px',
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            <StIcon size={12} className={row.status === 'running' ? 'spin' : ''} aria-hidden="true" />
                            {t(st.labelKey)}
                          </span>
                        </td>
                        <td style={styles.td}>
                          {hasDetails ? (
                            <button
                              type="button"
                              onClick={() => setExpandedRow(isExpanded ? null : row.id)}
                              style={styles.detailBtn}
                            >
                              {row.error_message ? t('syncHistory.viewError') : t('syncHistory.info')}
                              {isExpanded ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
                            </button>
                          ) : (
                            <span style={{ color: '#6b7280', fontSize: '0.75rem' }}>—</span>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr style={styles.detailRow}>
                          <td colSpan={8} style={{ padding: '0.85rem 1rem' }}>
                            <div style={styles.detailBox}>
                              <div>
                                <strong>{t('syncHistory.fetched')}:</strong> {row.new_submissions_fetched} •{' '}
                                <strong>{t('syncHistory.stored')}:</strong> {row.submissions_stored} •{' '}
                                <strong>{t('syncHistory.duplicatesSkipped')}:</strong> {row.duplicates_skipped} •{' '}
                                <strong>{t('syncHistory.completed')}:</strong> {formatDateTime(row.completed_at)}
                              </div>
                              {row.last_cursor && (
                                <div style={{ color: '#94a3b8', fontFamily: 'var(--font-code)', fontSize: '0.76rem' }}>
                                  {t('syncHistory.cursor')}: {row.last_cursor}
                                </div>
                              )}
                              {row.error_message && (
                                <div style={styles.errorDetailText}>
                                  <strong>{t('syncHistory.errorLabel')}:</strong> {row.error_message}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={styles.pagination}>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              <ChevronLeft size={14} aria-hidden="true" /> {t('syncHistory.previous')}
            </button>
            <span style={{ fontSize: '0.82rem', color: '#9ca3af' }}>
              {t('syncHistory.pageSummary', { page, totalPages, total })}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              {t('syncHistory.next')} <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '1.75rem',
    maxWidth: '1380px',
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
    background: 'rgba(56, 189, 248, 0.14)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#f9fafb',
    lineHeight: 1.2,
  },
  subtitle: {
    fontSize: '0.84rem',
    color: '#9ca3af',
    marginTop: '0.2rem',
  },
  schedulerBanner: {
    padding: '0.9rem 1.25rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  metaChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    fontSize: '0.74rem',
    padding: '0.18rem 0.55rem',
    borderRadius: '999px',
    background: 'rgba(255,255,255,0.06)',
    color: '#cbd5e1',
    border: '1px solid rgba(255,255,255,0.08)',
  },
  platformGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '0.9rem',
  },
  platformCard: {
    padding: '1rem 1.15rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  tablePanel: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  selectInput: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    color: '#f3f4f6',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    borderRadius: '8px',
    padding: '0.45rem 0.7rem',
    fontSize: '0.82rem',
    outline: 'none',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.12)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#fca5a5',
    fontSize: '0.84rem',
  },
  stateBox: {
    padding: '3rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.84rem',
  },
  thRow: {
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
  },
  th: {
    textAlign: 'left',
    padding: '0.7rem 0.8rem',
    fontSize: '0.74rem',
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
  },
  td: {
    padding: '0.75rem 0.8rem',
    color: '#cbd5e1',
    whiteSpace: 'nowrap',
  },
  detailBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#e2e8f0',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
    fontSize: '0.72rem',
    cursor: 'pointer',
  },
  detailRow: {
    background: 'rgba(15, 23, 42, 0.65)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
  },
  detailBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    fontSize: '0.8rem',
    color: '#cbd5e1',
  },
  errorDetailText: {
    color: '#fca5a5',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '6px',
    padding: '0.5rem 0.7rem',
    wordBreak: 'break-word',
  },
  pagination: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '0.5rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
};

export default SyncHistoryPage;
