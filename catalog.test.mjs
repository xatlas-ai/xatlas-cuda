import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { available, contributors, evaluate, matchesScene } from './assets/metrics.js'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const tasks = read('tasks.json')
const catalog = read('catalog.json')
const translations = read('assets/en.json')
const records = [...catalog.models,...catalog.operators]
const allTasks = [...tasks,...catalog.archive]

test('Stable task links, repository coverage and archive separation', () => {
  const repos = new Set(catalog.projects.map(p=>p.repo.toLowerCase()))
  assert.equal(repos.size, catalog.projects.length)
  for (const r of [...allTasks,...records,...catalog.papers,...catalog.people]) {
    assert.ok(repos.has(r.repo.toLowerCase()), r.repo)
  }
  assert.equal(new Set(allTasks.map(t=>t.id)).size, allTasks.length)
  for (const t of allTasks) {
    assert.ok(Number.isSafeInteger(t.id) && t.id>0)
    assert.equal(t.href, './#tasks?task='+t.id)
    assert.equal(t.status, tasks.includes(t) ? 'open' : 'archived')
    assert.equal(new URL(t.source).protocol, 'https:')
    if (t.issue) assert.equal(t.source, 'https://github.com/'+t.repo+'/issues/'+t.issue)
    if (t.cuda) assert.ok(t.review && t.reviewed, 'Missing review: '+t.id)
  }
})

test('Evidence for each path and a matching task for each documented gap', () => {
  const active = new Map(tasks.map(t=>[t.id,t]))
  for (const collection of [catalog.models,catalog.operators]) {
    assert.equal(new Set(collection.map(r=>r.title)).size, collection.length)
    for (const r of collection) {
      assert.ok(['supported','limited','missing','unknown'].includes(r.cuda), r.title)
      assert.ok(r.note && r.summary && r.checked, r.title)
      assert.equal(new URL(r.proof).protocol, 'https:')
      if (r.hf) assert.equal(new URL(r.hf).hostname,'huggingface.co')
      if (r.modelscope) assert.equal(new URL(r.modelscope).hostname,'modelscope.cn')
      for (const id of r.taskIds || []) assert.ok(active.has(id), r.title+': '+id)
      if (r.cuda==='missing') assert.ok(r.taskIds?.some(id=>active.get(id).cuda==='missing'),r.title)
    }
  }
})

test('Model filters use unique Hugging Face checkpoints and distinct ModelScope links', () => {
  const hf = new Set(), ms = new Set()
  for (const m of catalog.models) {
    assert.ok(m.category && m.subtask && m.tags.length,m.title)
    const id = new URL(m.hf).pathname.toLowerCase()
    assert.match(id,/^\/[^/]+\/[^/]+$/)
    assert.ok(!hf.has(id),m.hf)
    hf.add(id)
    if (!m.modelscope) continue
    const path = new URL(m.modelscope).pathname.toLowerCase()
    assert.match(path,/^\/models\/[^/]+\/[^/]+$/)
    assert.ok(!ms.has(path),m.modelscope)
    ms.add(path)
  }
})

test('Experience cards distinguish sources and link to unique evidence', () => {
  const urls = new Set()
  const models = new Set(catalog.models.map(m=>m.title))
  assert.equal(new Set(catalog.people.map(p=>p.title)).size, catalog.people.length)
  for (const p of catalog.people) {
    assert.ok(['method','reported'].includes(p.status), p.title)
    for (const key of ['title','author','category','summary','steps','verify']) {
      assert.ok(p[key]?.trim(), p.title+' · '+key)
    }
    assert.ok(Array.isArray(p.tags) && p.tags.length && p.tags.every(t=>t.trim()), p.title)
    assert.equal(new Set(p.tags).size, p.tags.length, p.title)
    if (p.date) assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/, p.title)
    if (p.modelTitle) assert.ok(models.has(p.modelTitle), p.modelTitle)
    const url = new URL(p.url)
    assert.equal(url.protocol, 'https:')
    url.pathname = url.pathname.replace(/\/$/, '')
    assert.ok(!urls.has(url.href), p.url)
    urls.add(url.href)
  }
})

test('Leaderboard group sources, model links and controlled comparisons', () => {
  const models = new Set(catalog.models.map(m=>m.title))
  assert.equal(new Set(catalog.board.map(m=>m.title)).size, catalog.board.length)
  for (const b of catalog.board) {
    if (b.modelTitle) assert.ok(models.has(b.modelTitle), b.modelTitle)
    assert.ok(b.groups.length, b.title)
    for (const g of b.groups) {
      assert.equal(new URL(g.url).protocol, 'https:')
      assert.ok(g.author && g.chip && g.cards>0 && g.precision && g.framework && g.version && g.workload, b.title)
      const keys = available(g)
      assert.ok(keys.length, b.title)
      const paired = keys.some(k=>evaluate(g,k).comparable)
      assert.equal(paired, g.correctness==='verified', b.title)
      for (const r of g.rows) {
        assert.ok(r.name && keys.some(k=>Number.isFinite(r[k])), b.title)
        if (r.tokensPerCardSec!=null) assert.ok(Math.abs(r.tokensPerCardSec-r.outputTokensPerSec/g.cards)<0.001, b.title)
      }
    }
  }
})

test('Ranking directions, ties, missing values and baseline eligibility', () => {
  const baseline = {isBaseline:true,ttftMs:100,outputTokensPerSec:100,totalSpeed:100}
  const run = {ttftMs:80,outputTokensPerSec:80,totalSpeed:80}
  const group = {chip:'H200',cards:1,precision:'BF16',framework:'F',version:'1',workload:'W',
    correctness:'verified',quality:'check',variable:'V',url:'https://example.org',rows:[baseline,run,run,{}]}
  const latency = evaluate(group,'ttftMs').rows
  assert.deepEqual(latency.map(r=>r.rank), [1,1,3,undefined])
  assert.equal(latency[0].change,20)
  const throughput = evaluate(group,'outputTokensPerSec').rows
  assert.deepEqual(throughput.map(r=>r.rank),[1,2,2,undefined])
  assert.equal(throughput[1].change,-20)
  assert.equal(evaluate(group,'totalSpeed').comparable,false)
  for (const patch of [{quality:null},{correctness:null},{variable:''},{rows:[baseline]},
    {rows:[run,run]},{rows:[baseline,baseline]},{rows:[{...baseline,ttftMs:0},run]}]) {
    assert.equal(evaluate({...group,...patch},'ttftMs').comparable,false)
  }
  assert.ok(matchesScene(group,'interactive'))
  assert.equal(matchesScene({inputTokens:32767},'long'),false)
  assert.ok(matchesScene({averageInputTokens:32768},'long'))
  assert.equal(matchesScene({concurrency:7},'busy'),false)
  assert.ok(matchesScene({concurrencyLimit:8},'busy'))
})

test('Accepted task points are awarded once even across different periods', () => {
  const first = {login:'Atlas',taskId:1,url:'https://example.org',date:'2025-12-01',difficulty:2,impact:2,validation:1}
  const records = [{...first,date:'2026-02-01'},first,
    {...first,login:'atlas',taskId:2,date:'2026-01-01',difficulty:0,impact:0},
    {...first,taskId:3,date:'2026-02-01',difficulty:0},
    {...first,taskId:4,date:'2026-02-04'}, {...first,taskId:5,url:''}]
  for (const [period,total] of [['',750],['year',250],['month',200]]) {
    assert.deepEqual(contributors(records,period,'2026-02-02').map(u=>u.ap),[total])
  }
  assert.equal(new Set(catalog.awards.map(r=>r.taskId)).size,catalog.awards.length)
})

test('All Chinese catalog and task fields have English translations', () => {
  const chinese = /\p{Script=Han}/u
  JSON.stringify([tasks,catalog], (_,value)=>{
    if (typeof value==='string' && chinese.test(value)) {
      assert.ok(translations[value] && !chinese.test(translations[value]), value)
    }
    return value
  })
})
