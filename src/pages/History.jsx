import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { getDeviceId, getSessions } from '../utils/storage';
import './History.css';

// ── Helpers ──────────────────────────────────────────────────────────────────

function dateKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const yest = new Date(now);
  yest.setDate(yest.getDate() - 1);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === yest.toDateString()) return `Yesterday, ${time}`;
  return (
    d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) +
    `, ${time}`
  );
}

function sessionKey(s) {
  return `${new Date(s.completed_at).toISOString().slice(0, 19)}_${s.dhikr_name}`;
}

function mergeSessions(primary, secondary) {
  const seen = new Set(primary.map(sessionKey));
  const merged = [...primary];
  for (const s of secondary) {
    const k = sessionKey(s);
    if (!seen.has(k)) { seen.add(k); merged.push(s); }
  }
  return merged.sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
}

// ── Weekly chart ─────────────────────────────────────────────────────────────

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BAR_MAX_H = 80;

function WeeklyChart({ sessions }) {
  const today = new Date();
  const todayKey = dateKey(today);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const totals = {};
  sessions.forEach(s => {
    const k = dateKey(new Date(s.completed_at));
    totals[k] = (totals[k] || 0) + s.count * s.rounds;
  });

  const dayData = days.map(d => ({ d, total: totals[dateKey(d)] || 0 }));
  const maxTotal = Math.max(...dayData.map(x => x.total), 1);

  return (
    <div className="chart">
      <div className="chart-bars">
        {dayData.map(({ d, total }) => {
          const isToday = dateKey(d) === todayKey;
          const barH = total > 0
            ? Math.max(4, Math.round((total / maxTotal) * BAR_MAX_H))
            : 0;
          return (
            <div key={dateKey(d)} className="chart-col">
              <div className="chart-track">
                <div
                  className={`chart-bar${isToday ? ' chart-bar--today' : ''}`}
                  style={{ height: `${barH}px` }}
                />
              </div>
              <span className={`chart-label${isToday ? ' chart-label--today' : ''}`}>
                {isToday ? 'Today' : DAY_NAMES[d.getDay()]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function History() {
  const [sessions, setSessions] = useState(() =>
    getSessions().sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
  );

  useEffect(() => {
    if (!supabase) return;
    const deviceId = getDeviceId();
    supabase.from('sessions').select('*')
      .eq('device_id', deviceId)
      .order('completed_at', { ascending: false })
      .then(({ data, error }) => {
        console.log('[Tasbeeh] Supabase history — rows:', data?.length ?? 0, 'error:', error);
        if (!error && data && data.length > 0) {
          setSessions(prev => mergeSessions(data, prev));
        }
      })
      .catch(err => console.error('[Tasbeeh] Supabase history exception:', err));
  }, []);

  const todayKey = dateKey(new Date());
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const todayTotal = sessions
    .filter(s => dateKey(new Date(s.completed_at)) === todayKey)
    .reduce((sum, s) => sum + s.count * s.rounds, 0);

  const weekTotal = sessions
    .filter(s => new Date(s.completed_at) >= weekAgo)
    .reduce((sum, s) => sum + s.count * s.rounds, 0);

  return (
    <main className="page history-page">
      {/* Stat cards */}
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-value">{todayTotal.toLocaleString()}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{weekTotal.toLocaleString()}</div>
          <div className="stat-label">This Week</div>
        </div>
      </div>

      {/* 7-day chart */}
      <WeeklyChart sessions={sessions} />

      {/* Session list */}
      <div className="sessions-header">Recent Sessions</div>

      {sessions.length === 0 ? (
        <div className="sessions-empty">No sessions yet. Start counting!</div>
      ) : (
        <div className="sessions-list">
          {sessions.map((s, i) => (
            <div key={s.id ?? i} className="session-row">
              <div className="session-left">
                <span className="session-arabic arabic">{s.dhikr_arabic}</span>
                <span className="session-name">{s.dhikr_name}</span>
              </div>
              <div className="session-right">
                <span className="session-count">{(s.count * s.rounds).toLocaleString()}</span>
                <span className="session-time">{formatTime(s.completed_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
