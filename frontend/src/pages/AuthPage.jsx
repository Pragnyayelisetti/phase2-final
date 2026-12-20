import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Terminal, Shield, Cpu, Lock, User, Mail, ArrowRight, AlertCircle, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validatePasswordPolicy } from '../utils/passwordPolicy';
import { SUPPORTED_LANGUAGES } from '../i18n';

const AuthPage = () => {
  const { t, i18n } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isLogin) {
      if (!email.trim() || !username.trim() || !password) {
        setError(t('auth.fillAllFields'));
        return;
      }
      if (username.trim().length < 3) {
        setError(t('auth.usernameMin'));
        return;
      }
      const pwError = validatePasswordPolicy(password);
      if (pwError) {
        setError(pwError);
        return;
      }
    }

    setLoading(true);

    try {
      if (isLogin) {
        await login(username.trim() || email.trim(), password);
      } else {
        await register(email.trim(), username.trim(), password);
      }
    } catch (err) {
      let msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        msg = msg.map((m) => m.msg || m.message || (typeof m === 'string' ? m : JSON.stringify(m))).join(', ');
      } else if (typeof msg === 'object' && msg !== null) {
        msg = msg.message || msg.msg || JSON.stringify(msg);
      }
      if (!msg) {
        msg = err.message || t('auth.authFailed');
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.container}>
      <div style={styles.langBar}>
        <label htmlFor="auth-ui-language" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#cbd5e1' }}>
          <Globe size={14} color="#38bdf8" aria-hidden="true" />
          <span>{t('app.uiLanguage')}</span>
        </label>
        <select
          id="auth-ui-language"
          value={i18n.resolvedLanguage || i18n.language || 'en'}
          onChange={(e) => i18n.changeLanguage(e.target.value)}
          style={styles.langSelect}
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      <div style={styles.wrapper}>
        {/* Left Column: Project Description */}
        <section style={styles.heroSection}>
          <div style={styles.logoRow}>
            <div style={styles.logoBox} aria-hidden="true">
              <Terminal size={28} color="#818cf8" />
            </div>
            <span style={styles.logoText}>{t('app.brandTitle')}</span>
          </div>

          <h1 style={styles.heroTitle}>
            {t('auth.heroTitleLine1')} <br />
            <span style={styles.heroGradient}>{t('auth.heroTitleLine2')}</span>
          </h1>

          <p style={styles.heroDesc}>{t('auth.heroDesc')}</p>

          <div style={styles.featureGrid}>
            <div style={styles.featureCard}>
              <Cpu size={20} color="#818cf8" aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <h2 style={styles.featureTitle}>{t('auth.featureIsolationTitle')}</h2>
                <p style={styles.featureText}>{t('auth.featureIsolationDesc')}</p>
              </div>
            </div>

            <div style={styles.featureCard}>
              <Shield size={20} color="#38bdf8" aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <h2 style={styles.featureTitle}>{t('auth.featureSyncTitle')}</h2>
                <p style={styles.featureText}>{t('auth.featureSyncDesc')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Auth Form Card */}
        <section className="glass-panel" style={styles.authCard} aria-label={isLogin ? t('auth.signIn') : t('auth.createAccount')}>
          <div style={styles.tabHeader} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => { setIsLogin(true); setError(''); }}
              style={{ ...styles.tabBtn, ...(isLogin ? styles.tabBtnActive : {}) }}
            >
              {t('auth.signIn')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => { setIsLogin(false); setError(''); }}
              style={{ ...styles.tabBtn, ...(!isLogin ? styles.tabBtnActive : {}) }}
            >
              {t('auth.createAccount')}
            </button>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            {error && (
              <div style={styles.errorAlert} role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {!isLogin && (
              <div style={styles.inputGroup}>
                <label htmlFor="auth-email" style={styles.label}>{t('auth.emailLabel')}</label>
                <div style={styles.inputWrapper}>
                  <Mail size={16} color="#cbd5e1" style={styles.inputIcon} aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required={!isLogin}
                    autoComplete="email"
                    className="input-field"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>
            )}

            <div style={styles.inputGroup}>
              <label htmlFor="auth-username" style={styles.label}>
                {isLogin ? t('auth.emailOrUsernameLabel') : t('auth.usernameLabel')}
              </label>
              <div style={styles.inputWrapper}>
                <User size={16} color="#cbd5e1" style={styles.inputIcon} aria-hidden="true" />
                <input
                  id="auth-username"
                  type="text"
                  placeholder={isLogin ? 'tourist / user@example.com' : 'tourist'}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className="input-field"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label htmlFor="auth-password" style={styles.label}>{t('auth.passwordLabel')}</label>
              <div style={styles.inputWrapper}>
                <Lock size={16} color="#cbd5e1" style={styles.inputIcon} aria-hidden="true" />
                <input
                  id="auth-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  className="input-field"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
              {!isLogin && (
                <p style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                  {t('auth.passwordHint')}
                </p>
              )}
            </div>

            <button type="submit" className="btn-primary" disabled={loading} style={styles.submitBtn}>
              {loading ? (
                t('auth.processing')
              ) : (
                <>
                  <span>{isLogin ? t('auth.signInBtn') : t('auth.registerBtn')}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.25rem',
    backgroundColor: '#0b0f19',
    gap: '1rem',
  },
  langBar: {
    width: '100%',
    maxWidth: '1060px',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  langSelect: {
    minHeight: '38px',
    backgroundColor: '#1e293b',
    color: '#f9fafb',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '6px',
    padding: '0.35rem 0.6rem',
    fontSize: '0.82rem',
    cursor: 'pointer',
  },
  wrapper: {
    width: '100%',
    maxWidth: '1060px',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
    gap: '2rem',
    alignItems: 'center',
  },
  heroSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.15rem',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  logoBox: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'rgba(99, 102, 241, 0.18)',
    border: '1px solid rgba(129, 140, 248, 0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: '1.35rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  heroTitle: {
    fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)',
    fontWeight: '700',
    lineHeight: 1.2,
    color: '#f9fafb',
  },
  heroGradient: {
    background: 'linear-gradient(135deg, #a5b4fc, #38bdf8)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroDesc: {
    fontSize: '0.96rem',
    color: '#cbd5e1',
    lineHeight: 1.6,
  },
  featureGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
    gap: '0.85rem',
  },
  featureCard: {
    display: 'flex',
    gap: '0.65rem',
    padding: '0.9rem',
    borderRadius: '10px',
    background: 'rgba(17, 24, 39, 0.75)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
  },
  featureTitle: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  featureText: {
    fontSize: '0.8rem',
    color: '#cbd5e1',
    marginTop: '0.2rem',
  },
  authCard: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.2rem',
  },
  tabHeader: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.45rem',
    padding: '0.3rem',
    borderRadius: '8px',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
  },
  tabBtn: {
    minHeight: '40px',
    borderRadius: '6px',
    border: 'none',
    background: 'transparent',
    color: '#cbd5e1',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '0.88rem',
  },
  tabBtnActive: {
    background: 'linear-gradient(135deg, #4f46e5, #0284c7)',
    color: '#ffffff',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  label: {
    fontSize: '0.82rem',
    fontWeight: '600',
    color: '#f1f5f9',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '0.8rem',
    pointerEvents: 'none',
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid rgba(248, 113, 113, 0.5)',
    color: '#fecaca',
    fontSize: '0.82rem',
  },
  submitBtn: {
    width: '100%',
    minHeight: '44px',
  },
};

export default AuthPage;
