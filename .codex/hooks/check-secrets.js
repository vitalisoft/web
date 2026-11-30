// Project-local Codex guard for the same sensitive names as Claude's hook.
const fs = require('fs');

const deniedNames = new Set(['id_rsa', 'id_ed25519', 'credentials', 'secrets.json']);
const deniedExtensions = ['.pem', '.key', '.p12', '.pfx'];

function reasonForPath(filePath) {
  const parts = String(filePath).replace(/\\/g, '/').toLowerCase().split('/').filter(Boolean);
  const name = parts.at(-1) || '';
  if (parts.includes('.git')) return 'Папка .git защищена хуком.';
  if (name.startsWith('.env') && name !== '.env.example') return `Файл ${name} защищён хуком.`;
  if (deniedNames.has(name) || deniedExtensions.some(ext => name.endsWith(ext))) {
    return `Файл ${name} защищён хуком.`;
  }
  return null;
}

function reasonForCommand(command) {
  const text = String(command);
  if (/(?:^|[\\/\s"'=])\.git(?:[\\/]|\b)/i.test(text)) return 'Команда обращается к папке .git.';
  if (/(?:^|[\\/\s"'=])\.env(?!\.example\b)[\w.-]*/i.test(text)) return 'Команда обращается к файлу .env.';
  if (/(?:^|[\\/\s"'=])(?:id_rsa|id_ed25519|credentials|secrets\.json)(?=$|[\\/\s"'])/i.test(text)) return 'Команда обращается к файлу с секретами.';
  if (/\.(?:pem|key|p12|pfx)(?=$|[\s"'])/i.test(text)) return 'Команда обращается к ключу или сертификату.';
  return null;
}

let data;
try {
  data = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.stderr.write('Хук check-secrets не смог разобрать вход. Действие заблокировано.\n');
  process.exit(2);
}

const input = data.tool_input || {};
let reason = null;
for (const key of ['file_path', 'path', 'filename']) {
  if (typeof input[key] === 'string') reason ||= reasonForPath(input[key]);
}
if (typeof input.command === 'string') reason ||= reasonForCommand(input.command);
if (reason) {
  process.stderr.write(`${reason} Если доступ действительно нужен, открой файл сам в редакторе.\n`);
  process.exit(2);
}
