'use strict'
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
  people: ['社区经验','从工程现场的问题出发，查阅技术文档并设计对照实验。','分享经验','搜索故障现象、场景或工具…'],
  papers: ['业界进展','按时间查看 CUDA 生态的项目动态与研究成果。','推荐论文','搜索论文、关键词或仓库…'],
  board: ['排行榜','按模型、测试场景和卡数分组，对比公开实测。','分享实测','搜索模型、卡型或提交方…']
}
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link = (url,title) => /^https:\/\//.test(url) ? '<a class="accent" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(tr(title))+' ↗</a>' : ''
const pills = (...labels) => [...new Set(labels.flat().filter(Boolean).map(tr))].map(label => '<span class="pill">'+e(label)+'</span>').join('')
const links = (...items) => '<div class="aa-links">'+items.join('')+'</div>'
const action = (name,title,value='') => '<button class="accent" data-action="'+name+'" data-value="'+e(value)+'">'+e(tr(title))+'</button>'
const route = (page,params={}) => '#'+page+(Object.keys(params).length?'?'+new URLSearchParams(params):'')
const jump = (page,title,params) => '<a class="accent" href="'+e(route(page,params))+'">'+e(tr(title))+' →</a>'
const unique = values => [...new Set(values.filter(Boolean))]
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
  const scope = project ? state.cuda || ['missing','limited','unknown','supported'].find(key=>inScope(r,key)) : r.cuda
  if (project) {
    const filters = state.cuda ? {repo:r.repo,cuda:state.cuda} : {repo:r.repo}
    for (const section of ['models','operators','tasks']) {
      const n=data[section].filter(item=>item.repo===r.repo&&(!state.cuda||item.cuda===state.cuda)).length
      const label={models:'模型目录',operators:'算子目录',tasks:'社区任务'}[section]
      if (n) actions.push(jump(section,tr(label)+' · '+n,filters))
    }
  } else {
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
    pills(r.category,r.tags.slice(0,2))+'</div><div class="catalog-info">'+e(source)+'</div>'+badge(scope,project)+'<i class="chevron">'+icon('down')+'</i></summary>'+
    '<div class="catalog-body">'+evidence+links(...Array.from(resources,([url,label])=>link(url,label)))+
    '<section><h4>'+l('验证方向','What to test')+'</h4><p>'+e(tr(r.summary))+'</p><div class="aa-label">'+pills(r.tags)+'</div>'+
    links(...actions)+'</section></div></details>'
}

function reference(r) {
  const task = data.tasks.find(t=>t.source===r.url)
  return '<details class="aa-card"><summary><strong>'+e(tr(r.title))+'</strong><span>'+pills(r.year,r.category)+'</span></summary>'+
    '<p>'+e(tr(r.summary))+'</p>'+links(link(r.url,r.year?'论文原文':'工程文档'),link('https://github.com/'+r.repo,r.repo),
    task?jump('tasks',l('复现任务 #','Reproduction task #')+task.id,{task:task.id}):'')+'</details>'
}

function score(r) {
  const max = Math.max(...r.rows.map(result=>result.value))
  return '<article class="aa-card"><h3>'+e(tr(r.title))+'</h3><p>'+e(tr(r.summary))+'</p>'+
    r.rows.map((row,i)=>'<div class="measure"><strong>'+e((i+1)+'. '+row.name)+'</strong><b>'+e(row.value.toLocaleString('en-US')+' '+r.unit)+
      '</b><meter min="0" max="'+max+'" value="'+row.value+'"></meter><small>'+e(tr(row.detail))+'</small></div>').join('')+
    links(link(r.url,'MLPerf 原始数据'),contribute('分享实测'))+'</article>'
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
  $('#subtitle').textContent = subtitle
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
    page==='people'?'':page==='board'?select('title','全部模型',rows.map(r=>r.title)):
    select('category','全部分类',rows.map(r=>r.category))+select('tag','技术标签',rows.flatMap(r=>r.tags))+platformFilter
  if (leaders) {
    $('#summary').textContent = l('按社区仓库已合并的公开 PR 数量统计。','Ranked by merged pull requests in the community repository.')
    $('#content').textContent=l('正在加载…','Loading…')
    loadLeaders()
    return
  }
  const terms = (state.q||'').trim().split(/\s+/).map(normalize)
  const matching = rows.filter(r=>{
    if (news && state.source && state.source!==r.source) return false
    if (active && !models && !archived && !updates) {
      if (tasks && state.tab==='CUDA 适配') { if(!r.cuda)return false }
      else if (tabs[active] !== (tasks?r.field:r.category)) return false
    }
    if (state.item && state.item!==r.title) return false
    if (state.platform==='both' && !(r.hf && r.modelscope)) return false
    if (state.platform==='code' && (r.hf || r.modelscope)) return false
    if (['hf','modelscope'].includes(state.platform) && !r[state.platform]) return false
    if (['discipline','repo','category','year','title'].some(k=>state[k]&&String(r[k])!==state[k])) return false
    if (state.tag && !r.tags?.includes(state.tag)) return false
    const text = searchIndex.get(r)
    return terms.every(term=>text.includes(term))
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
  const noun = tasks?'task':page==='board'?'benchmark group':'record'
  const countLabel = l(tasks?' 项任务':page==='board'?' 组实测':' 条记录',' '+noun+(hits.length===1?'':'s'))
  $('#summary').innerHTML='<div>'+hits.length+countLabel+
    (Object.keys(state).some(k=>state[k]&&k!=='page'&&k!=='task'&&!(updates&&k==='tab'))?action('reset','清除筛选'):'')+'</div>'+links(help)
  const pagination = count>1?'<div class="pager">'+(number>1?action('page','上一页',number-1):'')+'<span>'+number+' / '+count+'</span>'+
    (number<count?action('page','下一页',number+1):'')+'</div>':''
  $('#content').innerHTML = hits.length?'<div class="aa-list'+(tasks?' aa-grid':'')+'">'+hits.slice(offset,offset+pageSize).map(renderRow).join('')+'</div>'+pagination:
    '<div class="empty">'+l('暂无匹配记录。','No matching records. ')+action('reset','清除筛选')+'</div>'
}

async function loadLeaders() {
  const area = document.createElement('div')
  $('#content').replaceChildren(area)
  const url = root+'/pulls?q=is%3Apr+is%3Amerged'
  try {
    const merged = await getJSON('https://api.github.com/search/issues?q=repo:xatlas-ai/xatlas-cuda+is:pr+is:merged&per_page=100')
    const totals = new Map()
    for (const pr of merged.items) totals.set(pr.user.login,(totals.get(pr.user.login)||0)+1)
    area.innerHTML = (totals.size ? [...totals].sort((a,b)=>b[1]-a[1]).map(([name,n],i)=>'<article class="aa-card"><strong>#'+(i+1)+'　'+e(name)+'</strong>　'+n+l(' 个 PR',' PR'+(n===1?'':'s'))+'</article>').join(''):
      l('<p>首个社区 PR 合并后将在这里上榜。</p>','<p>Contributors appear here after their first merged PR.</p>'))+links(link(url,'最近 100 个合并记录'))
  } catch {area.innerHTML = links(link(url,'前往 GitHub 查看已合并记录'))}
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
    const expanded = Array.from(document.querySelectorAll('#content details'),el=>el.open)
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
    document.querySelectorAll('#content details').forEach((el,i)=>{el.open=Boolean(expanded[i])})
  }
  window.addEventListener('hashchange',navigate)
  $('#q').oninput = () => {
    clearTimeout(timer)
    const q = $('#q').value
    timer = setTimeout(()=>update({q}),130)
  }
  $('#filters').onchange = ev=>update({[ev.target.dataset.filter]:ev.target.value})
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
    else if (page==='papers') {
      clearTimeout(timer)
      state={}
      update({tab})
    }
    else if (page==='tasks') update({tab,cuda:'',repo:'',discipline:''})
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
      case 'rules': openPanel('排名规则',l(
        '<p>数据来自 MLPerf Inference Closed Datacenter 的 Offline 场景。组内固定提交方、工作负载、精度档、节点数和 GPU 数，按系统总吞吐从高到低排列。系统配置存在差异，请查阅各组说明及原始记录。贡献榜统计最近 100 个已合并 PR。</p>',
        '<p>MLPerf Inference Closed Datacenter results use the Offline scenario. Each group matches submitter, workload, accuracy tier, node count and GPU count. Systems are ranked by total throughput. Check configuration differences in the notes and sources. Contributor rankings cover the last 100 merged pull requests.</p>'));break
    }
  })
  navigate()
}

async function start() {
  $('#content').textContent=l('加载中…','Loading…')
  try {
    const [tasks,catalog,content]=await Promise.all([
      getJSON('tasks.json?v=3'), getJSON('catalog.json?v=5'), getJSON('assets/en.json?v=5').catch(()=>({}))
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
