import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('.', import.meta.url));
function session(dir, requests) {
  const input = requests.map((r, id) => typeof r === 'string' ? r :
    JSON.stringify({ jsonrpc: '2.0', id, ...r })).join('\n') + '\n';
  const proc = spawnSync(process.execPath, ['cli.mjs'], {
    cwd, input, encoding: 'utf8', timeout: 5000,
    env: { ...process.env, CUDA_ATLAS_DIR: dir },
  });
  assert.equal(proc.status, 0, proc.stderr);
  assert.equal(proc.stderr, '');
  return proc.stdout.trim().split('\n').map(line => JSON.parse(line));
}
const call = (name, args = {}) => ({ method: 'tools/call', params: { name, arguments: args } });

test('stdio: initialization, catalog lookup, task pagination and offline drafts', t => {
  const dir = mkdtempSync(join(cwd, 'fixture-'));
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir, 'tasks.json'), JSON.stringify([
    { id: 41, title: 'CUDA 测试', tags: ['H100'] },
    { id: 42, title: 'CUDA 测试', tags: ['H100'], href: 'https://example.org' },
    { id: 43, title: 'CUDA 验证', tags: ['A100'] },
  ]));
  const names = {
    search_models: 'models', search_projects: 'projects', search_operators: 'operators',
    search_experiences: 'people', search_papers: 'papers', list_baselines: 'board',
  };
  const catalog = {};
  for (const key of Object.values(names)) catalog[key] = [{ title: key, rows: [{ detail: 'FP8' }] }];
  writeFileSync(join(dir, 'catalog.json'), JSON.stringify(catalog));
  const [init, list, tasks, task, post, ...searches] = session(dir, [
    { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    '{"jsonrpc":"2.0","method":"notifications/initialized"}',
    { method: 'tools/list' },
    call('search_tasks', { q: 'h100 测试', limit: 1, offset: 1 }),
    call('get_task', { id: 42 }),
    call('prepare_post', { title: '测试 & A+B', body: 'line 1\nline 2', task_id: 42 }),
    ...Object.keys(names).map(name => call(name, { q: 'fp8' })),
  ]).map(r => r.result.structuredContent ?? r.result);
  assert.equal(init.protocolVersion, '2025-06-18');
  assert.equal(list.tools.length, 9);
  assert.equal(tasks.total, 2);
  assert.deepEqual(tasks.items, [task]);
  assert.equal(task.href, 'https://example.org');
  assert.match(task.task_url, /\/infra\/cuda\/#tasks\?task=42$/);
  const link = new URL(post.url);
  assert.equal(link.pathname, '/xatlas-ai/xatlas-cuda/issues/new');
  assert.equal(link.searchParams.get('title'), '测试 & A+B');
  assert.equal(link.searchParams.get('body'), task.task_url + '\n\nline 1\nline 2');
  assert.equal(post.submitted, false);
  assert.deepEqual(searches.map(r => r.items[0].title), Object.values(names));
});

test('CUDA evidence is scoped to each path, independently of platform listings', t => {
  const dir = mkdtempSync(join(cwd, 'fixture-'));
  t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir,'tasks.json'), '[]');
  writeFileSync(join(dir,'catalog.json'), JSON.stringify({
    operators: [
      {title:'CPU registration only',cuda:'missing',hf:'hf',modelscope:'ms'},
      {title:'Unknown',cuda:'unknown',hf:'hf',modelscope:'ms'},
      {title:'Alternate CUDA path',cuda:'supported'},
      {title:'Other gap',cuda:'missing',hf:'hf'}
    ],
    archive:[{id:5,status:'archived'}]
  }));
  const [gap,invalid,archived] = session(dir, [
    call('search_operators',{cuda:'missing',platform:'both'}),
    call('search_operators',{cuda:'maybe'}),
    call('get_task',{id:5})
  ]).map(r=>r.result);
  assert.deepEqual(gap.structuredContent.items.map(r=>r.title),['CPU registration only']);
  assert.equal(invalid.isError,true);
  assert.equal(archived.structuredContent.status,'archived');
});

test('bad input and missing data do not terminate the service', () => {
  const [parse, invalid, missing, unknown, ping] = session(join(cwd, 'absent'), [
    '{', call('get_task', { id: '1' }), call('search_tasks'), call('unknown'), { method: 'ping' },
  ]);
  assert.equal(parse.error.code, -32700);
  assert.match(invalid.result.content[0].text, /Invalid integer/);
  assert.equal(missing.result.isError, true);
  assert.equal(unknown.error.code, -32602);
  assert.deepEqual(ping.result, {});
});
