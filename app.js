const el = id => document.getElementById(id);
const clock = minute => '10:' + String(minute).padStart(2,'0');
const couriers = {A:['А','#ae513d'],B:['Б','#21805c'],C:['В','#3b6b99']};
const orderDeadline = orders[target].close;

function simulate(transfer) {
  const run = createRun();
  const snapshots = [run.get()];
  for (let t=1;t<=37;t++) {
    run.tick();
    if (transfer && t===3) run.propose();
    if (transfer && t===4) run.accept();
    if (transfer && t===5) run.scan();
    snapshots.push(run.get());
  }
  return snapshots;
}
const revised = simulate(true);
const baseline = simulate(false);
const delayed = revised[2];
const candidate = delayed.candidates.find(x=>x.courier==='B' && x.plan);
const eta = candidate.plan.stops.find(x=>x.id===target).finish;
const final = revised.at(-1), control = baseline.at(-1);
const shipmentMass = orders[target].kg;
const limitC = profiles.C.limit;
const weightC = delayed.plans.C.kg+shipmentMass;
const deadline = clock(orderDeadline);
const scenes = [
  {at:0,minute:0,chapter:'Начало смены',title:'Три курьера. Шесть посылок.',description:'Склад готовит маршруты А, Б и В. Жёлтая посылка D-104 пока на складе, её везёт А.',view:'depot'},
  {at:3900,minute:0,chapter:'Исходный план',title:'Посылка поедет с А.',description:'Покупатель ждёт её до '+deadline+'. По плану курьер А успевает к '+clock(revised[0].stop.finish)+'.',view:'routes'},
  {at:7400,minute:2,chapter:'Задержка',title:'А опоздает на '+delayed.stop.late+' минут.',description:'Выезд А сдвинулся на 20 минут. Новый прогноз — '+clock(delayed.stop.finish)+'. Посылку ещё можно передать со склада.',view:'routes'},
  {at:11600,minute:2,chapter:'Выбор курьера',title:'Б успеет. В не сможет взять груз.',description:'Диспетчер сравнивает два варианта. Б успевает к '+clock(eta)+', а у В с посылкой было бы '+weightC+' кг при лимите '+limitC+' кг.',view:'routes'},
  {at:16700,minute:3,chapter:'Передача на складе',title:'Б принимает посылку.',description:'Диспетчер предлагает передачу, Б соглашается. Затем склад сканирует выдачу, и коробка переезжает в фургон Б.',view:'depot'},
  {at:21600,minute:7,chapter:'Доставка',title:'Три маршрута снова в работе.',description:'После сканирования D-104 есть только в маршруте Б. По мере доставки заказы получают отметку вручения.',view:'routes'},
  {at:34900,minute:37,chapter:'Итог смены',title:'Посылка вручена вовремя.',description:'Курьер Б доставил D-104 ровно к '+deadline+'. Все шесть заказов этой смены вручены в срок.',view:'result'}
];
const duration=39000;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let elapsed=0, previous=null, frame, paused=false, rendered='';

function routeMarkup(state, heading, showActual) {
  return '<div class="route-heading">'+heading+'</div>'+Object.entries(state.plans).map(([id,plan])=>{
    const [label,color]=couriers[id];
    return '<div class="lane" style="--c:'+color+'"><span class="letter">'+label+'</span>'+plan.stops.map(stop=>{
      const done=showActual && state.delivered[stop.id]!==undefined;
      const isTarget=stop.id===target;
      return '<div class="stop'+(done?' done':'')+(isTarget?' target':'')+'">'+stop.id+
        (done?' <span class="tick" aria-label="Вручено">✓</span>':'')+'<time>'+clock(done?state.delivered[stop.id]:stop.finish)+'</time></div>';
    }).join('')+(showActual?'<div class="route-track"><i id="van-'+id+'" aria-hidden="true"></i></div>':'')+'</div>';
  }).join('');
}
function factsFor(index,state) {
  if(index===3)return [
    ['А · опоздание',clock(delayed.stop.finish)+' при сроке '+deadline,'bad'],
    ['Б · подходит',clock(eta)+' · '+candidate.plan.kg+' из '+profiles.B.limit+' кг','good'],
    ['В · превышен лимит',weightC+' кг при лимите '+limitC+' кг','bad']
  ];
  if(index===6)return [['Заказ D-104','У покупателя с '+clock(final.delivered[target]),'good'],['Срок клиента',deadline,''],['Все заказы','Вручено '+final.countDelivered+' из '+Object.keys(orders).length,'']];
  return Object.entries(state.plans).map(([id,plan])=>[
    'Курьер '+couriers[id][0],
    plan.stops.length+' '+(['заказов','заказ','заказа','заказа'][plan.stops.length])+' · '+plan.kg+' из '+profiles[id].limit+' кг',
    id===state.owner?'good':''
  ]);
}
function resultMarkup() {
  const result = (label,state)=>'<div><span>'+label+'</span><strong>'+clock(state.delivered[target])+'</strong><span>'+state.countOnTime+' из '+state.countDelivered+' заказов вовремя</span></div>';
  return '<div class="result"><h2>Когда покупатель получил D-104</h2>'+result('Если оставить у А',control)+result('После передачи Б',final)+'</div>';
}
function paint() {
  const index=scenes.findLastIndex(scene=>scene.at<=elapsed);
  const scene=scenes[index];
  const local=elapsed-scene.at;
  let minute=scene.minute;
  if(index===4)minute=Math.min(5,3+Math.floor(local/1350));
  if(index===5)minute=Math.min(37,7+Math.floor(local/410));
  const state=revised[minute];
  const key=index+':'+minute;
  if(rendered!==key) {
    const changed=!rendered.startsWith(index+':');
    rendered=key;
    el('chapter').textContent=scene.chapter;
    el('clock').textContent=clock(minute);
    el('title').textContent=scene.title;
    el('description').textContent=scene.description;
    el('depotView').hidden=scene.view!=='depot';
    el('routesView').hidden=scene.view==='depot';
    el('routesView').classList.toggle('result-view',scene.view==='result');
    if(scene.view!=='depot')el('routesView').innerHTML=scene.view==='result'?resultMarkup():
      routeMarkup(state,index===5?'Доставка по обновлённым маршрутам':index>=2?'Прогноз вручения заказов':'Три исходных маршрута',index===5);
    el('facts').innerHTML=factsFor(index,state).map(([title,value,kind])=>'<div class="fact '+kind+'"><b>'+title+'</b>'+value+'</div>').join('');
    if(changed&&!reduced.matches)el('screen').animate([{opacity:.55},{opacity:1}],{duration:320});
  }
  if(scene.view==='depot') {
    const path=el('transferPath');
    const amount=index===4?(reduced.matches?Number(minute>=5):Math.min(1,Math.max(0,(local-2700)/1500))):0;
    const point=path.getPointAtLength(path.getTotalLength()*amount);
    path.setAttribute('opacity',index===4&&minute>=5?'.6':'0');
    el('parcel').setAttribute('transform','translate('+point.x+' '+point.y+')');
  }
  if(index===5) {
    const exactMinute=Math.min(37,7+local/410);
    for(const [id,plan] of Object.entries(state.plans)) {
      const start=profiles[id].depart+(id==='A'?20:0);
      const points=[start,...plan.stops.map(stop=>stop.finish)];
      const segment=points.findIndex(point=>point>exactMinute);
      let ratio=0;
      if(segment<0)ratio=1;
      else if(segment>0)ratio=(segment-1+(exactMinute-points[segment-1])/(points[segment]-points[segment-1]))/(points.length-1);
      const marker=el('van-'+id);
      if(marker)marker.style.left=(ratio*100)+'%';
    }
  }
  el('progress').value=elapsed/duration;
  el('elapsed').textContent=Math.floor(elapsed/1000)+' / '+duration/1000+' с';
}
function advance(now) {
  if(paused)return;
  if(previous!==null)elapsed=Math.min(duration,elapsed+Math.max(0,now-previous));
  previous=now;
  paint();
  if(elapsed<duration)frame=requestAnimationFrame(advance);
  else el('pause').textContent='Повторить';
}
function restart() {
  cancelAnimationFrame(frame);
  elapsed=0;previous=null;paused=false;rendered='';
  el('pause').textContent='Пауза';
  paint();
  frame=requestAnimationFrame(advance);
}
el('restart').onclick=restart;
el('pause').onclick=()=>{
  if(elapsed>=duration){restart();return;}
  paused=!paused;
  el('pause').textContent=paused?'Продолжить':'Пауза';
  if(paused)cancelAnimationFrame(frame);
  else {previous=null;frame=requestAnimationFrame(advance);}
};
restart();
