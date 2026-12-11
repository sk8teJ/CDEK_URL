export const deadline = 27;
export const parcelMass = 3;
export const capacity = {A:10, B:8, C:5};
export const initialMass = {A:7, B:4, C:4};
export const meeting = {at:10,service:1};
export const target = 'D-104';
export const lanes = {A:-9,B:0,C:9};
export function roadZ(id,x){
  // The parallel corridors bend together, preserving their separation.
  const along=Math.max(0,x-2);
  return lanes[id]+2.55*Math.sin(along*.31)*Math.min(1,along/4);
}
export function detourZ(x){
  const u=Math.max(0,Math.min(1,(x+15)/12));
  return roadZ('A',x)-5.8*Math.sin(Math.PI*u)**2;
}
export const delay = {base:16, extra:20};

// Every courier drives in a separate eastbound corridor. Handoff is on foot.
export const homes = {
  'A-101': {x:13, lane:'A', mass:2},
  'A-105': {x:25, lane:'A', mass:2},
  'B-201': {x:9, lane:'B', mass:2},
  'B-202': {x:19, lane:'B', mass:2},
  'C-301': {x:13, lane:'C', mass:4},
  [target]: {x:29, lane:'B', mass:parcelMass}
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
  [courier,ids.map(id=>({id,x:homes[id].x,...timings[id]}))]));
export const alternatives = {
  A:{finish:delay.base+delay.extra}, B:{finish:routes.B.at(-1).finish,mass:initialMass.B+parcelMass},
  C:{mass:initialMass.C+parcelMass}
};
export const canTransfer = alternatives.B.mass<=capacity.B && alternatives.B.finish<=deadline;
export const door = id=>[homes[id].x,.35,roadZ(homes[id].lane,homes[id].x)-2.08];
