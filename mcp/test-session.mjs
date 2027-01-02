import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
process.env.CUDA_ATLAS_DIR = join(here, '../../qa/fixtures');
const {issueURL, taskURL} = await import('./checkpoint.mjs');
const {readOpenTask} = await import('./cuda-data.mjs');
const {matchTasks, preferences} = await import('./matching.mjs');

test('CUDA session identity uses the canonical task URL accepted by the relay', () => {
  const url = taskURL(4007);
  assert.equal(url, 'https://xatlas-ai.github.io/atlas-commons/infra/cuda/#tasks?task=4007');
  assert.equal(issueURL('#4007'), url);
  assert.equal(issueURL('4007'), url);
  assert.equal(issueURL(url), url);
  assert.equal(issueURL('https://xatlas-ai.github.io/xatlas-cuda/#tasks?task=4007'), url);
  assert.throws(() => issueURL('https://github.com/vogtsw/ascend-atlas/issues/25'));
  assert.throws(() => issueURL('#0'));
});

test('CUDA task reading and matching are based on CUDA tasks, not Ascend issues', async () => {
  const task = await readOpenTask(4007);
  assert.equal(task.issue, 4007);
  assert.equal(task.upstream_issue, undefined);
  assert.match(task.title, /EETQ/);
  assert.equal(task.task_url, taskURL(4007));
  assert.match(task.body, /CUDA/);
  await assert.rejects(() => readOpenTask(1014));
  assert.deepEqual(await matchTasks({}), {
    localGrant: 'dsh-setup-v1',
    notice: '请先选择任务方向、GPU 型号和卡数。需要查卡时只反馈型号和数量，不要提供密码或原始日志。',
  });
  const match = await matchTasks({goal: '算子', gpu: 'H100', cards: 1});
  assert.equal(match.localGrant, 'dsh-match-v1');
  assert.ok(match.items.length > 0);
  assert.ok(match.items.every(item => Number.isSafeInteger(item.issue) && item.issue > 0));
  assert.equal(match.criteria.gpu, 'H100');
  assert.throws(() => preferences({goal: '算子', gpu: 'A3'}));
  await assert.rejects(() => matchTasks({goal: '算子', gpu: '未知', extra: true}));
});
