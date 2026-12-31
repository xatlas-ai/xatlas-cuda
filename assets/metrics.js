// A metric is comparable only within one source's explicitly controlled group.
export const metrics = {
  outputTokensPerSec: ['输出吞吐','Output throughput','tok/s',true],
  ttftMs: ['TTFT','TTFT','ms',false],
  tpotMs: ['TPOT','TPOT','ms/token',false],
  e2eMs: ['端到端','End-to-end','ms',false],
  tokensPerCardSec: ['单卡吞吐','Per GPU','tok/s/GPU',true],
  requestsPerSec: ['请求吞吐','Request rate','req/s',true],
  goodputRps: ['有效请求吞吐','Goodput','req/s',true],
  peakGiB: ['峰值显存','Peak memory','GiB',false],
  // Reference-only units. They must never be treated as service output tokens/s.
  samplesPerSec: ['样本吞吐','Sample rate','samples/s'],
  queriesPerSec: ['查询吞吐','Query rate','queries/s'],
  streamSec: ['单流延迟','Single-stream latency','s'],
  perRequestSpeed: ['单请求速率','Per request','tok/s'],
  totalSpeed: ['输入与输出合计','Input + output','tok/s'],
  sourceSpeed: ['原文推理速率','Reported speed','tok/s'],
  memoryMB: ['显存','Memory','MB'],
  memoryGB: ['显存','Memory','GB']
}

export function available(group) {
  return Object.keys(metrics).filter(k=>group.rows.some(r=>Number.isFinite(r[k])))
}

export function evaluate(group, metric) {
  const higher = metrics[metric]?.[3]
  const bases = group.rows.filter(r=>r.isBaseline)
  const baseline = bases[0]?.[metric]
  const measured = group.rows.filter(r=>Number.isFinite(r[metric]))
  const comparable = higher !== undefined && bases.length===1 && Number.isFinite(baseline) && baseline>0 && measured.length>1 &&
    group.correctness==='verified' && Boolean(group.quality && group.variable && group.url &&
      group.chip && group.cards && group.precision && group.version && group.framework && group.workload) &&
    (metric!=='goodputRps'||Boolean(group.slo))
  if (!comparable) return {comparable:false,rows:group.rows}
  const values = measured.map(r=>r[metric]).sort((a,b)=>higher?b-a:a-b)
  const rows = group.rows.map(r=>{
    const rank=values.indexOf(r[metric])+1
    if (!rank) return r
    return {...r,rank,change:(r[metric]-baseline)/baseline*100*(higher?1:-1)}
  }).sort((a,b)=>(a.rank||Infinity)-(b.rank||Infinity))
  return {comparable,rows}
}

export function matchesScene(g, scene) {
  if (scene==='interactive') return g.rows.some(r=>Number.isFinite(r.ttftMs))
  if (scene==='busy') return Math.max(g.concurrency||0,g.concurrencyLimit||0)>=8
  if (scene==='long') return Math.max(g.inputTokens||0,g.averageInputTokens||0)>=32768
  return true
}

export function contributors(awards,period='',today=new Date().toISOString().slice(0,10)) {
  const prefix=today.slice(0,period==='month'?7:period==='year'?4:0)
  const counted=new Set(),users=new Map()
  for(const a of [...awards].sort((a,b)=>a.date.localeCompare(b.date))) {
    if(!a.taskId||!a.login||a.date>today||!a.url||counted.has(a.taskId))continue
    if(![0,1,2].includes(a.difficulty)||![0,1,2].includes(a.impact)||![0,1].includes(a.validation))continue
    const key=a.login.toLowerCase()
    const ap=[20,50,100,200,500,500][a.difficulty+a.impact+a.validation]
    counted.add(a.taskId)
    if(!a.date.startsWith(prefix))continue
    if(!users.has(key))users.set(key,{login:a.login,ap:0,awards:[]})
    const user=users.get(key)
    user.ap+=ap
    user.awards.push({...a,ap})
  }
  return [...users.values()].sort((a,b)=>b.ap-a.ap||a.login.localeCompare(b.login))
}
