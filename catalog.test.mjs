import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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

test('All Chinese catalog and task fields have English translations', () => {
  const chinese = /\p{Script=Han}/u
  JSON.stringify([tasks,catalog], (_,value)=>{
    if (typeof value==='string' && chinese.test(value)) {
      assert.ok(translations[value] && !chinese.test(translations[value]), value)
    }
    return value
  })
})
