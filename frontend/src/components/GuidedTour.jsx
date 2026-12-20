import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { X, ChevronLeft, ChevronRight, Compass } from 'lucide-react';
import { TOUR_COMPLETED_STORAGE_KEY } from '../i18n';

const TOUR_STEP_DEFS = [
  { key: 'dashboard', selector: '[data-tour="nav-dashboard"]' },
  { key: 'profiles', selector: '[data-tour="nav-profiles"]' },
  { key: 'submissions', selector: '[data-tour="nav-submissions"]' },
  { key: 'practicePlan', selector: '[data-tour="nav-practice-plan"]' },
  { key: 'topicMastery', selector: '[data-tour="nav-topic-mastery"]' },
  { key: 'chat', selector: '[data-tour="nav-chat"]' },
];

export const hasCompletedTour = () => {
  try {
    return localStorage.getItem(TOUR_COMPLETED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const markTourCompleted = () => {
  try {
    localStorage.setItem(TOUR_COMPLETED_STORAGE_KEY, 'true');
  } catch {
    // ignore storage errors
  }
};

/**
 * Accessible, React-19-compatible, mobile-friendly Guided Onboarding Tour.
 * - Localized in English, Telugu, and Hindi via react-i18next.
 * - Skips missing/unavailable target selectors gracefully without crashing.
 * - Supports Keyboard: Tab, Shift+Tab, Enter/Space, Escape to close.
 * - Persists completion in localStorage so it never re-forces after completion.
 */
const GuidedTour = ({ isOpen, onClose, onNavigate }) => {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const availableSteps = useMemo(() => {
    if (!isOpen || typeof document === 'undefined') return [];
    const found = TOUR_STEP_DEFS.filter((step) => {
      const el = document.querySelector(step.selector);
      return Boolean(el);
    });
    // Fallback to all steps as centered cards if sidebar is collapsed off-screen on mobile
    return found.length > 0 ? found : TOUR_STEP_DEFS;
  }, [isOpen]);

  const currentStep = availableSteps[stepIndex] || null;

  const measureTarget = useCallback(() => {
    if (!isOpen || !currentStep || typeof document === 'undefined') {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(currentStep.selector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const isVisible =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.right > 0 &&
      rect.left < window.innerWidth;
    setTargetRect(isVisible ? rect : null);
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen) return undefined;
    setStepIndex(0);
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    measureTarget();
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, measureTarget]);

  const finishTour = useCallback(() => {
    markTourCompleted();
    if (onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishTour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, finishTour]);

  if (!isOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === availableSteps.length - 1;

  const handleNext = () => {
    if (isLast) {
      finishTour();
      if (onNavigate) onNavigate('dashboard');
      return;
    }
    setStepIndex((i) => Math.min(availableSteps.length - 1, i + 1));
  };

  const handleBack = () => {
    setStepIndex((i) => Math.max(0, i - 1));
  };

  // Clamp tooltip inside mobile and desktop viewports
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  let cardStyle = {
    position: 'fixed',
    zIndex: 1002,
    width: 'min(360px, calc(100vw - 24px))',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
  };

  if (!isMobile && targetRect) {
    const leftPos = Math.min(
      Math.max(16, targetRect.right + 14),
      window.innerWidth - 376
    );
    const topPos = Math.min(
      Math.max(16, targetRect.top - 8),
      window.innerHeight - 250
    );
    cardStyle = {
      position: 'fixed',
      zIndex: 1002,
      width: '356px',
      left: `${leftPos}px`,
      top: `${topPos}px`,
    };
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
      aria-describedby="guided-tour-desc"
      style={styles.overlay}
    >
      {/* Highlight ring around target when visible */}
      {!isMobile && targetRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            zIndex: 1001,
            top: `${targetRect.top - 4}px`,
            left: `${targetRect.left - 4}px`,
            width: `${targetRect.width + 8}px`,
            height: `${targetRect.height + 8}px`,
            borderRadius: '10px',
            border: '2px solid #38bdf8',
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.62)',
            pointerEvents: 'none',
          }}
        />
      )}

      <div className="glass-panel" style={{ ...styles.card, ...cardStyle }}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Compass size={18} color="#38bdf8" aria-hidden="true" />
            <span style={styles.stepBadge}>
              {t('tour.stepCounter', {
                current: stepIndex + 1,
                total: availableSteps.length,
              })}
            </span>
          </div>
          <button
            type="button"
            onClick={finishTour}
            aria-label={t('tour.skip')}
            style={styles.closeBtn}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <h2 id="guided-tour-title" style={styles.title}>
          {t(`tour.steps.${currentStep.key}.title`)}
        </h2>
        <p id="guided-tour-desc" style={styles.desc}>
          {t(`tour.steps.${currentStep.key}.content`)}
        </p>

        {/* Progress dots (with aria-hidden since text counter already announces step) */}
        <div style={styles.dots} aria-hidden="true">
          {availableSteps.map((s, idx) => (
            <span
              key={s.key}
              style={{
                ...styles.dot,
                backgroundColor: idx === stepIndex ? '#38bdf8' : 'rgba(255,255,255,0.2)',
                width: idx === stepIndex ? '18px' : '7px',
              }}
            />
          ))}
        </div>

        <div style={styles.footer}>
          <button
            type="button"
            onClick={finishTour}
            style={styles.skipBtn}
          >
            {t('tour.skip')}
          </button>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {!isFirst && (
              <button
                type="button"
                onClick={handleBack}
                className="btn-secondary"
                style={{ padding: '0.4rem 0.7rem', fontSize: '0.8rem', minHeight: '36px' }}
              >
                <ChevronLeft size={14} aria-hidden="true" />
                {t('tour.back')}
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', minHeight: '36px' }}
            >
              {isLast ? t('tour.finish') : t('tour.next')}
              {!isLast && <ChevronRight size={14} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
  },
  card: {
    padding: '1.15rem 1.25rem',
    backgroundColor: '#0f172a',
    border: '1px solid rgba(56, 189, 248, 0.45)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.7rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepBadge: {
    fontSize: '0.74rem',
    fontWeight: '700',
    color: '#38bdf8',
    letterSpacing: '0.03em',
  },
  closeBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.16)',
    color: '#f9fafb',
    borderRadius: '6px',
    width: '32px',
    height: '32px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#f9fafb',
  },
  desc: {
    fontSize: '0.85rem',
    color: '#cbd5e1',
    lineHeight: 1.5,
  },
  dots: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  dot: {
    height: '7px',
    borderRadius: '999px',
    transition: 'all 0.2s ease',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.2rem',
    flexWrap: 'wrap',
  },
  skipBtn: {
    background: 'transparent',
    border: 'none',
    color: '#cbd5e1',
    fontSize: '0.8rem',
    textDecoration: 'underline',
    cursor: 'pointer',
    minHeight: '36px',
    padding: '0 0.25rem',
  },
};

export default GuidedTour;
