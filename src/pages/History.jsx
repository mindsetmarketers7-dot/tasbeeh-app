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

async function fetchSessions() {
  const deviceId = getDeviceId();
  const local = getSessions().sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('device_id', deviceId)
        .order('completed_at', { ascending: false });
      console.log('[Tasbeeh] History fetch — data:', data, 'error:', error);
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.error('[Tasbeeh] History fetch exception:', err);
    }
  }

  // Fall back to localStorage (also used when Supabase returns 0 rows)
  return local;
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
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions().then(data => {
      setSessions(data || []);
      setLoading(false);
    });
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
          <div className="stat-value">{loading ? '—' : todayTotal.toLocaleString()}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : weekTotal.toLocaleString()}</div>
          <div className="stat-label">This Week</div>
        </div>
      </div>

      {/* 7-day chart */}
      <WeeklyChart sessions={sessions} />

      {/* Session list */}
      <div className="sessions-header">Recent Sessions</div>

      {loading ? (
        <div className="sessions-empty">Loading…</div>
      ) : sessions.length === 0 ? (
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
