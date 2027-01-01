'use strict'
import {metrics, available, evaluate, matchesScene, contributors} from './metrics.js'
const icons={
 done:'M4.5 12.5l5 5 10-11',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 models:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 operators:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 projects:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 github:'M9 21v-3c-4 1-4-2-6-2m12 5v-3.5c0-1-.2-1.6-.8-2.1 3-.4 6-1.5 6-6 0-1.3-.5-2.4-1.3-3.2.2-.8.4-2-.2-3.2-1.3 0-2.8.8-3.6 1.4a13 13 0 0 0-6.2 0C8 3.8 6.6 3 5.3 3c-.6 1.2-.4 2.4-.2 3.2A4.5 4.5 0 0 0 4 9.4c0 4.5 3 5.6 6 6-.6.5-1 1.4-1 2.6',
 copy:'M9 8h11v13H9z M5 16H3V3h11v2',arrow:'M4 12h15m-6-6 6 6-6 6',down:'M6 9l6 6 6-6',out:'M5 19 19 5M6 5h13v13',
 search:'M16 16l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',plus:'M5 12h14M12 5v14',right:'M9 6l6 6-6 6',
 award:'M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M8 13l-2 9 6-3 6 3-2-9',pulse:'M2 12h5l3-8 4 16 3-8h5'
};
function icon(k){return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[k]+'"/></svg>'}
const $ = selector => document.querySelector(selector)
const root = 'https://github.com/xatlas-ai/xatlas-cuda'
const home = 'https://xatlas-ai.github.io/atlas-commons/infra/cuda/'
const pages = {
  tasks: ['社区任务','从上游 Issue、工程问题与论文中挑选任务，复现并提交证据。','发布任务','搜索任务、仓库、#编号或 Issue 链接…'],
  models: ['模型与算子','查看模型权重、算子实现与 CUDA 验证方法。','发布任务','搜索模型、任务或技术关键词…'],
  operators: ['模型与算子','从输入形状、精度和硬件条件出发，查找算子实现。','发布任务','搜索算子、仓库或技术关键词…'],
  projects: ['开源仓库','查找 NVIDIA GPU 训练、推理、算子与开发工具。','推荐仓库','搜索仓库、框架或工具…'],
  people: ['社区经验','查看训练、推理与算子实践，核对操作步骤、验证结果和适用条件。','分享经验','搜索故障现象、场景或工具…'],
  papers: ['业界进展','按时间查看 CUDA 生态的项目动态与研究成果。','推荐论文','搜索论文、关键词或仓库…'],
  board: ['排行榜','展开一个模型，查看不同方案在相同条件下的实测表现。','分享实测','搜索模型、卡型或提交方…']
}
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link = (url,title) => /^https:\/\//.test(url) ? '<a class="accent" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(tr(title))+' ↗</a>' : ''
const pills = (...labels) => [...new Set(labels.flat().filter(Boolean).map(tr))].map(label => '<span class="pill">'+e(label)+'</span>').join('')
const links = (...items) => '<div class="aa-links">'+items.join('')+'</div>'
const action = (name,title,value='') => '<button class="accent" data-action="'+name+'" data-value="'+e(value)+'">'+e(tr(title))+'</button>'
const route = (page,params={}) => '#'+page+(Object.keys(params).length?'?'+new URLSearchParams(params):'')
const jump = (page,title,params) => '<a class="accent" href="'+e(route(page,params))+'">'+e(tr(title))+' →</a>'
const unique = values => [...new Set(values.filter(Boolean))]
const publisher = model => model.hf?.split('/')[3]
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s._-]+/g,'')
const drawer = $('#drawer')
const pageSize = 12
const support = {supported:'已适配',limited:'受限',missing:'待适配',unknown:'待核实'}

const projectSupport = {supported:'有适配记录', limited:'有受限项', missing:'有待适配项', unknown:'有待核实项'}
const repoStates = new Map()
const inScope = (r,key) => page==='projects' ? repoStates.get(r.repo)?.has(key) : r.cuda===key
function badge(key,project=false) {
  if (!Object.hasOwn(support,key)) return ''
  const color = {supported:'ready',limited:'partial',missing:'waiting',unknown:'checking'}[key]
  const name = tr(project ? projectSupport[key] : key==='missing' ? 'CUDA 待适配' : support[key])
  return '<span class="adapt-badge '+color+'">'+icon(key==='supported'?'done':'clock')+e(name)+'</span>'
}

function showCriteria() {
  const items = [
    ['supported',l('有对应的 CUDA 实现、构建目标或明确的运行说明，仅覆盖列出的路径。','A CUDA implementation, build target or documented setup exists for this path.')],
    ['limited',l('已有路径，但受卡型、精度、版本或回退行为限制。','Support depends on GPU, precision, version or a fallback.')],
    ['missing',l('特定版本或功能有明确缺口、阻塞或新增支持请求。不能据此判定整个项目不支持 CUDA。','There is a documented gap, blocker or support request for this specific version or feature, not the entire project.')],
    ['unknown',l('对应变体或运行环境缺少足够证据，仍需核实。','Evidence is insufficient for this variant or environment.')]
  ]
  openPanel('收录标准',items.map(([key,desc])=>badge(key)+'<p>'+e(desc)+'</p>').join('')+
    '<h3>'+tr('复现与验收')+'</h3><p>'+l('收录需有原始来源、具体环境和可核对的目标。模型卡与算子包是资料入口，不代表社区真机实测。提交时附版本、运行命令、基线、误差或性能数据及限制。','Records need a source, scope and testable goal. A listing is not a community GPU test. Submit versions, commands, baseline, errors or measurements and limitations.')+'</p>'+
    '<p>'+l('仓库按关联的模型、算子和任务筛选。同一仓库可以有多种状态，未收录具体路径时只出现在全部列表。','Repository filters use linked models, operators and tasks. A repository can match several states. Those without scoped evidence appear only under All.')+'</p>'+
    links(jump('tasks','CUDA 待适配',{cuda:'missing'}),link(root+'/blob/main/README.md','收录标准')))
}
let data, page, state, dialogTask, timer

function openPanel(title,html) {
  $('#panel').innerHTML = links('<h2 id="heading">'+e(tr(title))+'</h2>',action('close','关闭 ×')) + html
  if (!drawer.open) drawer.showModal()
  drawer.scrollTop = 0
}

function contribute(title,task) {
  const intro = task ? l('关联任务：','Task: ')+home+'#tasks?task='+task.id+'\n'+l('原始来源：','Source: ')+task.source+'\n\n' : ''
  const template = ['推荐模型','推荐仓库','推荐论文','推荐算子'].includes(title)
    ? l('名称与来源：\nCUDA 场景：\n建议验证的问题：\n参考资料：','Name and source: \nCUDA use case: \nSuggested experiment: \nReferences: ')
    : l('问题与目标：\nGPU 型号与卡数：\n驱动、CUDA 和框架版本：\n输入、精度和复现命令：\n对照组与实测结果：\n证据链接与限制：','Problem and goal: \nGPU model and count: \nDriver, CUDA and framework versions: \nInputs, precision and commands: \nBaseline and results: \nEvidence and limitations: ')
  const url = new URL(root+'/issues/new')
  url.searchParams.set('title','['+tr(title)+'] '+(task?'CUDA #'+task.id+' '+tr(task.title):''))
  url.searchParams.set('body',intro+template)
  return link(url.href,title)
}

const taskPrefix = '[CUDA Task] '
function publishTask(row) {
  const subject = page==='operators' ? l('算子','Operator') : page==='models' ? l('模型','Model') : 'CUDA'
  const source = row?.proof || row?.url || ''
  const title = row ? row.title : ''
  openPanel('发布任务',
    '<p>'+l('使用自己的 GitHub 账号确认发布。请保留标题前缀，提交后可在「社区任务 → 待收录」跟进。审核通过后进入正式列表。',
      'Confirm with your own GitHub account. Keep the title prefix to track the issue under Tasks → Pending review. Reviewed tasks join the catalog.')+'</p>'+
    '<form id="entry" action="'+root+'/issues/new" method="get" target="_blank" rel="noopener noreferrer">'+
    '<label>'+e(subject)+' · '+l('任务标题','Task title')+'<input required maxlength="110" name="subject" value="'+e(title)+'" placeholder="'+l('例如：复现 H100 上的解码延迟','Example: Reproduce decode latency on H100')+'"></label>'+
    '<label>'+l('问题与目标','Problem and goal')+'<textarea name="goal" required maxlength="360" rows="4" placeholder="'+l('说明当前问题、期望结果和验收方法','Describe the problem, target and acceptance criteria')+'"></textarea></label>'+
    '<label>'+l('环境（选填）','Environment (optional)')+'<input name="env" maxlength="110" placeholder="'+l('卡型、卡数、CUDA 和框架版本','GPU, count, CUDA and framework versions')+'"></label>'+
    '<label>'+l('参考链接（选填）','Source (optional)')+'<input name="source" type="url" pattern="https://.+" placeholder="https://" maxlength="350" value="'+e(source)+'"></label>'+
    '<button type="submit" class="primary">'+l('去 GitHub 确认发布 ↗','Review on GitHub ↗')+'</button></form>'+
    links(jump('tasks','待收录',{tab:'待收录'}),link(root+'/issues','已有讨论')))
  const form = $('#entry')
  form.oninput = ev=>ev.target.setCustomValidity('')
  form.onsubmit = ev=>{
    for (const field of [form.elements.subject,form.elements.goal]) {
      if (!field.value.trim()) {
        ev.preventDefault()
        field.setCustomValidity(l('请填写有效内容。','Enter a value.'))
        field.reportValidity()
        return
      }
    }
  }
  form.onformdata = ({formData:f})=>{
    const body = [f.get('goal').trim(), f.get('env').trim() && l('环境：','Environment: ')+f.get('env').trim(),
      f.get('source') && l('参考链接：','Source: ')+f.get('source'),
      'CUDA Atlas'+(subject==='CUDA'?'':' · '+subject)].filter(Boolean).join('\n\n')
    f.set('title',taskPrefix+f.get('subject').trim())
    f.set('body',body)
    for (const key of ['subject','goal','env','source']) f.delete(key)
  }
}

async function pendingTasks() {
  const panel = document.createElement('div')
  panel.className='aa-list'
  $('#content').replaceChildren(panel)
  $('#summary').innerHTML=links(link(root+'/issues','已有讨论'))
  panel.textContent=l('正在加载…','Loading…')
  try {
    const issues=await getJSON('https://api.github.com/repos/xatlas-ai/xatlas-cuda/issues?state=open&sort=updated&per_page=100')
    const indexed=new Set([...data.tasks,...data.archive].map(t=>t.source))
    const pending=issues.filter(r=>!r.pull_request && r.title.startsWith(taskPrefix) && !indexed.has(r.html_url))
    panel.innerHTML=pending.map(r=>'<article class="aa-card">'+pills('#'+r.number,r.updated_at.slice(0,10))+
      '<h3>'+e(r.title.slice(taskPrefix.length))+'</h3>'+links(link(root+'/issues/'+r.number,'查看讨论'))+'</article>').join('') ||
      '<div class="empty">'+l('最近 100 条开放记录中暂无待收录任务。','No pending tasks among the latest 100 open records.')+'</div>'
  } catch {
    panel.textContent=l('暂时无法加载待收录任务，请从「已有讨论」查看。','Pending tasks unavailable. See existing discussions.')
  }
}

function recordTask(t) {
  const archived=t.status==='archived'
  const num = t.issue ? l('上游 #','Upstream #')+t.issue+' · '+t.updated.slice(0,10) : t.repo || t.discipline
  const status = archived ? pills(tr('已归档')) : badge(t.cuda) || '<span class="status" data-state="待认领">'+l('待复现','To reproduce')+'</span>'
  return '<article class="aa-card job"><div class="aa-label">'+status+
    pills(t.field,t.issue?t.repo:t.discipline)+'</div><h3>'+e(tr(t.title))+'</h3><p>'+e(tr(archived?t.review:t.problem))+'</p>'+
    '<div class="jobfoot"><small>'+e('CUDA #'+t.id+' · '+num)+'</small><button data-action="detail" data-value="'+t.id+'">'+
    icon('pulse')+l('任务详情','Details')+icon('right')+'</button></div></article>'
}

function openTask(id) {
  const t = data.tasks.find(row => row.id === Number(id)) || data.archive.find(row=>row.id===Number(id))
  if (!t) return openPanel(l('未收录此任务','Task not found'),l('<p>请核对任务编号，或按仓库与问题关键词搜索。</p>','<p>Check the ID or search by repository or keyword.</p>'))
  dialogTask = t.id
  const repo = data.projects.find(r=>r.repo===t.repo)
  const related = ['models','operators'].flatMap(section=>data[section].filter(r=>r.taskIds?.includes(t.id))
    .map(r=>jump(section,r.title,{item:r.title})))
  const archived = t.status==='archived'
  openPanel(t.title,'<div class="aa-label">'+badge(t.cuda)+pills('CUDA #'+t.id,t.field,t.discipline,t.tags)+'</div>'+
    (t.review?'<h3>'+l(archived?'归档说明':'核查记录',archived?'Archive note':'Evidence review')+' · '+e(t.reviewed)+'</h3><p>'+e(tr(t.review))+'</p>':'')+
    '<h3>'+l('复现目标','Reproduction goal')+'</h3><p>'+e(tr(t.problem))+'</p><h3>'+l('原始来源','Original source')+'</h3>'+
    links(link(t.source,t.paper),repo?jump('projects','仓库资料',{repo:t.repo}):'',...related)+
    (t.issue?'<p id="upstream">'+l('上游记录更新于 ','Upstream updated ')+e(t.updated.slice(0,10))+l('。最新状态以原帖为准。','. Check the source for the latest status.')+'</p>':'')+
    (archived?'':l('<h3>提交证据</h3><p>注明 GPU 型号和卡数、驱动、CUDA、框架版本以及复现命令。提供输入形状、精度和参考值；性能实验请包含预热与同步方式、逐轮计时及失败条件。</p>',
      '<h3>Submit evidence</h3><p>Include the GPU model and count, driver, CUDA and framework versions, commands, input shapes, precision and reference values. For benchmarks, describe warm-up and synchronization, individual timings and failure conditions.</p>')+
    links(contribute('提交复现',t),link(root+'/issues?q='+encodeURIComponent('is:issue "CUDA #'+t.id+'"'),'查看讨论'),action('share','复制链接'))))
  if (t.issue) refreshIssue(t, $('#upstream'))
}

async function refreshIssue(t,element) {
  try {
    const issue = await getJSON('https://api.github.com/repos/'+t.repo+'/issues/'+t.issue)
    element.textContent=l('上游'+(issue.state==='open'?'开放中':'已关闭')+' · '+issue.comments+' 条回复 · 更新于 ',
      (issue.state==='open'?'Open':'Closed')+' · '+issue.comments+' comments · Updated ')+issue.updated_at.slice(0,10)
  } catch { /* The dated record and source remain available offline. */ }
}

function catalogRow(r) {
  const project = page==='projects'
  const related = data.tasks.filter(t=>t.repo===r.repo)
  const platforms = [r.hf?'Hugging Face':'',r.modelscope?tr('魔搭'):''].filter(Boolean)
  const source = project ? r.repo : platforms.join(' · ') || r.repo
  const resources = new Map()
  if (r.hf) resources.set(r.hf, 'Hugging Face')
  if (r.modelscope) resources.set(r.modelscope, '魔搭')
  if (!resources.has(r.url)) resources.set(r.url, project?'GitHub 仓库':r.issueOnly?'查看问题':'实现与 API')
  if (r.proof && !resources.has(r.proof)) resources.set(r.proof, r.cuda==='unknown'?'核验来源':'适配证据')
  if (project) resources.set(r.url+'/issues','上游 Issues')
  else resources.set('https://github.com/'+r.repo, r.repo)
  const actions = []
  if (project || page==='models') {
    const filter = project ? {repo:r.repo} : {model:r.title}
    const n = data.people.filter(p=>project ? p.repo===r.repo : p.modelTitle===r.title).length
    if (n) actions.push(jump('people',tr('社区经验')+' · '+n,filter))
  }
  const scope = project ? state.cuda || ['missing','limited','unknown','supported'].find(key=>inScope(r,key)) : r.cuda
  if (project) {
    const filters = state.cuda ? {repo:r.repo,cuda:state.cuda} : {repo:r.repo}
    for (const section of ['models','operators','tasks']) {
      const n=data[section].filter(item=>item.repo===r.repo&&(!state.cuda||item.cuda===state.cuda)).length
      const label={models:'模型目录',operators:'算子目录',tasks:'社区任务'}[section]
      if (n) actions.push(jump(section,tr(label)+' · '+n,filters))
    }
  } else {
    if (r.benchmark) actions.push(jump('board','模型推理基线',{model:r.benchmark}))
    for (const id of r.taskIds||[]) {
      const task = data.tasks.find(t=>t.id===id)
      if (task) actions.push(jump('tasks','#'+id+' '+tr(task.title),{task:id}))
    }
    actions.push(action('newTask','发布任务',r.title))
  }
  if (related.length && !project && !r.taskIds?.length) actions.push(jump('tasks',l('仓库任务 · ','Repository tasks · ')+related.length,{repo:r.repo}))
  const evidence = r.note ? '<section><h4>CUDA · '+e(tr(support[r.cuda]))+'　<small>'+e(r.checked)+'</small></h4><p>'+e(tr(r.note))+'</p>'+
    (r.symbol?'<p><code>'+e(r.title)+' → '+e(r.symbol)+'</code></p>':'')+
    (r.relation?'<p>'+e(tr(r.relation))+'</p>':'')+(r.scopeType?'<small>'+e(tr(r.scopeType))+'</small>':'')+'</section>' : ''
  return '<details class="aa-card catalog-row"'+(state.item===r.title?' open':'')+'><summary><i class="type-mark">'+icon(page)+'</i><div class="catalog-name"><strong>'+e(tr(r.title))+'</strong>'+
    pills(r.category,r.subtask,r.tags.slice(0,r.subtask?1:2))+'</div><div class="catalog-info">'+e(source)+'</div>'+badge(scope,project)+'<i class="chevron">'+icon('down')+'</i></summary>'+
    '<div class="catalog-body">'+evidence+links(...Array.from(resources,([url,label])=>link(url,label)))+
    '<section><h4>'+l('验证方向','What to test')+'</h4><p>'+e(tr(r.summary))+'</p><div class="aa-label">'+pills(r.tags)+'</div>'+
    links(...actions)+'</section></div></details>'
}

function reference(r) {
  const task = data.tasks.find(t=>t.source===r.url)
  if (r.status) return '<details class="aa-card field-note"'+(state.item===r.title?' open':'')+'><summary><strong>'+
    e(tr(r.title))+'</strong><span>'+pills(r.category,r.status==='reported'?'作者实测':'公开方法')+'</span></summary>'+
    '<div class="aa-label">'+r.tags.map(tag=>'<a class="pill" href="'+e(route('people',{tag}))+'">'+e(tr(tag))+'</a>').join('')+'</div><p>'+e(tr(r.summary))+'</p>'+
    (r.steps?'<h4>'+l('操作步骤','Steps')+'</h4><p>'+e(tr(r.steps))+'</p>':'')+
    (r.verify?'<h4>'+l('验证与限制','Checks and limits')+'</h4><p>'+e(tr(r.verify))+'</p>':'')+
    '<small>'+e([r.author,r.date,r.summary.includes('本站未复测')?'':l('本站未复测','Not retested by CUDA Atlas')].filter(Boolean).join(' · '))+'</small>'+
    links(link(r.url,l('原始资料','Original source')),link('https://github.com/'+r.repo,r.repo),
      r.modelTitle?jump('models',r.modelTitle,{item:r.modelTitle}):'',
      jump('people',l('单条链接','Permalink'),{item:r.title}),
      task?jump('tasks',l('复现任务 #','Reproduction task #')+task.id,{task:task.id}):'')+'</details>'
  return '<details class="aa-card"><summary><strong>'+e(tr(r.title))+'</strong><span>'+pills(r.year,r.category)+'</span></summary>'+
    '<p>'+e(tr(r.summary))+'</p>'+links(link(r.url,r.year?'论文原文':'工程文档'),link('https://github.com/'+r.repo,r.repo),
    task?jump('tasks',l('复现任务 #','Reproduction task #')+task.id,{task:task.id}):'')+'</details>'
}

const fmt=v=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:6}):'—'
const metricLabel=k=>l(metrics[k][0],metrics[k][1])
const isPaired=g=>available(g).some(k=>evaluate(g,k).comparable)
const groupCount=n=>n+l(' 组实测',n===1?' group':' groups')
function comparison(g,metric) {
  const {comparable,rows}=evaluate(g,metric)
  const cols=[metric,...available(g).filter(k=>k!==metric)]
  const arrow=metrics[metric][3]?'↑':'↓'
  const heading=cols.map(k=>'<th>'+metricLabel(k)+(k===metric&&comparable?' '+arrow:'')+' <small>'+metrics[k][2]+'</small></th>').join('')
  const tone=r=>r.change>0?'gain':r.change<0?'loss':''
  const change=r=>r.isBaseline?l('基线','Baseline'):!r.rank?'—':r.change===0?l('持平','Tie'):
    (r.change>0?l('改善 ','Better '):l('变差 ','Worse '))+Math.abs(r.change).toFixed(2)+'%'
  const cells=rows.map(r=>{
    return '<tr><td>'+(r.rank?'<b>#'+r.rank+'</b> ':'')+e(tr(r.name))+'</td>'+
      cols.map(k=>'<td>'+fmt(r[k])+'</td>').join('')+
      (comparable?'<td class="'+tone(r)+'">'+change(r)+'</td>':'')+'</tr>'
  }).join('')
  const scale=Math.max(1,...rows.map(r=>Math.abs(r.change||0)))
  const plot=comparable?'<div class="run-plot">'+rows.filter(r=>r.rank&&!r.isBaseline).map(r=>
    '<div><span>'+e(tr(r.name))+'</span><span class="plot-track" aria-hidden="true"><i class="'+tone(r)+
    '" style="width:'+Math.abs(r.change)*50/scale+'%"></i></span><strong class="'+tone(r)+'">'+change(r)+'</strong></div>'
  ).join('')+'</div>':''
  const load=[g.inputTokens&&l('输入 ','Input ')+fmt(g.inputTokens),g.outputTokens&&l('输出 ','Output ')+fmt(g.outputTokens),
    g.concurrency&&l('并发 ','Concurrency ')+g.concurrency,tr(g.workload)].filter(Boolean)
  const evidence=[g.system,g.version,g.quality&&l('正确性证据：','Quality evidence: ')+tr(g.quality),tr(g.note),
    cols.includes('tokensPerCardSec')&&l('单卡吞吐按物理卡数折算。','Per-GPU throughput uses physical GPU count.')].filter(Boolean)
  return '<section class="bench-group"><div class="aa-label">'+pills(g.framework,g.cards+' × '+g.chip,g.precision,g.variable,
    comparable&&l('有正确性验证','Quality checked by source'))+'</div>'+
    '<p>'+e(load.join(' · '))+'</p><div class="benchScroll" tabindex="0"><table><thead><tr><th>'+l('方案','Run')+'</th>'+heading+
    (comparable?'<th>'+l('相对基线','vs. baseline')+'</th>':'')+'</tr></thead><tbody>'+cells+'</tbody></table></div>'+plot+
    '<details class="bench-method"><summary>'+l('环境与验证依据','Setup and evidence')+'</summary>'+
    evidence.map(s=>'<p>'+e(s)+'</p>').join('')+'</details>'+
    links(link(g.url,[g.author,g.date].filter(Boolean).join(' · ')),g.protocol?link(g.protocol,l('测试方法','Protocol')):'')+'</section>'
}

function score(r) {
  const paired=r.groups.filter(isPaired).length
  const chips=unique(r.groups.map(g=>g.chip)).join(' · ')
  const info=paired?paired+l(' 组对照',' controlled'):l('仅供参考','Reference only')
  return '<details class="aa-card score-card" data-model="'+e(r.title)+'"'+(state.model===r.title?' open':'')+'>'+
    '<summary class="score-title"><h3>'+e(r.title)+'</h3><small>'+e(chips)+'　'+groupCount(r.groups.length)+' · '+info+'</small>'+
    '<i class="chevron">'+icon('down')+'</i></summary><div class="score-body"></div></details>'
}

function bindScore(card,r) {
  const body=card.querySelector('.score-body')
  const keys=unique(r.groups.flatMap(available))
  const preferred=keys.find(k=>r.groups.some(g=>evaluate(g,k).comparable))||keys[0]
  let selected=preferred, extra={}
  function refresh(){
    const choices=[['framework',l('全部框架','Framework')],['precision',l('全部精度','Precision')],
      ['cards',l('全部卡数','GPU count')],['inputTokens',l('输入长度','Input tokens')],['concurrency',l('全部并发','Concurrency')]]
    const limits=choices.map(([key,label])=>{
      const vals=unique(r.groups.map(g=>g[key])).sort((a,b)=>String(a).localeCompare(String(b),'en',{numeric:true}))
      if(vals.length<=1)return ''
      return '<label class="select"><select name="'+key+'" aria-label="'+label+'"><option value="">'+label+'</option>'+
        vals.map(v=>'<option value="'+e(v)+'" '+(extra[key]===String(v)?'selected':'')+'>'+e(v)+'</option>').join('')+'</select>'+icon('down')+'</label>'
    }).join('')
    const buttons=keys.map(k=>'<button data-metric="'+k+'" aria-pressed="'+(selected===k)+'">'+metricLabel(k)+
      (r.groups.some(g=>evaluate(g,k).comparable)?(metrics[k][3]?' ↑':' ↓'):'')+'</button>').join('')
    const tools='<div class="bench-tools"><div class="bench-metrics">'+buttons+'</div>'+
      (limits?'<div class="benchLimits">'+limits+'<button data-clear>'+l('重置','Reset')+'</button></div>':'')+'</div>'
    const ranked=[],refs=[]
    for(const g of r.groups){
      if(!available(g).includes(selected)||Object.keys(extra).some(k=>extra[k]&&String(g[k])!==extra[k]))continue
      const result=comparison(g,selected)
      if(evaluate(g,selected).comparable)ranked.push(result)
      else refs.push(result)
    }
    const reference=refs.length?'<details class="bench-ref" '+(ranked.length?'':'open')+'><summary>'+
      l('参考数据 · ','Reference · ')+groupCount(refs.length)+l('，未参与排名',' · not ranked')+'</summary>'+refs.join('')+'</details>':''
    body.innerHTML=tools+ranked.join('')+reference+(!refs.length&&!ranked.length?'<p>'+l('没有符合条件的实测。','No matching measurements.')+'</p>':'')+
      links(r.modelTitle?jump('models','模型目录',{item:r.modelTitle}):'',contribute('分享实测'))
  }
  card.ontoggle=()=>{if(card.open&&!body.childElementCount) refresh()}
  if(card.open) refresh()
  body.onclick=ev=>{
    const b=ev.target.closest('button')
    if(!b)return
    if(b.dataset.metric) selected=b.dataset.metric
    if(b.hasAttribute('data-clear')){extra={};selected=preferred}
    refresh()
  }
  body.onchange=ev=>{extra[ev.target.name]=ev.target.value;refresh()}
}
function boardRules(){
  openPanel('排名规则',[
    l('每个模型单独比较。在同一组里固定权重、卡型与物理卡数、版本、精度、拓扑、负载、缓存及统计口径，只改变待测项。','Compare each model independently. Fix weights, GPU type and count, versions, precision, topology, load, cache and measurement method. Vary only the tested setting.'),
    l('有明确基线、同组实测和正确性证据才排名。相同数值并列，缺测显示 —。吞吐越高越好，时延和峰值显存越低越好；变化以基线为分母。速度排名不代表质量排名。','Ranking requires a baseline, matched measurements and quality evidence. Ties share a rank; — means missing. Higher throughput and lower latency or peak memory are better. Changes use the baseline as denominator. Ranks describe speed, not quality.'),
    l('输出吞吐只计服务生成的 token，不含输入、缓存命中或仅解码速率。单卡按物理卡数折算。TTFT 计首个 token，TPOT 计后续每个 token，端到端计完整请求。Goodput 只计满足指定时延门槛的请求。','Output throughput counts generated tokens across the service, excluding input, cache hits and decode-only rates. Per-GPU rates use physical cards. TTFT measures first token, TPOT subsequent tokens, and end-to-end latency the full request. Goodput counts requests meeting stated latency targets.'),
    l('交互推理看 TTFT，高并发要求并发或上限至少为 8，长上下文要求输入或平均输入至少为 32K。筛选不会合并不同场景。建议预热后至少三轮配对，报告分位数与正确性。','Interactive results require TTFT. High concurrency requires at least 8 concurrent requests or a limit of 8 or more. Long context requires at least 32K input or mean input tokens. Filters never pool cases. Report correctness and percentiles over at least three paired rounds after warm-up.'),
    l('这里展示来源方的公开结果。MLPerf 独立系统提交和 Qwen 官方测速仅作参考。展开“环境与验证依据”查看每组边界。','These are published measurements. Standalone MLPerf submissions and Qwen speed tables are references only. Expand Setup and evidence for scope.')
  ].map(s=>'<p>'+s+'</p>').join(''))
}

function modelFilters(rows) {
  // Narrow the next choices without hiding the active selection on shared links.
  const byCategory=rows.filter(r=>!state.category||r.category===state.category)
  const byTask=byCategory.filter(r=>!state.subtask||r.subtask===state.subtask)
  const byPublisher=byTask.filter(r=>!state.publisher||publisher(r)===state.publisher)
  const options=(key,values)=>unique([...values,state[key]]).sort((a,b)=>tr(a).localeCompare(tr(b),english?'en':'zh-CN',{numeric:true}))
  return select('category','全部分类',unique(rows.map(r=>r.category)))+
    select('subtask',l('细分任务','Use case'),options('subtask',byCategory.map(r=>r.subtask)))+
    select('publisher',l('HF 发布方','HF publisher'),options('publisher',byTask.map(publisher)))+
    select('tag','技术标签',options('tag',byPublisher.flatMap(r=>r.tags)))
}
function insightFilters(rows) {
  const sorted = values=>unique(values).sort((a,b)=>tr(a).localeCompare(tr(b),english?'en':'zh'))
  const scoped = rows.filter(r=>!state.tab||r.category===state.tab)
  const fields = {status:r=>r.status,repo:r=>r.repo,model:r=>r.modelTitle,tag:r=>r.tags}
  // Let users narrow results in any order without clearing their other selections.
  const options = key=>sorted([state[key],...scoped.filter(r=>Object.keys(fields).every(k=>
    k===key || !state[k] || [fields[k](r)].flat().includes(state[k])
  )).flatMap(fields[key])])
  const statuses = options('status')
  return select('status','全部证据',['reported','method'].filter(s=>statuses.includes(s)),{reported:'作者实测',method:'公开方法'})+
    select('repo','全部仓库',options('repo'))+
    select('model',l('关联型号','Linked model'),options('model'))+
    select('tag','技术标签',options('tag'))
}
function select(key,label,values,names={}) {
  const list = unique(values)
  if (!list.length) return ''
  return '<label class="select"><select data-filter="'+key+'" aria-label="'+e(tr(label))+'"><option value="">'+e(tr(label))+'</option>'+
    list.map(value=>'<option value="'+e(value)+'" '+(String(value)===state[key]?'selected':'')+'>'+e(tr(Object.hasOwn(names,value)?names[value]:value))+'</option>').join('')+'</select>'+icon('down')+'</label>'
}

function releaseRow(r) {
  return '<a class="release-row" href="'+e(r.url)+'" target="_blank" rel="noopener noreferrer">'+
    '<time datetime="'+r.date+'">'+r.date+'</time><span><b>'+e(r.source)+'</b> <small>'+e(r.version)+'</small></span>'+
    '<strong>'+e(l(r.zh,r.en))+'</strong><span class="accent" aria-hidden="true">↗</span></a>'
}

function render() {
  const board = page==='board'
  const models = page==='models'||page==='operators'
  const scoped = models || page==='projects'
  const tasks = page==='tasks'
  const archived = tasks && state.tab==='已归档'
  const updates = page==='papers'
  const news = updates && state.tab!=='学术进展'
  const rows = news ? data.news : archived ? data.archive : data[page]
  const [title,subtitle,publish,placeholder] = pages[page].map(tr)
  document.body.dataset.page = page
  document.body.classList.toggle('onBoard',page==='board')
  document.title = title+' · CUDA Atlas'
  $('h1').textContent = title
  $('#subtitle').textContent = board && state.tab==='贡献榜' ? l('贡献积分按验收记录累计。','Community points reflect accepted contributions.') : subtitle
  $('#publish span').textContent = publish
  $('#publish').hidden = news
  $('#q').placeholder = news ? tr('搜索项目、版本或关键词…') : placeholder
  if ($('#q').value !== (state.q||'')) $('#q').value = state.q||''
  for (const el of document.querySelectorAll('nav a')) el.toggleAttribute('aria-current',el.hash==='#'+(models?'models':page))
  const tabs = tasks ? ['全部任务','CUDA 适配','项目 Issue','工程实践','论文复现','基础实验','待收录','已归档'] :
    models ? ['模型目录','算子目录'] : page==='board'?['模型推理基线','贡献榜'] :
    updates?['行业动态','学术进展'] : page==='people'?['全部经验',...unique(rows.map(r=>r.category))]:[]
  const active = models?Number(page==='operators'):Math.max(0,tabs.indexOf(state.tab))
  $('#tabs').innerHTML = tabs.map((t,i)=>'<button data-tab="'+e(i?t:'')+'" aria-pressed="'+(active===i)+'">'+e(tr(t))+'</button>').join('')
  const leaders = page==='board'&&active===1
  const pending = tasks && state.tab==='待收录'
  $('.tools').hidden = leaders || pending
  $('#adaptFilter').hidden=!scoped
  if (pending) return pendingTasks()
  const platforms={hf:'Hugging Face',modelscope:'魔搭',both:'双平台',code:'实现与文档'}
  const platformFilter=models?select('platform','全部来源',rows.some(r=>!r.hf&&!r.modelscope)?Object.keys(platforms):['hf','modelscope','both'],platforms):''
  $('#filters').innerHTML = tasks ? select('discipline','全部方向',rows.map(t=>t.discipline))+select('repo','全部仓库',rows.map(t=>t.repo))+
      (archived?'':select('cuda','全部 CUDA 状态',['missing','limited','unknown'],{...support,missing:'CUDA 待适配'})) :
    news?select('source','全部来源',rows.map(r=>r.source)) :
    updates?select('category','全部方向',rows.map(r=>r.category))+select('year','全部年份',rows.map(r=>r.year)) :
    page==='people'?insightFilters(rows):
    board?select('model','全部模型',rows.map(r=>r.title))+select('chip','全部卡型',rows.flatMap(r=>r.groups.map(g=>g.chip)))+
      select('scene','全部场景',['interactive','busy','long'],{interactive:'交互推理',busy:'高并发服务',long:'长上下文'})+
      select('evidence','全部证据',['paired','reference'],{paired:'有对照',reference:'仅供参考'}):
    page==='models'?modelFilters(rows)+platformFilter:
    select('category','全部分类',rows.map(r=>r.category))+select('tag','技术标签',rows.flatMap(r=>r.tags))+platformFilter
  if (leaders) {
    loadLeaders()
    return
  }
  const terms = (state.q||'').trim().split(/\s+/).map(normalize)
  const results = board ? rows.filter(r=>!state.model||r.title===state.model).map(r=>({
    ...r,groups:r.groups.filter(g=>(!state.chip||state.chip===g.chip)&&matchesScene(g,state.scene)&&
      (!state.evidence||isPaired(g)===(state.evidence==='paired'))&&
      terms.every(t=>searchIndex.get(g).includes(t)))
  })).filter(r=>r.groups.length) : rows
  const matching = results.filter(r=>{
    if (news && state.source && state.source!==r.source) return false
    if (active && !models && !archived && !updates) {
      if (tasks && state.tab==='CUDA 适配') { if(!r.cuda)return false }
      else if (tabs[active] !== (tasks?r.field:r.category)) return false
    }
    if (state.item && state.item!==r.title) return false
    if (page==='people' && state.model && state.model!==r.modelTitle) return false
    if (page==='models' && state.publisher && state.publisher!==publisher(r)) return false
    if (page==='models' && state.subtask && state.subtask!==r.subtask) return false
    if (state.platform==='both' && !(r.hf && r.modelscope)) return false
    if (state.platform==='code' && (r.hf || r.modelscope)) return false
    if (['hf','modelscope'].includes(state.platform) && !r[state.platform]) return false
    if (['discipline','repo','category','year','title','status'].some(k=>state[k]&&String(r[k])!==state[k])) return false
    if (state.tag && !r.tags?.includes(state.tag)) return false
    const text = searchIndex.get(r)
    return board || terms.every(term=>text.includes(term))
  })
  if (scoped) {
    $('#adaptFilter').innerHTML=['','supported','limited','missing','unknown'].map(key=>{
      const total=key?matching.filter(r=>inScope(r,key)).length:matching.length
      const label=page==='projects'?projectSupport[key]:key==='missing'?'CUDA 待适配':support[key]
      return '<button data-cuda="'+key+'" aria-pressed="'+((state.cuda||'')===key)+'">'+
        e(tr(label||'全部'))+'<small>'+total+'</small></button>'
    }).join('')
  }
  const hits=state.cuda ? matching.filter(r=>inScope(r,state.cuda)) : matching
  const count = Math.ceil(hits.length/pageSize)
  const number = Math.max(1, Math.min(count,parseInt(state.page,10)||1))
  const offset = (number-1)*pageSize
  const renderRow = news?releaseRow:tasks?recordTask:page==='board'?score:['papers','people'].includes(page)?reference:catalogRow
  const help = tasks?action('criteria','收录标准')+link(root+'/issues','社区讨论'):scoped?action('criteria','标签说明'):page==='board'?action('rules','排名规则'):''
  const modelCount = board || page==='models'
  const noun = tasks?'task':modelCount?'model':'record'
  const countLabel = l(tasks?' 项任务':modelCount?' 个模型':' 条记录',' '+noun+(hits.length===1?'':'s'))+
    (board?' · '+groupCount(hits.reduce((n,r)=>n+r.groups.length,0)):'')
  $('#summary').innerHTML='<div>'+hits.length+countLabel+
    (Object.keys(state).some(k=>state[k]&&k!=='page'&&k!=='task'&&!(updates&&k==='tab'))?action('reset','清除筛选'):'')+'</div>'+links(help)
  const pagePicker=(page==='models'||page==='people') && count>2 ?
    '<select id="modelPage" aria-label="'+l('跳到第几页','Jump to page')+'">'+Array.from({length:count},(_,i)=>
      '<option value="'+(i+1)+'"'+(number===i+1?' selected':'')+'>'+(i+1)+' / '+count+'</option>').join('')+'</select>':
    '<span>'+number+' / '+count+'</span>'
  const pagination = count>1?'<div class="pager">'+(number>1?action('page','上一页',number-1):'')+pagePicker+
    (number<count?action('page','下一页',number+1):'')+'</div>':''
  $('#content').innerHTML = hits.length?'<div class="aa-list'+(tasks?' aa-grid':'')+'">'+hits.slice(offset,offset+pageSize).map(renderRow).join('')+'</div>'+pagination:
    '<div class="empty">'+l('暂无匹配记录。','No matching records. ')+action('reset','清除筛选')+'</div>'
  if (board) document.querySelectorAll('.score-card').forEach((card,i)=>bindScore(card,hits[offset+i]))
}

function loadLeaders() {
  const list=contributors(data.awards||[],state.period)
  $('#summary').innerHTML='<div class="bench-metrics">'+[['',l('总榜','All time')],['month',l('月榜','Month')],['year',l('年榜','Year')]]
    .map(([v,label])=>'<button data-action="period" data-value="'+v+'" aria-pressed="'+((state.period||'')===v)+'">'+label+'</button>').join('')+'</div>'+action('points',l('积分规则','Points guide'))
  let rank=0
  $('#content').innerHTML='<div class="aa-list">'+(list.length?list.map((user,i)=>{
    if(user.ap!==list[i-1]?.ap)rank=i+1
    return '<article class="aa-card"><strong>#'+rank+'　'+e(user.login)+'</strong>　'+user.ap+' AP'+
      user.awards.map(a=>links(link(a.url,a.date+' · CUDA #'+a.taskId+' · '+a.ap+' AP'))).join('')+'</article>'
  }).join(''):'<section class="aa-card"><h3>'+l('当前周期暂无验收记录','No accepted results for this period')+'</h3><p>'+
    l('提交公开 PR 或复验报告，维护者验收后记入贡献榜。','Submit a public PR or reproduction report. Points are credited after maintainer review.')+'</p>'+
    links(jump('tasks','社区任务'),link(root+'/pulls?q=is%3Apr+is%3Amerged',l('已合并 PR','Merged PRs')))+'</section>')+'</div>'
}

function save() {
  state = Object.fromEntries(Object.entries(state).filter(([,value])=>value))
  history.replaceState(null,'',location.pathname+route(page,state))
}
function update(changes) {
  state = {...state,page:'',...changes}
  save()
  render()
}
function navigate() {
  clearTimeout(timer)
  dialogTask = null
  drawer.close()
  const hash = location.hash.substring(1)
  const name = hash.split('?')[0]
  page = Object.hasOwn(pages,name)?name:'tasks'
  const params = new URLSearchParams(hash.slice(name.length+1))
  state = Object.fromEntries(params)
  if(page==='board' && state.title) {
    state.model=data.board.find(r=>r.title.startsWith(state.title.split(' · ')[0].replace('GPT-OSS-','GPT-OSS ')))?.title
    delete state.title
  }
  if (page==='papers') {
    if (data.papers.some(r=>r.category===state.tab)) state.category=state.tab
    if (state.category || state.year || state.item || state.tab==='全部论文') state.tab='学术进展'
  }
  const legacy = new URLSearchParams(location.search).get('task')
  if (legacy && !state.task) state.task=legacy
  if (page==='models'&&['算子情况','算子目录'].includes(state.tab)) {page='operators';delete state.tab}
  if (legacy) save()
  render()
  if (page==='tasks'&&state.task) openTask(state.task)
  window.scrollTo(0,0)
}

async function getJSON(url) {
  const r = await fetch(url,{signal:AbortSignal.timeout(9000)})
  if (!r.ok) throw Error('HTTP '+r.status)
  return r.json()
}

const searchIndex = new WeakMap()
function renderStats() {
  $('#stats').innerHTML=[['projects','框架与工具'],['models','收录模型'],['tasks','待完成任务'],['people','社区经验']].map(([key,label])=>
    '<a href="#'+key+'"><strong>'+data[key].length+'</strong>'+tr(label)+'</a>').join('')
}
function bind() {
  for (const model of data.board) for (const g of model.groups) {
    const translated=JSON.stringify(g,(_,v)=>typeof v==='string'?toEnglish(v):v)
    searchIndex.set(g,normalize([model.title,model.modelTitle,JSON.stringify(g),translated,...available(g).flatMap(k=>metrics[k].slice(0,2))].join(' ')))
  }
  for (const row of [...data.models,...data.operators,...data.tasks]) {
    if (!row.cuda) continue
    if (!repoStates.has(row.repo)) repoStates.set(row.repo,new Set())
    repoStates.get(row.repo).add(row.cuda)
  }
  // Index both languages so a query stays valid across language changes.
  for (const rows of Object.values(data)) for (const row of rows) {
    const translated = JSON.stringify(row,(_,v)=>typeof v==='string'?toEnglish(v):v)
    const status=row.cuda ? 'CUDA '+support[row.cuda]+' '+toEnglish(support[row.cuda]) : ''
    searchIndex.set(row,normalize(JSON.stringify(row)+' '+translated+' '+status+' #'+(row.id||'')+' #'+(row.issue||'')))
  }
  renderStats()
  for (const button of languageButtons) button.onclick=()=>{
    const lang = button.dataset.directoryLang
    if (english === (lang==='en')) return
    const expanded = Array.from(document.querySelectorAll('#content .aa-list>details'),el=>el.open)
    clearTimeout(timer)
    if ($('#q').value !== (state.q||'')) {
      state.q=$('#q').value
      delete state.page
      save()
    }
    setLanguage(lang)
    try {localStorage.setItem(languageKey,lang)} catch {}
    renderStats()
    render()
    document.querySelectorAll('#content .aa-list>details').forEach((el,i)=>{el.open=Boolean(expanded[i])})
  }
  window.addEventListener('hashchange',navigate)
  $('#q').oninput = () => {
    clearTimeout(timer)
    const q = $('#q').value
    timer = setTimeout(()=>update(page==='people'?{q,item:''}:{q}),130)
  }
  $('#filters').onchange = ev=>{
    const key=ev.target.dataset.filter
    const changes={[key]:ev.target.value}
    if(page==='people') changes.item=''
    if(page==='models') {
      const order=['category','subtask','publisher','tag']
      if(order.includes(key))for(const child of order.slice(order.indexOf(key)+1))changes[child]=''
      changes.item=''
    }
    update(changes)
  }
  $('#content').addEventListener('change',ev=>{
    if (ev.target.id==='modelPage') {
      update({page:ev.target.value})
      $('.catalog').scrollIntoView()
    }
  })
  $('#adaptFilter').onclick=ev=>{
    const b=ev.target.closest('[data-cuda]')
    if (b) update({cuda:b.dataset.cuda,item:''})
  }
  $('#tabs').onclick = ev=>{
    const button=ev.target.closest('[data-tab]')
    if (!button) return
    const tab=button.dataset.tab
    if (page==='models'||page==='operators') {
      const filters={}
      if(state.cuda)filters.cuda=state.cuda
      if(state.platform && !(state.platform==='code'&&!tab))filters.platform=state.platform
      location.hash=route(tab?'operators':'models',filters)
    }
    else if (page==='papers'||page==='board') {
      clearTimeout(timer)
      state={}
      update({tab})
    }
    else if (page==='tasks') update({tab,cuda:'',repo:'',discipline:''})
    else if (page==='people') update({tab,item:'',repo:'',model:'',tag:''})
    else update({tab})
  }
  $('#top').onclick=()=>window.scrollTo(0,0)
  $('#publish').onclick=()=>{
    if (pages[page][2]==='发布任务') {
      const opened=document.querySelectorAll('#content details[open] [data-action="newTask"]')
      return publishTask(opened.length===1 ? data[page].find(r=>r.title===opened[0].dataset.value) : null)
    }
    openPanel(pages[page][2],
    l('<p>先查阅现有讨论，避免重复。点击下方链接在 GitHub 填写草稿，提交后可在社区仓库跟进。</p>',
      '<p>Check existing discussions first. Open a draft on GitHub, review it and follow up in the community repository after submitting.</p>')+
    links(link(root+'/issues','已有讨论'),contribute(pages[page][2])))
  }
  $('.quickStart').onclick=()=>openPanel('AI 快速使用',
    '<ol class="quickSteps"><li>'+l('配置 CUDA Atlas MCP。','Configure CUDA Atlas MCP.')+links(link(home+'guide.html','接口指南'))+'</li>'+
    '<li>'+l('搜索任务并核对上游原文。','Find a task and check the upstream source.')+'<p><code>search_tasks({"q":"NCCL"})</code></p></li>'+
    '<li>'+l('查看算子实现或推理基线。','Check kernel implementations or inference benchmarks.')+'<p><code>search_operators({"q":"RMSNorm"})</code><br><code>list_baselines({"q":"B300"})</code></p></li>'+
    '<li>'+l('用 prepare_post 整理复现证据，核对后在 GitHub 提交。','Draft your evidence with prepare_post. Review it before submitting on GitHub.')+'</li></ol>')
  drawer.addEventListener('close',()=>{
    if (!drawer.open && dialogTask) {
      delete state.task
      dialogTask=null
      save()
    }
  })
  drawer.onclick=ev=>{ if(ev.target===drawer && ev.clientX<drawer.getBoundingClientRect().left) drawer.close() }
  document.addEventListener('keydown',ev=>{
    if (ev.key==='/' && !drawer.open && document.activeElement!==$('#q') && !$('.tools').hidden) {
      ev.preventDefault()
      $('#q').focus()
    }
  })
  document.addEventListener('click',async ev=>{
    const button=ev.target.closest('[data-action]')
    if (!button) return
    const {action,value}=button.dataset
    switch(action) {
      case 'newTask': publishTask(data[page].find(r=>r.title===value)); break
      case 'close': drawer.close(); break
      case 'criteria': showCriteria(); break
      case 'reset': state=page==='papers'?{tab:state.tab}:{}; update({}); break
      case 'page': update({page:value}); $('.catalog').scrollIntoView(); break
      case 'detail': state.task=value; save(); openTask(value); break
      case 'share':
        try {await navigator.clipboard.writeText(location.href);button.textContent=l('已复制','Copied')}
        catch {button.textContent=location.href}
        break
      case 'rules': boardRules(); break
      case 'period': update({period:value}); break
      case 'points': openPanel(l('积分规则','Points guide'),
        '<p>'+l('难度 0–2 分、影响 0–2 分、验证 0–1 分。合计 0、1、2、3、4 分及以上，依次对应 20、50、100、200、500 AP。','Difficulty (0–2), impact (0–2) and verification (0–1) sum to 0, 1, 2, 3 or 4+ for 20, 50, 100, 200 or 500 AP respectively.')+'</p><p>'+
        l('难度从核对步骤到多组件联调；影响从单一环境到跨框架复用；额外对照、跨版本或多机验证可加 1 分。','Difficulty ranges from verifying steps to integrating components. Impact ranges from one setup to reuse across frameworks. Extra controls or cross-version or multi-node validation can earn one verification point.')+'</p><p>'+
        l('维护者按验收要求定分，同一任务只计一次。认领和转载不计分。AP 是社区积分，不兑换现金。','Maintainers score accepted work once per task. Claims and reposts earn no points. AP has no cash value.')+'</p>'+links(link(root+'/blob/main/README.md','收录标准')));break
    }
  })
  navigate()
}

async function start() {
  $('#content').textContent=l('加载中…','Loading…')
  try {
    const [tasks,catalog,content]=await Promise.all([
      getJSON('tasks.json?v=3'), getJSON('catalog.json?v=8'), getJSON('assets/en.json?v=8').catch(()=>({}))
    ])
    translations=content
    data={tasks,archive:[],...catalog,news:industryNews}
    bind()
  } catch {
    $('#content').innerHTML='<div class="empty">'+l('暂时无法加载目录，请刷新页面重试。','Could not load the directory. Refresh to retry.')+'</div>'
  }
}
document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=icon(el.dataset.i)})
start()
