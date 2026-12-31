#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const remote = 'https://xatlas-ai.github.io/xatlas-cuda/';
const site = 'https://xatlas-ai.github.io/atlas-commons/infra/cuda/';
const newIssue = 'https://github.com/xatlas-ai/xatlas-cuda/issues/new';
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const localDir = process.env.CUDA_ATLAS_DIR;
const cache = new Map();

async function data(file) {
  if (localDir) return JSON.parse(await readFile(join(localDir, file), 'utf8'));
  const saved = cache.get(file);
  if (saved && saved.until > Date.now()) return saved.value;
  const response = await fetch(remote + file, {
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(file + ': HTTP ' + response.status);
  const value = await response.json();
  cache.set(file, { value, until: Date.now() + 60_000 });
  return value;
}

const collections = {
  search_tasks: ['tasks', '检索 CUDA 社区任务，包含复现问题、原始来源与站内直达链接。'],
  search_operators: ['operators', '查找 CUDA 算子及实现仓库。'],
  search_models: ['models', '查找 NVIDIA GPU 上的模型与对应项目。'],
  search_projects: ['projects', '查找 CUDA 生态开源项目。'],
  search_papers: ['papers', '查找研究论文与复现建议。'],
  search_experiences: ['people', '检索社区工程经验和实战案例。'],
  list_baselines: ['board', '列出公开基准条目、单位、数据来源与各行结果。'],
};
const idSchema = { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const cudaScope = { type: 'string', enum: ['supported','limited','missing','unknown'],
  description: '只筛选有记录的 CUDA 路径：已适配、受限、待适配、待核实。' };
const platformScope = { type: 'string', enum: ['hf','modelscope','both','code'],
  description: '按资料来源筛选：Hugging Face、魔搭、双平台、仅实现与文档。' };
function tool(name, description, properties, required = []) {
  return {
    name, description,
    inputSchema: { type: 'object', properties, required, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: !localDir && name !== 'prepare_post' },
  };
}
const tools = [
  ...Object.entries(collections).map(([name, [, description]]) => tool(name, description, {
    q: { type: 'string', description: '关键词；空格分隔时要求全部匹配。留空则列出全部。' },
    ...(['search_tasks','search_models','search_operators'].includes(name) ? {cuda:cudaScope} : {}),
    ...(['search_models','search_operators'].includes(name) ? {platform:platformScope} : {}),
    offset: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, default: 0 },
    limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
  })),
  tool('get_task', '按整数 ID 获取单个任务。', { id: idSchema }, ['id']),
  tool('prepare_post', '生成 GitHub Issue 草稿和预填链接；不登录、不提交。', {
    title: { type: 'string', minLength: 1, maxLength: 256 },
    body: { type: 'string', minLength: 1, maxLength: 60000 },
    task_id: idSchema,
  }, ['title', 'body']),
];

function validate(schema, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Expected an arguments object');
  for (const key of schema.required) {
    if (!Object.hasOwn(args, key)) throw new Error('Missing ' + key);
  }
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(schema.properties, key)) throw new Error('Unexpected parameter: ' + key);
    const rule = schema.properties[key];
    if (rule.type === 'integer') {
      if (!Number.isSafeInteger(value) || value < rule.minimum || value > rule.maximum) {
        throw new Error('Invalid integer: ' + key);
      }
    } else if (typeof value !== 'string' || (rule.enum && !rule.enum.includes(value)) ||
               (rule.minLength && value.trim().length < rule.minLength) ||
               value.length > rule.maxLength) {
      throw new Error('Invalid string: ' + key);
    }
  }
}

const taskUrl = id => site + '#tasks?task=' + id;
const withUrl = item => ({ ...item, task_url: taskUrl(item.id) });
const fold = value => value.normalize('NFKC').toLowerCase();
function searchable(value) {
  if (value && typeof value === 'object') return Object.values(value).map(searchable).join(' ');
  return String(value ?? '');
}

async function run(name, args) {
  if (name === 'prepare_post') {
    const body = args.task_id ? taskUrl(args.task_id) + '\n\n' + args.body : args.body;
    const url = new URL(newIssue);
    url.searchParams.set('title', args.title);
    url.searchParams.set('body', body);
    // Long URLs are truncated by some browsers; preserve the full draft here.
    if (url.href.length > 8000) url.searchParams.delete('body');
    return { title: args.title, body, url: url.href, body_prefilled: url.searchParams.has('body'), submitted: false };
  }

  const key = name === 'get_task' ? 'tasks' : collections[name][0];
  const records = key === 'tasks' ? await data('tasks.json') : (await data('catalog.json'))[key];
  if (!Array.isArray(records)) throw new Error('Missing or invalid dataset: ' + key);
  if (name === 'get_task') {
    const item = records.find(row => row.id === args.id)
      ?? (await data('catalog.json')).archive?.find(row => row.id === args.id);
    if (!item) throw new Error('Unknown task ID: ' + args.id);
    return withUrl(item);
  }

  const { q = '', offset = 0, limit = 10 } = args;
  const terms = fold(q).split(/\s+/).filter(Boolean);
  const matches = records.filter(row => {
    if (args.cuda && row.cuda !== args.cuda) return false;
    if (args.platform === 'both' && !(row.hf && row.modelscope)) return false;
    if (args.platform === 'code' && (row.hf || row.modelscope)) return false;
    if (['hf','modelscope'].includes(args.platform) && !row[args.platform]) return false;
    if (!terms.length) return true;
    const text = fold(searchable(row));
    return terms.every(term => text.includes(term));
  });
  const slice = matches.slice(offset, offset + limit);
  return {
    total: matches.length, offset, limit,
    items: key === 'tasks' ? slice.map(withUrl) : slice,
  };
}

const failure = (code, message) => ({ error: { code, message } });
async function handle(request) {
  if (!request || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    return { jsonrpc: '2.0', id: null, ...failure(-32600, 'Invalid request') };
  }
  if (!Object.hasOwn(request, 'id')) return;
  const { id, method, params } = request;
  const reply = { jsonrpc: '2.0', id };
  switch (method) {
    case 'initialize':
      reply.result = {
        protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'cuda-atlas-mcp', version: '1.1.0' },
      };
      break;
    case 'ping':
      reply.result = {};
      break;
    case 'tools/list':
      reply.result = { tools };
      break;
    case 'tools/call': {
      const spec = tools.find(t => t.name === params?.name);
      if (!spec) return { ...reply, ...failure(-32602, 'Unknown tool') };
      const args = params.arguments === undefined ? {} : params.arguments;
      try {
        validate(spec.inputSchema, args);
        const output = await run(spec.name, args);
        reply.result = { content: [{ type: 'text', text: JSON.stringify(output) }], structuredContent: output };
      } catch (error) {
        reply.result = { isError: true, content: [{ type: 'text', text: error.message }] };
      }
      break;
    }
    default:
      return { ...reply, ...failure(-32601, 'Method not found') };
  }
  return reply;
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  if (!line.trim()) continue;
  let response;
  try {
    response = await handle(JSON.parse(line));
  } catch (error) {
    response = { jsonrpc: '2.0', id: null, ...failure(-32700, 'Parse error') };
  }
  if (response) process.stdout.write(JSON.stringify(response) + '\n');
}
