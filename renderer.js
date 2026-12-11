// Orthographic WebGL renderer for the scene's reusable low-poly meshes.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};

function meshData(kind) {
  const values=[];
  function triangle(a,b,c) {
    const n=norm(cross(sub(b,a),sub(c,a)));
    for(const point of [a,b,c])values.push(...point,...n);
  }
  function quad(a,b,c,d){triangle(a,b,c);triangle(a,c,d);}
  if(kind==='box'){
    const [a,b,c,d,e,f,g,h]=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]].map(p=>p.map(x=>x/2));
    quad(a,b,c,d);quad(f,e,h,g);quad(e,a,d,h);quad(b,f,g,c);quad(d,c,g,h);quad(e,f,b,a);
  } else {
    const radius=kind==='cone'?0:.5;
    for(let i=0;i<14;i++){
      const u=i*Math.PI/7,v=(i+1)*Math.PI/7;
      const coords=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
      const a=coords(u,.5,-.5),b=coords(v,.5,-.5),c=coords(v,radius,.5),d=coords(u,radius,.5);
      if(kind==='cone')triangle(b,a,d);
      else {quad(b,a,d,c);triangle(c,d,[0,.5,0]);}
      triangle(a,b,[0,-.5,0]);
    }
  }
  return new Float32Array(values);
}
const vs=`
attribute vec3 p;attribute vec3 n;
uniform vec3 center, size, sincos, eye, right, up, forward;
uniform vec2 bounds;uniform int axis;
varying vec3 normal;varying vec3 world;
vec3 transform(vec3 a) {
 if(axis==1)a=vec3(a.y,-a.x,a.z);
 float s=sincos.x,c=sincos.y;
 return vec3(c*a.x+s*a.z,a.y,-s*a.x+c*a.z);
}
void main(){
 world=center+transform(p*size); normal=transform(n/size);
 vec3 d=world-eye;
 gl_Position=vec4(dot(d,right)/bounds.x,dot(d,up)/bounds.y,dot(d,forward)/85.-1.,1.);
}`;
const fs=`
precision mediump float;
uniform vec3 color;varying vec3 normal;varying vec3 world;
void main(){
 vec3 N=normalize(normal);
 float diffuse=max(0.,dot(N,normalize(vec3(-.6,.9,.42))));
 float sky=.78+.30*diffuse+.08*max(0.,N.y);
 float ground=mix(.88,1.,smoothstep(0.,1.4,world.y));
 gl_FragColor=vec4(color*sky*ground,1.);
}`;
function rgb(hex){
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
}
export function createRenderer(canvas) {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
  if(!gl) return null;
  function compile(type,src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const position=gl.getAttribLocation(program,'p'),normal=gl.getAttribLocation(program,'n');
  gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(normal);
  const uniforms=Object.fromEntries(['center','size','sincos','eye','right','up','forward','bounds','axis','color'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const meshes=Object.fromEntries(['box','cylinder','cone'].map(kind=>{
    const data=meshData(kind), buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return [kind,{buffer,count:data.length/6}];
  }));
  let pose,boundMesh;
  const colors=new Map();
  function begin({target,azimuth,elevation,span}){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return false;
    const density=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(width*density),h=Math.round(height*density);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(.79,.85,.79,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const distance=64;
    const eye=target.map((v,i)=>v+distance*[Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation)][i]);
    const forward=norm(sub(target,eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);
    const zoom=w/h;
    const bx=span*Math.max(1,zoom/1.75),by=bx/zoom;
    pose={eye,right,up,bx,by,width,height};
    for(const [key,value] of Object.entries({eye,right,up,forward}))gl.uniform3fv(uniforms[key],value);
    gl.uniform2f(uniforms.bounds,bx,by);
    boundMesh=null;
    return true;
  }
  const customMeshes=new WeakMap();
  function draw({kind='box',at,size,color,angle=0,axis=0,geometry}){
    let mesh=meshes[kind];
    if(geometry){
      mesh=customMeshes.get(geometry);
      if(!mesh){
        const buffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
        mesh={buffer,count:geometry.length/6};
        customMeshes.set(geometry,mesh);
      }
    }
    if(mesh!==boundMesh){
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
      gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
      boundMesh=mesh;
    }
    if(!colors.has(color))colors.set(color,rgb(color));
    gl.uniform3fv(uniforms.color,colors.get(color));
    gl.uniform3fv(uniforms.center,at);gl.uniform3fv(uniforms.size,size);
    gl.uniform3f(uniforms.sincos,Math.sin(angle),Math.cos(angle),0);
    gl.uniform1i(uniforms.axis,axis);gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }
  function project(p){
    const d=sub(p,pose.eye);
    return [(1+dot(d,pose.right)/pose.bx)*pose.width/2,(1-dot(d,pose.up)/pose.by)*pose.height/2];
  }
  return {begin,draw,project};
}
