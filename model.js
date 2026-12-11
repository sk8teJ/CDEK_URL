export const deadline = 27;
export const parcelMass = 3;
export const capacity = {A:10, B:8, C:5};
export const initialMass = {A:7, B:4, C:4};
export const meeting = {at:10,service:1};
export const target = 'D-104';
export const lanes = {A:-9,B:0,C:9};
// Progress anchors share the timing model, while each route has its own street grid.
export const streets={
 A:[[-17.4,-17.4,-9],[-15,-15,-9],[-14,-14,-9],[-12.6,-14,-17],[-7,-6,-17],[-4.5,-6,-9],[-3,-3,-9],[-2,-1,-9],[3,-1,-21],[13.75,10,-21],[16,12,-21],[19,12,-29],[23.5,20,-29],[25.75,24,-29]],
 B:[[-17.4,-17.4,0],[-8,-8,0],[-6,-8,-3],[-3,-3,-3],[1,1,-3],[4,1,3],[9.75,11,3],[12,14,3],[15,14,-5],[19.75,23,-5],[22,27,-5],[25,27,-29],[29.75,20,-29],[31,17,-29],[32,17,-26.4]],
 C:[[-17.4,-17.4,9],[-12,-12,9],[-8,-12,17],[-4,-5,17],[2,-5,25],[13.75,9,25]]
};
export function streetPoint(id,progress){
 const path=streets[id];
 const next=path.findIndex(node=>node[0]>progress);
 if(next===0)return path[0].slice(1);
 if(next===-1)return path.at(-1).slice(1);
 const [p,x,z]=path[next-1], [q,u,v]=path[next];
 const f=(progress-p)/(q-p);
 return [x+(u-x)*f,z+(v-z)*f];
}
export const delay = {base:16, extra:20};

// The delivery address belongs to A's original route and remains fixed after reassignment.
export const homes = {
  'A-101': {x:13, lane:'A', mass:2},
  'A-105': {x:25, lane:'A', mass:2},
  'B-201': {x:9, lane:'B', mass:2},
  'B-202': {x:19, lane:'B', mass:2},
  'C-301': {x:13, lane:'C', mass:4},
  [target]: {x:22.75, lane:'A', mass:parcelMass}
};
export const initial = {A:['A-101',target,'A-105'],B:['B-201','B-202'],C:['C-301']};
export const revised = {A:['A-101','A-105'],B:['B-201','B-202',target],C:['C-301']};
const timings = {
  'A-101': {arrival:28,finish:30},
  'A-105': {arrival:33,finish:35},
  'B-201': {arrival:14,finish:15},
  'B-202': {arrival:21,finish:22},
  'C-301': {arrival:14,finish:15},
  [target]: {arrival:26,finish:27}
};
export const routes = Object.fromEntries(Object.entries(revised).map(([courier,ids])=>
  [courier,ids.map(id=>({id,x:id===target?29:homes[id].x,...timings[id]}))]));
export const alternatives = {
  A:{finish:delay.base+delay.extra}, B:{finish:routes.B.at(-1).finish,mass:initialMass.B+parcelMass},
  C:{mass:initialMass.C+parcelMass}
};
export const canTransfer = alternatives.B.mass<=capacity.B && alternatives.B.finish<=deadline;
export function address(id){
 const home=homes[id];
 const [x,z]=streetPoint(home.lane,home.x+.75);
 return {x:x-.75,z:z-3.75,road:z};
}
export function door(id){
 const {x,z}=address(id);
 return [x,.35,z+1.30];
}
