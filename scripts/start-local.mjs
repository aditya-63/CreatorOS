import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';

if (!existsSync('dist/index.html')) {
  console.error('Run npm run build before starting the production app.');
  process.exit(1);
}

const children = new Set();
function launch(command, args, env) {
  const child = spawn(command, args, { env, stdio: 'inherit', windowsHide: true });
  children.add(child);
  child.on('close', () => children.delete(child));
  return child;
}
const stop = () => { for (const child of children) child.kill(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('exit', stop);

const executable = resolve('.data/ollaya/bin/ollaya.exe');
const reachable = await fetch('http://127.0.0.1:11435/api/version', { signal: AbortSignal.timeout(1200) }).then(() => true, () => false);
if (process.platform === 'win32' && existsSync(executable) && !reachable) {
  const daemon = launch(executable, ['serve'], {
    ...process.env,
    OLLAYA_HOST: '127.0.0.1:11435',
    OLLAYA_MODELS: process.env.OLLAYA_MODELS || resolve('.data/ollaya-models'),
  });
  daemon.on('error', error => console.error('Ollaya failed to start:', error.message));
}
const app = launch(process.execPath, ['server.mjs'], process.env);
app.on('error', error => { console.error(error.message); process.exit(1); });
app.on('exit', code => process.exit(code || 0));
