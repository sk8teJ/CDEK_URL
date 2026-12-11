import {createRenderer} from './renderer.js';
import {drawWorld,drawVan,drawParcel,drawPerson,drawBarrier} from './world.js';
import {alternatives,capacity,canTransfer,deadline,initialMass,meeting,parcelMass,routeB} from './model.js';

const el=id=>document.getElementById(id);
const clock=t=>'10:'+String(Math.floor(t)).padStart(2,'0');
const clamp=t=>Math.max(0,Math.min(t,1));
const blend=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const rad=Math.PI;
const duration=56;
const chapters=[
 {at:0,name:'Склад',title:'Три фургона выходят на смену',copy:'А, Б и В загружают заказы. Жёлтая посылка D‑104 отправляется с А.'},
 {at:9,name:'Задержка',title:'Курьер А опаздывает',copy:'Проезд перекрыт. Прогноз вручения сдвигается с 10:16 на 10:36. Покупатель ждёт до 10:27.'},
 {at:14,name:'Опрос водителей',title:'Кто может забрать посылку?',copy:'Диспетчер проверяет время вручения и свободное место во всех трёх фургонах.'},
 {at:21,name:'Решение',title:'Б успевает к 10:27',copy:'А и Б направляются к парковке. В продолжает развозить свой заказ.'},
 {at:28,name:'Передача',title:'Из кузова А в кузов Б',copy:'Фургоны останавливаются. Б сканирует D‑104 при передаче, и система меняет исполнителя.'},
 {at:35,name:'Доставка',title:'Б едет к покупателю',copy:'Сначала Б выполняет два своих заказа. Жёлтая коробка остаётся в его фургоне до последней остановки.'},
 {at:51,name:'Результат',title:'Посылка у покупателя',copy:'Заказ D‑104 вручён к обещанному сроку. Б также успел выполнить обе свои доставки.'}
];
const timeline=[[0,0],[6,0],[9,2],[14,3],[21,5],[28,10],[34,11],[35,11],[51,27],[56,27]];
const trajectories={
 A:[[0,-13,-.65,0],[1,-13,4,0],[2,-9,4,rad/2],[5,-9,4,rad/2],[7,-9,7.9,0],[9,.4,7.9,rad/2],[10,.4,4.2,rad],[11,.4,4.2,rad],[13,.4,7.9,0],[17,-14,7.9,-rad/2],[27,-14,12,rad]],
 B:[[0,-9,-.65,0],[2,-9,4,0],[4,-4,4,rad/2],[5,-4,7.9,0],[8,3.8,7.9,rad/2],[10,3.8,4.2,rad],[11,3.8,4.2,rad],[12,3.8,2,rad],[13,3.8,-1.7,rad],[14,8,-1.7,rad/2],[15,8,-1.7,rad/2],[18,14,-1.7,rad/2],[19,14,1.9,0],[20.6,14,7.8,0],[21,18,7.8,rad/2],[22,18,7.8,rad/2],[23.5,22,7.8,rad/2],[26,22,7.25,rad],[27,22,7.25,rad]],
 C:[[0,-5,-.65,0],[2,-5,4,0],[3,-5,7.9,0],[7,10,7.9,rad/2],[12,14,7.9,rad/2],[15,14,11,0],[17,17.2,11,rad/2],[21,17.2,11,rad/2],[23,14,11,-rad/2],[26,11,8,-rad/2],[27,10,8,-rad/2]]
};
// Camera keyframes use scene-space positions independently of viewport aspect ratio.
const cameras=[
 [0,-8,0,-1,.49,.59,13],[5,-8,.1,-1,.41,.42,10.5],[9,-7,.2,3,.43,.55,10],
 [14,-5,0,4,.34,.69,15],[21,-1,0,5,.31,.64,16],[28,1.4,.4,4.7,.35,.42,7.5],
 [34,2,.5,4.7,.43,.43,7.5],[35,3.8,.4,3.4,.43,.46,9],[39,7,.2,-1,.43,.53,10],
 [44,13,.4,2,.45,.61,12],[48,18,.5,6.5,.51,.51,10],[51,20,.65,6.1,.47,.42,7],[56,20,.65,6.1,.42,.49,7.8]
];
function bracket(points,value){
 const i=points.findIndex(p=>p[0]>value);
 if(i<=0){const end=i===0?points[0]:points.at(-1);return [end,end,0];}
 const a=points[i-1],b=points[i];
 return [a,b,(value-a[0])/(b[0]-a[0])];
}
function sample(points,value){
 const [a,b,t]=bracket(points,value);
 return a.slice(1).map((v,i)=>blend(v,b[i+1],t));
}
function driver(id,minute){
 const [a,b,t]=bracket(trajectories[id],minute);
 const [x,z]=[blend(a[1],b[1],t),blend(a[2],b[2],t)];
 const dx=b[1]-a[1],dz=b[2]-a[2];
 const heading=Math.abs(dx)+Math.abs(dz)>.01?Math.atan2(dx,dz):a[3];
 const delta=Math.atan2(Math.sin(heading-a[3]),Math.cos(heading-a[3]));
 return {x,z,angle:a[3]+delta*smooth(t*5)};
}
function inVan(v,y=.80,back=-.70){
 return [v.x+Math.sin(v.angle)*back,y,v.z+Math.cos(v.angle)*back];
}
function parcelPosition(s,vans){
 if(s<6)return [blend(-13.55,-13,smooth((s-1)/2.5)),.64,blend(-2.01,-.65,smooth((s-1)/2.5))];
 if(s<28)return inVan(vans.A);
 if(s<35){
  const u=smooth((s-29.1)/4.3);
  const a=inVan(vans.A,.83,-1.44),b=inVan(vans.B,.83,-1.44);
  return [blend(a[0],b[0],u),.83+.43*Math.sin(u*rad),blend(a[2],b[2],u)];
 }
 if(s<49.8)return inVan(vans.B);
 const u=smooth((s-49.8)/1.2);
 const from=inVan(vans.B,.68,-.65);
 return [blend(from[0],23.10,u),blend(.68,.37,u),blend(from[2],6.34,u)];
}
function view(s,width){
 const [a,b,t]=bracket(cameras,s);
 const f=smooth(t);
 const [x,y,z,azimuth,elevation,span]=a.slice(1).map((v,i)=>blend(v,b[i+1],f));
 const mobile=width<700;
 const lead=mobile?.22:span*.31;
 return {target:[x-Math.cos(azimuth)*lead,y+(mobile?2.7:0),z+Math.sin(azimuth)*lead],azimuth,elevation,span:span*(mobile?.80:1)};
}
const tags={
 warehouse:['Склад',''],A:['А','warning'],B:['Б',''],C:['В','blue'],parcel:['D-104','parcel'],parking:['Место передачи',''],customer:['Покупатель','']
};
const labels=Object.fromEntries(Object.entries(tags).map(([id,[text,kind]])=>{
 const p=document.createElement('span');p.className='pin '+kind;p.textContent=text;el('pins').append(p);return [id,p];
}));
let renderer;
try {renderer=createRenderer(el('canvas'));} catch(error){console.error(error);}
if(!renderer)el('graphicsError').hidden=false;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let elapsed=0,previous=null,token,paused=false,sceneIndex=-1;

function updateCopy(index) {
 const stage=chapters[index];
 el('chapter').textContent=stage.name;
 el('title').textContent=stage.title;
 el('description').textContent=stage.copy;
 el('choices').hidden=index!==2;
 if(index===2){
  const descriptions=[
   ['А','Опоздает. Готов встретиться на парковке.','bad'],
   ['Б','Успеет к '+clock(alternatives.B.finish)+'. Загрузка '+alternatives.B.mass+' из '+capacity.B+' кг.','good'],
   ['В','Загрузка была бы '+alternatives.C.mass+' кг при лимите '+capacity.C+' кг.','bad']
  ];
  el('choices').innerHTML=descriptions.map(([name,copy,kind])=>'<div class="choice '+kind+'"><b>'+name+'</b><span>'+copy+'</span></div>').join('');
 }
 el('comparison').hidden=index!==6;
 if(index===6)el('comparison').innerHTML='<div><span>Если везёт А</span><strong>'+clock(alternatives.A.finish)+'</strong><span>Опоздание на '+(alternatives.A.finish-deadline)+' мин</span></div><div><span>После передачи Б</span><strong>'+clock(alternatives.B.finish)+'</strong><span>Вручено вовремя</span></div>';
}
function place(id,p){
 const pin=labels[id];
 if(!p){pin.hidden=true;return;}
 const [x,y]=renderer.project(p);
 const w=el('canvas').clientWidth,h=el('canvas').clientHeight;
 const panel=el('chapter').closest('.panel');
 const panelRight=panel.offsetLeft+panel.offsetWidth, panelBottom=panel.offsetTop+panel.offsetHeight;
 pin.hidden=x<29||x>w-29||y<30||y>h-10||(x<panelRight+21&&y<panelBottom+19);
 pin.style.left=x+'px';pin.style.top=y+'px';
}
function render(){
 const index=chapters.findLastIndex(scene=>scene.at<=elapsed);
 if(index!==sceneIndex){sceneIndex=index;updateCopy(index);}
 const [time]=sample(timeline,elapsed);
 el('clock').textContent=clock(time+1e-6);
 el('progress').value=elapsed/duration;
 el('elapsed').textContent=Math.floor(elapsed)+' / '+duration+' с';
 if(!renderer)return;
 const s=reduceMotion.matches?chapters[index].at:elapsed;
 const [minute]=sample(timeline,s);
 const vans=Object.fromEntries(Object.keys(initialMass).map(id=>[id,driver(id,minute)]));
 if(!renderer.begin(view(s,el('canvas').clientWidth)))return;
 drawWorld(renderer.draw);
 if(s>=8.5&&s<=21.5)drawBarrier(renderer.draw);
 const transfer=smooth((s-28)/.9)*(1-smooth((s-33.8)/.8));
 const loading=(1-smooth((s-4)/.8));
 Object.entries(vans).forEach(([id,van])=>drawVan(renderer.draw,id,van,s<6?loading: id==='C'?0:transfer));
 const parcel=parcelPosition(s,vans);
 if(s<5||s>=28&&s<34.8||s>=49.8)drawParcel(renderer.draw,parcel);
 if(s>=29&&s<34)drawPerson(renderer.draw,parcel[0]-.42,parcel[2]+.13,'#6a8e73',s*6);
 if(s>=48)drawPerson(renderer.draw,23.36,6.37,'#a37447');
 if(s<4.8){
  drawParcel(renderer.draw,[-8.75,.39,blend(-1.92,-.75,smooth(s/2.5))],.46);
  drawParcel(renderer.draw,[-4.8,.39,blend(-1.94,-.77,smooth((s-.6)/2.5))],.46);
 }
 place('warehouse',s<9?[-9,3.73,-2.5]:null);
 for(const id of ['A','B','C'])place(id,s>=35&&id!=='B'?null:[vans[id].x,1.92,vans[id].z]);
 place('parcel',s<5||s>=29&&s<33.2||s>=51?[parcel[0],parcel[1]+.55,parcel[2]]:null);
 place('parking',s>=21&&s<29?[2.1,1,3.0]:null);
 place('customer',s>=48?[22,3.65,5]:null);
}
function advance(now){
 if(paused)return;
 if(previous!==null)elapsed=Math.min(duration,elapsed+Math.max(0,now-previous)/1000);
 previous=now;
 render();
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
