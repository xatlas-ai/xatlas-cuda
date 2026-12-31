# CUDA Atlas MCP

通过标准输入输出（stdio）查询 [CUDA Atlas 社区](https://xatlas-ai.github.io/atlas-commons/infra/cuda/)。需要 Node.js 22 或更高版本，无第三方运行依赖，无需 GitHub 令牌或 GPU。

## 安装和配置

在能访问 GitHub Pages 的环境中安装公开的 npm 压缩包：

```sh
npm install -g https://xatlas-ai.github.io/xatlas-cuda/cuda-atlas-mcp.tgz
```

在支持 MCP 的客户端中添加以下配置，重启客户端即可：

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

也可以直接运行本仓库的脚本。以下配置适合离线使用。将两处路径换成本机绝对路径，Windows 可使用 `C:/projects/xatlas-cuda` 这样的路径。

```json
{
  "mcpServers": {
    "cuda-atlas": {
      "command": "node",
      "args": ["/path/to/xatlas-cuda/mcp/cli.mjs"],
      "env": { "CUDA_ATLAS_DIR": "/path/to/xatlas-cuda" }
    }
  }
}
```

默认从 `https://xatlas-ai.github.io/xatlas-cuda/` 按需读取 `tasks.json` 和 `catalog.json`，缓存 60 秒。设置 `CUDA_ATLAS_DIR` 后只读该目录下的同名文件。所有搜索均在本地执行，查询词不会发送至网站。

## 可用工具

| 名称 | 内容 |
| --- | --- |
| `search_tasks` | 任务、来源、论文与站内直达链接 |
| `get_task` | 单个任务，必填整数 `id` |
| `search_operators` | 算子实现与仓库 |
| `search_models` | 模型及对应项目 |
| `search_projects` | 开源项目 |
| `search_papers` | 研究论文及复现问题 |
| `search_experiences` | 社区经验与实践 |
| `list_baselines` | 基准结果、单位与出处 |
| `prepare_post` | 根据 `title`、`body` 和可选整数 `task_id` 生成 GitHub Issue 草稿 |

搜索和基准列表支持参数 `{"q":"H100 FP8","offset":0,"limit":10}`。关键词按空格分隔，忽略大小写，所有词都要匹配；不传 `q` 时返回全部记录的第一页。默认每页 10 条，最多 50 条。结果包括 `total`、`offset`、`limit` 和 `items`。获取详情时使用搜索结果的 `id`，例如 `{"id":42}`。

按 CUDA 范围查找任务、模型和算子时，`cuda` 可取 `supported`、`limited`、`missing`、`unknown`。模型和算子另支持 `platform`：`hf`、`modelscope`、`both`、`code`。缺少资料不能推断为不支持。平台链接表示存在条目或对照实现，实际支持范围请核对 `note` 与 `proof`。

```text
search_models({"platform":"both","cuda":"limited"})
search_operators({"platform":"both","cuda":"missing"})
search_tasks({"cuda":"missing"})
get_task({"id":4007})
```

已归档任务可用原 ID 查询，不进入开放任务搜索结果。

`prepare_post` 仅在本地生成草稿和预填链接，不会发帖。打开链接后在 GitHub 确认内容并手动提交。若链接过长，`body_prefilled` 为 `false`，请复制返回的 `body` 到正文。

## 开发

在仓库的 `mcp/` 目录执行 `npm test`，测试使用临时数据模拟客户端通信，无需联网。修改后执行 `npm pack`，将生成的压缩包重命名为 `cuda-atlas-mcp.tgz` 后放到仓库根目录。
