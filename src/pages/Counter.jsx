import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { DHIKR } from '../data/dhikr';
import { saveSession, getDeviceId, saveActiveSession, getActiveSession, clearActiveSession, getPresetOverrides } from '../utils/storage';
import { supabase } from '../lib/supabase';
import './Counter.css';

const RADIUS = 96;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SZ = 240;
const CX = SZ / 2;

export default function Counter() {
  const [searchParams, setSearchParams] = useSearchParams();

  // ── Resolve dhikr (preset or custom) ────────────────────────────────────────
  const mode = searchParams.get('mode');
  const isCustomMode = mode === 'custom';

  const parsed = parseInt(searchParams.get('dhikr') ?? '0', 10);
  const initialIndex = isNaN(parsed) || parsed < 0 || parsed > 3 ? 0 : parsed;

  const effectiveDhikr = isCustomMode ? {
    id: 'custom',
    arabic: searchParams.get('arabic') ?? '',
    name: searchParams.get('name') ?? 'Custom Tasbeeh',
    target: Math.max(1, parseInt(searchParams.get('target') ?? '100', 10)),
    rounds: Math.max(1, parseInt(searchParams.get('rounds') ?? '1', 10)),
    variant: searchParams.get('variant') ?? 'gold',
  } : DHIKR[initialIndex];

  // ── Resume check (runs on every render but useState only uses first value) ───
  const saved = getActiveSession();
  const canResume = !!(saved && saved.dhikrName === effectiveDhikr.name && saved.count > 0);

  // ── State ────────────────────────────────────────────────────────────────────
  const [dhikrIndex, setDhikrIndex] = useState(initialIndex);
  const [count, setCount] = useState(canResume ? saved.count : 0);
  const [round, setRound] = useState(canResume ? saved.round : 1);
  const [showResumeBanner, setShowResumeBanner] = useState(canResume);
  const [isFlashing, setIsFlashing] = useState(false);
  const [showComplete, setShowComplete] = useState(false);

  const dhikr = isCustomMode ? effectiveDhikr : (() => {
    const base = DHIKR[dhikrIndex];
    const ovr = getPresetOverrides()[base.name] || {};
    return { ...base, target: ovr.target || base.target, rounds: ovr.rounds || base.rounds };
  })();
  const isHussain = dhikr.variant === 'hussain';
  const accentColor = isHussain ? 'var(--hussain-red)' : 'var(--gold)';

  // ── Persist active session on every count/round change ───────────────────────
  useEffect(() => {
    if (!showComplete && (count > 0 || round > 1)) {
      saveActiveSession(dhikr.name, count, round);
    }
  }, [count, round, dhikr.name, showComplete]);

  // ── Chip selector (preset mode only) ────────────────────────────────────────
  function selectDhikr(i) {
    clearActiveSession();
    setDhikrIndex(i);
    setCount(0);
    setRound(1);
    setIsFlashing(false);
    setShowComplete(false);
    setShowResumeBanner(false);
    setSearchParams({ dhikr: i }, { replace: true });
  }

  function dismissResume() {
    clearActiveSession();
    setShowResumeBanner(false);
    setCount(0);
    setRound(1);
  }

  // ── Tap handlers ─────────────────────────────────────────────────────────────
  function handleTap() {
    if (isFlashing || showComplete) return;
    setCount(c => Math.min(c + 1, dhikr.target));
  }

  function handleUndo() {
    if (isFlashing || showComplete) return;
    setCount(c => Math.max(0, c - 1));
  }

  function handleReset() {
    if (showComplete) return;
    clearActiveSession();
    setCount(0);
    setIsFlashing(false);
    setShowResumeBanner(false);
  }

  // ── Trigger flash when target is hit ─────────────────────────────────────────
  useEffect(() => {
    if (count === dhikr.target && !isFlashing && !showComplete) {
      setIsFlashing(true);
    }
  }, [count, dhikr.target, isFlashing, showComplete]);

  // ── Advance round or complete after flash ────────────────────────────────────
  useEffect(() => {
    if (!isFlashing) return;
    const t = setTimeout(() => {
      if (round < dhikr.rounds) {
        setRound(r => r + 1);
        setCount(0);
        setIsFlashing(false);
      } else {
        setIsFlashing(false);
        setShowComplete(true);
        clearActiveSession();
        const sessionData = {
          dhikr_name: dhikr.name,
          dhikr_arabic: dhikr.arabic,
          count: dhikr.target,
          target: dhikr.target,
          rounds: dhikr.rounds,
        };
        saveSession(sessionData);
        if (supabase) {
          supabase.from('sessions').insert([{
            device_id: getDeviceId(),
            ...sessionData,
            completed_at: new Date().toISOString(),
          }]).then(({ data, error }) => {
            console.log('[Tasbeeh] Supabase insert — data:', data, 'error:', error);
          }).catch(err => console.error('[Tasbeeh] Supabase exception:', err));
        }
      }
    }, 700);
    return () => clearTimeout(t);
  }, [isFlashing, round, dhikr]);

  function handleDismiss() {
    setShowComplete(false);
    setCount(0);
    setRound(1);
  }

  const progress = count / dhikr.target;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <main className="page counter-page">
      {/* Resume banner */}
      {showResumeBanner && !showComplete && (
        <div className="resume-banner">
          <span className="resume-text">Resuming {dhikr.name} — tap to continue</span>
          <button className="resume-dismiss" onClick={dismissResume}>Start fresh</button>
        </div>
      )}

      {/* Chips — preset mode only */}
      {!isCustomMode && (
        <div className="chips">
          {DHIKR.map((d, i) => (
            <button
              key={d.id}
              className={[
                'chip',
                dhikrIndex === i ? 'chip--active' : '',
                d.variant === 'hussain' ? 'chip--hussain' : '',
              ].join(' ')}
              onClick={() => selectDhikr(i)}
            >
              {d.name}
            </button>
          ))}
        </div>
      )}

      {/* Dhikr label */}
      <div className="counter-label">
        {dhikr.arabic && (
          <div className="counter-arabic arabic">{dhikr.arabic}</div>
        )}
        <div className="counter-name">{dhikr.name}</div>
      </div>

      {/* Progress ring */}
      <div
        className="ring-touch"
        onClick={handleTap}
        role="button"
        tabIndex={0}
        onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && handleTap()}
        aria-label={`Count. Current: ${count} of ${dhikr.target}`}
      >
        <svg
          viewBox={`0 0 ${SZ} ${SZ}`}
          className={`ring-svg${isFlashing ? ' ring-svg--flash' : ''}`}
        >
          <circle cx={CX} cy={CX} r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="10" />
          <circle
            className="ring-progress"
            cx={CX} cy={CX} r={RADIUS}
            fill="none"
            stroke={accentColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${CX} ${CX})`}
          />
          <text x={CX} y={CX - 8} textAnchor="middle" dominantBaseline="middle" className="ring-count">
            {count}
          </text>
          <text x={CX} y={CX + 30} textAnchor="middle" dominantBaseline="middle" className="ring-of">
            of {dhikr.target}
          </text>
        </svg>
      </div>

      <div className="round-pill">Round {round} of {dhikr.rounds}</div>

      <div className="counter-controls">
        <button className="ctrl-btn" onClick={handleUndo} disabled={count === 0 || isFlashing}>
          Undo
        </button>
        <button className="ctrl-btn" onClick={handleReset} disabled={count === 0 || isFlashing}>
          Reset
        </button>
      </div>

      {showComplete && createPortal(
        <div className="overlay" onClick={handleDismiss}>
          <div className="overlay-inner" onClick={e => e.stopPropagation()}>
            <div className="overlay-arabic arabic">اَلْحَمْدُ لِلّٰهِ</div>
            <div className="overlay-complete">Complete</div>
            <button className="overlay-btn" onClick={handleDismiss}>Continue</button>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
