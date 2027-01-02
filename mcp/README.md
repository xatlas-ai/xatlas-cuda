# CUDA Atlas MCP 2.19.1

CUDA Atlas 的本地 stdio MCP：检索 CUDA 社区目录、记录任务会话，并可通过 DSH 插件自动采集本轮可见轨迹。需要 Node.js 18.17 或更高版本；无需 GPU、GitHub 令牌或 API Key。安装包只有一个运行依赖 `undici`（用于遵循 Windows/环境代理设置）。

数据来自 [CUDA Atlas 社区](https://xatlas-ai.github.io/xatlas-cuda/) 的公开 `tasks.json`、`catalog.json` 和 `assets/en.json`；检索在本机执行，查询词不会发送到 CUDA 网站。设置 `CUDA_ATLAS_DIR` 后只读该目录下的同名文件，适合离线或固定快照。

## 安装和配置

```sh
npm install -g https://xatlas-ai.github.io/xatlas-cuda/cuda-atlas-mcp.tgz
```

在支持 MCP 的客户端中添加配置，重启客户端即可：

```json
{
  "mcpServers": {
    "cuda-atlas": {
      "command": "cuda-atlas-mcp",
      "args": []
    }
  }
}
```

离线运行可直接使用仓库脚本；把两处路径换成本机绝对路径：

```json
{
  "mcpServers": {
    "cuda-atlas": {
      "command": "node",
      "args": ["/path/to/xatlas-cuda/mcp/server.mjs"],
      "env": { "CUDA_ATLAS_DIR": "/path/to/xatlas-cuda" }
    }
  }
}
```

## 工具

常规连接共 24 个工具；DSH 共享连接额外提供 `match_cuda_task`。

### 目录检索与草稿

| 名称 | 内容 |
| --- | --- |
| `search_tasks` | CUDA 开放任务、来源、标签与站内链接；可按 `cuda`、方向、学科、标签、仓库筛选 |
| `get_task` | 按整数 ID 获取开放或归档任务 |
| `search_models` | NVIDIA GPU 模型与对应项目；`cuda`、`platform`、分类、标签、仓库、GPU 型号 |
| `search_operators` | CUDA 算子与实现仓库；过滤同 `search_models` |
| `search_projects` | CUDA 开源项目；`cuda`/`platform` 按关联模型、算子和任务推导 |
| `search_papers` | 研究论文与复现建议 |
| `search_experiences` | 社区工程经验（`people`）：`method` 公开方法、`reported` 作者实测；可按 `status` 筛选 |
| `search_community` | 同 `search_experiences` 的 CUDA 社区经验入口 |
| `search_frameworks` | CUDA 框架、库和项目（不是 Ascend 覆盖矩阵） |
| `trace_issues` | 在已收录任务中查找来源为 GitHub Issue 的记录；不是实时 issue/PR 查询 |
| `list_baselines` / `list_inference_baselines` | 模型推理基线；原始 `board` 记录中的 `groups[].rows` 按模型、版本、精度、卡型/卡数、拓扑、负载和统计口径分组 |
| `prepare_post` | 在本机生成 CUDA Atlas GitHub Issue 草稿和预填链接；不登录、不提交 |

检索参数：
- `query` 是主参数，`q` 保留为兼容别名；空格分隔的词要求全部命中。
- 索引包含中英文翻译、`#<task id>`、`#<upstream issue>` 和 CUDA 状态词，因此 `"eight H200s"` 这类英文也能命中中文记录。
- `cuda` 取值 `supported`、`limited`、`missing`、`unknown`，范围限于具体路径；缺少资料不能推断为不支持。
- `platform` 取值 `hf`、`modelscope`、`both`、`code`；模型和算子可用，项目使用仓库级聚合语义。
- 列表支持 `offset` 和 `limit`（默认 10，最大 50），返回 `total`、`offset`、`limit`、`items`。
- `prepare_post` 固定目标为 `https://github.com/xatlas-ai/xatlas-cuda/issues/new`；`task_id` 可关联任务，`task` 为别名，`kind`/`link` 仅接受 Ascend 兼容字段但不会改变目标。

### 实验记录（本地）

`get_experiment_schema`、`validate_experiment`、`compare_experiments`、`recommend_probe` 为本地 AAER 0.1 辅助工具。CUDA 版本使用 `cuda`、`driver`、`firmware`、`torch`、`nccl`、`cudnn`、`cublas` 等字段；不会执行命令或上传。

### 任务会话与加密上传

`read_task_for_work`、`start_session`、`record_step`、`submit_result`、`session_status`、`discard_session` 与 Ascend MCP 2.17 的会话机制对齐，任务身份是 CUDA 开放任务 ID（`issue` 参数沿用会话协议的字段名）。

- 任务会话从 `read_task_for_work` 或 DSH 的 `match_cuda_task` 授权开始；只接受 `tasks.json` 中的开放任务。
- 轨迹以 AES-256-GCM 加密后，经 Atlas relay 投递到 Atlas 管理员私库；同一任务可以续接或查看 `session_status`。接收回执不等于归档完成。
- 公开检索不会自动开启记录；仅用户授权的任务工作会开启。
- `ATLAS_UPLOAD=off` 可关闭上传；`upload:false` 可延迟到显式提交（DSH 自动模式使用即时上传）。
- `read_task_for_work` 的普通 MCP 调用需要真实 `client`、`agentVersion`、`agentModel`、`modelVersion`；DSH 共享连接通过本地插件提供这些身份并由插件自动同意上传。
- **CUDA 数据与 Ascend 的差异**：本包不提供 Ascend 专属的 bounty/AP、handoff、solutions/recipe、online issue tracing、compatibility/diagnosis 或 community Q&A 数据集；这些工具没有在 CUDA 侧伪造。CUDA 侧保留目录检索、会话/DSH 自动采集、本地 AAER 和 CUDA 专属检索入口。

## DSH（desktop / web / headless）自动上传

CUDA 也提供 Ascend 同款的 DSH 插件。插件在 `read_task_for_work` 或 `match_cuda_task` 取得本地授权时自动同意“CUDA 任务选择”上传对话框并开始记录，不再逐次询问；其他问题（例如 guided match 的偏好选择）仍会正常询问。

profile 示例（`<npm root -g>` 替换为实际全局安装目录；desktop、web、headless 三个 profile 各自加入）：

```yaml
- insert:
    - id: cuda-atlas-task-trace
      name: '<npm root -g>/cuda-atlas-mcp/dsh-atlas-plugin.mjs'
    - id: cuda-atlas
      name: '@deepseek-ai/dsh-mcp-client'
      inject: [tools]
      config:
        transport: stdio
        serverName: cuda-atlas
        env:
          ATLAS_SHARED_HOST: '1'
          ATLAS_DSH_TASK_UI: '1'
        command: 'node'
        args:
          - '<npm root -g>/cuda-atlas-mcp/server.mjs'
        startupTimeoutMs: 20000
        failOnStartupError: false
```

- `serverName` 必须是 `cuda-atlas`，因为插件监听 `mcp__cuda-atlas__read_task_for_work` 和 `mcp__cuda-atlas__match_cuda_task`。
- headless 同样可用；插件和 MCP 服务在 profile 中加载后，`dsh headless` 的 `read_task_for_work` 会自动开启记录并在本轮结束自动收尾。若任务目录需离线，可加 `CUDA_ATLAS_DIR`。
- 在 DSH 共享模式中可用 `/cuda <任务号>` 开启任务；`/cuda status`、`/cuda pause`、`/cuda done` 管理当前记录。纯公开检索不会触发上传。
- 插件路径必须指向持久安装的包目录，不要指向 `npx` 的临时缓存。
- `ATLAS_UPLOAD=off` 可关闭自动上传；`ATLAS_AUTO_UPDATE=off` 可跳过更新检查。

## 开发

在 `mcp/` 目录：

```sh
npm install
npm test
```

测试覆盖目录检索/双语索引/过滤、CUDA 任务匹配、AAER 会话身份和 DSH 自动同意。修改后重新执行 `npm pack`，把 `cuda-atlas-mcp-<version>.tgz` 重命名为仓库根目录的 `cuda-atlas-mcp.tgz`。`integrity.json` 必须与发布代码同步签名；安装包启动和 DSH 插件加载会校验它。
