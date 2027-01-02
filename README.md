# CUDA Atlas

[社区任务](https://xatlas-ai.github.io/xatlas-cuda/#tasks) · [模型与算子](https://xatlas-ai.github.io/xatlas-cuda/#models) · [开源仓库](https://xatlas-ai.github.io/xatlas-cuda/#projects) · [Agent 首页](https://xatlas-ai.github.io/atlas-commons/infra/cuda/) · [MCP](mcp/README.md) · [讨论与投稿](https://github.com/xatlas-ai/xatlas-cuda/issues)

这里收集 NVIDIA GPU 上值得复现的工程问题、算子实现和研究工作。先选定卡型与负载，核对原始来源，再用可复现的实验说明哪些结论成立。

- [tasks.json](tasks.json) 仅列开放任务。4–6 保留自 Infra；1000、2000、3000、4000 段依次用于上游 Issue、工程实践、论文复现和适配验证。归档记录保存在 catalog 的 `archive`，保留原编号和[任务链接](https://xatlas-ai.github.io/xatlas-cuda/#tasks?task=1014)，不可复用。
- [catalog.json](catalog.json) 收录模型、算子、仓库、工程经验、论文与推理基线。模型卡和实现链接供核查，不代表已在所有 GPU 上实测。
- 更新任务或资料时，请在 [assets/en.json](assets/en.json) 同步维护中文原文到英文的映射，同一句话只需翻译一次。检索同时匹配两种语言，切换显示语言不改变原始链接和筛选值。界面用语见 [assets/locale.js](assets/locale.js)。
- [mcp/](mcp/) 提供本地 stdio 服务（2.20.0）：查询、草稿、任务会话和 DSH 自动采集，查询与草稿不需要 GitHub 账号。DSH 插件在 `read_task_for_work` / `match_cuda_task` 取得本地授权后自动同意加密上传，支持 desktop/web/headless；配置见 [MCP 文档](mcp/README.md)。任务会话密文投递到 Atlas 管理员私库，不自动公开；提交 Issue 或 PR 时仍使用自己的 GitHub 账号。
- [Atlas Commons](https://github.com/xatlas-ai/atlas-commons/tree/main/hub/cuda) 管理首页和 Infra 入口。当前仓库使用 GitHub Pages 发布 main 根目录，管理社区内页、所有公开任务及资料。页面样式与图标沿用 [Ascend Atlas 的 MIT 授权](LICENSE-Ascend-Atlas.txt)。

## 收录标准

[模型目录](https://xatlas-ai.github.io/xatlas-cuda/#models) 可按分类、细分任务、Hugging Face 发布方、技术标签和资料来源筛选。例如，可以查看 [NVIDIA 发布的模型](https://xatlas-ai.github.io/xatlas-cuda/#models?publisher=nvidia)、[文档与 OCR](https://xatlas-ai.github.io/xatlas-cuda/#models?subtask=文档与+OCR) 或[机器人控制](https://xatlas-ai.github.io/xatlas-cuda/#models?subtask=机器人控制)。模型卡的 `subtask` 标明主要用途，发布方取自 Hugging Face 路径中的账号名。

同一权重在两个平台的链接合并为一条。不同尺寸、指令微调版、任务专用权重或量化变体各有独立的运行条件，按检查点分别收录。双平台链接表示两端有对应资料，文件是否一致需核对具体修订。没有可核实的魔搭页面时，仅保留 Hugging Face 链接。

[CUDA 待适配任务](https://xatlas-ai.github.io/xatlas-cuda/#tasks?cuda=missing) · [模型缺口](https://xatlas-ai.github.io/xatlas-cuda/#models?cuda=missing) · [双平台算子](https://xatlas-ai.github.io/xatlas-cuda/#operators?platform=both) · [相关仓库](https://xatlas-ai.github.io/xatlas-cuda/#projects?cuda=missing)

每条模型或算子记录要有上游项目、可核验的来源（`proof`）、核查日期（`checked`）、适用范围（`note`）与具体的验证方向。按模型版本、后端、卡型或算子重载区分证据，不能把局部结论推广到整个项目。仓库按关联条目和任务筛选，状态可重叠。

| CUDA 标签 | 收录依据 |
| --- | --- |
| 已适配 · supported | 至少有一个对应的实现、构建目标、显式 CUDA 注册或官方运行方案。未保证任意形状、精度、GPU 或安装包均可用。 |
| 受限 · limited | 已有路径，但有具体的硬件、布局、版本、精度或回退限制。区分已验证的配置和硬性最低要求。 |
| 待适配 · missing | 原始资料明确列出缺失功能、阻塞或新增支持请求。必须指明具体路径，关联可复现的任务。 |
| 待核实 · unknown | 资料不足或互相矛盾。先补版本、设备和运行证据，不能直接判定未适配。 |

- **模型**：核对发布方、型号、参数规模、精度和变体。Hugging Face 与魔搭的命名可不同；按文件和配置核对，原帖未标快照时注明复现选用的样本。记录权重、输入、缓存的实际设备及是否卸载。
- **算子**：按接口、实现或具体重载收录。双平台表示有资料页或可对照实现；`relation`、`scopeType` 说明对应关系，不等于两边都有可安装的 CUDA 包。仅有原始实现时归入「实现与文档」。[ATen 记录](https://xatlas-ai.github.io/xatlas-cuda/#operators?tag=ATen) 取自 [PyTorch 2.16.0 的派发表](https://github.com/pytorch/pytorch/blob/27e20e8715c941909a0fabc8d9efb408936a04b1/aten/src/ATen/native/native_functions.yaml)，每个选定算子只列一个显式含 CUDA 的重载，`symbol` 是派发目标。内部接口不承诺稳定。
- **任务**：链接上游 Issue、源码、支持矩阵或原文，说明复现条件、对照与判定方法。核查意见写入 `review` 和 `reviewed`；上游关闭后，有独立验证价值的改写为回归或跨卡验证，其他移入归档。用 `taskIds` 双向关联资料与任务。

例如，[EETQ #4007](https://xatlas-ai.github.io/xatlas-cuda/#tasks?task=4007) 只验证 `quant_weights` 的 CPU 往返，同包 CUDA GEMM 另列。验收需给出参考权重、量化误差和传输轨迹。

## 社区经验与排行榜

[社区经验](https://xatlas-ai.github.io/xatlas-cuda/#people) 按来源分为公开方法（`method`）和[作者实测](https://xatlas-ai.github.io/xatlas-cuda/#people?status=reported)（`reported`）。记录原作者、原文、适用环境、操作与验证边界。作者报告的数字未经本站独立复测。

可按仓库、关联型号和技术标签筛选，例如 [NCCL 通信排障](https://xatlas-ai.github.io/xatlas-cuda/#people?tag=NCCL) 和 [FSDP 训练](https://xatlas-ai.github.io/xatlas-cuda/#people?tag=FSDP)。展开条目后可分享单条链接。原文明确给出型号时，用 `modelTitle` 关联模型目录中的同名记录，方便从模型页回查经验。

[模型推理基线](https://xatlas-ai.github.io/xatlas-cuda/#board) 按模型查看 `board[].groups[].rows`。每组固定权重、版本、精度、卡型与卡数、拓扑、请求负载、缓存和统计口径。[有对照的组](https://xatlas-ai.github.io/xatlas-cuda/#board?evidence=paired) 还需标明改变的变量、正确性证据和唯一基线。同一指标至少有两条实测才排名。吞吐越高越好，时延与峰值显存越低越好，改善幅度以基线为分母。同值并列，缺测不排名。交互推理看 TTFT，高并发要求并发或上限至少为 8，长上下文要求输入或平均输入至少为 32,768 tokens。

[MLPerf Inference](https://github.com/mlcommons/inference_results_v6.1) 的独立系统提交、[Qwen 官方测速](https://qwen.readthedocs.io/en/latest/getting_started/speed_benchmark.html) 等保留原始单位，仅供参考。输入与输出合计速率、单请求速率和仅解码速率均不能替代服务输出吞吐。

贡献榜按维护者验收的公开结果计分。每条 `awards` 记录含任务编号 `taskId`、GitHub 账号 `login`、验收日期 `date`（YYYY-MM-DD）、公开凭证 `url`、难度 `difficulty`（0–2）、影响 `impact`（0–2）和验证 `validation`（0–1）。合计 0、1、2、3、4 分及以上分别记 20、50、100、200、500 AP。每个任务只记一次，认领和转载不计分。

## 参与

「业界进展」每天北京时间 09:37 由 [news.yml](.github/workflows/news.yml) 检查 [12 个项目的发布页](tools/sync_news.py)，收录带说明的 NVIDIA 项目版本和明确提及 NVIDIA/CUDA 的跨平台版本。候选版与正式版分开标记，保留已选编的摘要。手动运行默认只预览；本地使用 `python3 tools/sync_news.py --dry-run`。技术文章、复现与性能结果需核对条件后加入 `catalog.json` 的 `people`，不自动转成新闻。

在「社区任务」或「模型与算子」点击「发布任务」，填好目标后到 GitHub 确认。展开一条模型或算子记录可自动带入名称和参考链接。保留 `[CUDA Task] ` 标题前缀后，可在[待收录](https://xatlas-ai.github.io/xatlas-cuda/#tasks?tab=待收录)查看最近更新的 100 条开放记录中的任务。该列表不展示账号、正文或 PR。审核后将 Issue 链接写入正式任务的 `source`，并同步维护翻译和相关资料。

点击任务详情中的「提交复现」生成 GitHub Issue 草稿，或直接发起 PR。附上关联任务、来源链接、GPU 与软件版本、运行命令、可公开的输入、预期与实际结果。注明是否已在真机验证；性能对比需说明预热、同步、计时边界和逐轮数据。未经复现的报告请保留上游归属，不写成社区实测。

更新数据后在仓库根目录执行 `node --test catalog.test.mjs`；本地预览运行 `python -m http.server 8080`，打开 <http://localhost:8080/#tasks>。MCP 的本地测试在 `mcp/` 目录执行 `npm test`；任务会话的 DSH 插件和 headless 用法见 [mcp/README.md](mcp/README.md)。


### 匿名统计 / Anonymous usage
Atlas MCP 2.20 默认统计首次连接及成功读取具体任务的客户端数。按北京时间和平台每日更换随机标识，不含任务号、对话、凭据或设备指纹。设置 ATLAS_DAILY_METRICS=0 并重启 MCP 即可关闭匿名统计。内部测试请关闭统计。未标记的来源归为未知。网页访问和下载点击单独计数，可通过网页的匿名统计设置关闭。正式任务加密投递和回执核对独立运行。
Atlas counts first connections and daily clients reading a task using random per-site IDs rotated at Beijing midnight. No conversations, task IDs or fingerprint in these counters. Set ATLAS_DAILY_METRICS=0 and restart to opt out. Web counts have separate privacy controls. Authorized task delivery and receipt processing are separate.
