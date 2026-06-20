const DEVICE_KEY = 'tasbeeh_device_id';
const SESSIONS_KEY = 'tasbeeh_sessions';
const ACTIVE_KEYS = {
  dhikr: 'tasbeeh_active_dhikr',
  count: 'tasbeeh_active_count',
  round: 'tasbeeh_active_round',
};
const CUSTOM_KEY = 'tasbeeh_custom';
const PRESET_OVERRIDES_KEY = 'tasbeeh_preset_overrides';

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── Device ID ────────────────────────────────────────────────────────────────

export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = uuid();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

// ── Completed sessions ───────────────────────────────────────────────────────

export function saveSession({ dhikr_name, dhikr_arabic, count, target, rounds }) {
  let sessions = getSessions();
  sessions.push({
    device_id: getDeviceId(),
    dhikr_name,
    dhikr_arabic,
    count,
    target,
    rounds,
    completed_at: new Date().toISOString(),
  });
  if (sessions.length > 500) sessions = sessions.slice(sessions.length - 500);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS_KEY)) || [];
  } catch {
    return [];
  }
}

// ── Active (in-progress) session ─────────────────────────────────────────────

export function saveActiveSession(dhikrName, count, round) {
  localStorage.setItem(ACTIVE_KEYS.dhikr, dhikrName);
  localStorage.setItem(ACTIVE_KEYS.count, String(count));
  localStorage.setItem(ACTIVE_KEYS.round, String(round));
}

export function getActiveSession() {
  const dhikrName = localStorage.getItem(ACTIVE_KEYS.dhikr);
  if (!dhikrName) return null;
  return {
    dhikrName,
    count: parseInt(localStorage.getItem(ACTIVE_KEYS.count) ?? '0', 10),
    round: parseInt(localStorage.getItem(ACTIVE_KEYS.round) ?? '1', 10),
  };
}

export function clearActiveSession() {
  Object.values(ACTIVE_KEYS).forEach(k => localStorage.removeItem(k));
}

// ── Custom dhikr ─────────────────────────────────────────────────────────────

export function getCustomDhikr() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY)) || [];
  } catch {
    return [];
  }
}

export function addCustomDhikr({ name, arabic, target, rounds, color }) {
  const list = getCustomDhikr();
  const item = { id: uuid(), name, arabic, target: Number(target), rounds: Number(rounds), color: color || '#1A3A2A' };
  list.push(item);
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
  return item;
}

// ── Preset overrides ─────────────────────────────────────────────────────────

export function getPresetOverrides() {
  try {
    return JSON.parse(localStorage.getItem(PRESET_OVERRIDES_KEY)) || {};
  } catch {
    return {};
  }
}

export function savePresetOverride(dhikrName, override) {
  const overrides = getPresetOverrides();
  overrides[dhikrName] = override;
  localStorage.setItem(PRESET_OVERRIDES_KEY, JSON.stringify(overrides));
}

export function clearPresetOverride(dhikrName) {
  const overrides = getPresetOverrides();
  delete overrides[dhikrName];
  localStorage.setItem(PRESET_OVERRIDES_KEY, JSON.stringify(overrides));
}

export function deleteCustomDhikr(id) {
  const list = getCustomDhikr().filter(d => d.id !== id);
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
}
