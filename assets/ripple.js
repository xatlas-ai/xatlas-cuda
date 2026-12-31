// A small, non-interactive pool. Only transform and opacity change during a wave.
(()=>{
 const allowed=matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
 const pool=[];
 let last=-Infinity,x=0,y=0,index=0;
 function ripple(e){
  if(!allowed.matches||e.pointerType!=='mouse'||document.hidden)return;
  const click=e.type==='pointerdown',now=performance.now();
  if(click?e.button!==0:e.buttons||now-last<200||Math.hypot(e.clientX-x,e.clientY-y)<32)return;
  last=now;x=e.clientX;y=e.clientY;
  const i=index++%5;
  if(!pool[i]){
   const node=document.createElement('span');
   node.className='atlasRipple';
   node.setAttribute('aria-hidden','true');
   document.body.append(node);
   pool[i]=node;
  }
  const wave=pool[i];
  wave.style.left=x+'px';wave.style.top=y+'px';
  wave.classList.toggle('onSky',document.querySelector('#welcome')?.hidden===false);
  wave.classList.toggle('onClick',click);
  wave.getAnimations().forEach(a=>a.cancel());
  const size=click?1.15:.86;
  wave.animate([
   {transform:'scale(.16)',opacity:0},
   {transform:'scale(.34)',opacity:click ? .42 : .27,offset:.18},
   {transform:'scale('+size+')',opacity:0}
  ],{duration:click?880:680,easing:'cubic-bezier(.22,.55,.35,1)'});
 }
 if(Element.prototype.animate&&Element.prototype.getAnimations){
  window.addEventListener('pointermove',ripple,{passive:true});
  window.addEventListener('pointerdown',ripple,{passive:true});
 }
})();
