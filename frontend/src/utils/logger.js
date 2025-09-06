// Simple logger utility for frontend (logs to sessionStorage, not console)
export default function logger(event, data) {
  const logs = JSON.parse(sessionStorage.getItem('logs') || '[]');
  logs.push({ time: new Date().toISOString(), event, data });
  sessionStorage.setItem('logs', JSON.stringify(logs));
}
