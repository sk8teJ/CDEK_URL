import {createRenderer} from './renderer.js';
import {drawWorld,drawVan,drawParcel,drawPerson,drawBarrier} from './world.js';
import {alternatives,capacity,canTransfer,deadline,initial,initialMass,lanes,meeting,parcelMass,routes,homes,target,door,address,streetPoint,delay} from './model.js';

const el=id=>document.getElementById(id);
const clock=t=>'10:'+String(Math.floor(t+1e-6)).padStart(2,'0');
const clamp=t=>Math.max(0,Math.min(t,1));
const blend=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((v,i)=>blend(v,b[i],t));
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const names={A:'А',B:'Б',C:'В'};
const duration=86;
const playbackRate=1.16;
const playbackSeconds=Math.round(duration/playbackRate);
const chapters=[
 {at:0,name:'Погрузка',title:'Три фургона получают заказы',copy:'А забирает три коробки, Б — две, В — одну. Жёлтая D‑104 загружается в фургон А.'},
 {at:8,name:'Выезд',title:'Каждый едет по своему маршруту',copy:'А едет на север, Б — на восток, В — на юг. Покупатель ждёт D‑104 до 10:27.'},
 {at:15,name:'Задержка',title:'А опаздывает на 9 минут',copy:'Прямая дорога А закрыта. Объезд добавит 20 минут: вместо 10:16 посылка приедет в 10:36.'},
 {at:21,name:'Опрос водителей',title:'Кто успеет доставить коробку?',copy:'А опоздает из-за объезда. У В перегруз: 4 кг уже в кузове, ещё 3 кг весит D‑104. Б проходит обе проверки.'},
 {at:29,name:'Точка встречи',title:'А и Б подъезжают к парковке',copy:'А едет в объезд к парковке. Б подъезжает со своей дороги. В продолжает рейс со своим грузом.'},
 {at:39,name:'Передача',title:'D‑104 переходит от А к Б',copy:'У парковки оба фургона стоят. Курьер переносит коробку между кузовами. После приёма посылка закрепляется за Б.'},
 {at:48,name:'Вручение',title:'У каждого адреса своя коробка',copy:'Фургон останавливается, курьер несёт коробку к двери. Зелёная отметка означает, что заказ вручён.'},
 {at:62,name:'Заказ D‑104',title:'Б привозит жёлтую коробку',copy:'Б выполнил два своих заказа и свернул в северный квартал А. Адрес D‑104 остался прежним.'},
 {at:78,name:'Итог смены',title:'Посылка вручена в 10:27',copy:'Все остальные коробки тоже доставлены. Покупатель получил D‑104 к обещанному сроку.'}
];
const timeline=[[0,0],[8,0],[15,2],[21,3],[29,5],[39,10],[46,11],[48,11],[62,25],[67,27],[78,35],[86,35]];
const cameras=[
 [0,-19.5,0,0,.32,.67,12.0],[7,-14,0,0,.22,.71,16],
 [10,-11,0,1,.14,.76,22],[15,-10,0,-1,.12,.87,25],
 [28,-5,0,-1,.11,.84,27],[35,-4,0,-1,.12,.80,27],
 [39,-3.6,.1,-6,.36,.59,8.0],[47,-3.3,.1,-6,.3,.60,8.2],
 [48,3,0,2,.17,.87,37],[60,13,0,0,.18,.91,39],
 [64,23,.1,-27,.22,.71,12],[67,19.5,.2,-29,.32,.76,8.2],
 [74,15,0,-3,.14,.86,34],[86,15,0,-3,.14,.86,34]
];
const parkingX=-3;
const startX=-17.4;
const labelMeta={warehouse:'Склад',parking:'Парковка',risk:'10:36 · +9 мин'};
function bracket(points,value){
 const i=points.findIndex(p=>p[0]>value);
 if(i<=0){const end=i===0?points[0]:points.at(-1);return [end,end,0];}
 const a=points[i-1],b=points[i];
 return [a,b,(value-a[0])/(b[0]-a[0])];
}
function sample(points,value,ease=false){
 const [a,b,t]=bracket(points,value);
 return mix(a.slice(1),b.slice(1),ease?smooth(t):t);
}
const departure={
 A:[[0,startX],[2,-15],[5,-15],[7,-9],[10,parkingX],[11,parkingX]],
 B:[[0,startX],[2,-13],[5,-8],[10,parkingX],[11,parkingX]],
 C:[[0,startX],[2,-12],[5,-6],[10,4]]
};
function itinerary(id){
 const points=departure[id].map(p=>p.slice());
 for(const stop of routes[id]){
   points.push([stop.arrival,stop.x+.75],[stop.finish,stop.x+.75]);
 }
 if(id==='B')points.push([28,31],[29,32]);
 return points;
}
const trips=Object.fromEntries(Object.keys(lanes).map(id=>[id,itinerary(id)]));
const loads=Object.fromEntries(Object.entries(initial).flatMap(([courier,ids])=>
 ids.map((id,i)=>[id,{courier,i,from:1+i*1.65,to:2.48+i*1.65}])));
function vanOf(id,minute){
 const progress=sample(trips[id],minute)[0];
 const [x,z]=streetPoint(id,progress);
 const before=streetPoint(id,progress-.28),after=streetPoint(id,progress+.28);
 const angle=Math.atan2(after[0]-before[0],after[1]-before[1]);
 return {x,z,angle};
}
function loadBox(id,s,vans){
 const load=loads[id],van=vans[load.courier];
 const z=van.z+(load.i-(initial[load.courier].length-1)/2)*.69;
 const from=[-20.55,.47,z];
 const to=[van.x-.96,.73,van.z];
 return mix(from,to,smooth((s-load.from)/(load.to-load.from)));
}
function transferBox(s,vans){
 const f=smooth((s-40.2)/5.8);
 return [vans.A.x-1.70,.69+.13*Math.sin(f*Math.PI),blend(vans.A.z,vans.B.z,f)];
}
function dropBox(stop,van,minute){
 const destination=door(stop.id);
 const f=smooth((minute-stop.arrival)/(stop.finish-stop.arrival));
 const rear=[van.x-Math.sin(van.angle)*1.52,.65,van.z-Math.cos(van.angle)*1.52];
 const curb=[destination[0],.64,address(stop.id).road-1.10];
 return f<.55?mix(rear,curb,f/.55):mix(curb,destination,(f-.55)/.45);
}
function view(s,width){
 const [x,y,z,azimuth,elevation,span]=sample(cameras,s,true);
 const mobile=width<620;
 return {target:[x,y,z],azimuth,elevation,span:span*(mobile?.94:1)};
}
const labels={};
function label(id,text,kind,p,list){
 if(!labels[id]){
  const node=document.createElement('span');
  node.className='pin';
  el('pins').append(node);
  labels[id]=node;
 }
 list.push({id,text,kind,p});
}
function layoutLabels(list){
 const space=el('canvas'),boxes=[];
 Object.values(labels).forEach(node=>{node.hidden=true;});
 for(const {id,text,kind,p} of list){
  const node=labels[id];
  const [x,y]=renderer.project(p);
  const half=Math.max(15,4.2*text.length+8);
  const box=[x-half,y-27,x+half,y];
  if(box[0]<7||box[1]<7||box[2]>space.clientWidth-7||box[3]>space.clientHeight-7)continue;
  if(boxes.some(a=>a[0]<box[2]+3&&a[2]>box[0]-3&&a[1]<box[3]+3&&a[3]>box[1]-3))continue;
  boxes.push(box);node.hidden=false;
  node.className='pin '+kind;node.textContent=text;
  node.style.left=x+'px';node.style.top=y+'px';
 }
}
let renderer;
try {renderer=createRenderer(el('canvas'));} catch(error){console.error(error);}
if(!renderer)el('graphicsError').hidden=false;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let elapsed=0,previous=null,token,paused=false,sceneIndex=-1,previousFacts='';

function updateCopy(index) {
 const stage=chapters[index];
 el('chapter').textContent=stage.name;
 el('title').textContent=stage.title;
 el('description').textContent=stage.copy;
 el('comparison').hidden=index!==8;
 if(index===8)el('comparison').innerHTML='<div><span>Если везёт А</span><strong>'+clock(alternatives.A.finish)+'</strong><span>Опоздание на '+(alternatives.A.finish-deadline)+' мин</span></div><div><span>После передачи Б</span><strong>'+clock(alternatives.B.finish)+'</strong><span>Доставлено вовремя</span></div>';
}
function facts(index,time){
 const count=id=>initial[id].filter(order=>elapsed>=loads[order].to).length;
 const handoff=time>=meeting.at+meeting.service;
 const delivered=Object.fromEntries(Object.entries(routes).map(([id,stops])=>[id,stops.filter(stop=>time>=stop.finish).length]));
 if(index===3){
   const current=initialMass.C, total=alternatives.C.mass, limit=capacity.C;
   const percentage=mass=>100*mass/total;
   return '<div class="choice bad"><b>А</b><span>16 мин по плану + '+delay.extra+' мин объезда → <strong>10:36</strong></span></div>'+
     '<div class="choice good"><b>Б</b><span><strong>10:27</strong> · '+alternatives.B.mass+' кг при лимите '+capacity.B+' кг</span></div>'+
     '<div class="choice bad"><b>В</b><div><strong>'+total+' кг при лимите '+limit+' кг</strong>'+
     '<div class="weight" role="img" aria-label="4 кг в кузове, ещё 3 кг посылка, перегруз 2 кг">'+
     '<i style="width:'+percentage(current)+'%"></i><i style="width:'+percentage(parcelMass)+'%"></i><em style="left:'+percentage(limit)+'%"></em></div>'+
     '<small>'+current+' кг в кузове + '+parcelMass+' кг D‑104 · лишние '+(total-limit)+' кг</small></div></div>';
 }
 const configuration=Object.keys(lanes).map(id=>{
   if(index===0)return ['Загружено '+count(id)+' / '+initial[id].length,''];
   if(index===1)return [id==='A'?'В пути · прогноз 10:16':'В пути по своему маршруту',''];
   if(index<=4)return id==='A'?['10:36 · на 9 мин позже','bad']:id==='B'?
     [index>=3?'Успевает к 10:27':'Едет по плану','good']:[index>=3?'7 кг при лимите 5 кг':'Едет по плану',index>=3?'bad':''];
   if(index===5)return id==='A'?[handoff?'Передал D-104':'Держит D-104','']:id==='B'?[handoff?'Принял D-104':'Ждёт на парковке','good']:['Продолжает доставку',''];
   return ['Вручено '+delivered[id]+' / '+routes[id].length,delivered[id]===routes[id].length?'good':''];
 });
 return configuration.map(([text,kind],i)=>'<div class="choice '+kind+'"><b>'+Object.values(names)[i]+'</b><span>'+text+'</span></div>').join('');
}
function drawScene(s,time) {
 const vans=Object.fromEntries(Object.keys(lanes).map(id=>[id,vanOf(id,time)]));
 const list=[];
 drawWorld(renderer.draw);
 if(s>=14&&s<39)drawBarrier(renderer.draw);
 for(const [id,van] of Object.entries(vans)){
   const transfer=id!=='C'&&s>=39&&s<47;
   const unloading=routes[id].some(stop=>time>=stop.arrival&&time<stop.finish);
   const doors=s<8?1-smooth((s-6.7)/1.2):transfer?smooth((s-39)/.7)*(1-smooth((s-46)/.7)):unloading?1:0;
   drawVan(renderer.draw,id,van,doors);
 }
 if(s<8){
   for(const id of Object.keys(loads)){
     const load=loads[id];
     if(s>=load.to)continue;
     const p=loadBox(id,s,vans);
     drawParcel(renderer.draw,p,id===target?.57:.44);
     if(id===target)label('parcel','D‑104','parcel',[p[0],p[1]+.65,p[2]],list);
   }
   for(const [id,z] of Object.entries(lanes)){
     const load=initial[id].find(key=>s>=loads[key].from&&s<loads[key].to);
     if(load){const p=loadBox(load,s,vans);drawPerson(renderer.draw,p[0],z+.58,'#6a8e73',s*10);}
   }
 } else if(s>=39&&s<46.7){
   const p=transferBox(s,vans);
   drawParcel(renderer.draw,p);
   if(s>=40.2&&s<46)drawPerson(renderer.draw,p[0]-.34,p[2],'#528063',s*9);
   label('parcel','D‑104','parcel',[p[0]-.20,p[1]+.67,p[2]],list);
 }
 for(const [id,stops] of Object.entries(routes)){
   const van=vans[id];
   for(const stop of stops){
     if(time<stop.arrival)continue;
     const done=time>=stop.finish;
     const p=done?door(stop.id):dropBox(stop,van,time);
     drawParcel(renderer.draw,p,stop.id===target?.57:.43);
     if(!done)drawPerson(renderer.draw,p[0]-.31,p[2]+.25,'#528063',s*13);
     if(stop.id===target||!done)label('drop-'+stop.id,done?'D‑104 вручена · 10:27':stop.id,done?'delivered':stop.id===target?'parcel':'cargo',[p[0],p[1]+.63,p[2]],list);
   }
 }
 for(const [id,van] of Object.entries(vans)){
   const cargo=id==='A'&&s>=8&&s<39||id==='B'&&s>=46.7&&time<26;
   label('van-'+id,cargo?names[id]+' · D‑104':names[id],id==='A'?'warning':id==='C'?'blue':'',[van.x,2.1,van.z],list);
 }
 if(s<8)label('warehouse',labelMeta.warehouse,'home',[-24.5,4.2,0],list);
 if(s>=15&&s<39)label('risk','Проезд закрыт','warning',[-12,1.42,-9],list);
 if(s>=15&&s<39)label('detour','Объезд · +'+delay.extra+' мин','cargo',[-10,1.04,-17],list);
 if(s>=29&&s<39)label('parking',labelMeta.parking,'home',[parkingX,1.1,-6],list);
 if(s>=9){
   for(const [id,home] of Object.entries(homes)){
     const done=Object.values(routes).some(stops=>stops.some(stop=>stop.id===id&&time>=stop.finish));
     const point=address(id);
     label('house-'+id,id===target?(s<39?'D‑104 · адрес А':'Дом D‑104'):id+(done?' ✓':''),done?'delivered':'home',[point.x,id===target?3.05:2.53,point.z],list);
   }
 }
 layoutLabels(list);
}
function render(){
 const index=chapters.findLastIndex(scene=>scene.at<=elapsed);
 if(index!==sceneIndex){sceneIndex=index;updateCopy(index);}
 const [time]=sample(timeline,elapsed);
 el('clock').textContent=clock(time);
 const markup=facts(index,time);
 if(markup!==previousFacts){el('choices').innerHTML=markup;previousFacts=markup;}
 el('progress').value=elapsed/duration;
 el('elapsed').textContent=Math.round(elapsed/playbackRate)+' / '+playbackSeconds+' с';
 if(!renderer)return;
 const s=reduceMotion.matches?Math.floor(elapsed*2)/2:elapsed;
 const [minute]=sample(timeline,s);
 if(renderer.begin(view(s,el('canvas').clientWidth)))drawScene(s,minute);
}
function advance(now){
 if(paused)return;
 if(previous!==null)elapsed=Math.min(duration,elapsed+Math.max(0,now-previous)*playbackRate/1000);
 previous=now;render();
 if(elapsed<duration)token=requestAnimationFrame(advance);
 else el('pause').textContent='Повторить';
}
function restart(){
 cancelAnimationFrame(token);elapsed=0;previous=null;paused=false;sceneIndex=-1;
 el('pause').textContent='Пауза';render();token=requestAnimationFrame(advance);
}
el('restart').onclick=restart;
el('pause').onclick=()=>{
 if(elapsed>=duration){restart();return;}
 paused=!paused;
 el('pause').textContent=paused?'Продолжить':'Пауза';
 if(paused)cancelAnimationFrame(token);
 else{previous=null;token=requestAnimationFrame(advance);}
};
window.addEventListener('resize',render);
if(!canTransfer||parcelMass>capacity.B)throw Error('Маршрут Б не проходит проверку');
restart();
