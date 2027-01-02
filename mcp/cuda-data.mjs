// CUDA Atlas public data access and MCP search/draft tools.
// No third-party dependencies: Node 18.17+ provides fetch, AbortSignal.timeout and node:test.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const remoteBase = 'https://xatlas-ai.github.io/xatlas-cuda/';
const site = 'https://xatlas-ai.github.io/atlas-commons/infra/cuda/';
const newIssue = 'https://github.com/xatlas-ai/xatlas-cuda/issues/new';
const cacheMs = 60_000;
const remoteCache = new Map();
const localMode = Boolean(process.env.CUDA_ATLAS_DIR);

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------

async function readJson(file) {
  const localDir = process.env.CUDA_ATLAS_DIR;
  if (localDir) return JSON.parse(await readFile(join(localDir, file), 'utf8'));
  const saved = remoteCache.get(file);
  if (saved && saved.until > Date.now()) return saved.value;
  const response = await fetch(remoteBase + file, {
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(file + ': HTTP ' + response.status);
  const value = await response.json();
  remoteCache.set(file, { value, until: Date.now() + cacheMs });
  return value;
}

export async function loadTasks() {
  const tasks = await readJson('tasks.json');
  if (!Array.isArray(tasks)) throw new Error('Missing or invalid dataset: tasks');
  return tasks;
}

export async function loadCatalog() {
  const catalog = await readJson('catalog.json');
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
    throw new Error('Missing or invalid dataset: catalog');
  }
  return catalog;
}

async function loadEnglish() {
  try {
    const en = await readJson('assets/en.json');
    return en && typeof en === 'object' && !Array.isArray(en) ? en : {};
  } catch {
    // English labels are optional; the original Chinese records stay searchable.
    return {};
  }
}

// Missing catalog sections are treated as empty; malformed sections still fail.
function collection(catalog, key) {
  const rows = catalog?.[key];
  if (rows === undefined || rows === null) return [];
  if (!Array.isArray(rows)) throw new Error('Missing or invalid dataset: ' + key);
  return rows;
}

// ---------------------------------------------------------------------------
// Canonical task identity
// ---------------------------------------------------------------------------

export function taskUrl(id) {
  return site + '#tasks?task=' + id;
}

const supportZh = Object.freeze({
  supported: '已适配',
  limited: '受限',
  missing: '待适配',
  unknown: '待核实',
});
const supportEn = Object.freeze({
  supported: 'Supported',
  limited: 'Limited',
  missing: 'Needs support',
  unknown: 'Unverified',
});

function taskBody(task) {
  const lines = [];
  if (typeof task.title === 'string' && task.title) lines.push('# ' + task.title);
  if (task.problem) lines.push('## 复现目标\n' + task.problem);
  if (task.review) {
    lines.push('## 核查记录' + (task.reviewed ? ' · ' + task.reviewed : '') + '\n' + task.review);
  }
  const source = [];
  if (task.paper) source.push('- 资料：' + task.paper);
  if (task.source) source.push('- 原始来源：' + task.source);
  if (task.repo) source.push('- 仓库：' + task.repo);
  if (task.issue !== undefined && task.issue !== null) {
    source.push('- 上游 Issue：# ' + task.issue +
      (task.updated ? '（更新于 ' + String(task.updated).slice(0, 10) + '）' : ''));
  }
  if (source.length) lines.push('## 来源与仓库\n' + source.join('\n'));
  const meta = [];
  if (task.subject) meta.push('- 主题：' + task.subject);
  if (task.field) meta.push('- 方向：' + task.field);
  if (task.discipline) meta.push('- 学科：' + task.discipline);
  if (task.cuda) {
    meta.push('- CUDA 状态：' + task.cuda +
      (supportZh[task.cuda] ? '（' + supportZh[task.cuda] + '）' : ''));
  }
  if (Array.isArray(task.tags) && task.tags.length) meta.push('- 标签：' + task.tags.join('、'));
  if (meta.length) lines.push('## 任务信息\n' + meta.join('\n'));
  lines.push('## 任务页面\n' + taskUrl(task.id));
  return lines.join('\n\n');
}

// Session helper: only open tasks (tasks.json) are readable. The `issue` field
// is the CUDA Atlas task number used for session identity, not the upstream
// GitHub issue number (kept separately as `upstream_issue` when present).
export async function readOpenTask(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid task ID: ' + id);
  const tasks = await loadTasks();
  const task = tasks.find(row => row && row.id === id);
  if (!task) throw new Error('Unknown open task ID: ' + id);
  const { issue: upstreamIssue, ...rest } = task;
  const result = {
    ...rest,
    issue: task.id,
    title: typeof task.title === 'string' ? task.title : '',
    body: taskBody(task),
    task_url: taskUrl(task.id),
  };
  if (upstreamIssue !== undefined) result.upstream_issue = upstreamIssue;
  return result;
}

// ---------------------------------------------------------------------------
// Search helpers
// ---------------------------------------------------------------------------

// NFKC + case folding, followed by separator removal for robust matching
// (the directory site removes whitespace, dots, underscores and hyphens too).
const fold = value => String(value ?? '').normalize('NFKC').toLowerCase();
const compact = value => fold(value).replace(/[\s._-]+/g, '');
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function translate(value, en) {
  if (typeof value === 'string') return Object.hasOwn(en, value) ? String(en[value]) : value;
  if (Array.isArray(value)) return value.map(item => translate(item, en));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = translate(item, en);
    return out;
  }
  return value;
}

// Index both the original record and its recursively translated copy, plus
// #task/#issue tokens and CUDA status synonyms in Chinese and English.
function buildSearchIndex(row, en) {
  const parts = [JSON.stringify(row), JSON.stringify(translate(row, en))];
  if (row && row.cuda && Object.hasOwn(supportZh, row.cuda)) {
    parts.push('CUDA', row.cuda, supportZh[row.cuda], supportEn[row.cuda]);
  }
  if (row && row.id !== undefined && row.id !== null) parts.push('#' + row.id);
  if (row && row.issue !== undefined && row.issue !== null) parts.push('#' + row.issue);
  return compact(parts.join(' '));
}

function queryText(args) {
  // `query` is the Ascend-style primary parameter; `q` keeps old CUDA docs working.
  const primary = typeof args.query === 'string' ? args.query.trim() : '';
  if (primary) return primary;
  return typeof args.q === 'string' ? args.q : '';
}

function termsOf(args) {
  return fold(queryText(args)).split(/\s+/).map(compact).filter(Boolean);
}

function matchesTerms(row, en, terms) {
  if (!terms.length) return true;
  const index = buildSearchIndex(row, en);
  return terms.every(term => index.includes(term));
}

// GPU model tokens are matched in tags/title/repo only, with token boundaries,
// so "H100" never matches "H1000" and free-text notes are not misclassified.
function gpuPattern(gpu) {
  const normalized = String(gpu ?? '').normalize('NFKC').trim().toUpperCase();
  if (!normalized) return null;
  const chunks = normalized.split(/[\s_-]+/).filter(Boolean).map(escapeRegExp);
  if (!chunks.length) return null;
  return new RegExp('(?<![A-Z0-9])' + chunks.join('[\\s_-]*') + '(?![A-Z0-9])', 'i');
}

function matchesGpu(row, pattern) {
  if (!pattern) return true;
  const fields = [];
  if (Array.isArray(row.tags)) {
    for (const tag of row.tags) if (typeof tag === 'string') fields.push(tag);
  }
  if (typeof row.title === 'string') fields.push(row.title);
  if (typeof row.repo === 'string') fields.push(row.repo);
  return fields.some(field => pattern.test(field));
}

const hasTag = (row, tag) => Array.isArray(row.tags) && row.tags.includes(tag);

function platformMatches(row, platform) {
  if (!platform) return true;
  if (platform === 'both') return Boolean(row.hf && row.modelscope);
  if (platform === 'code') return !row.hf && !row.modelscope;
  return Boolean(row[platform]);
}

// Mirror the directory site's repoStates map: a repository can carry several
// CUDA states, collected from models, operators and tasks that have a repo.
function addState(map, repo, state) {
  if (!repo || !state) return;
  if (!map.has(repo)) map.set(repo, new Set());
  map.get(repo).add(state);
}

function deriveRepoStates(tasks, catalog) {
  const cuda = new Map();
  const platforms = new Map();
  const models = collection(catalog, 'models');
  const operators = collection(catalog, 'operators');
  for (const row of [...models, ...operators, ...tasks]) {
    if (!row || typeof row !== 'object' || !row.repo) continue;
    if (row.cuda) addState(cuda, row.repo, row.cuda);
  }
  // Platform listings belong to models/operators. Tasks are included only when
  // they explicitly carry hf/modelscope fields, so task-only repos have no
  // platform state under a cuda/platform project filter.
  const platformRows = [
    ...models,
    ...operators,
    ...tasks.filter(row => row && (row.hf || row.modelscope)),
  ];
  for (const row of platformRows) {
    if (!row || typeof row !== 'object' || !row.repo) continue;
    if (row.hf) addState(platforms, row.repo, 'hf');
    if (row.modelscope) addState(platforms, row.repo, 'modelscope');
    if (row.hf && row.modelscope) addState(platforms, row.repo, 'both');
    if (!row.hf && !row.modelscope) addState(platforms, row.repo, 'code');
  }
  return { cuda, platforms };
}

function projectPlatformMatches(states, platform) {
  if (!platform) return true;
  if (!states) return false;
  if (platform === 'both') return states.has('both') || (states.has('hf') && states.has('modelscope'));
  return states.has(platform);
}

function paginate(rows, args) {
  const offset = args.offset ?? 0;
  const limit = args.limit ?? 10;
  return { total: rows.length, offset, limit, items: rows.slice(offset, offset + limit) };
}

function isGithubIssueSource(source) {
  if (typeof source !== 'string') return false;
  try {
    const url = new URL(source.trim());
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      /(^|\.)github\.com$/i.test(url.hostname) &&
      /^\/[^/]+\/[^/]+\/issues\/\d+(?:\/|$)/.test(url.pathname);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Tool handlers
// ---------------------------------------------------------------------------

async function getTask(args) {
  const tasks = await loadTasks();
  let item = tasks.find(row => row && row.id === args.id);
  if (!item) {
    const catalog = await loadCatalog();
    const archive = collection(catalog, 'archive');
    item = archive.find(row => row && row.id === args.id);
  }
  if (!item) throw new Error('Unknown task ID: ' + args.id);
  return { ...item, task_url: taskUrl(args.id) };
}

async function searchTasks(args) {
  const [tasks, en] = await Promise.all([loadTasks(), loadEnglish()]);
  const terms = termsOf(args);
  const matches = tasks.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.cuda && row.cuda !== args.cuda) return false;
    if (args.field && row.field !== args.field) return false;
    if (args.discipline && row.discipline !== args.discipline) return false;
    if (args.tag && !hasTag(row, args.tag)) return false;
    if (args.repo && row.repo !== args.repo) return false;
    return matchesTerms(row, en, terms);
  }).map(row => ({ ...row, task_url: taskUrl(row.id) }));
  return paginate(matches, args);
}

async function searchCatalog(section, args) {
  const [catalog, en] = await Promise.all([loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, section);
  const terms = termsOf(args);
  const gpu = gpuPattern(args.gpu);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.cuda && row.cuda !== args.cuda) return false;
    if (!platformMatches(row, args.platform)) return false;
    if (args.category && row.category !== args.category) return false;
    if (args.tag && !hasTag(row, args.tag)) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (!matchesGpu(row, gpu)) return false;
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

async function searchProjects(args) {
  const [tasks, catalog, en] = await Promise.all([loadTasks(), loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, 'projects');
  const states = deriveRepoStates(tasks, catalog);
  const terms = termsOf(args);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.category && row.category !== args.category) return false;
    if (args.tag && !hasTag(row, args.tag)) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (args.cuda && !(row.repo && states.cuda.get(row.repo)?.has(args.cuda))) return false;
    if (!projectPlatformMatches(row.repo ? states.platforms.get(row.repo) : undefined, args.platform)) {
      return false;
    }
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

async function searchFrameworks(args) {
  const [catalog, en] = await Promise.all([loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, 'projects');
  const terms = termsOf(args);
  const gpu = gpuPattern(args.gpu);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.category && row.category !== args.category) return false;
    if (args.tag && !hasTag(row, args.tag)) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (!matchesGpu(row, gpu)) return false;
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

async function searchPapers(args) {
  const [catalog, en] = await Promise.all([loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, 'papers');
  const terms = termsOf(args);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.category && row.category !== args.category) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (args.year !== undefined && row.year !== args.year) return false;
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

async function searchPeople(args) {
  const [catalog, en] = await Promise.all([loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, 'people');
  const terms = termsOf(args);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.category && row.category !== args.category) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (args.status && row.status !== args.status) return false;
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

async function traceIssues(args) {
  const [tasks, en] = await Promise.all([loadTasks(), loadEnglish()]);
  const terms = termsOf(args);
  const matches = tasks.filter(row => {
    if (!row || typeof row !== 'object' || !isGithubIssueSource(row.source)) return false;
    if (args.repo && row.repo !== args.repo) return false;
    if (args.cuda && row.cuda !== args.cuda) return false;
    if (args.field && row.field !== args.field) return false;
    return matchesTerms(row, en, terms);
  }).map(row => ({ ...row, task_url: taskUrl(row.id) }));
  return paginate(matches, args);
}

async function listBaselines(args) {
  const [catalog, en] = await Promise.all([loadCatalog(), loadEnglish()]);
  const rows = collection(catalog, 'board');
  const terms = termsOf(args);
  const matches = rows.filter(row => {
    if (!row || typeof row !== 'object') return false;
    if (args.category && row.category !== args.category) return false;
    return matchesTerms(row, en, terms);
  });
  return paginate(matches, args);
}

// Reject the secret patterns used by Ascend Atlas drafts. Line breaks are only
// rejected for single-line fields (title/kind/link); body may be multi-line.
const credentialPattern = /(?:token|password|passwd|secret|api[_-]?key|authorization|access[_-]?key)\s*[:=]|gh[pousr]_|github_pat_|-----BEGIN/i;

function checkDraftText(value, label, singleLine) {
  if (typeof value !== 'string') return;
  if (singleLine && /[\r\n]/.test(value)) {
    throw new Error(label + ' 不能包含换行；请移除换行或敏感内容');
  }
  if (credentialPattern.test(value)) {
    throw new Error('请移除换行或敏感内容：' + label + ' 包含凭据或敏感信息');
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    throw new Error('Invalid control characters: ' + label);
  }
}

function resolveTaskId(args) {
  const ids = [args.task_id, args.task].filter(value => value !== undefined);
  if (!ids.length) return undefined;
  if (ids.some(value => value !== ids[0])) throw new Error('task_id and task must match');
  return ids[0];
}

function preparePost(args) {
  checkDraftText(args.title, 'title', true);
  checkDraftText(args.body, 'body', false);
  checkDraftText(args.kind, 'kind', true);
  checkDraftText(args.link, 'link', true);
  const taskId = resolveTaskId(args);
  const body = taskId !== undefined ? taskUrl(taskId) + '\n\n' + args.body : args.body;
  const url = new URL(newIssue);
  url.searchParams.set('title', args.title);
  url.searchParams.set('body', body);
  // Long URLs are truncated by some browsers; preserve the full draft here.
  if (url.href.length > 8000) url.searchParams.delete('body');
  return {
    title: args.title,
    body,
    url: url.href,
    body_prefilled: url.searchParams.has('body'),
    submitted: false,
    published: false,
  };
}

// ---------------------------------------------------------------------------
// MCP tool definitions
// ---------------------------------------------------------------------------

const maxSafe = Number.MAX_SAFE_INTEGER;
const queryParam = {
  type: 'string',
  description: '关键词，空格分隔时要求全部匹配（Ascend 风格 query，优先于 q）；留空则列出全部。',
};
const qParam = {
  type: 'string',
  description: '兼容旧 CUDA 文档的查询参数；query 缺省或为空时使用，语义同 query。',
};
const cudaScope = {
  type: 'string',
  enum: ['supported', 'limited', 'missing', 'unknown'],
  description: '只筛选有记录的 CUDA 路径：已适配、受限、待适配、待核实。',
};
const platformScope = {
  type: 'string',
  enum: ['hf', 'modelscope', 'both', 'code'],
  description: '按资料来源筛选：Hugging Face、魔搭、双平台、仅实现与文档。',
};
const offsetParam = {
  type: 'integer', minimum: 0, maximum: maxSafe, default: 0,
  description: '分页偏移，默认 0。',
};
const limitParam = {
  type: 'integer', minimum: 1, maximum: 50, default: 10,
  description: '每页条数，默认 10，最多 50。',
};
const idParam = {
  type: 'integer', minimum: 1, maximum: maxSafe,
  description: 'CUDA Atlas 任务整数 ID，例如 4007。',
};
const repoParam = { type: 'string', description: '按仓库名精确匹配，例如 vllm-project/vllm。' };
const tagParam = { type: 'string', description: '按标签精确匹配。' };
const categoryParam = { type: 'string', description: '按分类精确匹配。' };
const fieldParam = { type: 'string', description: '按任务方向精确匹配，例如 适配验证、项目 Issue。' };
const disciplineParam = { type: 'string', description: '按任务学科精确匹配，例如 模型、算子。' };
const gpuParam = {
  type: 'string',
  description: '按 GPU 型号过滤，例如 H100、H200、B200、GB200、GB300、A100；匹配 tags、标题或 repo，大小写不敏感。',
};
const yearParam = { type: 'integer', minimum: 1, maximum: 9999, description: '发表年份，例如 2024。' };
const experienceStatus = {
  type: 'string',
  enum: ['method', 'reported'],
  description: 'CUDA 社区经验来源：method 为公开方法，reported 为作者实测（未经本站独立复测）。',
};

function searchProperties(fields = {}) {
  return { query: queryParam, q: qParam, ...fields, offset: offsetParam, limit: limitParam };
}

function tool(name, description, properties, required = [], draft = false) {
  return {
    name,
    description,
    inputSchema: { type: 'object', properties, required, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: draft ? false : !localMode },
  };
}

export const cudaTools = [
  tool('search_tasks',
    '检索 CUDA 社区开放任务，包含复现问题、原始来源与站内直达链接。支持 query/q 关键词、CUDA 状态、方向、学科、标签和仓库过滤；英文翻译、#任务号与 #上游 Issue 也可搜索。',
    searchProperties({ cuda: cudaScope, field: fieldParam, discipline: disciplineParam, tag: tagParam, repo: repoParam })),
  tool('get_task',
    '按整数 ID 获取单个任务；先查开放任务，再查归档任务，返回带 task_url 的记录。',
    { id: idParam }, ['id']),
  tool('search_models',
    '查找 NVIDIA GPU 上的模型与对应项目；支持 CUDA 状态、平台来源、分类、标签、仓库与 GPU 型号过滤，可用英文翻译搜索。',
    searchProperties({ cuda: cudaScope, platform: platformScope, category: categoryParam, tag: tagParam, repo: repoParam, gpu: gpuParam })),
  tool('search_operators',
    '查找 CUDA 算子及实现仓库；支持 CUDA 状态、平台来源、分类、标签、仓库与 GPU 型号过滤，可用英文翻译搜索。',
    searchProperties({ cuda: cudaScope, platform: platformScope, category: categoryParam, tag: tagParam, repo: repoParam, gpu: gpuParam })),
  tool('search_projects',
    '查找 CUDA 生态开源项目。cuda/platform 过滤按站点 repoStates 语义从关联的 models/operators/tasks 推导；没有关联记录的项目只在没有 cuda/platform 过滤时出现。',
    searchProperties({ category: categoryParam, tag: tagParam, repo: repoParam, cuda: cudaScope, platform: platformScope })),
  tool('search_papers',
    '查找研究论文与复现建议；支持 query/q、分类、仓库和年份过滤。',
    searchProperties({ category: categoryParam, repo: repoParam, year: yearParam })),
  tool('search_experiences',
    '检索 CUDA 社区工程经验（people 数据）：method 为公开方法，reported 为作者实测；支持 query/q、分类、仓库和来源过滤。',
    searchProperties({ category: categoryParam, repo: repoParam, status: experienceStatus })),
  tool('search_community',
    '检索 CUDA 社区经验与工程 field notes（people 数据，与 search_experiences 为同一查询）；支持 query/q、分类、仓库和来源过滤。',
    searchProperties({ category: categoryParam, repo: repoParam, status: experienceStatus })),
  tool('search_frameworks',
    '检索 CUDA 框架、库与开源项目（projects 中的 CUDA 框架/库项目，不是 Ascend 框架覆盖矩阵）；支持 query/q、分类、标签、仓库和 GPU 型号过滤。',
    searchProperties({ category: categoryParam, tag: tagParam, repo: repoParam, gpu: gpuParam })),
  tool('trace_issues',
    '在 CUDA Atlas 任务中检索原始来源为 GitHub Issue 的记录（query/q、repo、cuda、field）；返回站内收录的任务快照，至少包含 id/title/source/task_url，不是实时 issue/PR 元数据。',
    searchProperties({ repo: repoParam, cuda: cudaScope, field: fieldParam })),
  tool('list_baselines',
    '列出模型推理基线；返回原始 board 记录，其中 groups[].rows 按固定模型、版本、精度、卡型/卡数、拓扑、负载、缓存和统计口径分组。支持 query/q 和 category 过滤。',
    searchProperties({ category: categoryParam })),
  tool('list_inference_baselines',
    'list_baselines 的同义工具（Ascend 命名）：列出模型推理基线，返回 groups[].rows 原始 board 记录；支持 query/q 和 category 过滤。',
    searchProperties({ category: categoryParam })),
  tool('prepare_post',
    '生成 CUDA Atlas GitHub Issue 草稿和预填链接；不登录、不提交，target 固定为 https://github.com/xatlas-ai/xatlas-cuda/issues/new。title 不得换行，拒绝凭据等敏感内容。task 是 task_id 的别名；kind/link 仅为 Ascend 兼容字段。',
    {
      title: { type: 'string', minLength: 1, maxLength: 256, description: 'Issue 标题，单行。' },
      body: { type: 'string', minLength: 1, maxLength: 60000, description: 'Issue 正文，可多行。' },
      task_id: { ...idParam, description: '可选，关联任务 ID；会在正文前加入 task_url。' },
      kind: { type: 'string', maxLength: 80, description: '可选，Ascend 兼容类型标签；仅校验，不改变草稿目标。' },
      link: { type: 'string', maxLength: 400, description: '可选，Ascend 兼容参考链接；仅校验，不改变草稿目标。' },
      task: { ...idParam, description: '可选，task_id 的别名。' },
    }, ['title', 'body'], true),
];

// ---------------------------------------------------------------------------
// Validation and execution
// ---------------------------------------------------------------------------

function validateArgs(schema, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Expected an arguments object');
  for (const key of schema.required ?? []) {
    if (!Object.hasOwn(args, key)) throw new Error('Missing ' + key);
  }
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(schema.properties, key)) throw new Error('Unexpected parameter: ' + key);
    const rule = schema.properties[key];
    if (rule.type === 'integer') {
      if (!Number.isSafeInteger(value) ||
          (rule.minimum !== undefined && value < rule.minimum) ||
          (rule.maximum !== undefined && value > rule.maximum)) {
        throw new Error('Invalid integer: ' + key);
      }
    } else if (rule.type === 'string') {
      if (typeof value !== 'string' || (rule.enum && !rule.enum.includes(value)) ||
          (rule.minLength !== undefined && value.trim().length < rule.minLength) ||
          (rule.maxLength !== undefined && value.length > rule.maxLength)) {
        throw new Error('Invalid string: ' + key);
      }
    } else {
      throw new Error('Unsupported schema type: ' + key);
    }
  }
}

export async function cudaSearch(name, args = {}) {
  const spec = cudaTools.find(item => item.name === name);
  if (!spec) throw new Error('Unknown tool: ' + name);
  validateArgs(spec.inputSchema, args);
  switch (name) {
    case 'prepare_post': return preparePost(args);
    case 'get_task': return getTask(args);
    case 'search_tasks': return searchTasks(args);
    case 'search_models': return searchCatalog('models', args);
    case 'search_operators': return searchCatalog('operators', args);
    case 'search_projects': return searchProjects(args);
    case 'search_papers': return searchPapers(args);
    case 'search_experiences': return searchPeople(args);
    case 'search_community': return searchPeople(args);
    case 'search_frameworks': return searchFrameworks(args);
    case 'trace_issues': return traceIssues(args);
    case 'list_baselines':
    case 'list_inference_baselines': return listBaselines(args);
    default: throw new Error('Unknown tool: ' + name);
  }
}
