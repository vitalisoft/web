const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const readline = require('node:readline');

const projectRoot = path.resolve(__dirname, '../..');
const stateDir = path.join(projectRoot, '.mcp-output', 'codex-usage');
const snapshotPath = path.join(stateDir, 'status.json');
const thresholds = [50, 30, 10];
const staleAfterMs = 180000;

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2));
  fs.renameSync(temporary, file);
}

function normaliseLimits(result) {
  const bucket = result.rateLimitsByLimitId?.codex || result.rateLimits;
  if (!bucket || (bucket.limitId && bucket.limitId !== 'codex')) {
    throw new Error('Codex usage bucket is unavailable');
  }
  const windows = [];
  for (const raw of [bucket.primary, bucket.secondary]) {
    if (!raw || typeof raw.usedPercent !== 'number' || !Number.isFinite(raw.usedPercent)) continue;
    const id = raw.windowDurationMins === 300 ? 'fiveHour' : raw.windowDurationMins === 10080 ? 'weekly' : null;
    if (!id) continue;
    windows.push({
      id,
      label: id === 'fiveHour' ? '5 часов' : 'Неделя',
      remaining: Math.round(Math.max(0, Math.min(100, 100 - raw.usedPercent)) * 10) / 10,
      resetsAt: Number.isFinite(raw.resetsAt) ? raw.resetsAt : null,
    });
  }
  if (!windows.length) throw new Error('Expected usage windows are unavailable');
  return windows;
}

function updateSnapshot(previous, windows, now = Date.now()) {
  const next = { updatedAt: new Date(now).toISOString(), connected: true, windows: [], alerts: [], notificationPeriods: [...(previous?.notificationPeriods || [])] };
  for (const window of windows) {
    const old = (previous?.notificationPeriods || previous?.windows || []).find(item => item.id === window.id && item.resetsAt === window.resetsAt);
    const notified = new Set(old?.notified || []);
    const crossed = thresholds.filter(threshold => window.remaining <= threshold && !notified.has(threshold));
    // Missing or expired reset data is not reliable enough to trigger a warning.
    if (window.resetsAt > now / 1000 && crossed.length) {
      crossed.forEach(threshold => notified.add(threshold));
      const threshold = Math.min(...crossed);
      next.alerts.push({
        id: `${window.id}:${window.resetsAt}:${threshold}`,
        windowId: window.id, label: window.label, threshold,
        remaining: window.remaining, resetsAt: window.resetsAt,
      });
    }
    next.windows.push({ ...window, notified: [...notified] });
    next.notificationPeriods = next.notificationPeriods.filter(item => item.id !== window.id || item.resetsAt !== window.resetsAt);
    next.notificationPeriods.push({ id: window.id, resetsAt: window.resetsAt, notified: [...notified] });
  }
  const currentPeriods = new Set(next.windows.map(window => `${window.id}:${window.resetsAt}`));
  next.alerts = [...(previous?.alerts || []).filter(alert => currentPeriods.has(`${alert.windowId}:${alert.resetsAt}`)), ...next.alerts].slice(-12);
  next.notificationPeriods = next.notificationPeriods.slice(-8);
  return next;
}

function isFresh(snapshot, now = Date.now()) {
  const age = now - Date.parse(snapshot?.updatedAt);
  return snapshot?.connected === true && Number.isFinite(age) && age >= -5000 && age < staleAfterMs;
}

function summary(snapshot) {
  return (snapshot.windows || []).map(window => window.resetsAt && window.resetsAt <= Date.now() / 1000
    ? `${window.label}: ожидается обновление после сброса`
    : `${window.label}: осталось ${window.remaining}%`).join(' · ');
}

function takeHookAlerts(snapshot) {
  fs.mkdirSync(stateDir, { recursive: true });
  const lock = path.join(stateDir, 'hook.lock');
  try { fs.mkdirSync(lock); } catch {
    try {
      if (Date.now() - fs.statSync(lock).mtimeMs < 30000) return [];
      fs.rmdirSync(lock);
      fs.mkdirSync(lock);
    } catch { return []; }
  }
  try {
    const file = path.join(stateDir, 'hook-delivered.json');
    const delivered = new Set(readJson(file, []));
    const pending = (snapshot.alerts || []).filter(alert => !delivered.has(alert.id) && alert.resetsAt > Date.now() / 1000);
    if (!pending.length) return [];
    const latestByWindow = new Map();
    for (const alert of pending) latestByWindow.set(alert.windowId, alert);
    pending.forEach(alert => delivered.add(alert.id));
    writeJson(file, [...delivered].slice(-24));
    return [...latestByWindow.values()];
  } finally { fs.rmdirSync(lock); }
}

async function hook() {
  let event;
  try { event = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return console.log('{}'); }
  if (event.hook_event_name === 'SessionStart') {
    const window = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-STA', '-WindowStyle', 'Hidden', '-File', path.join(__dirname, 'usage-status.ps1')], {
      windowsHide: true, detached: true, stdio: 'ignore',
    });
    window.on('error', () => {});
    window.unref();
  }
  const snapshot = readJson(snapshotPath, null);
  if (!isFresh(snapshot)) return console.log('{}');
  const output = {};
  const alerts = takeHookAlerts(snapshot);
  if (alerts.length) output.systemMessage = 'Лимиты Codex: ' + alerts.map(alert => `${alert.label}: осталось ${alert.remaining}% (порог ${alert.threshold}%)`).join('; ');
  if (['SessionStart', 'UserPromptSubmit'].includes(event.hook_event_name)) {
    output.hookSpecificOutput = {
      hookEventName: event.hook_event_name,
      additionalContext: `Остаток лимитов Codex на ${snapshot.updatedAt}: ${summary(snapshot)}. Это данные сервиса, обновляемые раз в минуту.`,
    };
  }
  console.log(JSON.stringify(output));
}

class UsageClient {
  constructor() { this.nextId = 0; this.pending = new Map(); }
  async connect() {
    if (this.ready) return this.ready;
    this.child = spawn('codex', ['app-server', '--listen', 'stdio://'], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    this.child.stdin.on('error', () => {});
    this.child.stderr.resume();
    this.lines = readline.createInterface({ input: this.child.stdout });
    this.lines.on('line', line => {
      let message;
      try { message = JSON.parse(line); } catch { return; }
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error('Usage request failed'));
      else request.resolve(message.result);
    });
    const stopped = () => {
      for (const request of this.pending.values()) { clearTimeout(request.timer); request.reject(new Error('Usage connection closed')); }
      this.pending.clear();
      this.ready = null;
    };
    this.child.on('error', stopped);
    this.child.on('exit', stopped);
    this.ready = this.request('initialize', { clientInfo: { name: 'codex_usage_monitor', version: '1.0.0' } }).then(() => {
      this.child.stdin.write(JSON.stringify({ method: 'initialized', params: {} }) + '\n');
    });
    return this.ready;
  }
  request(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this.nextId;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('Usage request timed out')); }, 20000);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(JSON.stringify({ id, method, ...(params ? { params } : {}) }) + '\n');
    });
  }
  async read() { await this.connect(); return this.request('account/rateLimits/read'); }
  close() {
    const child = this.child;
    if (!child || child.exitCode !== null) return;
    child.stdin.end();
    const timer = setTimeout(() => child.kill(), 1000);
    child.once('exit', () => clearTimeout(timer));
  }
}

async function monitor() {
  let client = new UsageClient();
  let busy = false;
  let stopping = false;
  async function refresh() {
    if (busy || stopping) return;
    busy = true;
    try {
      const windows = normaliseLimits(await client.read());
      writeJson(snapshotPath, updateSnapshot(readJson(snapshotPath, null), windows));
    } catch {
      const old = readJson(snapshotPath, { windows: [], alerts: [] });
      writeJson(snapshotPath, { ...old, connected: false, lastErrorAt: new Date().toISOString() });
      client.close();
      client = new UsageClient();
    } finally { busy = false; }
  }
  const timer = setInterval(refresh, 60000);
  function stop() {
    if (stopping) return;
    stopping = true;
    clearInterval(timer);
    client.close();
    process.stdin.pause();
  }
  readline.createInterface({ input: process.stdin }).on('line', line => {
    if (line.trim() === 'stop') stop();
    if (line.trim() === 'refresh') refresh();
  }).on('close', stop);
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  await refresh();
}

module.exports = { normaliseLimits, updateSnapshot, isFresh, summary, UsageClient };
if (require.main === module) {
  const mode = process.argv[2];
  (async () => {
    if (mode === 'hook') return hook();
    if (mode === 'monitor') return monitor();
    if (mode === 'read') {
      const client = new UsageClient();
      try { console.log(JSON.stringify({ updatedAt: new Date().toISOString(), windows: normaliseLimits(await client.read()) })); }
      finally { client.close(); }
      return;
    }
    throw new Error('Use hook, monitor, or read');
  })().catch(() => {
    if (mode === 'hook') console.log('{}');
    else { console.error('Codex usage monitor could not start'); process.exitCode = 1; }
  });
}
