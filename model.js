export const deadline=27;
export const parcelMass=3;
export const capacity={A:10,B:8,C:5};
export const initialMass={A:7,B:4,C:4};
export const meeting={at:10,service:1};
const deliveryStops=[
  {id:'B-201',minutes:3,service:1,deadline:23},
  {id:'B-202',minutes:6,service:1,deadline:36},
  {id:'D-104',minutes:4,service:1,deadline}
];
let time=meeting.at+meeting.service;
export const routeB=deliveryStops.map(stop=>{
  const arrival=time+stop.minutes;
  time=arrival+stop.service;
  return {...stop,arrival,finish:time};
});
export const alternatives={
  A:{finish:16+20},
  B:{finish:routeB.at(-1).finish,mass:initialMass.B+parcelMass},
  C:{mass:initialMass.C+parcelMass}
};
export const canTransfer=alternatives.B.mass<=capacity.B && routeB.every(stop=>stop.finish<=stop.deadline);
