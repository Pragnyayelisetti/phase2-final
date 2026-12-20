import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  Flame,
  Globe,
  Lightbulb,
  Percent,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
  Clock,
  Bug,
  Layers,
  Info,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import {
  DonutChart,
  HorizontalBarChart,
  TrendLineChart,
  VerticalBarChart,
} from '../components/AnalyticsCharts';
import AlgorithmApproachesSection from '../components/AlgorithmApproachesSection';
import { analyticsApi } from '../services/api';

const CodingReportPage = ({ onNavigate }) => {
  const { t } = useTranslation();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [downloadMsg, setDownloadMsg] = useState('');
  const [activityGranularity, setActivityGranularity] = useState('monthly');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await analyticsApi.getFullReport();
      setReport(data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : err.message || t('codingReport.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError('');
    setDownloadMsg('');
    try {
      const res = await analyticsApi.downloadPdfReport();
      const disposition = res.headers?.['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const filename = match ? match[1] : 'CodeRecall_AI_Performance_Report.pdf';

      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadMsg(t('codingReport.downloaded', { filename }));
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : err.message || t('codingReport.pdfFailed'));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div className="glass-panel" style={styles.centerBox}>
          <RefreshCw size={30} color="#818cf8" className="spin" aria-hidden="true" />
          <p style={{ color: '#cbd5e1', marginTop: '0.9rem' }}>
            {t('codingReport.loading')}
          </p>
        </div>
      </div>
    );
  }

  const ov = report?.overview;
  const plats = report?.platforms;
  const topics = report?.topics;
  const diff = report?.difficulty;
  const act = report?.activity;
  const ins = report?.insights;

  const activitySeries = (() => {
    if (!act) return [];
    if (activityGranularity === 'daily') {
      return act.daily_activity.map((d) => ({
        label: d.date.slice(5),
        total: d.total,
        accepted: d.accepted,
      }));
    }
    if (activityGranularity === 'weekly') {
      return act.weekly_activity.map((w) => ({
        label: w.week_label.replace('W ', ''),
        total: w.total,
        accepted: w.accepted,
      }));
    }
    return act.monthly_activity.map((m) => ({
      label: m.label,
      total: m.total,
      accepted: m.accepted,
    }));
  })();

  const platformBarData = (plats?.platforms || []).map((p) => ({
    label: p.display_name,
    value: p.unique_problems_solved,
    color: p.platform === 'codeforces' ? '#6366f1' : p.platform === 'leetcode' ? '#f59e0b' : '#10b981',
  }));

  const topicBarData = (topics?.topics || [])
    .filter((t) => t.topic !== 'Unclassified')
    .slice(0, 12)
    .map((t) => ({
      label: t.topic,
      value: t.unique_problems_solved,
      color: '#06b6d4',
    }));

  const diffBarData = (diff?.codeforces_bands || []).map((b) => ({
    label: b.band,
    shortLabel: b.band.replace(' and above', '+').replace('Below ', '<'),
    value: b.unique_problems_solved,
    color: '#8b5cf6',
  }));

  const verdictDonutData = (act?.verdict_distribution || []).map((v) => ({
    label: v.label,
    value: v.count,
    color:
      v.verdict === 'ACCEPTED'
        ? '#10b981'
        : v.verdict === 'WRONG_ANSWER'
        ? '#ef4444'
        : v.verdict === 'TIME_LIMIT_EXCEEDED'
        ? '#f59e0b'
        : v.verdict === 'RUNTIME_ERROR'
        ? '#a855f7'
        : v.verdict === 'COMPILATION_ERROR'
        ? '#06b6d4'
        : '#64748b',
  }));

  return (
    <div style={styles.container}>
      <style>{`
        .cr-kpi-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 0.9rem;
        }
        .cr-two-col {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.15rem;
        }
        .cr-activity-kpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.85rem;
        }
        @media (max-width: 1250px) {
          .cr-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 960px) {
          .cr-two-col { grid-template-columns: 1fr; }
          .cr-activity-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .cr-kpi-grid { grid-template-columns: 1fr; }
          .cr-activity-kpis { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header Banner */}
      <div className="glass-panel" style={styles.headerBanner}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={styles.iconBox}>
            <BarChart3 size={24} color="#818cf8" />
          </div>
          <div>
            <h1 style={styles.title}>{t('codingReport.title')}</h1>
            <p style={styles.subtitle}>
              {t('codingReport.subtitle')}
              {report?.generated_at ? ` · ${report.generated_at}` : ''}
            </p>
          </div>
        </div>

        <div style={styles.headerActions}>
          <button type="button" onClick={fetchReport} disabled={loading || downloading} className="btn-secondary">
            <RefreshCw size={15} className={loading ? 'spin' : ''} aria-hidden="true" />
            <span>{t('syncHistory.refresh')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading || loading}
            className="btn-primary"
          >
            {downloading ? <RefreshCw size={15} className="spin" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
            <span>{downloading ? t('codingReport.generatingPdf') : t('codingReport.downloadPdf')}</span>
          </button>
        </div>
      </div>

      {downloadMsg && (
        <div style={styles.successAlert} role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{downloadMsg}</span>
        </div>
      )}
      {error && (
        <div style={styles.errorAlert} role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty state if zero submissions */}
      {!ov?.has_data && (
        <div className="glass-panel" style={styles.emptyState}>
          <BarChart3 size={40} color="#818cf8" aria-hidden="true" />
          <h2 style={{ fontSize: '1.3rem', fontWeight: '700', color: '#f9fafb' }}>
            {t('codingReport.emptyTitle')}
          </h2>
          <p style={{ color: '#cbd5e1', maxWidth: '520px', fontSize: '0.92rem' }}>
            {t('codingReport.emptyDesc')}
          </p>
          {onNavigate && (
            <button type="button" onClick={() => onNavigate('profiles')} className="btn-primary">
              <span>{t('practicePlan.goToProfiles')}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {ov?.has_data && (
        <>
          {/* Section 1: Overall KPI Cards */}
          <div className="cr-kpi-grid">
            <StatCard title={t('codingReport.kpiTotalSubs')} value={ov.total_submissions} icon={Activity} color="#6366f1" />
            <StatCard title={t('codingReport.kpiUniqueAttempted')} value={ov.unique_problems_attempted} icon={Target} color="#06b6d4" />
            <StatCard title={t('codingReport.kpiUniqueSolved')} value={ov.unique_problems_solved} icon={CheckCircle2} color="#10b981" />
            <StatCard title={t('codingReport.kpiAccepted')} value={ov.accepted_submissions} icon={Award} color="#34d399" />
            <StatCard title={t('codingReport.kpiRate')} value={`${ov.acceptance_rate}%`} icon={Percent} color="#818cf8" />
            <StatCard title={t('codingReport.kpiWrong')} value={ov.wrong_answers} icon={XCircle} color="#ef4444" />
            <StatCard title={t('codingReport.kpiTle')} value={ov.time_limit_exceeded} icon={Clock} color="#f59e0b" />
            <StatCard title={t('codingReport.kpiRte')} value={ov.runtime_errors} icon={Bug} color="#a855f7" />
            <StatCard title={t('codingReport.kpiPlatforms')} value={ov.connected_platforms_count} icon={Globe} color="#3b82f6" />
            <StatCard
              title={t('codingReport.kpiCfRating')}
              value={ov.codeforces_rating ?? 'N/A'}
              subtitle={ov.codeforces_rank ? ov.codeforces_rank : ov.codeforces_rating_note || t('codingReport.liveRating')}
              icon={Trophy}
              color="#ec4899"
            />
          </div>

          {/* Section 2: Platform Comparison */}
          <div className="cr-two-col">
            <div className="glass-panel" style={styles.panel}>
              <h2 style={styles.sectionTitle}>{t('codingReport.platformComparison')}</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>{t('codingReport.colPlatform')}</th>
                      <th style={styles.th}>{t('codingReport.colTotal')}</th>
                      <th style={styles.th}>{t('codingReport.colAttempted')}</th>
                      <th style={styles.th}>{t('codingReport.colSolved')}</th>
                      <th style={styles.th}>{t('codingReport.colAccepted')}</th>
                      <th style={styles.th}>{t('codingReport.colRate')}</th>
                      <th style={styles.th}>{t('codingReport.colLatest')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(plats?.platforms || []).map((p) => (
                      <tr key={p.platform}>
                        <td style={styles.td}>
                          <div style={{ fontWeight: '700', color: '#f3f4f6' }}>{p.display_name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
                            {p.handle ? `@${p.handle}` : t('profiles.notConnected')}
                            {p.platform_rating_value ? ` · ${p.platform_rating_value}` : ''}
                          </div>
                        </td>
                        <td style={styles.td}>{p.total_submissions}</td>
                        <td style={styles.td}>{p.unique_problems_attempted}</td>
                        <td style={{ ...styles.td, color: '#34d399', fontWeight: '700' }}>
                          {p.unique_problems_solved}
                        </td>
                        <td style={styles.td}>{p.accepted_submissions}</td>
                        <td style={styles.td}>{p.acceptance_rate}%</td>
                        <td style={{ ...styles.td, fontSize: '0.78rem', color: '#cbd5e1' }}>
                          {p.most_recent_submission_date || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={styles.noteLine}>
                <Info size={13} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{plats?.comparison_note}</span>
              </p>
            </div>

            <div className="glass-panel" style={styles.panel}>
              <h2 style={styles.sectionTitle}>{t('codingReport.solvedByPlatform')}</h2>
              <VerticalBarChart data={platformBarData} emptyText={t('charts.noData')} />
            </div>
          </div>

          {/* Section 3: Algorithm / Topic-wise Statistics */}
          <div className="cr-two-col">
            <div className="glass-panel" style={styles.panel}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={styles.sectionTitle}>{t('codingReport.solvedByTopic')}</h2>
                <span style={styles.metaBadge}>
                  <Layers size={12} aria-hidden="true" /> {topics?.classified_solved_count ?? 0} / {topics?.unclassified_solved ?? 0}
                </span>
              </div>
              <HorizontalBarChart
                data={topicBarData}
                emptyText={t('charts.noTopicData')}
              />
              <p style={styles.noteLine}>
                <Info size={13} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{topics?.overlap_note}</span>
              </p>
            </div>

            <div className="glass-panel" style={styles.panel}>
              <h2 style={styles.sectionTitle}>{t('codingReport.topicTable')}</h2>
              <div style={{ maxHeight: '380px', overflowY: 'auto', overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>{t('codingReport.colTopic')}</th>
                      <th style={styles.th}>{t('codingReport.colSolved')}</th>
                      <th style={styles.th}>{t('codingReport.colAttempted')}</th>
                      <th style={styles.th}>{t('codingReport.colFailed')}</th>
                      <th style={styles.th}>{t('codingReport.colRate')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(topics?.topics || []).map((tp) => (
                      <tr key={tp.topic}>
                        <td style={{ ...styles.td, fontWeight: tp.topic === 'Unclassified' ? '500' : '600', color: tp.topic === 'Unclassified' ? '#cbd5e1' : '#f3f4f6' }}>
                          {tp.topic}
                        </td>
                        <td style={{ ...styles.td, color: '#34d399', fontWeight: '700' }}>
                          {tp.unique_problems_solved}
                        </td>
                        <td style={styles.td}>{tp.unique_problems_attempted}</td>
                        <td style={{ ...styles.td, color: tp.failed_submissions > 0 ? '#fca5a5' : '#cbd5e1' }}>
                          {tp.failed_submissions}
                        </td>
                        <td style={styles.td}>{tp.acceptance_rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section 4: Difficulty-wise Analysis */}
          <div className="cr-two-col">
            <div className="glass-panel" style={styles.panel}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={styles.sectionTitle}>{t('codingReport.cfDifficulty')}</h2>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={styles.metaBadge}>
                    {t('codingReport.highest')}: {diff?.codeforces_highest_rating_solved ?? 'N/A'}
                  </span>
                  <span style={styles.metaBadge}>
                    {t('codingReport.avgSolved')}: {diff?.codeforces_average_rating_solved ?? 'N/A'}
                  </span>
                </div>
              </div>
              <VerticalBarChart
                data={diffBarData}
                color="#8b5cf6"
                emptyText={t('codingReport.noRatedCf')}
              />
              <p style={styles.noteLine}>
                <Info size={13} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{diff?.rating_separation_note}</span>
              </p>
            </div>

            <div className="glass-panel" style={styles.panel}>
              <h2 style={styles.sectionTitle}>{t('codingReport.difficultyByPlatform')}</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>{t('codingReport.colBand')}</th>
                      <th style={styles.th}>{t('codingReport.colUniqueSolved')}</th>
                      <th style={styles.th}>{t('codingReport.colUniqueAttempted')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(diff?.codeforces_bands || []).map((b) => (
                      <tr key={b.band}>
                        <td style={{ ...styles.td, fontWeight: '600', color: '#f3f4f6' }}>{b.band}</td>
                        <td style={{ ...styles.td, color: '#a78bfa', fontWeight: '700' }}>
                          {b.unique_problems_solved}
                        </td>
                        <td style={styles.td}>{b.unique_problems_attempted}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.6rem' }}>
                {(diff?.other_platforms || []).map((op) => (
                  <div key={op.platform} style={styles.subNoteBox}>
                    <strong style={{ color: '#e2e8f0' }}>{op.display_name}:</strong> {op.note}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 5: Verdict Distribution & Activity Trends */}
          <div className="cr-two-col">
            <div className="glass-panel" style={styles.panel}>
              <h2 style={styles.sectionTitle}>{t('codingReport.verdictDistribution')}</h2>
              <DonutChart data={verdictDonutData} />
              <div style={styles.accCompareBar}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.3rem' }}>
                  <span>{t('codingReport.acceptedLabel')}: {act?.accepted_vs_non_accepted?.accepted ?? 0} ({act?.accepted_vs_non_accepted?.accepted_percentage ?? 0}%)</span>
                  <span>{t('codingReport.nonAcceptedLabel')}: {act?.accepted_vs_non_accepted?.non_accepted ?? 0} ({act?.accepted_vs_non_accepted?.non_accepted_percentage ?? 0}%)</span>
                </div>
                <div style={styles.progressTrack}>
                  <div
                    style={{
                      width: `${act?.accepted_vs_non_accepted?.accepted_percentage ?? 0}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #10b981, #34d399)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="glass-panel" style={styles.panel}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={styles.sectionTitle}>{t('codingReport.activityTrend')}</h2>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {['daily', 'weekly', 'monthly'].map((g) => (
                    <button
                      key={g}
                      onClick={() => setActivityGranularity(g)}
                      style={{
                        ...styles.toggleChip,
                        ...(activityGranularity === g ? styles.toggleChipActive : {}),
                      }}
                    >
                      {t(`codingReport.${g}`)}
                    </button>
                  ))}
                </div>
              </div>
              <TrendLineChart data={activitySeries} emptyText={t('codingReport.noActivityView')} />
            </div>
          </div>

          {/* Activity Highlights */}
          <div className="cr-activity-kpis">
            <StatCard
              title={t('codingReport.currentStreak')}
              value={`${act?.current_streak ?? 0}d`}
              subtitle={act?.current_plan_streak != null ? t('codingReport.practicePlanStreak', { days: act.current_plan_streak }) : t('codingReport.basedOnDates')}
              icon={Flame}
              color="#ec4899"
            />
            <StatCard
              title={t('codingReport.longestStreak')}
              value={`${act?.longest_streak ?? 0}d`}
              subtitle={t('codingReport.activeDays', { count: act?.active_days_count ?? 0 })}
              icon={TrendingUp}
              color="#10b981"
            />
            <StatCard
              title={t('codingReport.mostActiveDay')}
              value={act?.most_active_day ? t('codingReport.subsShort', { count: act.most_active_day.count }) : 'N/A'}
              subtitle={act?.most_active_day ? `${act.most_active_day.date} (${act.most_active_day.weekday})` : t('codingReport.noDatedSubs')}
              icon={Activity}
              color="#06b6d4"
            />
            <StatCard
              title={t('codingReport.mostActiveWeekday')}
              value={act?.most_active_weekday?.weekday || 'N/A'}
              subtitle={act?.most_active_weekday ? t('codingReport.totalSubsShort', { count: act.most_active_weekday.count }) : t('codingReport.noDataShort')}
              icon={BarChart3}
              color="#f59e0b"
            />
          </div>

          {/* Section 6: Strongest vs Needs Improvement */}
          <div className="cr-two-col">
            <div className="glass-panel" style={{ ...styles.panel, borderColor: 'rgba(16,185,129,0.28)' }}>
              <h2 style={{ ...styles.sectionTitle, color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Award size={18} aria-hidden="true" /> {t('codingReport.strongestTopics')}
              </h2>
              {(topics?.strongest_topics || []).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {topics.strongest_topics.map((tp) => (
                    <div key={tp.topic} style={styles.topicBadgeRow}>
                      <span style={{ fontWeight: '700', color: '#f3f4f6' }}>{tp.topic}</span>
                      <span style={{ color: '#34d399', fontSize: '0.82rem', fontWeight: '600' }}>
                        {t('codingReport.solvedAcc', { count: tp.unique_problems_solved, rate: tp.acceptance_rate })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: '#9ca3af', fontSize: '0.86rem' }}>
                  {t('codingReport.noStrongest')}
                </p>
              )}
            </div>

            <div className="glass-panel" style={{ ...styles.panel, borderColor: 'rgba(245,158,11,0.28)' }}>
              <h2 style={{ ...styles.sectionTitle, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShieldAlert size={18} aria-hidden="true" /> {t('codingReport.improvementTopics')}
              </h2>
              {(topics?.improvement_topics || []).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {topics.improvement_topics.map((tp) => (
                    <div key={tp.topic} style={styles.topicBadgeRow}>
                      <span style={{ fontWeight: '700', color: '#f3f4f6' }}>{tp.topic}</span>
                      <span style={{ color: '#fbbf24', fontSize: '0.82rem', fontWeight: '600' }}>
                        {t('codingReport.failedAcc', { solved: tp.unique_problems_solved, attempted: tp.unique_problems_attempted, failed: tp.failed_submissions, rate: tp.acceptance_rate })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: '#9ca3af', fontSize: '0.86rem' }}>
                  {t('codingReport.noWeakest')}
                </p>
              )}
            </div>
          </div>

          {/* Section 7: Personalized Insights & Suggestions */}
          <div className="glass-panel" style={styles.panel}>
            <h2 style={{ ...styles.sectionTitle, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Lightbulb size={18} color="#fbbf24" aria-hidden="true" /> {t('codingReport.insightsTitle')}
            </h2>
            {ins?.insights?.length > 0 ? (
              <div className="cr-two-col">
                {ins.insights.map((item, idx) => (
                  <div key={idx} style={styles.insightCard}>
                    <div style={styles.insightCat}>{item.category}</div>
                    <div style={styles.insightTitle}>{item.title}</div>
                    <div style={styles.insightDetail}>{item.detail}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#9ca3af', fontSize: '0.86rem' }}>
                {ins?.insufficient_data_message || t('codingReport.insufficientInsights')}
              </p>
            )}

            {ins?.suggestions?.length > 0 && (
              <div style={styles.suggestionsBox}>
                <div style={{ fontSize: '0.84rem', fontWeight: '700', color: '#c7d2fe', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={14} aria-hidden="true" /> {t('codingReport.suggestionsTitle')}
                </div>
                {ins.suggestions.map((s, idx) => (
                  <div key={idx} style={{ fontSize: '0.84rem', color: '#e2e8f0', marginBottom: '0.25rem' }}>
                    • {s}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 8: How You Solve Problems (My Algorithm Approach Patterns) */}
          <AlgorithmApproachesSection />
        </>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '1.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.2rem',
    maxWidth: '1440px',
    margin: '0 auto',
  },
  centerBox: {
    padding: '4rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBanner: {
    padding: '1.35rem 1.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  iconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    background: 'rgba(99, 102, 241, 0.16)',
    border: '1px solid rgba(99, 102, 241, 0.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#f9fafb',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: '#9ca3af',
    marginTop: '0.15rem',
  },
  headerActions: {
    display: 'flex',
    gap: '0.6rem',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  successAlert: {
    background: 'rgba(16, 185, 129, 0.14)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: '#34d399',
    padding: '0.7rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  errorAlert: {
    background: 'rgba(239, 68, 68, 0.14)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#f87171',
    padding: '0.7rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  emptyState: {
    padding: '3.5rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '0.9rem',
  },
  panel: {
    padding: '1.3rem 1.45rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  sectionTitle: {
    fontSize: '1.08rem',
    fontWeight: '700',
    color: '#f3f4f6',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.84rem',
  },
  th: {
    textAlign: 'left',
    padding: '0.55rem 0.65rem',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
    color: '#9ca3af',
    fontWeight: '600',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '0.6rem 0.65rem',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
    color: '#e2e8f0',
  },
  noteLine: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.4rem',
    fontSize: '0.77rem',
    color: '#94a3b8',
    lineHeight: 1.4,
  },
  metaBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.74rem',
    fontWeight: '600',
    padding: '0.22rem 0.6rem',
    borderRadius: '9999px',
    background: 'rgba(99, 102, 241, 0.14)',
    color: '#c7d2fe',
    border: '1px solid rgba(99, 102, 241, 0.28)',
  },
  subNoteBox: {
    fontSize: '0.79rem',
    color: '#94a3b8',
    padding: '0.55rem 0.75rem',
    borderRadius: '6px',
    background: 'rgba(15, 23, 42, 0.55)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
  },
  accCompareBar: {
    marginTop: '0.5rem',
    paddingTop: '0.65rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
  },
  progressTrack: {
    width: '100%',
    height: '8px',
    borderRadius: '9999px',
    background: 'rgba(239, 68, 68, 0.35)',
    overflow: 'hidden',
  },
  toggleChip: {
    padding: '0.28rem 0.65rem',
    fontSize: '0.76rem',
    fontWeight: '600',
    borderRadius: '6px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    background: 'rgba(255, 255, 255, 0.04)',
    color: '#9ca3af',
    cursor: 'pointer',
  },
  toggleChipActive: {
    background: 'rgba(99, 102, 241, 0.2)',
    color: '#e0e7ff',
    borderColor: 'rgba(99, 102, 241, 0.45)',
  },
  topicBadgeRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 0.85rem',
    borderRadius: '8px',
    background: 'rgba(15, 23, 42, 0.65)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    flexWrap: 'wrap',
  },
  insightCard: {
    padding: '0.9rem 1rem',
    borderRadius: '10px',
    background: 'rgba(15, 23, 42, 0.68)',
    border: '1px solid rgba(255, 255, 255, 0.07)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  insightCat: {
    fontSize: '0.68rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: '#a5b4fc',
  },
  insightTitle: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  insightDetail: {
    fontSize: '0.82rem',
    color: '#9ca3af',
    lineHeight: 1.45,
  },
  suggestionsBox: {
    marginTop: '0.4rem',
    padding: '0.85rem 1.05rem',
    borderRadius: '8px',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.28)',
  },
};

export default CodingReportPage;
