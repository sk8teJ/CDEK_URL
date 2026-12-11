const orders = {
  'A-101': {x:5,y:0,open:8,close:43,service:2,kg:2},
  'D-104': {x:7,y:1,open:14,close:27,service:2,kg:3},
  'A-105': {x:9,y:0,open:15,close:50,service:2,kg:2},
  'B-201': {x:4,y:2,open:8,close:23,service:2,kg:2},
  'B-202': {x:9,y:2,open:16,close:36,service:2,kg:2},
  'C-301': {x:3,y:4,open:8,close:35,service:2,kg:4}
};
const profiles = {A:{depart:4,limit:10,end:60},B:{depart:7,limit:8,end:45},C:{depart:6,limit:5,end:45}};
const target = 'D-104';
const depot = {x:0,y:0};
const travel = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function evaluate(courier, ids, delay) {
  const profile = profiles[courier];
  let at=profile.depart+delay, last=depot, kg=0;
  const stops=ids.map(id=>{
    const o=orders[id];
    at=Math.max(at+travel(last,o),o.open);
    const eta=at;
    at+=o.service;
    kg+=o.kg;
    last=o;
    return {id,eta,finish:at,late:Math.max(0,at-o.close)};
  });
  const ends=at+travel(last,depot);
  return {stops,kg,ends,late:stops.reduce((sum,s)=>sum+s.late,0)};
}
function createRun() {
  let time=0, delay=0, phase='ASSIGNED_A', version=0, expires=null;
  const routes={A:['A-101',target,'A-105'],B:['B-201','B-202'],C:['C-301']};
  const delivered={}, history=[], journal=[], seen=new Set();
  function log(kind,msg) { journal.push({time,kind,msg}); }
  function candidates() {
    return ['B','C'].map(courier=>{
      const profile=profiles[courier], original=routes[courier];
      if (time>=profile.depart) return {courier,reason:'Курьер уже выехал'};
      const options=original.map((_,i)=>i).concat(original.length).map(index=>{
        const route=original.slice();route.splice(index,0,target);
        const plan=evaluate(courier,route,0);
        return {courier,route,plan,extra:plan.ends-evaluate(courier,original,0).ends};
      });
      if(options[0].plan.kg>profile.limit) return {courier,reason:'Превышение грузоподъёмности'};
      const valid=options.filter(x=>!x.plan.late&&x.plan.ends<=profile.end).sort((a,b)=>a.extra-b.extra);
      return valid[0]??{courier,reason:'Нарушение окна или конца смены'};
    });
  }
  function ingest(event) {
    if(seen.has(event.id)) return log('Дубликат',event.id);
    seen.add(event.id);
    if(event.version<=version) return log('Устарело','План оставлен без изменений');
    version=event.version;
    delay=event.delay;
    const stop=evaluate('A',routes.A,delay).stops.find(s=>s.id===target);
    log('Задержка','Выезд A отложен на '+delay+' мин');
    if(stop?.late) log('Риск',target+' ожидается на '+stop.late+' мин позже окна');
  }
  function propose() {
    if(phase!=='ASSIGNED_A'||!delay||time>=profiles.A.depart+delay) return false;
    const offer=candidates().find(x=>x.plan);
    if(!offer) return false;
    phase='OFFERED';expires=Math.min(time+3,profiles[offer.courier].depart);
    log('Предложение','Диспетчер запросил передачу '+target+' курьеру '+offer.courier);
    return true;
  }
  function accept() {
    if(phase!=='OFFERED'||time>=expires) return false;
    phase='ACCEPTED';log('Ответ','Курьер B принял предложение');return true;
  }
  function scan() {
    if(phase!=='ACCEPTED'||time>=expires) return false;
    const option=candidates().find(x=>x.courier==='B'&&x.plan);
    if(!option) return false;
    routes.A=routes.A.filter(id=>id!==target);routes.B=option.route;
    phase='COMMITTED';log('Сканирование','Склад подтвердил выдачу B, оба маршрута обновлены');
    return true;
  }
  function get() {
    const plans=Object.fromEntries(Object.keys(routes).map(c=>[c,evaluate(c,routes[c],c==='A'?delay:0)]));
    const owner=phase==='COMMITTED'?'B':'A';
    const stop=plans[owner].stops.find(s=>s.id===target);
    return {time,phase,owner,plans,stop,delivered:structuredClone(delivered),journal:structuredClone(journal),
      candidates:delay&&phase!=='COMMITTED'?candidates():[],
      countOnTime:Object.entries(delivered).filter(([id,t])=>t<=orders[id].close).length,
      countDelivered:Object.keys(delivered).length};
  }
  function tick() {
    if(time>=52)return get();
    time++;
    if(time===2)ingest({id:'INC-1',version:2,delay:20});
    if(time===3)ingest({id:'INC-1',version:2,delay:20});
    if(time===4)ingest({id:'INC-0',version:1,delay:0});
    if(expires!==null&&time>=expires&&['OFFERED','ACCEPTED'].includes(phase)){
      phase='ASSIGNED_A';expires=null;log('Истёк срок','Заказ остаётся у A');
    }
    const {plans}=get();
    for(const [courier,plan] of Object.entries(plans)) {
      for(const stop of plan.stops) {
        if(stop.finish===time&&delivered[stop.id]===undefined) {
          delivered[stop.id]=time;
          log('Вручение',stop.id+' доставлен курьером '+courier);
        }
      }
    }
    return get();
  }
  log('Старт','Созданы три маршрута, D-104 в зоне выдачи склада');
  return {get,tick,propose,accept,scan};
}
if(typeof module!=='undefined') module.exports={createRun,orders,profiles};
