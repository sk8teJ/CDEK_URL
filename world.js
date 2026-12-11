const stone='#c6c9b9', white='#f4ecda', glass='#5e8b88', dark='#33433e';
const asphalt='#969f97', roadMark='#e9e9d3';
const make=(at,size,color,kind='box',angle=0,axis=0)=>({at,size,color,kind,angle,axis});
const staticObjects=[];
const item=(...args)=>staticObjects.push(make(...args));
function road(x,z,w,d){
 item([x,.015,z],[w,.07,d],asphalt);
 const horizontal=w>d;
 const length=horizontal?w:d;
 for(let pos=-length/2+1;pos<length/2-1;pos+=2.5) {
  item([x+(horizontal?pos:0),.058,z+(horizontal?0:pos)],[horizontal?1.15:.1,.012,horizontal?.1:1.15],roadMark);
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
item([0,-.38,1],[72,.7,56],'#bfc9ae');
item([-10,.02,-2],[20,.10,13],'#b1b8ab');
item([-8,.03,4],[25,.11,11],'#b3b9ad');
item([3,.08,4.7],[8,.11,6.3],'#b3b9ad');
for(let x=0;x<=6;x+=1.2)item([x,.14,6.1],[.055,.015,2],'#e8e7d5');
road(-4,8,35,3.8);road(14,8,4,27);road(13,-2,20,3.5);
road(2,1.9,3.7,12);road(-15,9,3.1,13);road(21,8,10,3.5);
item([-9,1.62,-6],[13,3.02,6.4],'#e0e0cb');
item([-9,3.25,-6],[13.35,.30,6.76],'#4c635b');
item([-9,3.45,-6],[12.35,.13,5.75],'#677b6c');
item([-9,2.69,-2.7],[13.2,.58,.20],'#1f5141');
item([-9,.22,-2.49],[13,.32,.88],'#c3c4b5');
for(const [i,x] of [-13,-9,-5].entries()){
 item([x,1.27,-2.72],[2.25,2.04,.22],'#49584f');
 for(let s=.52;s<2.2;s+=.26)item([x,s,-2.57],[1.97,.11,.08],'#79867a');
 for(const edge of [x-1.10,x+1.10]) {
  item([edge,1.16,-2.53],[.16,1.85,.16],'#657167');
  item([edge,.46,-2.02],[.13,.77,.13],'#d19e50','cylinder');
 }
 item([x,.067,-.38],[2.52,.012,.07],'#e4e6d3');
 item([x-1.25,.066,-.85],[.07,.012,1],'#e4e6d3');
 item([x+1.25,.066,-.85],[.07,.012,1],'#e4e6d3');
 item([x,3.61,-6.8],[1.28,.29,.8],'#849280');
 item([x+.22,3.8,-6.8],[.45,.12,.43],'#52695f');
 item([x-1.55,.33,-2.03],[.45,.45,.42],['#bc9054','#d4ad6a','#967148'][i]);
}
for(let i=0;i<8;i++){
 item([-3.7+i*.22,.072,6.14],[.10,.015,1.6],roadMark);
 item([11.6+i*.20,.072,5.6],[.10,.015,1.3],roadMark);
}
house(8,-5,4.1,3.4,2.45,'#dcd3b9','#5c7365');
house(18,-5,4.3,3.2,2.67,'#d5d9c6','#4c635c');
house(22,4,4.7,3.45,3.25,'#ddd7c3','#546f65');
house(19,12,4.0,3.2,2.32,'#eee0c2','#63766c');
house(-1,-10,4.7,3.6,2.26,'#d3d5c1','#536d60');
for(const [x,z,h] of [[-17,-3,2.2],[-16,4,2.0],[-13,-11,2.3],[-10,-11,2.1],[-6,-11,2.3],[-2,11,2],[4,10,2.4],[7,10,2.5],[10,10,2],[6,-4,2.1],[9,-8,2.3],[15,-7,2.1],[21,-4,2.4],[24,1,2.1],[24,6,2.4],[17,11,1.9],[22,12,2],[25,10,2.4],[6,1,1.7],[9,1,1.8]])tree(x,z,h);
for(const [x,z] of [[-17,6],[-4,6],[1,6],[10,6],[16,5],[16,-4],[20,6],[7,1]]) {
 item([x,1.17,z],[.085,2.3,.085],'#626f62','cylinder');
 item([x+.14,2.32,z],[.38,.075,.16],'#ede8cc');
}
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
 for(const z of [3.4,4.6]){
  draw(make([-6.75,.42,z],[.17,.76,.17],'#bc5b3e'));
  draw(make([-6.75,.11,z],[.43,.10,.31],'#5b635b'));
 }
 draw(make([-6.75,.72,4],[.16,.22,1.6],'#c76a4d'));
 for(const z of [3.54,4.12,4.62])draw(make([-6.75,.72,z],[.168,.23,.22],'#f4e3ba'));
}
