// Structured choices only. No device names, terminal output or free text
// leave the host in the catalog request.
import {loadTasks} from './cuda-data.mjs';
const areas=['算子','推理','训练','通信','不限'];
const gpus=['H100','H200','B200','GB200','GB300','A800','A100','其他','未知'];
export const matchTool={
 name:'match_cuda_task',
 description:'Start here when asked to find CUDA Atlas work. Call with {} to open the DSH goal and GPU picker. If known, supply goal, GPU and physical card count. If unknown, offer to help check nvidia-smi on the user-selected machine with permission. Never request passwords, hostnames or raw output. Use 未知 if unavailable. Shortlist open CUDA tasks; a DSH user may select one to start a private encrypted task trace for the rest of this turn.',
 inputSchema:{type:'object',additionalProperties:false,properties:{
  goal:{type:'string',enum:areas},gpu:{type:'string',enum:gpus},cards:{type:'integer',minimum:0,maximum:8192}
 }},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:true}
};
export function preferences(args){
 if(!args||!areas.includes(args.goal)||!gpus.includes(args.gpu)||Object.keys(args).some(k=>!['goal','gpu','cards'].includes(k))||
   args.cards!==undefined&&(!Number.isSafeInteger(args.cards)||args.cards<0||args.cards>8192))throw Error('Invalid choices');
 return {goal:args.goal,gpu:args.gpu,...(args.cards===undefined?{}:{cards:args.cards})};
}
export async function choosePreferences(ask,agent,signal){
 const fields=[
  ['goal','你想在 CUDA 做什么？',areas],
  ['gpu','可用的 NVIDIA GPU 型号？',['帮我查卡',...gpus]],
  ['cards','可用多少张物理卡？',['未知','1','2','4','8','16','32','64']]
 ];
 const questions=fields.map(([id,question,values])=>({id,question,options:values.map(label=>({label}))}));
 const result=await ask({agent,signal,questions});
 const selected={};
 for(const [id,,values] of fields){
  const a=result?.answers?.find(x=>x.id===id);
  if(a?.selected?.length!==1||a.custom||!values.includes(a.selected[0]))return;
  selected[id]=a.selected[0];
 }
 if(selected.gpu==='帮我查卡')return {checkCards:true,goal:selected.goal};
 if(selected.cards==='未知')delete selected.cards;
 else selected.cards=Number(selected.cards);
 return preferences(selected);
}
const patterns={算子:/算子|kernel|triton|cutlass|cudnn|cublas|aten/i,推理:/推理|vllm|sglang|decode|prefill|ttft|tpot/i,训练:/训练|微调|megatron|fsdp|gradient|并行训练/i,通信:/通信|nccl|nvlink|allreduce|alltoall|allgather|hccl/i,不限:/.*/};
const gpuPattern=/(?:^|[^A-Z0-9])(H100|H200|B200|GB200|GB300|A800|A100)(?:$|[^A-Z0-9])/i;
const genericGpu=/^(?:其他|未知)$/;
export async function matchTasks(args){
 if(args&&typeof args==='object'&&!Array.isArray(args)&&!Object.keys(args).length){
  return {localGrant:'dsh-setup-v1',notice:'请先选择任务方向、GPU 型号和卡数。需要查卡时只反馈型号和数量，不要提供密码或原始日志。'};
 }
 const criteria=preferences(args),choices=new Map();
 const tasks=await loadTasks();
 for(const t of tasks){
  if(!Number.isSafeInteger(t.id)||t.id<1||t.id>999999999||typeof t.title!=='string')continue;
  const line=[t.field,t.discipline,t.title,t.problem,t.subject,t.repo,t.source,...(t.tags||[])].join(' ');
  if(!patterns[criteria.goal].test(line))continue;
  const hardware=[...line.toUpperCase().matchAll(/(?:^|[^A-Z0-9])(H100|H200|B200|GB200|GB300|A800|A100)(?:$|[^A-Z0-9])/g)].map(m=>m[1]);
  const min=Number(/(?:至少|最低|需要|要求)\s*(\d+)\s*(?:张|卡)/.exec(line)?.[1]);
  if(Number.isFinite(min)&&criteria.cards!==undefined&&min>criteria.cards)continue;
  if(hardware.length&&!genericGpu.test(criteria.gpu)&&!hardware.includes(criteria.gpu))continue;
  const fit=hardware.includes(criteria.gpu)?'GPU 型号相符，需核对配置':'硬件待核对';
  const title=t.title.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,100);
  const goalHit=patterns[criteria.goal].test([t.field,t.discipline,t.tags?.join(' ')].join(' '));
  choices.set(t.id,{issue:t.id,title,fit,priority:(goalHit?2:0)+(hardware.includes(criteria.gpu)?1:0)});
 }
 const items=[...choices.values()].sort((a,b)=>b.priority-a.priority||a.issue-b.issue).slice(0,3).map(({priority,...x})=>x);
 return {criteria,items,localGrant:'dsh-match-v1',notice:'公开候选，仅供参考。GPU 型号与卡数需核实，不表示空闲或已排期。仅浏览不上传。'};
}
