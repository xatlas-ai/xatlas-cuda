# CUDA Atlas

[社区任务](https://xatlas-ai.github.io/xatlas-cuda/#tasks) · [模型与算子](https://xatlas-ai.github.io/xatlas-cuda/#models) · [开源仓库](https://xatlas-ai.github.io/xatlas-cuda/#projects) · [Agent 首页](https://xatlas-ai.github.io/atlas-commons/infra/cuda/) · [MCP](mcp/README.md) · [讨论与投稿](https://github.com/xatlas-ai/xatlas-cuda/issues)

这里收集 NVIDIA GPU 上值得复现的工程问题、算子实现和研究工作。先选定卡型与负载，核对原始来源，再用可复现的实验说明哪些结论成立。

- [tasks.json](tasks.json) 是任务索引。每条任务都有固定的正整数 ID、来源、待验证问题与站内直达链接。4–6 保留自 Infra；1000、2000、3000 段依次用于上游 Issue、工程实践和论文复现。不要复用已有编号。
- [catalog.json](catalog.json) 收录模型、算子、仓库、工程经验、论文与推理基线。模型卡和实现链接供核查，不代表已在所有 GPU 上实测。排行榜采用 [MLPerf Inference](https://github.com/mlcommons/inference_results_v6.1) 公开结果，按工作负载、精度档、卡数和提交方分组，单位为系统总吞吐。
- 更新任务或资料时，请在 [assets/en.json](assets/en.json) 同步维护中文原文到英文的映射，同一句话只需翻译一次。检索同时匹配两种语言，切换显示语言不改变原始链接和筛选值。界面用语见 [assets/locale.js](assets/locale.js)。
- [mcp/](mcp/) 提供本地 stdio 服务。查询与草稿不需要 GitHub 账号；提交 Issue 或 PR 时使用自己的 GitHub 账号。
- [Atlas Commons](https://github.com/xatlas-ai/atlas-commons/tree/main/hub/cuda) 管理首页和 Infra 入口。当前仓库使用 GitHub Pages 发布 main 根目录，管理社区内页、所有公开任务及资料。页面样式与图标沿用 [Ascend Atlas 的 MIT 授权](LICENSE-Ascend-Atlas.txt)。

## 参与

点击任务详情中的「提交复现」生成 GitHub Issue 草稿，或直接发起 PR。附上关联任务、来源链接、GPU 与软件版本、运行命令、可公开的输入、预期与实际结果。注明是否已在真机验证；性能对比需说明预热、同步、计时边界和逐轮数据。未经复现的报告请保留上游归属，不写成社区实测。

更新数据后在仓库根目录运行 `python -m http.server 8080`，打开 <http://localhost:8080/#tasks>；MCP 测试使用 `node --test mcp/test.mjs`。
