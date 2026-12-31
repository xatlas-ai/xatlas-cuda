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
  models: ['模型与算子','查看模型权重、算子实现与 CUDA 验证方法。','推荐模型','搜索模型、任务或技术关键词…'],
  operators: ['模型与算子','从输入形状、精度和硬件条件出发，查找算子实现。','推荐算子','搜索算子、仓库或技术关键词…'],
  projects: ['开源仓库','查找 NVIDIA GPU 训练、推理、算子与开发工具。','推荐仓库','搜索仓库、框架或工具…'],
  people: ['社区经验','从工程现场的问题出发，查阅技术文档并设计对照实验。','分享经验','搜索故障现象、场景或工具…'],
  papers: ['学术进展','按年份和研究方向查找论文、代码与复现任务。','推荐论文','搜索论文、关键词或仓库…'],
  board: ['排行榜','按模型、测试场景和卡数分组，对比公开实测。','分享实测','搜索模型、卡型或提交方…']
}
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link = (url,title) => /^https:\/\//.test(url) ? '<a class="accent" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(tr(title))+' ↗</a>' : ''
const pills = (...labels) => [...new Set(labels.flat().filter(Boolean))].map(label => '<span class="pill">'+e(tr(label))+'</span>').join('')
const links = (...items) => '<div class="aa-links">'+items.join('')+'</div>'
const action = (name,title,value='') => '<button class="accent" data-action="'+name+'" data-value="'+e(value)+'">'+e(tr(title))+'</button>'
const route = (page,params={}) => '#'+page+(Object.keys(params).length?'?'+new URLSearchParams(params):'')
const jump = (page,title,params) => '<a class="accent" href="'+e(route(page,params))+'">'+e(tr(title))+' →</a>'
const unique = values => [...new Set(values.filter(Boolean))]
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s._-]+/g,'')
const drawer = $('#drawer')
const pageSize = 12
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

function recordTask(t) {
  const num = t.issue ? l('上游 #','Upstream #')+t.issue+' · '+t.updated.slice(0,10) : t.repo || t.discipline
  return '<article class="aa-card job"><div class="aa-label"><span class="status" data-state="待认领">' + l('待复现','To reproduce') + '</span>'+
    pills(t.field,t.issue?t.repo:t.discipline)+'</div><h3>'+e(tr(t.title))+'</h3><p>'+e(tr(t.problem))+'</p>'+
    '<div class="jobfoot"><small>'+e('CUDA #'+t.id+' · '+num)+'</small><button data-action="detail" data-value="'+t.id+'">'+
    icon('pulse')+l('任务详情','Details')+icon('right')+'</button></div></article>'
}

function openTask(id) {
  const t = data.tasks.find(row => row.id === Number(id))
  if (!t) return openPanel(l('未收录此任务','Task not found'),l('<p>请核对任务编号，或按仓库与问题关键词搜索。</p>','<p>Check the ID or search by repository or keyword.</p>'))
  dialogTask = t.id
  const repo = data.projects.find(r=>r.repo===t.repo)
  const op = t.tags?.find(tag=>data.operators.some(r=>normalize(r.title)===normalize(tag)))
  openPanel(t.title,'<div class="aa-label">'+pills('CUDA #'+t.id,t.field,t.discipline,t.tags)+'</div>'+
    '<h3>'+l('复现目标','Reproduction goal')+'</h3><p>'+e(tr(t.problem))+'</p><h3>'+l('原始来源','Original source')+'</h3>'+
    links(link(t.source,t.paper),repo?jump('projects','仓库资料',{q:t.repo}):'',op?jump('operators','相关算子',{q:op}):'')+
    (t.issue?'<p id="upstream">'+l('上游记录更新于 ','Upstream updated ')+e(t.updated.slice(0,10))+l('。最新状态以原帖为准。','. Check the source for the latest status.')+'</p>':'')+
    l('<h3>提交证据</h3><p>注明 GPU 型号和卡数、驱动、CUDA、框架版本以及复现命令。提供输入形状、精度和参考值；性能实验请包含预热与同步方式、逐轮计时及失败条件。</p>',
      '<h3>Submit evidence</h3><p>Include the GPU model and count, driver, CUDA and framework versions, commands, input shapes, precision and reference values. For benchmarks, describe warm-up and synchronization, individual timings and failure conditions.</p>')+
    links(contribute('提交复现',t),link(root+'/issues?q='+encodeURIComponent('is:issue "CUDA #'+t.id+'"'),'查看讨论'),action('share','复制链接')))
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
  const related = data.tasks.filter(t=>t.repo===r.repo)
  const title = {models:'模型权重',operators:'实现与 API',projects:'GitHub 仓库'}[page]
  const source = page==='projects'?link(r.url+'/issues','上游 Issues'):link('https://github.com/'+r.repo,'代码仓库')
  return '<details class="aa-card catalog-row"><summary><i class="type-mark">'+icon(page)+'</i><div class="catalog-name"><strong>'+e(tr(r.title))+'</strong>'+
    pills(r.category,r.tags.slice(0,2))+'</div><div class="catalog-info">'+e(r.repo)+'</div><i class="chevron">'+icon('down')+'</i></summary>'+
    '<div class="catalog-body"><section><h4>'+l('验证方向','What to test')+'</h4><p>'+e(tr(r.summary))+'</p><div class="aa-label">'+pills(r.tags)+'</div>'+
    links(link(r.url,title),source,related.length?jump('tasks',l('仓库任务 · ','Repository tasks · ')+related.length,{repo:r.repo}):'')+'</section></div></details>'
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

function select(key,label,values) {
  const list = unique(values)
  if (!list.length) return ''
  return '<label class="select"><select data-filter="'+key+'" aria-label="'+e(tr(label))+'"><option value="">'+e(tr(label))+'</option>'+
    list.map(value=>'<option value="'+e(value)+'" '+(String(value)===state[key]?'selected':'')+'>'+e(tr(value))+'</option>').join('')+'</select>'+icon('down')+'</label>'
}

function render() {
  const rows = data[page]
  const models = page==='models'||page==='operators'
  const tasks = page==='tasks'
  const [title,subtitle,publish,placeholder] = pages[page].map(tr)
  document.body.dataset.page = page
  document.body.classList.toggle('onBoard',page==='board')
  document.title = title+' · CUDA Atlas'
  $('h1').textContent = title
  $('#subtitle').textContent = subtitle
  $('#publish span').textContent = publish
  $('#q').placeholder = placeholder
  if ($('#q').value !== (state.q||'')) $('#q').value = state.q||''
  for (const el of document.querySelectorAll('nav a')) el.toggleAttribute('aria-current',el.hash==='#'+(models?'models':page))
  const tabs = tasks ? ['全部任务','项目 Issue','工程实践','论文复现','基础实验'] :
    models ? ['模型目录','算子目录'] : page==='board'?['模型推理基线','贡献榜'] :
    page==='papers'?['全部论文',...unique(rows.map(r=>r.category))] : page==='people'?['全部经验',...unique(rows.map(r=>r.category))]:[]
  const active = models?Number(page==='operators'):Math.max(0,tabs.indexOf(state.tab))
  $('#tabs').innerHTML = tabs.map((t,i)=>'<button data-tab="'+e(i?t:'')+'" aria-pressed="'+(active===i)+'">'+e(tr(t))+'</button>').join('')
  const leaders = page==='board'&&active===1
  $('.tools').hidden = leaders
  $('#filters').innerHTML = tasks ? select('discipline','全部方向',rows.map(t=>t.discipline))+select('repo','全部仓库',rows.map(t=>t.repo)) :
    page==='papers'?select('year','全部年份',rows.map(r=>r.year)) :
    page==='people'?'':page==='board'?select('title','全部模型',rows.map(r=>r.title)):
    select('category','全部分类',rows.map(r=>r.category))+select('tag','技术标签',rows.flatMap(r=>r.tags))
  if (leaders) {
    $('#summary').textContent = l('按社区仓库已合并的公开 PR 数量统计。','Ranked by merged pull requests in the community repository.')
    $('#content').textContent=l('正在加载…','Loading…')
    loadLeaders()
    return
  }
  const terms = (state.q||'').trim().split(/\s+/).map(normalize)
  const hits = rows.filter(r=>{
    if (active && !models && tabs[active] !== (tasks?r.field:r.category)) return false
    if (['discipline','repo','category','year','title'].some(k=>state[k]&&String(r[k])!==state[k])) return false
    if (state.tag && !r.tags?.includes(state.tag)) return false
    const text = searchIndex.get(r)
    return terms.every(term=>text.includes(term))
  })
  const count = Math.ceil(hits.length/pageSize)
  const number = Math.max(1, Math.min(count,parseInt(state.page,10)||1))
  const offset = (number-1)*pageSize
  const renderRow = tasks?recordTask:page==='board'?score:['papers','people'].includes(page)?reference:catalogRow
  const help = tasks?link(root+'/issues','社区讨论'):page==='board'?action('rules','排名规则'):''
  const noun = tasks?'task':page==='board'?'benchmark group':'record'
  const countLabel = l(tasks?' 项任务':page==='board'?' 组实测':' 条记录',' '+noun+(hits.length===1?'':'s'))
  $('#summary').innerHTML='<div>'+hits.length+countLabel+
    (Object.keys(state).some(k=>state[k]&&k!=='page'&&k!=='task')?action('reset','清除筛选'):'')+'</div>'+links(help)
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
  $('#stats').innerHTML=[['projects','开源仓库'],['models','收录模型'],['operators','算子实现'],['tasks','社区任务']].map(([key,label])=>
    '<a href="#'+key+'"><strong>'+data[key].length+'</strong>'+tr(label)+'</a>').join('')
}
function bind() {
  // Index both languages so a query stays valid across language changes.
  for (const rows of Object.values(data)) for (const row of rows) {
    const translated = JSON.stringify(row,(_,v)=>typeof v==='string'?toEnglish(v):v)
    searchIndex.set(row,normalize(JSON.stringify(row)+' '+translated+' #'+row.id+' #'+row.issue))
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
  $('#tabs').onclick = ev=>{
    const button=ev.target.closest('[data-tab]')
    if (!button) return
    const tab=button.dataset.tab
    if (page==='models'||page==='operators') location.hash=tab?'operators':'models'
    else update({tab})
  }
  $('#top').onclick=()=>window.scrollTo(0,0)
  $('#publish').onclick=()=>openPanel(pages[page][2],
    l('<p>先查阅现有讨论，避免重复。点击下方链接在 GitHub 填写草稿，提交后可在社区仓库跟进。</p>',
      '<p>Check existing discussions first. Open a draft on GitHub, review it and follow up in the community repository after submitting.</p>')+
    links(link(root+'/issues','已有讨论'),contribute(pages[page][2])))
  $('.quickStart').onclick=()=>openPanel('AI 快速使用',
    '<ol class="quickSteps"><li>'+l('配置 CUDA Atlas MCP。','Configure CUDA Atlas MCP.')+links(link(home,'选择客户端'),link(home+'guide.html','接口指南'))+'</li>'+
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
      case 'close': drawer.close(); break
      case 'reset': state={}; update({}); break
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
      getJSON('tasks.json'), getJSON('catalog.json'), getJSON('assets/en.json').catch(()=>({}))
    ])
    translations=content
    data={tasks,...catalog}
    bind()
  } catch {
    $('#content').innerHTML='<div class="empty">'+l('暂时无法加载目录，请刷新页面重试。　','Could not load the directory. Refresh to retry. ')+link(root,'查阅仓库')+'</div>'
  }
}
document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=icon(el.dataset.i)})
start()
