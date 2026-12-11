const el = (id) => document.getElementById(id);
const clock = (minute) => '10:' + String(Math.floor(minute)).padStart(2, '0');
const blue = '#135bd2';
const red = '#b04d39';
const mapPoint = (p) => [113 + p.x * 64, 353 - p.y * 78];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let run, alternative, mode, start, frame;
let activePath, visitDistances, pathLength;

function pathFor(stops) {
  return [depot, ...stops.map(s => orders[s.id])].map((p, index) => {
    const [x,y] = p === orders[target] ? [600,188] : mapPoint(p);
    return index === 0 ? 'M'+x+' '+y : 'H'+x+' V'+y;
  }).join(' ');
}

function paintRoute(stops, color, dashed) {
  const d = pathFor(stops);
  el('roads').innerHTML = '<path class="road" d="'+d+'"/>';
  el('route').innerHTML = '<path class="route-halo" d="'+d+'"/><path id="activePath" class="route-line" d="'+d+'" stroke="'+color+'"'+(dashed?' stroke-dasharray="11 10"':'')+'/>';
  activePath = el('activePath');
  pathLength = activePath.getTotalLength();
  visitDistances = stops.map((_,i) => {
    const probe = document.createElementNS('http://www.w3.org/2000/svg','path');
    probe.setAttribute('d',pathFor(stops.slice(0,i+1)));
    return probe.getTotalLength();
  });
  el('stops').innerHTML = color === blue ? stops.filter(s=>s.id!==target).map((s,i)=>{
    const [x,y]=mapPoint(orders[s.id]);
    return '<g transform="translate('+x+' '+y+')"><circle r="10" fill="white" stroke="'+blue+'" stroke-width="4"/><text class="stop-label" x="'+(i===0?0:22)+'" y="'+(i===0?-20:29)+'" text-anchor="'+(i===0?'middle':'end')+'">'+(i+1)+'-я доставка Б</text></g>';
  }).join(''):'';
}

function stage(index, headline, description, status, late) {
  for (const [i,item] of Array.from(el('stages').children).entries()) {
    item.classList.toggle('current',i===index);
    if(i===index)item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
  }
  el('headline').textContent=headline;
  el('description').textContent=description;
  el('status').textContent=status;
  el('status').classList.toggle('late',late);
}

function tickTo(minute) {
  while(run.get().time < minute)run.tick();
  return run.get();
}

function reset() {
  cancelAnimationFrame(frame);
  run=createRun();
  const state=tickTo(2);
  alternative=state.candidates.find(x=>x.courier==='B' && x.plan);
  mode='before';
  el('clock').textContent=clock(2);
  el('mapCaption').textContent='Курьер А задержался';
  el('etaA').textContent=clock(state.stop.finish);
  el('etaB').textContent=clock(alternative.plan.stops.find(s=>s.id===target).finish);
  const aStops=state.plans.A.stops;
  paintRoute(aStops.slice(0,aStops.findIndex(s=>s.id===target)+1),red,true);
  stage(0,'А опоздает. Б успеет.','Посылка ещё на складе. Передай её курьеру Б, чтобы покупатель получил её вовремя.','Задержка +9 минут',true);
  el('parcel').setAttribute('transform','translate(147 326)');
  el('courier').style.display='none';
  el('customerPin').setAttribute('fill','#264936');
  el('transfer').hidden=false;
  el('reset').hidden=true;
}

function finish(t) {
  tickTo(t);
  mode='done';
  el('mapCaption').textContent='Курьер Б доставил посылку';
  el('customerPin').setAttribute('fill','#135bd2');
  el('courier').style.display='none';
  el('parcel').setAttribute('transform','translate(626 205)');
  stage(2,'Посылка вручена вовремя.','Покупатель получил её в '+clock(t)+'. Б успел выполнить и две свои доставки.','Готово · '+clock(t),false);
  el('reset').hidden=false;
}

function animate(now) {
  if (mode!=='driving')return;
  if (start===null)start=now;
  const elapsed=now-start;
  const t=5+elapsed/440;
  const stops=alternative.plan.stops;
  const end=stops.find(s=>s.id===target).finish;
  el('clock').textContent=clock(Math.min(end,t));
  if(t>=end){finish(end);return;}
  let distance=0;
  let previousTime=profiles.B.depart;
  let previousDistance=0;
  for (const [i,stop] of stops.entries()) {
    const next=visitDistances[i];
    const travelTime=travel(i===0?depot:orders[stops[i-1].id],orders[stop.id]);
    const arrival=previousTime+travelTime;
    distance=previousDistance+(next-previousDistance)*Math.min(1,Math.max(0,(t-previousTime)/Math.max(1,travelTime)));
    if(t<=Math.max(arrival,stop.finish))break;
    previousTime=stop.finish;previousDistance=next;
  }
  const point=activePath.getPointAtLength(Math.min(distance,pathLength));
  const pickup=Math.min(1,elapsed/620);
  el('courier').setAttribute('transform','translate('+point.x+' '+point.y+')');
  el('parcel').setAttribute('transform','translate('+(point.x+23+11*(1-pickup))+' '+(point.y-17-10*(1-pickup))+')');
  frame=requestAnimationFrame(animate);
}

el('transfer').onclick=()=>{
  if(mode!=='before')return;
  tickTo(3);if (!run.propose())return;
  tickTo(4);if (!run.accept())return;
  tickTo(5);if (!run.scan())return;
  mode='driving';start=null;
  el('transfer').hidden=true;
  el('reset').hidden=false;
  el('courier').style.display='';
  el('mapCaption').textContent='Посылка едет с курьером Б';
  paintRoute(run.get().plans.B.stops,blue,false);
  stage(1,'Б забрал посылку.','Он сначала заедет к двум своим покупателям, затем доставит D‑104.','Новый курьер — Б',false);
  if(reducedMotion.matches){const t=run.get().stop.finish;el('clock').textContent=clock(t);finish(t);return;}
  frame=requestAnimationFrame(animate);
};
el('reset').onclick=reset;
reset();
