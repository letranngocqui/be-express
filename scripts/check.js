// Chạy nguyên các script chấm được phát, tự mở/đóng server ở port trống.
// Chỉ dùng database bài tập riêng; các script chấm sẽ nạp lại dữ liệu mẫu.
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { DB_NAME } = require('../server/config');

const root = path.resolve(__dirname, '..');
const evidence = path.join(root, 'docs', 'verification');
const mode = process.argv[2] || 'all';
const modes = ['all', 'core', 'homework', 'comparison'];
if (!modes.includes(mode)) throw new Error(`Chọn: ${modes.join(', ')}`);
if (!DB_NAME.startsWith('express-')) throw new Error('Kiểm thử cần DB_NAME bắt đầu bằng express- để tránh nhầm database bài khác.');

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}

async function stop(server) {
  if (!server?.listening) return;
  server.closeAllConnections();
  await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
}

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function run(script, name, env) {
  let output = '';
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], { cwd: root, env: { ...process.env, ...env }, windowsHide: true });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (data) => { output += data; process.stdout.write(data); });
    child.stderr.on('data', (data) => { output += data; process.stderr.write(data); });
    child.on('error', reject);
    child.on('close', resolve);
  });
  await fs.mkdir(evidence, { recursive: true });
  const heading = `${script} | ${DB_NAME} | ${new Date().toISOString()} | exit ${code}`;
  await fs.writeFile(path.join(evidence, `${name}.txt`), `${heading}\n\n${output}`);
  await fs.writeFile(path.join(evidence, `${name}.html`), `<!doctype html>
<html lang="vi"><meta charset="utf-8"><title>${escapeHtml(script)} — kết quả thực chạy</title>
<style>body{margin:24px;background:#101820;color:#e6edf3;font-family:Consolas,monospace}h1{font-size:22px;color:#72e5ac;margin:0 0 12px}p{font-size:12px;color:#b3c1cd}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.55}</style>
<h1>${escapeHtml(script)} — kết quả thực chạy</h1><p>${escapeHtml(heading)}</p><pre>${escapeHtml(output)}</pre></html>`);
  if (code !== 0) throw new Error(`${script} thất bại (exit ${code}); xem docs/verification/${name}.txt`);
}

async function main() {
  const dataSource = require('../server/data-sources/mongo-data-source');
  const nodeDataSource = require('../node-thuan/data-sources/mongo-data-source');
  let expressServer;
  let nodeServer;
  try {
    await dataSource.connect();
    await require('../server/data-sources/setup-db').setupDb(dataSource.db());
    expressServer = http.createServer(require('../server/app'));
    const expressUrl = await listen(expressServer);
    const env = { BASE_URL: expressUrl, EXPRESS_URL: expressUrl };
    if (mode === 'all' || mode === 'core' || mode === 'comparison') await run('kiem-tra.js', 'core', env);
    if (mode === 'all' || mode === 'homework') await run('kiem-tra-btvn.js', 'homework', env);
    if (mode === 'all' || mode === 'comparison') {
      await nodeDataSource.connect();
      nodeServer = http.createServer(require('../node-thuan/router').handleRequest);
      env.NODE_URL = await listen(nodeServer);
      await run('so-sanh.js', 'comparison', env);
    }
  } finally {
    await stop(nodeServer);
    await stop(expressServer);
    await nodeDataSource.close();
    await dataSource.close();
  }
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; });
