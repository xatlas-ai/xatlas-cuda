import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// Self-contained fixture in a temporary CUDA_ATLAS_DIR; no network is used.
const dir = mkdtempSync(join(tmpdir(), 'cuda-data-'));
const previousDir = process.env.CUDA_ATLAS_DIR;

function writeFixture(name, value) {
  const file = join(dir, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2));
}

const tasks = [
  {
    id: 4007, track: 'cuda', field: '适配验证', discipline: '算子',
    title: 'EETQ 的 quant_weights 能否去掉 CPU 往返？',
    problem: '用固定的 FP16 权重矩阵比较 CPU 注册入口与候选 CUDA 量化。',
    subject: 'EETQ Symmetric Weight Quantization',
    source: 'https://github.com/huggingface/kernels-community/issues/999',
    paper: 'huggingface/kernels-community · EETQ', repo: 'huggingface/kernels-community',
    tags: ['INT8', 'EETQ', 'CPU'], status: 'open', cuda: 'missing',
    review: '该版本仅将 quant_weights 注册到 CPU。', reviewed: '2026-12-31',
  },
  {
    id: 1001, track: 'cuda', field: '项目 Issue', discipline: '推理',
    title: '验证 vLLM LoRA 缓存修复能否处理地址复用',
    problem: '在 H100 上对比 #79281 与其基线，分别复用 LoRA 权重地址。',
    source: 'https://github.com/vllm-project/vllm/issues/79211',
    paper: 'vllm-project/vllm #79211', repo: 'vllm-project/vllm',
    tags: ['H100', 'LoRA', 'Triton'], status: 'open', cuda: 'limited',
    issue: 79211, updated: '2026-12-31T02:35:39Z',
    review: 'PR #79281 已改缓存键，仍需 GPU 地址复用测试。', reviewed: '2026-12-31',
  },
  {
    id: 1025, track: 'cuda', field: '项目 Issue', discipline: '算子',
    title: '为 Blackwell 语音 MoE 增加原生 MXFP4A8 路径',
    problem: '在 B300 上用 256 个专家、top_k=8 的输入。',
    source: 'https://github.com/fishaudio/fish-scales-ops/issues/15',
    paper: 'fishaudio/fish-scales-ops #15', repo: 'fishaudio/fish-scales-ops',
    tags: ['B300', 'MXFP8', 'MXFP4', 'MoE'], status: 'open', cuda: 'missing',
    issue: 15, updated: '2026-11-28T08:46:11Z',
  },
  {
    id: 4014, track: 'cuda', field: '适配验证', discipline: '模型',
    title: '预填充与解码分离是否改善长文本首词时延？',
    problem: '在 GB200 上按官方纯文本配置复现 TP4 和 1P1D。',
    source: 'https://recipes.vllm.ai/deepseek-ai/DeepSeek-V4.1-Flash',
    paper: 'vllm-project/vllm · DeepSeek V4.1 Flash', repo: 'vllm-project/vllm',
    tags: ['MoE', 'GB200'], status: 'open', cuda: 'limited',
  },
  {
    id: 4011, track: 'cuda', field: '适配验证', discipline: '模型',
    title: '检查 Qwen2.5 Coder 7B 自动分配是否走完整 CUDA 路径',
    problem: '对同一检查点比较 device_map=auto 和显式 CUDA。',
    source: 'https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct',
    paper: 'QwenLM/Qwen3-Coder · Qwen2.5 Coder 7B Instruct', repo: 'QwenLM/Qwen3-Coder',
    tags: ['代码补全', '前缀缓存'], status: 'open', cuda: 'unknown',
  },
  {
    id: 5, track: 'cuda', field: '基础实验', discipline: '算子',
    title: 'CUDA 求和归约会漏掉尾部元素吗？',
    problem: '从 reduction 样例选一种支持任意长度的实现。',
    source: 'https://github.com/NVIDIA/cuda-samples/tree/v12.4/Samples/2_Concepts_and_Tech_CUDA/reduction',
    paper: 'NVIDIA CUDA Samples v12.4 · reduction', repo: 'NVIDIA/cuda-samples',
    tags: ['CUDA'], status: 'open', cuda: 'supported',
  },
  {
    id: 3001, track: 'cuda', field: '工程实践', discipline: '推理服务',
    title: 'SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线',
    problem: '固定 1017 权重和 SGLang fba287ba，比较 TTFT 与 TPOT。',
    source: 'https://www.lmsys.org/blog/2026-12-23-deepseek-v41-flash-h200-1p1d',
    paper: 'SGLang 1P1D baseline', repo: 'sgl-project/sglang',
    tags: ['H200', 'SGLang'], status: 'open', cuda: 'supported',
  },
  {
    id: 6, track: 'cuda', field: '基础实验', discipline: '矩阵计算',
    title: '矩阵乘法的最佳分块大小随规模变化吗？',
    problem: '测试 256、1024、2048 阶 FP32 方阵。',
    source: 'https://github.com/NVIDIA/cuda-samples/tree/v12.4/Samples/0_Introduction/matrixMul',
    paper: 'NVIDIA CUDA Samples v12.4 · matrixMul', repo: 'NVIDIA/cuda-samples',
    tags: ['CUDA', 'T4'], status: 'open',
  },
];

const catalog = {
  models: [
    {
      title: 'Qwen4 35B-A3B', repo: 'QwenLM/Qwen4', url: 'https://huggingface.co/Qwen/Qwen4',
      category: '混合专家', summary: '固定提示长度，对比 NVFP4 与 BF16 缓存的吞吐和偏差。',
      tags: ['MoE', 'H200'], cuda: 'supported',
      hf: 'https://huggingface.co/Qwen/Qwen4', modelscope: 'https://modelscope.cn/models/Qwen/Qwen4',
    },
    {
      title: 'DeepSeek V4.1 Flash', repo: 'vllm-project/vllm',
      url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
      category: '混合专家', summary: '切换预填充与解码分离策略，比较长文本首词延迟。',
      tags: ['MoE', 'GB200'], cuda: 'limited',
      hf: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
      modelscope: 'https://modelscope.cn/models/deepseek-ai/DeepSeek-V4.1-Flash',
    },
    {
      title: 'DeepSeek-R1 Distill Qwen 7B', repo: 'deepseek-ai/DeepSeek-R1',
      url: 'https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
      category: '推理模型', summary: '在单卡上对比蒸馏模型量化前后的显存和速度。',
      tags: ['蒸馏', '量化'], cuda: 'unknown',
      hf: 'https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-7B',
      note: '未找到此 7B 版本的独立 CUDA 配置。',
    },
    {
      title: 'Code only baseline', repo: 'org/code', category: '推理模型',
      summary: '仅实现与文档，没有权重平台链接。', tags: ['A100'], cuda: 'missing',
    },
    {
      title: '混合专家 MoE 优化', repo: 'org/note-only', category: '推理模型',
      summary: '讨论 H100 行为，但记录本身不带 GPU 标签。', tags: ['MoE'], cuda: 'supported',
      hf: 'https://huggingface.co/org/note-only',
      note: '正文提到 H100，但 tags、标题和 repo 都不含 GPU 型号。',
    },
    {
      title: 'B200 优化模型', repo: 'org/b200', category: '推理模型',
      summary: '使用 B200 的优化模型。', tags: ['MoE'], cuda: 'supported',
      hf: 'https://huggingface.co/org/b200',
    },
    {
      title: 'Kernel tuned for GB300', repo: 'org/gb300-kernels', category: '推理模型',
      summary: '按 GB300 调优的内核。', tags: ['CUDA'], cuda: 'limited',
      hf: 'https://huggingface.co/org/gb300-kernels',
    },
    {
      title: 'H1000 kernel', repo: 'org/h1000', category: '推理模型',
      summary: '名字包含 H1000 的内核，不应被 H100 过滤命中。', tags: ['H1000'], cuda: 'supported',
      hf: 'https://huggingface.co/org/h1000',
    },
  ],
  operators: [
    {
      title: 'aten::relu', repo: 'pytorch/pytorch', category: '激活函数',
      summary: '逐元素激活函数的 CUDA 派发。', tags: ['ATen', 'H100'], cuda: 'supported',
      hf: 'https://huggingface.co/org/aten-relu', modelscope: 'https://modelscope.cn/models/org/aten-relu',
    },
    {
      title: 'rmsnorm v1', repo: 'huggingface/kernels-community', category: '归一化',
      summary: '构建清单仅列 CPU 与 XPU。', tags: ['RMSNorm', 'CPU'], cuda: 'missing',
    },
    {
      title: 'H200 custom kernel', repo: 'org/h200', category: '算子',
      summary: '为 H200 定制的内核。', tags: ['CUDA'], cuda: 'supported',
      hf: 'https://huggingface.co/org/h200',
    },
  ],
  projects: [
    {
      title: 'vLLM', repo: 'vllm-project/vllm', category: '推理系统',
      summary: '高性能推理框架。', tags: ['推理', 'H100'],
      url: 'https://github.com/vllm-project/vllm',
    },
    {
      title: 'Qwen4', repo: 'QwenLM/Qwen4', category: '模型仓库',
      summary: 'Qwen4 模型项目。', tags: ['H200', 'MoE'],
      url: 'https://github.com/QwenLM/Qwen4',
    },
    {
      title: 'CUDA Samples', repo: 'NVIDIA/cuda-samples', category: '工具',
      summary: '官方 CUDA 样例。', tags: ['CUDA', 'T4'],
      url: 'https://github.com/NVIDIA/cuda-samples',
    },
    {
      title: 'Kernels Community', repo: 'huggingface/kernels-community', category: '算子库',
      summary: '社区内核仓库。', tags: ['CUDA'],
      url: 'https://github.com/huggingface/kernels-community',
    },
    {
      title: 'Only Code Project', repo: 'org/code', category: '工具',
      summary: '仅实现与文档的项目。', tags: ['CUDA'],
      url: 'https://github.com/org/code',
    },
    {
      title: 'Unlinked Project', repo: 'org/unlinked', category: '工具',
      summary: '没有关联模型、算子或任务的项目。', tags: ['H100'],
      url: 'https://github.com/org/unlinked',
    },
    {
      title: 'FlashAttention', repo: 'Dao-AILab/flash-attention', category: '算子库',
      summary: '高效注意力算子库。', tags: ['Attention', 'H100'],
      url: 'https://github.com/Dao-AILab/flash-attention',
    },
    {
      title: 'Frame B200 Project', repo: 'org/b200', category: '工具',
      summary: 'B200 优化框架。', tags: ['B200'],
      url: 'https://github.com/org/b200',
    },
    {
      title: 'DeepSeek-R1', repo: 'deepseek-ai/DeepSeek-R1', category: '模型仓库',
      summary: '推理模型仓库。', tags: ['推理'],
      url: 'https://github.com/deepseek-ai/DeepSeek-R1',
    },
    {
      title: 'SGLang', repo: 'sgl-project/sglang', category: '推理系统',
      summary: '高性能推理服务框架。', tags: ['H200', 'SGLang'],
      url: 'https://github.com/sgl-project/sglang',
    },
  ],
  people: [
    {
      title: 'SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线',
      url: 'https://www.lmsys.org/blog/2026-12-23-deepseek-v41-flash-h200-1p1d',
      summary: '固定 1017 权重和 SGLang 版本，比较 TTFT 与 TPOT。',
      repo: 'sgl-project/sglang', category: '推理服务',
    },
    {
      title: 'NCCL 多机训练突然变慢：检查各 rank 是否选错网卡',
      url: 'https://example.org/nccl', summary: '运行 ncclras -D 对比各 rank 的传输路径。',
      repo: 'NVIDIA/nccl', category: '通信',
    },
    {
      title: 'FlashInfer GDN：核对分块预填充和逐 token 解码的结果',
      url: 'https://example.org/flashinfer', summary: '对比分块预填充与逐 token 追加。',
      repo: 'flashinfer-ai/flashinfer', category: 'attention',
    },
  ],
  papers: [
    {
      title: 'SGLang: Efficient Execution of Structured Language Model Programs',
      url: 'https://arxiv.org/abs/2312.07104', year: 2023,
      summary: '构造共享前缀占比的多轮请求，比较首 token 延迟。',
      repo: 'sgl-project/sglang', category: '推理服务',
    },
    {
      title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces',
      url: 'https://arxiv.org/abs/2312.00752', year: 2023,
      summary: '对同一组输入分别调用 selective_scan 的 CUDA 实现和 PyTorch 参考实现。',
      repo: 'state-spaces/mamba', category: '模型',
    },
    {
      title: 'FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning',
      url: 'https://arxiv.org/abs/2307.08691', year: 2024,
      summary: '在 A100 上固定批次与头数，对比两版因果注意力。',
      repo: 'Dao-AILab/flash-attention', category: '注意力算子',
    },
  ],
  board: [
    {
      title: 'DeepSeek-R1 · 72 卡 NVL72', category: '推理',
      summary: 'MLPerf Inference v6.1 · Closed / Offline · FP4 权重 · 系统总吞吐。',
      url: 'https://github.com/mlcommons/inference_results_v6.1/blob/main/summary.csv?plain=1#L299-L309',
      unit: 'tokens/s',
      rows: [
        { name: '72 × GB300', value: 679740, detail: '288 GB/卡 · Grace · CSV 第 309 行' },
        { name: '72 × GB200', value: 523790, detail: '186 GB/卡 · Grace · CSV 第 299 行' },
      ],
    },
    {
      title: 'Llama-3.1 8B · 1 卡 H100', category: '推理',
      summary: 'MLPerf Inference v6.1 · Closed / Offline · 单卡 H100。',
      url: 'https://example.org/board', unit: 'tokens/s',
      rows: [{ name: 'H100 SXM', value: 1234, detail: '1 卡' }],
    },
    {
      title: '训练吞吐 A', category: '训练', summary: '某训练基准。',
      url: 'https://example.org/train', unit: 'samples/s',
      rows: [{ name: '8 × H100', value: 42, detail: '8 卡' }],
    },
  ],
  archive: [
    {
      id: 1014, track: 'cuda', field: '项目 Issue', discipline: '算子',
      title: 'SM90 分组矩阵乘漏写部分输出块',
      problem: '在 CUTLASS profiler 中提供主机端形状，使用单组 384×384×64 矩阵。',
      repo: 'NVIDIA/cutlass', source: 'https://github.com/NVIDIA/cutlass/issues/4082',
      paper: 'NVIDIA/cutlass #4082', tags: ['SM90', 'CUTLASS', 'GroupedGEMM'],
      status: 'archived', cuda: 'unknown', issue: 4082,
      review: '维护者确认内部已修复。', reviewed: '2026-12-31',
    },
  ],
};

// Only exact string values are translated; the index also includes #id/#issue
// and CUDA status words, while returned records stay in their original form.
const en = {
  'SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线':
    'SGLang 1P1D baseline for DeepSeek on eight H200s',
  '混合专家': 'Mixture of Experts',
  '蒸馏': 'Distillation',
  '激活函数': 'Activation',
  'NCCL 多机训练突然变慢：检查各 rank 是否选错网卡':
    'NCCL multi-node slowdown: check NIC selection across ranks',
};

writeFixture('tasks.json', tasks);
writeFixture('catalog.json', catalog);
writeFixture('assets/en.json', en);

process.env.CUDA_ATLAS_DIR = dir;
const {
  taskUrl, readOpenTask, cudaTools, cudaSearch, loadTasks, loadCatalog,
} = await import('./cuda-data.mjs');

test.after(() => {
  if (previousDir === undefined) delete process.env.CUDA_ATLAS_DIR;
  else process.env.CUDA_ATLAS_DIR = previousDir;
  rmSync(dir, { recursive: true, force: true });
});

const idsOf = result => result.items.map(item => item.id);
const titlesOf = result => result.items.map(item => item.title);
const toolNames = [
  'search_tasks', 'get_task', 'search_models', 'search_operators', 'search_projects',
  'search_papers', 'search_experiences', 'search_community', 'search_frameworks',
  'trace_issues', 'list_baselines', 'list_inference_baselines', 'prepare_post',
];

test('exports, canonical task URL, tool schemas and annotations', async () => {
  assert.equal(taskUrl(4007), 'https://xatlas-ai.github.io/atlas-commons/infra/cuda/#tasks?task=4007');
  assert.deepEqual(cudaTools.map(tool => tool.name), toolNames);
  for (const tool of cudaTools) {
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
  }
  assert.equal(cudaTools.find(tool => tool.name === 'prepare_post').annotations.openWorldHint, false);
  for (const name of toolNames.filter(name => !['get_task', 'prepare_post'].includes(name))) {
    const schema = cudaTools.find(tool => tool.name === name).inputSchema;
    assert.ok(schema.properties.query, name + ' should expose query');
    assert.ok(schema.properties.q, name + ' should expose q');
    assert.equal(schema.properties.limit.maximum, 50);
    assert.equal(schema.properties.offset.minimum, 0);
  }
  const prepare = cudaTools.find(tool => tool.name === 'prepare_post');
  for (const name of ['title', 'body', 'task_id', 'task', 'kind', 'link']) {
    assert.ok(prepare.inputSchema.properties[name], 'prepare_post should expose ' + name);
  }
  assert.deepEqual(prepare.inputSchema.required, ['title', 'body']);
  assert.match(cudaTools.find(tool => tool.name === 'search_frameworks').description, /不是 Ascend 框架覆盖矩阵/);
  assert.match(cudaTools.find(tool => tool.name === 'trace_issues').description, /不是实时/);
  assert.match(cudaTools.find(tool => tool.name === 'prepare_post').description,
    /https:\/\/github\.com\/xatlas-ai\/xatlas-cuda\/issues\/new/);
  assert.equal(cudaTools.filter(tool => tool.name === 'search_community').length, 1);
  assert.equal(cudaTools.filter(tool => tool.name === 'search_experiences').length, 1);
  assert.equal((await loadTasks()).length, tasks.length);
  assert.equal((await loadCatalog()).projects.length, catalog.projects.length);
});

test('English translation search, #id/#issue and CUDA status words', async () => {
  for (const args of [
    { query: 'eight H200s' },
    { q: 'eight H200s' },
    { query: '', q: 'eight H200s' },
    { query: 'eight H200s', q: 'ignored when query is present' },
  ]) {
    const result = await cudaSearch('search_tasks', args);
    assert.deepEqual(idsOf(result), [3001]);
    assert.equal(result.items[0].title, 'SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线');
    assert.equal(result.items[0].task_url, taskUrl(3001));
  }
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: '#4007' })), [4007]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: '#79211' })), [1001]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: '#15' })), [1025]);

  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: '待适配' })), [4007, 1025]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: 'missing' })), [4007, 1025]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: 'supported' })), [5, 3001]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: 'limited' })), [1001, 4014]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: 'unknown' })), [4011]);
  assert.deepEqual(idsOf(await cudaSearch('search_tasks', { query: '待核实' })), [4011]);

  const distilled = await cudaSearch('search_models', { query: 'distillation' });
  assert.deepEqual(titlesOf(distilled), ['DeepSeek-R1 Distill Qwen 7B']);
  assert.deepEqual(distilled.items[0].tags, ['蒸馏', '量化']);
  const experts = await cudaSearch('search_models', { query: 'mixture of experts' });
  assert.deepEqual(titlesOf(experts), ['Qwen4 35B-A3B', 'DeepSeek V4.1 Flash']);
  assert.deepEqual(experts.items.map(item => item.category), ['混合专家', '混合专家']);
  const activation = await cudaSearch('search_operators', { query: 'activation' });
  assert.deepEqual(titlesOf(activation), ['aten::relu']);
  assert.equal(activation.items[0].category, '激活函数');

  const community = await cudaSearch('search_experiences', { query: 'eight H200s' });
  assert.deepEqual(titlesOf(community), ['SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线']);
  assert.equal(community.items[0].task_url, undefined);
});

test('cuda, platform, tag, repo and gpu filters for models and operators', async () => {
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { cuda: 'missing' })), ['Code only baseline']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { cuda: 'limited' })),
    ['DeepSeek V4.1 Flash', 'Kernel tuned for GB300']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { cuda: 'unknown' })),
    ['DeepSeek-R1 Distill Qwen 7B']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { cuda: 'supported' })),
    ['Qwen4 35B-A3B', '混合专家 MoE 优化', 'B200 优化模型', 'H1000 kernel']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { platform: 'both' })),
    ['Qwen4 35B-A3B', 'DeepSeek V4.1 Flash']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { platform: 'modelscope' })),
    ['Qwen4 35B-A3B', 'DeepSeek V4.1 Flash']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { platform: 'code' })), ['Code only baseline']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { platform: 'hf' })),
    ['Qwen4 35B-A3B', 'DeepSeek V4.1 Flash', 'DeepSeek-R1 Distill Qwen 7B',
      '混合专家 MoE 优化', 'B200 优化模型', 'Kernel tuned for GB300', 'H1000 kernel']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { cuda: 'limited', platform: 'both' })),
    ['DeepSeek V4.1 Flash']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { tag: 'H200' })), ['Qwen4 35B-A3B']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { category: '混合专家' })),
    ['Qwen4 35B-A3B', 'DeepSeek V4.1 Flash']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { repo: 'org/gb300-kernels' })),
    ['Kernel tuned for GB300']);

  // GPU models are matched in tags/title/repo only, case-insensitively, with
  // token boundaries: notes, "H1000" and "H200" must not leak into "H100"/"H20".
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'H200' })), ['Qwen4 35B-A3B']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'h200' })), ['Qwen4 35B-A3B']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'H100' })), []);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'H1000' })), ['H1000 kernel']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'H20' })), []);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'B200' })), ['B200 优化模型']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'GB300' })),
    ['Kernel tuned for GB300']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'GB200' })),
    ['DeepSeek V4.1 Flash']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'A100' })), ['Code only baseline']);
  assert.deepEqual(titlesOf(await cudaSearch('search_models', { gpu: 'B300' })), []);

  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { gpu: 'H100' })), ['aten::relu']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { gpu: 'H200' })), ['H200 custom kernel']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { gpu: 'H1000' })), []);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { platform: 'both' })), ['aten::relu']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { platform: 'code' })), ['rmsnorm v1']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { cuda: 'missing' })), ['rmsnorm v1']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { cuda: 'missing', platform: 'code' })),
    ['rmsnorm v1']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { tag: 'H100' })), ['aten::relu']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { category: '激活函数' })), ['aten::relu']);
  assert.deepEqual(titlesOf(await cudaSearch('search_operators', { repo: 'pytorch/pytorch' })), ['aten::relu']);
});

test('project cuda/platform filters derive from linked records and keep unlinked projects', async () => {
  const all = await cudaSearch('search_projects', {});
  assert.equal(all.total, catalog.projects.length);
  assert.equal(all.items.length, catalog.projects.length);
  assert.ok(titlesOf(all).includes('Unlinked Project'));

  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'missing' })),
    ['Kernels Community', 'Only Code Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'supported' })),
    ['Qwen4', 'CUDA Samples', 'Frame B200 Project', 'SGLang']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'limited' })), ['vLLM']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'unknown' })), ['DeepSeek-R1']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'both' })), ['vLLM', 'Qwen4']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'modelscope' })), ['vLLM', 'Qwen4']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'hf' })),
    ['vLLM', 'Qwen4', 'Frame B200 Project', 'DeepSeek-R1']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'code' })),
    ['Kernels Community', 'Only Code Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'missing', platform: 'code' })),
    ['Kernels Community', 'Only Code Project']);

  // A project with no linked model/operator/task appears only without cuda/platform filters.
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { repo: 'org/unlinked' })),
    ['Unlinked Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { query: 'unlinked' })),
    ['Unlinked Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'supported', repo: 'org/unlinked' })), []);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'hf', repo: 'org/unlinked' })), []);

  // A task-only repository has a CUDA state but no platform state.
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { cuda: 'supported', repo: 'sgl-project/sglang' })),
    ['SGLang']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { platform: 'code', repo: 'sgl-project/sglang' })), []);

  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { category: '工具' })),
    ['CUDA Samples', 'Only Code Project', 'Unlinked Project', 'Frame B200 Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { tag: 'H100' })),
    ['vLLM', 'Unlinked Project', 'FlashAttention']);
  assert.deepEqual(titlesOf(await cudaSearch('search_projects', { query: 'vllm' })), ['vLLM']);
});

test('papers, experiences/community, frameworks and baselines', async () => {
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { year: 2024 })),
    ['FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning']);
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { year: 2023 })),
    ['SGLang: Efficient Execution of Structured Language Model Programs',
      'Mamba: Linear-Time Sequence Modeling with Selective State Spaces']);
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { category: '模型' })),
    ['Mamba: Linear-Time Sequence Modeling with Selective State Spaces']);
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { repo: 'sgl-project/sglang' })),
    ['SGLang: Efficient Execution of Structured Language Model Programs']);
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { query: 'mamba' })),
    ['Mamba: Linear-Time Sequence Modeling with Selective State Spaces']);
  assert.deepEqual(titlesOf(await cudaSearch('search_papers', { query: 'attention' })),
    ['FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning']);

  assert.deepEqual(titlesOf(await cudaSearch('search_experiences', { category: '通信' })),
    ['NCCL 多机训练突然变慢：检查各 rank 是否选错网卡']);
  assert.deepEqual(titlesOf(await cudaSearch('search_experiences', { query: 'ncclras' })),
    ['NCCL 多机训练突然变慢：检查各 rank 是否选错网卡']);
  assert.deepEqual(titlesOf(await cudaSearch('search_experiences', { repo: 'flashinfer-ai/flashinfer' })),
    ['FlashInfer GDN：核对分块预填充和逐 token 解码的结果']);
  assert.deepEqual(titlesOf(await cudaSearch('search_community', { query: 'eight H200s' })),
    ['SGLang 在 8 张 H200 上做 DeepSeek 的 1P1D 基线']);
  assert.deepEqual(titlesOf(await cudaSearch('search_community', { category: 'attention' })),
    ['FlashInfer GDN：核对分块预填充和逐 token 解码的结果']);

  assert.deepEqual(titlesOf(await cudaSearch('search_frameworks', { query: 'vllm' })), ['vLLM']);
  assert.deepEqual(titlesOf(await cudaSearch('search_frameworks', { gpu: 'H100' })),
    ['vLLM', 'Unlinked Project', 'FlashAttention']);
  assert.deepEqual(titlesOf(await cudaSearch('search_frameworks', { gpu: 'B200' })),
    ['Frame B200 Project']);
  assert.deepEqual(titlesOf(await cudaSearch('search_frameworks', { tag: 'H100' })),
    ['vLLM', 'Unlinked Project', 'FlashAttention']);
  assert.deepEqual(titlesOf(await cudaSearch('search_frameworks', { category: '算子库' })),
    ['Kernels Community', 'FlashAttention']);

  const baseline = await cudaSearch('list_baselines', { query: 'DeepSeek' });
  assert.deepEqual(titlesOf(baseline), ['DeepSeek-R1 · 72 卡 NVL72']);
  assert.deepEqual(baseline.items[0].rows, catalog.board[0].rows);
  assert.equal(baseline.items[0].unit, 'tokens/s');
  assert.equal(baseline.items[0].url, catalog.board[0].url);
  assert.deepEqual(titlesOf(await cudaSearch('list_baselines', { category: '训练' })), ['训练吞吐 A']);
  assert.deepEqual(titlesOf(await cudaSearch('list_baselines', { category: '推理' })),
    ['DeepSeek-R1 · 72 卡 NVL72', 'Llama-3.1 8B · 1 卡 H100']);
  assert.deepEqual(titlesOf(await cudaSearch('list_inference_baselines', { query: 'llama' })),
    ['Llama-3.1 8B · 1 卡 H100']);
  const paged = await cudaSearch('list_inference_baselines', { offset: 1, limit: 1 });
  assert.equal(paged.total, 3);
  assert.equal(paged.offset, 1);
  assert.equal(paged.limit, 1);
  assert.deepEqual(titlesOf(paged), ['Llama-3.1 8B · 1 卡 H100']);
  assert.deepEqual(paged.items[0].rows, catalog.board[1].rows);
});

test('trace_issues only returns open tasks sourced from GitHub issues', async () => {
  const all = await cudaSearch('trace_issues', {});
  assert.equal(all.total, 3);
  assert.deepEqual(idsOf(all), [4007, 1001, 1025]);
  for (const item of all.items) {
    assert.equal(typeof item.title, 'string');
    assert.match(item.source, /^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/\d+$/);
    assert.equal(item.task_url, taskUrl(item.id));
  }
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { repo: 'vllm-project/vllm' })), [1001]);
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { cuda: 'missing' })), [4007, 1025]);
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { field: '项目 Issue' })), [1001, 1025]);
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { query: '#79211' })), [1001]);
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { query: 'EETQ' })), [4007]);
  assert.deepEqual(idsOf(await cudaSearch('trace_issues', { query: 'recipes' })), []);
});

test('get_task covers open and archived tasks and rejects unknown IDs', async () => {
  const open = await cudaSearch('get_task', { id: 4007 });
  assert.equal(open.id, 4007);
  assert.equal(open.title, 'EETQ 的 quant_weights 能否去掉 CPU 往返？');
  assert.equal(open.task_url, taskUrl(4007));
  const archived = await cudaSearch('get_task', { id: 1014 });
  assert.equal(archived.id, 1014);
  assert.equal(archived.status, 'archived');
  assert.equal(archived.title, 'SM90 分组矩阵乘漏写部分输出块');
  assert.equal(archived.task_url, taskUrl(1014));
  await assert.rejects(cudaSearch('get_task', { id: 9999 }), /Unknown task ID: 9999/);
  await assert.rejects(cudaSearch('get_task', { id: 0 }), /Invalid integer: id/);
  await assert.rejects(cudaSearch('get_task', { id: 1.5 }), /Invalid integer: id/);
  // Archived records are excluded from open-task search.
  assert.equal((await cudaSearch('search_tasks', { query: 'CUTLASS' })).total, 0);
  assert.equal((await cudaSearch('search_tasks', { query: '#1014' })).total, 0);
  assert.equal((await cudaSearch('search_tasks', { query: 'SM90' })).total, 0);
});

test('pagination fields and argument validation', async () => {
  const page = await cudaSearch('search_tasks', { limit: 2, offset: 1 });
  assert.equal(page.total, tasks.length);
  assert.equal(page.offset, 1);
  assert.equal(page.limit, 2);
  assert.deepEqual(idsOf(page), [1001, 1025]);
  const defaults = await cudaSearch('search_tasks', {});
  assert.equal(defaults.total, tasks.length);
  assert.equal(defaults.offset, 0);
  assert.equal(defaults.limit, 10);
  assert.equal(defaults.items.length, tasks.length);
  const maxLimit = await cudaSearch('search_models', { limit: 50 });
  assert.equal(maxLimit.limit, 50);
  assert.equal(maxLimit.total, catalog.models.length);
  const tail = await cudaSearch('search_projects', { offset: 20, limit: 10 });
  assert.equal(tail.total, catalog.projects.length);
  assert.equal(tail.offset, 20);
  assert.deepEqual(tail.items, []);

  await assert.rejects(cudaSearch('search_tasks', { cuda: 'maybe' }), /Invalid string: cuda/);
  await assert.rejects(cudaSearch('search_tasks', { limit: 51 }), /Invalid integer: limit/);
  await assert.rejects(cudaSearch('search_tasks', { limit: 0 }), /Invalid integer: limit/);
  await assert.rejects(cudaSearch('search_tasks', { offset: -1 }), /Invalid integer: offset/);
  await assert.rejects(cudaSearch('search_tasks', { query: 42 }), /Invalid string: query/);
  await assert.rejects(cudaSearch('search_tasks', { q: 'x', extra: 1 }), /Unexpected parameter: extra/);
  await assert.rejects(cudaSearch('search_community', { field: 'x' }), /Unexpected parameter: field/);
  await assert.rejects(cudaSearch('search_papers', { year: '2024' }), /Invalid integer: year/);
  await assert.rejects(cudaSearch('search_projects', { platform: 'cpu' }), /Invalid string: platform/);
  await assert.rejects(cudaSearch('search_tasks', null), /Expected an arguments object/);
  await assert.rejects(cudaSearch('get_task', {}), /Missing id/);
  await assert.rejects(cudaSearch('get_task', { id: '4007' }), /Invalid integer: id/);
  await assert.rejects(cudaSearch('get_task', { id: 4007, extra: true }), /Unexpected parameter: extra/);
  await assert.rejects(cudaSearch('not_a_tool', {}), /Unknown tool: not_a_tool/);
});

test('prepare_post keeps the CUDA target, prefixes task URLs and rejects bad drafts', async () => {
  const title = '复现 & 验证';
  const body = '第一行\n第二行';
  const draft = await cudaSearch('prepare_post', { title, body, task_id: 4007 });
  const url = new URL(draft.url);
  assert.equal(url.origin, 'https://github.com');
  assert.equal(url.pathname, '/xatlas-ai/xatlas-cuda/issues/new');
  assert.equal(url.searchParams.get('title'), title);
  assert.equal(url.searchParams.get('body'), taskUrl(4007) + '\n\n' + body);
  assert.equal(draft.title, title);
  assert.equal(draft.body, taskUrl(4007) + '\n\n' + body);
  assert.equal(draft.body_prefilled, true);
  assert.equal(draft.submitted, false);
  assert.equal(draft.published, false);

  const alias = await cudaSearch('prepare_post', { title: 't', body: 'b', task: 4007 });
  assert.equal(alias.body, taskUrl(4007) + '\n\nb');
  assert.equal(new URL(alias.url).pathname, '/xatlas-ai/xatlas-cuda/issues/new');

  // Ascend-compatible kind/link are accepted but never redirect the target.
  const compat = await cudaSearch('prepare_post', {
    title: 't', body: 'b', kind: '复现记录', link: 'https://github.com/other/repo/issues/new',
  });
  assert.equal(new URL(compat.url).pathname, '/xatlas-ai/xatlas-cuda/issues/new');
  assert.equal(compat.body, 'b');
  assert.equal(compat.body_prefilled, true);

  const long = await cudaSearch('prepare_post', { title: 't', body: 'a'.repeat(9000), task_id: 4007 });
  assert.equal(long.body, taskUrl(4007) + '\n\n' + 'a'.repeat(9000));
  assert.equal(long.body_prefilled, false);
  assert.equal(new URL(long.url).searchParams.has('body'), false);

  await assert.rejects(cudaSearch('prepare_post', { title: 'line 1\nline 2', body: 'b' }),
    /不能包含换行|敏感内容/);
  await assert.rejects(cudaSearch('prepare_post', { title: 't', body: 'token=abc' }), /敏感内容|凭据/);
  await assert.rejects(cudaSearch('prepare_post', { title: 't', body: 'password: hunter2' }),
    /敏感内容|凭据/);
  await assert.rejects(cudaSearch('prepare_post', { title: 'ghp_abcdef', body: 'b' }), /敏感内容|凭据/);
  await assert.rejects(cudaSearch('prepare_post', { title: 'x'.repeat(257), body: 'b' }),
    /Invalid string: title/);
  await assert.rejects(cudaSearch('prepare_post', { title: 't', body: 'b', task: 4007, task_id: 1001 }),
    /task_id and task must match/);
  await assert.rejects(cudaSearch('prepare_post', { body: 'b' }), /Missing title/);
  await assert.rejects(cudaSearch('prepare_post', { title: 't' }), /Missing body/);
  await assert.rejects(cudaSearch('prepare_post', { title: 't', body: 'b', task: '4007' }),
    /Invalid integer: task/);
});

test('readOpenTask reads only open tasks and returns session-ready identity', async () => {
  const open = await readOpenTask(4007);
  assert.equal(open.issue, 4007);
  assert.equal(open.title, 'EETQ 的 quant_weights 能否去掉 CPU 往返？');
  assert.equal(open.task_url, taskUrl(4007));
  assert.match(open.body, /## 复现目标/);
  assert.match(open.body, /用固定的 FP16 权重矩阵比较 CPU 注册入口与候选 CUDA 量化。/);
  assert.match(open.body, /该版本仅将 quant_weights 注册到 CPU。/);
  assert.match(open.body, /https:\/\/github\.com\/huggingface\/kernels-community\/issues\/999/);
  assert.match(open.body, /INT8/);
  assert.match(open.body, /#tasks\?task=4007/);
  assert.equal(Object.hasOwn(open, 'upstream_issue'), false);

  const linked = await readOpenTask(1001);
  assert.equal(linked.issue, 1001);
  assert.equal(linked.upstream_issue, 79211);
  assert.match(linked.body, /上游 Issue：# 79211/);
  assert.match(linked.body, /PR #79281 已改缓存键/);
  assert.equal(linked.task_url, taskUrl(1001));

  await assert.rejects(readOpenTask(1014), /Unknown open task ID: 1014/);
  await assert.rejects(readOpenTask(9999), /Unknown open task ID: 9999/);
  await assert.rejects(readOpenTask('4007'), /Invalid task ID/);
  await assert.rejects(readOpenTask(0), /Invalid task ID/);
});
