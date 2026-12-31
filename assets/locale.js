'use strict'

// Keep the same preference as the CUDA landing and Ascend directory. Only
// displayed labels change; route keys, filter values and sources stay canonical.
const languageKey = 'atlas-welcome-lang'
const languageButtons = document.querySelectorAll('[data-directory-lang]')
const staticLabels = Array.from(document.querySelectorAll('[data-en]'), node => [node, node.textContent])
let english = false
let translations = {}
const l = (zh,en) => english ? en : zh
const labels = {
  '待收录':'Pending review',
  '业界进展':'Updates', '行业动态':'Industry news',
  '按时间查看 CUDA 生态的项目动态与研究成果。':'Browse project updates and research for CUDA by date.',
  '搜索项目、版本或关键词…':'Search projects, versions or keywords…',
  '有适配记录':'With support', '有受限项':'With limits', '有待适配项':'With CUDA gaps', '有待核实项':'Needs review',
  'CUDA 适配':'CUDA support', 'CUDA 待适配':'CUDA gap', '已适配':'Supported', '受限':'Limited',
  '待适配':'Needs support', '待核实':'Unverified', '全部':'All', '标签说明':'Status guide',
  '全部来源':'All sources', '魔搭':'ModelScope', '双平台':'Both platforms', '实现与文档':'Code & docs',
  '适配证据':'Evidence', '核验来源':'Source', '已归档':'Archived', '收录标准':'Inclusion criteria',
  '关联模型':'Related model', '关联算子':'Related operator', '提交适配需求':'Request support',
  '全部 CUDA 状态':'CUDA status', '查看问题':'View issue', '复现与验收':'Reproduction criteria',
  '查看任务':'View task', '实现资料':'Implementation', '适配验证':'Compatibility check',
  'Hugging Face 与魔搭':'Hugging Face & ModelScope',
  '社区任务':'Community tasks', '模型与算子':'Models & Operators', '开源仓库':'Repositories',
  '社区经验':'Community insights', '学术进展':'Research', '排行榜':'Leaderboard',
  '框架与工具':'Frameworks & tools', '收录模型':'Models', '待完成任务':'Open tasks',
  '发布任务':'New task', '推荐模型':'Add model',
  '推荐算子':'Add operator', '推荐仓库':'Add repo', '分享经验':'Share insight',
  '推荐论文':'Suggest paper', '分享实测':'Share results', '提交复现':'Submit reproduction',
  '从上游 Issue、工程问题与论文中挑选任务，复现并提交证据。':'Choose a task from upstream issues, engineering cases or papers and share your findings.',
  '查看模型权重、算子实现与 CUDA 验证方法。':'Find model weights, kernel implementations and ways to test them on CUDA.',
  '从输入形状、精度和硬件条件出发，查找算子实现。':'Find kernels for your input shapes, precision and hardware.',
  '查找 NVIDIA GPU 训练、推理、算子与开发工具。':'Explore training, inference, kernels and developer tools for NVIDIA GPUs.',
  '查看训练、推理与算子实践，核对操作步骤、验证结果和适用条件。':'Explore training, inference and kernel practices, with steps, evidence and limitations.',
  '作者实测':'Author results', '公开方法':'Published method', '全部证据':'All evidence',
  '全部卡型':'All GPUs', '全部场景':'All scenarios', '交互推理':'Interactive', '高并发服务':'High concurrency',
  '长上下文':'Long context', '有对照':'Controlled', '仅供参考':'Reference only',
  '按年份和研究方向查找论文、代码与复现任务。':'Browse papers, code and reproduction tasks by year and topic.',
  '展开一个模型，查看不同方案在相同条件下的实测表现。':'Expand a model to compare measurements under matching conditions.',
  '搜索任务、仓库、#编号或 Issue 链接…':'Search tasks, repositories, #IDs or issue URLs…',
  '搜索模型、任务或技术关键词…':'Search models, tasks or keywords…',
  '搜索算子、仓库或技术关键词…':'Search operators, repositories or keywords…',
  '搜索仓库、框架或工具…':'Search repositories, frameworks or tools…',
  '搜索故障现象、场景或工具…':'Search symptoms, scenarios or tools…',
  '搜索论文、关键词或仓库…':'Search papers, keywords or repositories…',
  '搜索模型、卡型或提交方…':'Search models, GPUs or submitters…',
  '全部任务':'All tasks', '模型目录':'Models', '算子目录':'Operators', '模型推理基线':'Inference benchmarks',
  '贡献榜':'Contributors', '全部论文':'All papers', '全部经验':'All insights', '全部方向':'All topics',
  '全部仓库':'All repositories', '全部年份':'All years', '全部模型':'All models', '全部分类':'All categories',
  '技术标签':'Tags', '关闭 ×':'Close ×', '上一页':'Previous', '下一页':'Next', '清除筛选':'Clear filters',
  '社区讨论':'Discuss on GitHub', '排名规则':'Ranking rules', 'AI 快速使用':'Quick start',
  '模型权重':'Model weights', '实现与 API':'Implementation & API', 'GitHub 仓库':'GitHub repository',
  '上游 Issues':'Upstream issues', '代码仓库':'Source code', '论文原文':'Paper', '工程文档':'Documentation',
  'MLPerf 原始数据':'MLPerf source data', '仓库资料':'Repository', '相关算子':'Related operators',
  '查看讨论':'View discussion', '复制链接':'Copy link', '已有讨论':'Existing discussions',
  '选择客户端':'Choose a client', '接口指南':'API guide', '查阅仓库':'Browse repository',
  '最近 100 个合并记录':'Last 100 merged PRs', '前往 GitHub 查看已合并记录':'View merged PRs on GitHub'
}

function toEnglish(text) {
  if (Object.hasOwn(labels,text)) return labels[text]
  return Object.hasOwn(translations,text) ? translations[text] : text
}
const tr = text => english ? toEnglish(text) : text

function setLanguage(lang) {
  english = lang === 'en'
  document.documentElement.lang = l('zh-CN','en')
  for (const [node,zh] of staticLabels) node.textContent = l(zh,node.dataset.en)
  for (const b of languageButtons) b.setAttribute('aria-pressed',String(b.dataset.directoryLang === lang))
  document.querySelector('nav').setAttribute('aria-label',l('主要导航','Main navigation'))
  document.querySelector('#q').setAttribute('aria-label',l('搜索','Search'))
}
function preferredLanguage() {
  try {return localStorage.getItem(languageKey) === 'en' ? 'en' : 'zh'}
  catch {return 'zh'}
}
setLanguage(preferredLanguage())
