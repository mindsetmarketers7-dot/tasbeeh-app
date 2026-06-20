const DEVICE_KEY = 'tasbeeh_device_id';
const SESSIONS_KEY = 'tasbeeh_sessions';

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = uuid();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function saveSession({ dhikr_name, dhikr_arabic, count, target, rounds }) {
  const sessions = getSessions();
  sessions.push({
    device_id: getDeviceId(),
    dhikr_name,
    dhikr_arabic,
    count,
    target,
    rounds,
    completed_at: new Date().toISOString(),
  });
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS_KEY)) || [];
  } catch {
    return [];
  }
}
