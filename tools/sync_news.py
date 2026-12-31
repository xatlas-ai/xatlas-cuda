"""Collect NVIDIA release announcements. Blogs and benchmarks require editorial review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
NEWS = ROOT / 'assets/news.js'
PROJECTS = {
    'NVIDIA/cutlass': 'CUTLASS', 'NVIDIA/nccl': 'NCCL',
    'NVIDIA/TensorRT-LLM': 'TensorRT-LLM', 'flashinfer-ai/flashinfer': 'FlashInfer',
    'Dao-AILab/flash-attention': 'FlashAttention', 'vllm-project/vllm': 'vLLM',
    'vllm-project/vllm-omni': 'vLLM-Omni', 'vllm-project/vime': 'vime',
    'sgl-project/sglang': 'SGLang', 'verl-project/verl': 'verl',
    'kvcache-ai/Mooncake': 'Mooncake', 'pytorch/pytorch': 'PyTorch',
}
CUDA = re.compile(r'\b(?:CUDA|NVIDIA|NCCL|Hopper|Blackwell|GB[23]00|B[23]00|[AH]100|H20|SM(?:90|100|103)|cuBLAS|cuDNN)\b', re.I)
# Unknown tag formats, test builds and nightlies are not announcements.
TAG = re.compile(r'(?:fa[34]-)?v?\d+\.\d+\.\d+(?:-\d+|[.-]?(?:post|rc)\d+)?', re.I)


def select(repo, releases):
    for r in releases:
        version = r['tag_name']
        stamp = r.get('published_at')
        if r.get('draft') or not stamp or not TAG.fullmatch(version):
            continue
        body = (r.get('body') or '').strip()
        if not body or (not repo.startswith('NVIDIA/') and not CUDA.search(body)):
            continue
        if re.search('rc', version, re.I) or r.get('prerelease'):
            zh, en = 'CUDA 相关预发布说明', 'CUDA pre-release notes'
        else:
            zh, en = 'CUDA 相关版本更新与兼容性说明', 'CUDA release notes and compatibility updates'
        yield dict(date=stamp[:10], source=PROJECTS[repo], version=version, zh=zh, en=en,
                   url=f'https://github.com/{repo}/releases/tag/{version}')


def fetch(repo):
    req = Request(f'https://api.github.com/repos/{repo}/releases?per_page=20',
                  headers={'User-Agent': 'CUDA-Atlas-News'})
    token = os.environ.get('GITHUB_TOKEN')
    if token:
        req.add_unredirected_header('Authorization', 'Bearer '+token)
    try:
        with urlopen(req, timeout=16) as response:
            return list(select(repo, json.load(response)))
    except Exception as exc:
        print(f'::warning::Could not check {repo}: {type(exc).__name__}')
        return None


def merge(existing, candidates, until):
    seen = {r['url'] for r in existing}
    seen_versions = {(r['source'], r['version']) for r in existing}
    rows = existing.copy()
    for r in candidates:
        key = (r['source'], r['version'])
        if '2026-12-28' <= r['date'] <= until and r['url'] not in seen and key not in seen_versions:
            rows.append(r)
            seen.add(r['url'])
            seen_versions.add(key)
    return sorted(rows, key=lambda r: r['date'], reverse=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--until', default=datetime.now(timezone.utc).date().isoformat())
    args = parser.parse_args()
    header, raw = NEWS.read_text('utf-8').split('const industryNews = ', 1)
    existing, end = json.JSONDecoder().raw_decode(raw)
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(fetch, PROJECTS))
    if all(batch is None for batch in results):
        raise SystemExit('No release sources available')
    rows = merge(existing, (r for batch in results if batch for r in batch), args.until)
    print(f'Checked {sum(b is not None for b in results)}/{len(results)} sources; added {len(rows)-len(existing)}')
    for row in rows:
        if row not in existing:
            print(row['date'],row['url'])
    if rows != existing and not args.dry_run:
        NEWS.write_text(header+'const industryNews = '+json.dumps(rows, ensure_ascii=False, indent=2)+raw[end:], encoding='utf-8')
