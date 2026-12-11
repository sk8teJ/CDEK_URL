import {door, homes, lanes, roadZ, detourZ} from './model.js';
const stone='#c6c9b9', white='#f4ecda', glass='#5e8b88', dark='#33433e';
const asphalt='#969f97', roadMark='#e9e9d3';
const make=(at,size,color,kind='box',angle=0,axis=0)=>({at,size,color,kind,angle,axis});
const staticObjects=[];
const item=(...args)=>staticObjects.push(make(...args));
function ribbon(center,from,to,width,color,y){
 const vertices=[];
 const point=(x,side)=>[x,y,center(x)+side*width/2,0,1,0];
 for(let x=from;x<to;x+=.45){
   const next=Math.min(to,x+.45);
   const a=point(x,-1),b=point(x,1),c=point(next,1),d=point(next,-1);
   vertices.push(...a,...b,...c,...a,...c,...d);
 }
 staticObjects.push({...make([0,0,0],[1,1,1],color),geometry:new Float32Array(vertices)});
}
function road(id){
 const center=x=>roadZ(id,x);
 ribbon(center,-19,38,5.25,'#d2d7c8',.027);
 ribbon(center,-19,38,3.8,asphalt,.058);
 ribbon(x=>center(x)+1.85,-19,38,.10,{A:'#a75d4e',B:'#438062',C:'#537ca0'}[id],.083);
 for(let x=-16;x<37;x+=2.5){
   const z=center(x);
   item([x,.087,z],[1.14,.017,.09],roadMark,'box',-Math.atan2(center(x+.52)-center(x-.52),1.04));
 }
}
function tree(x,z,height){
 item([x,.11,z],[1.2,.12,1.05],'#abb49b','cylinder');
 item([x,.55,z],[.19,1,.19],'#806148','cylinder');
 item([x,height*.65,z],[1.14,height*.85,1.14],'#506d58','cone',.1);
 item([x-.13,height*.79,z+.05],[.85,height*.75,.85],'#729178','cone',.5);
}
function windows(x,z,w,d,h) {
 for(const floor of [.9,1.6]) {
  if(floor>h-.22)continue;
  for(let dx=-w/2+.5;dx<w/2-.2;dx+=.9){
   item([x+dx,floor,z+d/2+.016],[.46,.38,.04],glass);
   item([x+dx,floor-.2,z+d/2+.032],[.55,.055,.12],white);
  }
 }
}
function house(x,z,w,d,h,wall,roof){
 item([x,.065,z],[w+1.25,.13,d+1.15],'#cfd7bb');
 item([x+.3,.075,z+.28],[w+.28,.08,d+.28],'#a9b29f');
 item([x,h/2+.15,z],[w,h,d],wall);
 item([x,h+.22,z],[w+.17,.20,d+.18],roof);
 item([x,h+.37,z],[w*.73,.16,d*.66],roof);
 windows(x,z,w,d,h);
 item([x-.12,.41,z+d/2+.045],[.47,.74,.07],dark);
 item([x-.12,.12,z+d/2+.25],[.64,.13,.47],stone);
 item([x+w*.25,h+.46,z-.23],[.36,.26,.38],'#606b64');
}
item([5,-.35,0],[90,.7,40],'#c4d2b7');
const accents={A:'#a75d4e',B:'#438062',C:'#537ca0'};
for(const id of Object.keys(lanes)){
 road(id);
 for(let x=-13;x<=35;x+=6){
   const z=roadZ(id,x);
   item([x,.082,z+2.6],[3.3,.04,.68],'#adc19b');
   if(x%2)tree(x,z+3.0,1.56);
 }
 for(const x of [-10,2,18,33]){
   const z=roadZ(id,x);
   item([x,.75,z+1.97],[.08,1.46,.08],'#657368','cylinder');
   item([x-.14,1.48,z+1.93],[.37,.085,.16],'#f4ebc9');
 }
}
ribbon(detourZ,-15,-3,3.2,asphalt,.067);
for(let x=-14.4;x<-3.6;x+=1.02){
 const dz=detourZ(x+.32)-detourZ(x-.32);
 item([x,.094,detourZ(x)],[.49,.018,.13],'#e8b66d','box',-Math.atan2(dz,.64));
}
item([-21,.073,0],[15,.13,26.5],'#b1b8ab');
item([-26,1.68,0],[8.7,3.18,26.0],'#e7e6d3');
item([-26,3.36,0],[9.1,.22,26.4],'#3e5b4b');
item([-26,3.56,0],[7.8,.22,25.1],'#617969');
for(const [id,z] of Object.entries(lanes)){
 item([-21.52,2.77,z],[.16,.60,5.2],accents[id]);
 item([-21.46,1.27,z],[.20,2.22,2.75],'#586962');
 for(let level=.33;level<2.35;level+=.21)item([-21.31,level,z],[.10,.09,2.52],'#8a968a');
 for(const edge of [z-1.6,z+1.6]){
  item([-20.93,.48,edge],[.14,.86,.14],'#d9b056','cylinder');
  item([-18.3,.151,edge],[4.4,.022,.08],'#f3edc8');
 }
 item([-25.5,3.81,z],[1.84,.22,1.15],'#8b9b84');
}
for(const [id,{x,lane}] of Object.entries(homes)){
 const z=roadZ(lane,x);
 const feature=id==='D-104';
 house(x,z-3.54,feature?2.95:2.55,2.08,feature?2.31:1.75,feature?'#f4e3ba':'#efe8d6',feature?'#6a805f':'#697c73');
 const [dx,,dz]=door(id);
 item([dx,.096,(dz+z-1.15)/2],[.59,.08,Math.abs(dz-z+1.15)+.15],'#eadabd');
 item([dx,.17,dz],[.69,.13,.43],'#dfd2b3');
}
item([-3,.08,-4.55],[7.6,.12,3.90],'#b8bfb0');
for(let i=0;i<5;i++)item([-6+i*1.35,.15,-4.6],[.072,.014,2.7],'#f0ecd1');
export const palette={A:['#ba4a3c','#e98570'],B:['#237854','#67a987'],C:['#3e729e','#77a3c7']};
export function drawWorld(draw){for(const obj of staticObjects)draw(obj);}
export function drawVan(draw,id,{x,z,angle},doors=0) {
  const local=(u,y,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,y,z-Math.sin(angle)*u+Math.cos(angle)*v];
  const part=(u,y,v,w,h,d,color,kind='box',axis=0)=>draw(make(local(u,y,v),[w,h,d],color,kind,angle,axis));
  const [base,highlight]=palette[id];
  part(.12,.078,.18,2.07,.018,3.67,'#848e85','cylinder');
  part(0,.39,0,1.34,.27,2.76,'#3f5048');
  part(0,.43,-.265,1.39,.12,1.96,'#45574a');
  part(0,.985,.69,1.39,1.17,.09,base);
  part(-.665,.985,-.265,.08,1.17,1.96,base);
  part(.665,.985,-.265,.08,1.17,1.96,base);
  part(0,1.60,-.27,1.44,.105,1.99,highlight);
  part(0,.55,-1.23,1.30,.10,.08,highlight);
  part(0,.86,1.02,1.36,.86,.75,base);
  part(0,1.32,.93,1.27,.20,.63,highlight);
  part(0,1.17,1.414,1.12,.32,.055,'#294f56');
  part(0,1.28,1.447,1.05,.05,.018,'#9cc7c0');
  part(0,.47,1.443,1.31,.13,.07,'#36443d');
  for(const side of [-1,1]){
    part(side*.48,.66,1.451,.27,.12,.04,'#fff0c1');
    part(side*.663,1.18,1.025,.064,.30,.43,'#416c71');
    part(side*.711,.88,-.22,.025,.048,1.70,highlight);
    part(side*.78,1.16,1.18,.17,.10,.14,'#323f39');
    for(const axle of [-.84,.93]){
      part(side*.683,.30,axle,.50,.23,.50,'#232a26','cylinder',1);
      part(side*.807,.30,axle,.23,.036,.23,'#a9b1a3','cylinder',1);
    }
    const a=angle+side*doors*1.35;
    const edge=local(side*.64,.995,-1.24);
    const center=[edge[0]-side*Math.cos(a)*.32,edge[1],edge[2]+side*Math.sin(a)*.32];
    draw(make(center,[.64,1.00,.075],base,'box',a));
  }
}
export function drawParcel(draw,p,size=.57){
 draw(make(p,[size,size*.9,size],'#edb444'));
 draw(make([p[0],p[1]+size*.458,p[2]],[size*.26,.025,size+.013],'#ffe5a0'));
 draw(make([p[0],p[1]+.025,p[2]+size*.502],[size*.39,size*.26,.016],'#f4eed1'));
}

export function drawPerson(draw,x,z,jacket,step=0){
 const stride=Math.sin(step)*.14;
 draw(make([x,.07,z],[.56,.02,.44],'#888e7e','cylinder'));
 draw(make([x,.66,z],[.34,.42,.23],jacket));
 draw(make([x,.963,z],[.20,.19,.19],'#d2a580','cylinder'));
 draw(make([x,1.065,z],[.24,.052,.23],'#384c40','cylinder'));
 for(const side of [-1,1]){
  draw(make([x+side*.079,.31,z+side*stride],[.12,.34,.14],'#3e4c44'));
  draw(make([x+side*.22,.64,z-side*stride],[.09,.29,.12],jacket));
 }
}
export function drawBarrier(draw){
 for(const z of [-9.65,-8.35]){
  draw(make([-12,.42,z],[.17,.76,.17],'#bc5b3e'));
  draw(make([-12,.11,z],[.43,.10,.31],'#5b635b'));
 }
 draw(make([-12,.72,-9],[.16,.22,1.6],'#c76a4d'));
 for(const z of [-9.62,-9.04,-8.54])draw(make([-12,.72,z],[.168,.23,.22],'#f4e3ba'));
}
