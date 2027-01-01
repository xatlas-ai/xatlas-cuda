// Official publication dates in UTC. Keep the summary specific to NVIDIA GPUs.
const industryNews = [
  {
    "date": "2026-12-31",
    "source": "vLLM-Omni",
    "version": "v0.36.0",
    "zh": "CUDA 相关版本更新与兼容性说明",
    "en": "CUDA release notes and compatibility updates",
    "url": "https://github.com/vllm-project/vllm-omni/releases/tag/v0.36.0"
  },
  {
    "date": "2026-12-28",
    "source": "vime",
    "version": "v0.4.0",
    "zh": "新增在线 DSpark 和 EAGLE3 草稿训练，支持用 Sparse NCCL 同步变化的权重；两项功能不能同时启用",
    "en": "Adds online DSpark and EAGLE3 draft training and sparse delta updates over NCCL. External draft training and sparse synchronization cannot be enabled together",
    "url": "https://github.com/vllm-project/vime/releases/tag/v0.4.0"
  },
  {
    "date": "2026-12-28",
    "source": "CUTLASS",
    "version": "v4.9.1",
    "zh": "修复 4.9.0 的寄存器溢出性能回退，涉及 Hopper 的 SDPA 反向和 SM100 特化内核",
    "en": "Fixes register spilling regressions in 4.9.0 affecting Hopper SDPA backward and warp-specialized SM100 kernels",
    "url": "https://github.com/NVIDIA/cutlass/releases/tag/v4.9.1"
  },
  {
    "date": "2026-12-26",
    "source": "vLLM-Omni",
    "version": "v0.36.0rc1",
    "zh": "候选版对齐 vLLM 0.36.0，在 A100 单卡、16 并发、384 段参考音频下，Qwen3-TTS Base 声音克隆首音频包中位时延下降 13%",
    "en": "Release candidate aligns with vLLM 0.36.0. Median time to first audio for Qwen3-TTS Base voice cloning fell 13% on one A100 at concurrency 16 with 384 reference clips",
    "url": "https://github.com/vllm-project/vllm-omni/releases/tag/v0.36.0rc1"
  },
  {
    "date": "2026-12-25",
    "source": "vLLM",
    "version": "v0.36.0",
    "zh": "Hopper SM90 通过 FlashAttention 4 支持原生 FP8 KV 注意力",
    "en": "Native FP8 KV attention on Hopper SM90 via FlashAttention 4",
    "url": "https://github.com/vllm-project/vllm/releases/tag/v0.36.0"
  },
  {
    "date": "2026-12-22",
    "source": "SGLang",
    "version": "v1.0.1",
    "zh": "FlashInfer CuTe DSL 和 MegaMoE 后端为 NVFP4 MoE 预填充启用 CUDA Graph",
    "en": "FlashInfer CuTe DSL and MegaMoE enable CUDA graphs for NVFP4 MoE prefill",
    "url": "https://github.com/sgl-project/sglang/releases/tag/v1.0.1"
  },
  {
    "date": "2026-12-21",
    "source": "TensorRT-LLM",
    "version": "v1.4.0rc8",
    "zh": "候选版已知限制：NGC 容器未包含 Mooncake 传输引擎，无法使用该 KV 后端",
    "en": "Release caveat: the NGC container lacks the Mooncake engine for KV transfers",
    "url": "https://github.com/NVIDIA/TensorRT-LLM/releases/tag/v1.4.0rc8"
  },
  {
    "date": "2026-12-16",
    "source": "FlashInfer",
    "version": "v0.7.8",
    "zh": "SM103 新增块稀疏解码后端与 FP8 稀疏预填充索引算子",
    "en": "SM103 adds block-sparse decoding and an FP8 sparse prefill indexer",
    "url": "https://github.com/flashinfer-ai/flashinfer/releases/tag/v0.7.8"
  },
  {
    "date": "2026-12-08",
    "source": "vLLM",
    "version": "v0.35.0",
    "zh": "Blackwell 上的 Kimi K3.1 Pro 支持专用解码和 PD 分离",
    "en": "Kimi K3.1 Pro gains specialized decoding and disaggregated serving on Blackwell",
    "url": "https://github.com/vllm-project/vllm/releases/tag/v0.35.0"
  },
  {
    "date": "2026-12-04",
    "source": "SGLang",
    "version": "v1.0.0",
    "zh": "CUDA Graph 开关拆分为预填充和解码两项，旧启动参数需调整",
    "en": "CUDA graph controls split into prefill and decode flags; update launch scripts",
    "url": "https://github.com/sgl-project/sglang/releases/tag/v1.0.0"
  },
  {
    "date": "2026-12-03",
    "source": "verl",
    "version": "v0.10.0",
    "zh": "发布 Blackwell 上 Qwen3 的 MXFP8 训练与 vLLM、SGLang 采样配方",
    "en": "Blackwell recipes for Qwen3 MXFP8 training with vLLM and SGLang rollouts",
    "url": "https://github.com/verl-project/verl/releases/tag/v0.10.0"
  },
  {
    "date": "2026-11-20",
    "source": "TensorRT-LLM",
    "version": "v1.3.0",
    "zh": "Blackwell 新增 DeepSeek-V4 支持，Rubin 提供预览支持",
    "en": "Adds DeepSeek-V4 on Blackwell and preview support on Rubin",
    "url": "https://github.com/NVIDIA/TensorRT-LLM/releases/tag/v1.3.0"
  },
  {
    "date": "2026-11-03",
    "source": "Mooncake",
    "version": "v0.3.14",
    "zh": "专家并行 CUDA 后端和 PyTorch 进程组适配器支持即时编译",
    "en": "Adds JIT builds for expert-parallel CUDA backends and PyTorch process group adapters",
    "url": "https://github.com/kvcache-ai/Mooncake/releases/tag/v0.3.14"
  },
  {
    "date": "2026-09-20",
    "source": "verl",
    "version": "v0.9.1",
    "zh": "TorchTitan 支持分片增量权重同步，公布 A800 上 GSM8K GRPO 测试",
    "en": "TorchTitan adds delta-sharded weight sync with A800 GSM8K GRPO measurements",
    "url": "https://github.com/verl-project/verl/releases/tag/v0.9.1"
  }
].sort((a,b)=>b.date.localeCompare(a.date))
