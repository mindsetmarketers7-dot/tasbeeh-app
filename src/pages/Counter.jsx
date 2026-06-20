import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { DHIKR } from '../data/dhikr';
import { saveSession, getDeviceId } from '../utils/storage';
import { supabase } from '../lib/supabase';
import './Counter.css';

const RADIUS = 96;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SZ = 240;
const CX = SZ / 2;

export default function Counter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = parseInt(searchParams.get('dhikr') ?? '0', 10);
  const initial = isNaN(parsed) || parsed < 0 || parsed > 3 ? 0 : parsed;

  const [dhikrIndex, setDhikrIndex] = useState(initial);
  const [count, setCount] = useState(0);
  const [round, setRound] = useState(1);
  const [isFlashing, setIsFlashing] = useState(false);
  const [showComplete, setShowComplete] = useState(false);

  const dhikr = DHIKR[dhikrIndex];
  const isHussain = dhikr.variant === 'hussain';
  const accentColor = isHussain ? 'var(--hussain-red)' : 'var(--gold)';

  function selectDhikr(i) {
    setDhikrIndex(i);
    setCount(0);
    setRound(1);
    setIsFlashing(false);
    setShowComplete(false);
    setSearchParams({ dhikr: i }, { replace: true });
  }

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
    setCount(0);
    setIsFlashing(false);
  }

  // Trigger flash when target is hit
  useEffect(() => {
    if (count === dhikr.target && !isFlashing && !showComplete) {
      setIsFlashing(true);
    }
  }, [count, dhikr.target, isFlashing, showComplete]);

  // Advance round or show completion after flash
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
          }]).catch(() => {});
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
      {/* Dhikr selector chips */}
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

      {/* Dhikr label */}
      <div className="counter-label">
        <div className="counter-arabic arabic">{dhikr.arabic}</div>
        <div className="counter-name">{dhikr.name}</div>
      </div>

      {/* Progress ring — tap anywhere to count */}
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
          {/* Track */}
          <circle
            cx={CX} cy={CX} r={RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth="10"
          />
          {/* Progress arc */}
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
          {/* Count number */}
          <text
            x={CX} y={CX - 8}
            textAnchor="middle" dominantBaseline="middle"
            className="ring-count"
          >
            {count}
          </text>
          {/* "of N" */}
          <text
            x={CX} y={CX + 30}
            textAnchor="middle" dominantBaseline="middle"
            className="ring-of"
          >
            of {dhikr.target}
          </text>
        </svg>
      </div>

      {/* Round indicator */}
      <div className="round-pill">
        Round {round} of {dhikr.rounds}
      </div>

      {/* Undo + Reset */}
      <div className="counter-controls">
        <button className="ctrl-btn" onClick={handleUndo} disabled={count === 0 || isFlashing}>
          Undo
        </button>
        <button className="ctrl-btn" onClick={handleReset} disabled={count === 0 || isFlashing}>
          Reset
        </button>
      </div>

      {/* Completion overlay — portal to body so it truly covers full viewport */}
      {showComplete && createPortal(
        <div className="overlay" onClick={handleDismiss}>
          <div className="overlay-inner" onClick={e => e.stopPropagation()}>
            <div className="overlay-arabic arabic">اَلْحَمْدُ لِلّٰهِ</div>
            <div className="overlay-complete">Complete</div>
            <button className="overlay-btn" onClick={handleDismiss}>
              Continue
            </button>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
