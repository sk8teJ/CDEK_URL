const el = (id) => document.getElementById(id);
const clockText = (t) => '10:' + String(Math.floor(t)).padStart(2, '0');
const palette = {A:'#235b45', B:'#3262b3', C:'#854caf'};
const pixel = (point) => [85 + point.x * 64, 370 - point.y * 69];
const waypoints = (plan) => [depot, ...plan.stops.map(stop => orders[stop.id]), depot];
const vehicle = {};
let time = 0, speed = 0, previous = null, guided = false, preview = false;
let commands = [], handoverAnimation = -Infinity, currentModel = createRun();
let currentState = currentModel.get();

function replay(t, actions) {
  const run = createRun();
  for (let minute = 0; minute <= Math.floor(t); minute++) {
    if (minute) run.tick();
    for (const action of actions) {
      if (action.minute === minute) run[action.method]();
    }
  }
  return run;
}

function routePath(points, courier) {
  return points.map((point, index) => {
    const [x,y] = pixel(point);
    const offset = (Object.keys(palette).indexOf(courier) - 1) * 7;
    return index ? 'H' + (x+offset) + 'V' + (y+offset) : 'M' + (x+offset) + ' ' + (y+offset);
  }).join(' ');
}

function position(courier, plan, t) {
  let from = depot, leave = profiles[courier].depart;
  if (courier === 'A' && t >= 2) leave += 20;
  const stops = [...plan.stops, {id:null, finish:plan.ends}];
  for (const stop of stops) {
    if (t <= leave) return from;
    const dest = stop.id ? orders[stop.id] : depot;
    const horizontal = Math.abs(dest.x - from.x);
    const vertical = Math.abs(dest.y - from.y);
    const elapsed = t - leave;
    if (elapsed < horizontal) return {x:from.x + Math.sign(dest.x-from.x)*elapsed,y:from.y};
    if (elapsed < horizontal + vertical) return {x:dest.x,y:from.y + Math.sign(dest.y-from.y)*(elapsed-horizontal)};
    if (t <= stop.finish) return dest;
    from = dest;
    leave = stop.finish;
  }
  return depot;
}

function moveMarkers(state, now) {
  for (const courier of Object.keys(palette)) {
    const [x,y] = pixel(position(courier,state.plans[courier],time));
    const offset = (Object.keys(palette).indexOf(courier)-1)*19;
    vehicle[courier].setAttribute('transform','translate('+(x+offset)+' '+(y+24)+')');
  }
  const [dx,dy] = pixel(depot);
  const targetPoint = state.delivered[target] !== undefined ? orders[target] :
    state.owner === 'B' ? position('B',state.plans.B,time) :
    time >= profiles.A.depart + (time>=2 ? 20 : 0) ? position('A',state.plans.A,time) : depot;
  const [px,py] = pixel(targetPoint);
  const blend = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 :
    Math.min(1,Math.max(0,(now-handoverAnimation)/620));
  const carried = state.owner === 'B';
  const baseX = carried ? dx : px;
  const baseY = carried ? dy-22 : py-22;
  const shift = carried ? 18 : targetPoint === depot ? 0 : -18;
  el('parcel').setAttribute('transform','translate('+(baseX+(px+shift-baseX)*blend)+' '+(baseY+(py-22-baseY)*blend)+')');
}

function render() {
  const s = currentState = currentModel.get();
  const late = s.stop.late > 0;
  const delivered = s.delivered[target] !== undefined;
  const b = s.candidates.find(x => x.courier === 'B' && x.plan);
  const title = delivered ? 'Посылка вручена' : {
    ASSIGNED_A:late?'Риск опоздания':'Посылка готова к выдаче',
    OFFERED:'Ожидаем согласие B',ACCEPTED:'B согласен. Нужен скан',COMMITTED:'Посылка передана B'
  }[s.phase];
  el('clock').textContent = clockText(time);
  el('seek').value = Math.floor(time);
  el('eta').textContent = clockText(s.stop.finish);
  el('badge').textContent = late ? '+'+s.stop.late+' мин' : 'В срок';
  el('badge').classList.toggle('late',late);
  el('phase').textContent = title;
  el('explain').textContent = delivered ? 'Курьер '+s.owner+' завершил вручение.' :
    s.phase === 'COMMITTED' ? 'Маршруты A и B обновлены. B выезжает в 10:07.' :
    late ? 'Выезд A отложен на 20 минут. Пока склад не подтвердил выдачу B, заказ закреплён за A.' :
    'Курьер A назначен. Посылка находится на складе.';
  el('preview').hidden = !(b && s.phase === 'ASSIGNED_A');
  el('propose').hidden = !(b && preview && s.phase === 'ASSIGNED_A');
  el('accept').hidden = s.phase !== 'OFFERED';
  el('scan').hidden = s.phase !== 'ACCEPTED';
  el('candidates').innerHTML = late && !delivered && s.candidates.length ?
    s.candidates.map(c=>'<div class="candidate"><b>'+c.courier+'</b>'+(c.reason || 'Вручение '+clockText(c.plan.stops.find(x=>x.id===target).finish)+' · '+c.extra+' мин к рейсу')+'</div>').join(''):'';
  el('routes').innerHTML = Object.entries(s.plans).map(([id,plan])=>
    '<path class="route '+(id==='A' && late?'risk':'')+'" stroke="'+palette[id]+'" d="'+routePath(waypoints(plan),id)+'"/>').join('')+
    (b && preview ? '<path class="route alternative" stroke="'+palette.B+'" d="'+routePath(waypoints(b.plan),'B')+'"/>' : '');
  el('markers').innerHTML = Object.entries(orders).map(([id,order])=>{
    const [x,y] = pixel(order);
    const done = s.delivered[id] !== undefined;
    const stroke = id===target ? late?'#c75d38':'#237352':'#84968a';
    return '<g transform="translate('+x+' '+y+')">'+(id===target?'<circle class="focus-ring" r="20" fill="none" stroke="'+stroke+'" stroke-width="3"/>':'')+
      '<circle r="'+(done?8:6)+'" fill="'+(done?'#237352':'white')+'" stroke="'+stroke+'" stroke-width="2"/>'+
      '<text class="map-label" x="11" y="-10">'+id+(done?' ✓':'')+'</text></g>';
  }).join('')+'<g transform="translate(85 370)"><rect x="-26" y="-21" width="52" height="34" rx="6" fill="#25483b"/><text class="map-label" x="34" y="-7">Склад</text></g>';
  el('progress').innerHTML = Object.entries(s.plans).map(([id,plan])=>
    '<div class="load"><b>'+id+'</b><meter min="0" max="'+profiles[id].limit+'" value="'+plan.kg+'"></meter><span>'+plan.kg+' / '+profiles[id].limit+' кг</span></div>').join('');
  el('journal').innerHTML = s.journal.slice().reverse().map(j=>'<li><time>'+clockText(j.time)+'</time> · '+j.msg+'</li>').join('');
}

function setTime(next) {
  const old = Math.floor(time);
  time = Math.max(0,Math.min(52,next));
  if (old !== Math.floor(time)) {
    currentModel = replay(time,commands);
    render();
  }
}

function pause() {
  speed=0;
  el('play').textContent='Продолжить вручную';
}
function reset() {
  pause();
  time=0;commands=[];guided=false;preview=false;handoverAnimation=-Infinity;
  currentModel=createRun();
  el('play').textContent='Запустить вручную';
  render();
}
function command(method) {
  if (!currentModel[method]()) return;
  commands = commands.filter(action => action.minute <= Math.floor(time));
  commands.push({minute:Math.floor(time),method});
  if (method === 'scan') {
    handoverAnimation=performance.now();
    preview=false;
  }
  render();
}

function frame(now) {
  const delta = previous===null ? 0 : Math.min(80,now-previous);
  previous=now;
  if (speed) {
    const was=Math.floor(time);
    setTime(time+delta*speed/1000);
    const minute=Math.floor(time);
    if (minute!==was) {
      if (!guided && minute===2) pause();
      if (guided && minute===2) {preview=true;render();}
      if (guided && minute===3) command('propose');
      if (guided && minute===4) command('accept');
      if (guided && minute===5) command('scan');
      if (guided && minute===27) pause();
      if (minute===52) pause();
    }
  }
  moveMarkers(currentState,now);
  requestAnimationFrame(frame);
}

for (const x of [0,3,4,5,7,9]) {
  const [left]=pixel({x,y:0});
  el('roads').innerHTML+='<path class="road" d="M'+left+' 55V404"/>';
}
for (const y of [0,1,2,4]) {
  const [,top]=pixel({x:0,y});
  el('roads').innerHTML+='<path class="road" d="M42 '+top+'H710"/>';
}
for(const [id,color] of Object.entries(palette)){
  el('vehicles').insertAdjacentHTML('beforeend','<g id="van-'+id+'" class="courier"><circle r="13" fill="'+color+'"/><text>'+id+'</text></g>');
  vehicle[id]=el('van-'+id);
}
el('guided').onclick=()=>{reset();guided=true;speed=1.6;el('play').textContent='Пауза';};
el('play').onclick=()=>{if(speed){pause();return;}guided=false;speed=1;el('play').textContent='Пауза';};
el('step').onclick=()=>{pause();guided=false;setTime(Math.floor(time)+1);};
el('reset').onclick=reset;
el('seek').oninput=()=>{pause();guided=false;handoverAnimation=-Infinity;setTime(Number(el('seek').value));};
el('preview').onclick=()=>{preview=!preview;render();};
for(const method of ['propose','accept','scan'])el(method).onclick=()=>command(method);
el('compare').onclick=()=>{
  const section=el('comparison');
  section.hidden=!section.hidden;
  if(section.hidden)return;
  const scenarios=[['С передачей B',[{minute:3,method:'propose'},{minute:4,method:'accept'},{minute:5,method:'scan'}]],['Без передачи',[]]];
  el('compare-grid').innerHTML=scenarios.map(([title,actions])=>{
    const s=replay(52,actions).get();
    return '<div class="result">'+title+'<strong>'+clockText(s.delivered[target])+'</strong>'+s.countOnTime+' / '+s.countDelivered+' заказов в срок</div>';
  }).join('');
  section.scrollIntoView({block:'nearest'});
};
reset();
requestAnimationFrame(frame);
