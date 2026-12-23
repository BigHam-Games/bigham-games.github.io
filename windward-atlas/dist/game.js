'use strict';

const $ = id=>document.getElementById(id);
const canvas=$('view');
const precipitation=$('precipitation');
const precipitationContext=precipitation.getContext('2d');
const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});
const FRAME_INTERVAL_MS=1000/60;
const radius=EARTH_RADIUS_KM*1000;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const keys=new Set();
const player={x:0,y:0,z:15,heading:.16,vertical:0,grounded:true,gait:0,speed:0,swimming:false,boat:null};
const camera={yaw:.16,pitch:-.16,pos:[0,0,0],f:[0,0,-1],r:[1,0,0],u:[0,1,0]};
function loadCollection(key,max) {
  try {
    const value=JSON.parse(localStorage.getItem(key)||'[]');
    return new Set(Array.isArray(value)?value.filter(entry=>Number.isInteger(entry)&&entry>=0&&entry<max):[]);
  } catch { return new Set(); }
}
function save(key,value) {
  try{localStorage.setItem(key,JSON.stringify(value));}catch{}
}
const found=loadCollection('windward-atlas-journal',12);
const fallsFound=loadCollection('windward-atlas-waterfalls',LOCATIONS.length);
const owned=loadCollection('windward-atlas-outfits',OUTFITS.length);
owned.add(0);
let outfitId=0;
try {
  const saved=JSON.parse(localStorage.getItem('windward-atlas-outfit')||'0');
  if(owned.has(saved))outfitId=saved;
}catch{}
let region=LOCATIONS[0], structures=[], creatures=[], focus=null, toastTimer, arrivalTimer;
const boatsByRegion=LOCATIONS.map(r=>(HARBORS[r.id]?.boats??[]).map(boat=>({...boat,speed:0,occupant:false})));
let boats=[], weatherAge=0, weather=weatherAt(region,0);
let lastTime, nextFrameAt;
let follow=[0,0,0], frame=0, width=0, height=0, jumpQueued=false, pointer=null;
let programs, terrainBuffer, floraBuffer, townBuffer, waterBuffer, actorsBuffer, screenBuffer;
let shadowTarget, reflectionTarget, emptyTexture, shadowCenter=[0,0,0], shadowFrame=0, shadowValid=false;
let waterPatches=[];
let meshX=Infinity,meshZ=Infinity;
const outfits=OUTFITS.map(o=>({...Object.fromEntries(['boot','trouser','shirt','cloak','trim'].map(k=>[k,rgb(o[k])])),dark:shade(rgb(o.cloak),.70)}));
const skin=rgb('ba8a6c'), hairColor=rgb('3e322c'),strapColor=rgb('74543c');

const vertexSource=`
precision highp float;
attribute vec3 aPoint;
attribute vec3 aColor;
attribute float aEffect;
uniform vec3 uEye,uRight,uUp,uForward;
uniform float uAspect,uTime,uWind,uClip;
varying vec3 vPoint,vColor;
varying float vEffect;
${gustSource}
void main(){
  vec3 p=windPosition(aPoint,aEffect,uTime,uWind);
  vec3 rel=p-uEye;
  float z=dot(rel,uForward);
  gl_Position=vec4(dot(rel,uRight)*1.65/uAspect,dot(rel,uUp)*1.65,z*1.00011-.16001,z);
  if(uClip>.5&&aEffect>0.0&&aEffect<1.5)gl_Position=vec4(2.0,2.0,2.0,1.0);
  vPoint=p; vColor=aColor; vEffect=aEffect;
}`;
const fragmentSource=`
precision highp float;
uniform vec3 uEye,uFog,uSky;
uniform float uTime,uWind,uCover,uRain,uGlow,uWaterline,uClip,uPlanar;
uniform vec2 uViewport;
uniform sampler2D uReflection;
${lightProjection}
${shadowRead}
varying vec3 vPoint,vColor;
varying float vEffect;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float terrainNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);
}
vec3 surfaceNormal(vec3 point){
  #ifdef NORMAL_DERIVATIVES
    vec3 raw=cross(dFdx(point),dFdy(point));
    return raw/max(.00000001,length(raw));
  #else
    return vec3(0.0,1.0,0.0);
  #endif
}
void main(){
  if(uClip>.5&&vPoint.y<uWaterline+.015)discard;
  vec3 c=vColor,relative=vPoint-uEye;
  float dist=length(relative);
  vec3 normal=surfaceNormal(vPoint),eye=normalize(-relative);
  if(dot(normal,eye)<0.0)normal=-normal;
  if(vEffect>2.5&&vEffect<3.5&&normal.y<0.0)normal=-normal;
  if(vEffect>1.5 && vEffect<2.5){
    float t=uTime;
    vec2 p=vPoint.xz;
    vec2 warp=vec2(terrainNoise(p*.084),terrainNoise(p*.064+vec2(3.0,6.0)))*2.3;
    float fade=1.0-smoothstep(40.0,240.0,dist);
    float a=sin(dot(p+warp,vec2(.77,.53))-t*1.49)*fade;
    float b=sin(dot(p-warp,vec2(-1.26,.69))+t*1.76)*fade;
    float small=sin(dot(p+warp,vec2(3.62,4.60))+t*2.53)*fade*fade;
    float swell=terrainNoise(p*.027+vec2(-t*.046,t*.039))-.5;
    vec3 n=normalize(vec3((a*.047+b*.031+small*.023)*(.62+uWind)+swell*.048,1.0,(b*.049-a*.021)*(.62+uWind)-swell*.020));
    float shallow=1.0-clamp((vEffect-2.0)/.39,0.0,1.0);
    float glint=pow(max(0.0,dot(reflect(-eye,n),uSun)),68.0);
    float fresnel=pow(1.0-max(0.0,dot(n,eye)),4.15);
    float lace=pow(max(0.0,a*.53+b*.37+small*.10),7.0);
    vec3 reflection=mix(uSky,uFog,.34+uCover*.45);
    if(uPlanar>.5){
      vec2 uv=gl_FragCoord.xy/uViewport;
      vec2 offset=n.xz*(.16*fade+.03);
      vec2 reflectedUV=clamp(uv+offset,vec2(.008),vec2(.992));
      vec3 mirror=texture2D(uReflection,reflectedUV).rgb;
      reflection=mix(reflection,mirror,.88);
    }
    float sun=sunlightAt(vPoint,n);
    float caustic=pow(max(0.0,1.0-abs(a+b*.51)),7.0);
    c*=.90+a*.033+b*.035+small*.025+swell*.10;
    c+=vec3(.07,.13,.12)*caustic*shallow*(1.0-uCover*.65);
    c=mix(c,reflection,.16+fresnel*.77);
    c+=vec3(.90,.81,.59)*glint*(.70-uCover*.55)*sun;
    c=mix(c,vec3(.77,.91,.80),lace*shallow*.59);
    if(uRain>.04){
      vec2 cell=fract(p*1.23)-.5;
      float drop=exp(-abs(length(cell)-fract(t*2.2+h(floor(p*1.23)))*.54)*66.0);
      c+=drop*vec3(.08,.12,.13)*uRain*(1.0-smoothstep(10.0,63.0,dist));
    }
  } else if(vEffect>3.5&&vEffect<4.5){
    float t=uTime;
    float current=terrainNoise(vec2(vPoint.x*2.3,vPoint.y*.23+vPoint.z*.58+t*2.03));
    float streak=terrainNoise(vec2(vPoint.x*17.0+current*1.85,vPoint.y*.58+vPoint.z*1.28+t*4.45));
    float churn=terrainNoise(vec2(vPoint.x*8.1+current*2.4,vPoint.y*2.3+vPoint.z*4.8+t*11.0));
    float white=smoothstep(.40,.76,current*.28+streak*.54+churn*.18);
    float foam=1.0-smoothstep(0.0,.91,vPoint.y-uWaterline);
    c=mix(c*vec3(.81,.94,.97),vec3(.90,.98,.98),clamp(white*.82+foam*.34,0.0,1.0));
  } else if(vEffect>4.5 && vEffect<5.5){
    c=mix(c,vec3(.93,.98,.94),.25);
  } else {
    float near=1.0-smoothstep(14.0,57.0,dist);
    vec2 p=vPoint.xz;
    float roughness=.77;
    if(vEffect>2.5&&vEffect<3.5){
      float micro=terrainNoise(p*22.0);
      float grain=terrainNoise(p*8.2+vec2(vPoint.y*1.1));
      float tuft=terrainNoise(p*.72)*.62+terrainNoise(p*.28)*.38;
      float stony=1.0-smoothstep(.35,.81,normal.y);
      float strata=terrainNoise(vec2((p.x+p.y)*.72,vPoint.y*3.7+p.x*.11));
      float quartz=smoothstep(.73,.95,grain)*stony;
      vec3 earth=mix(vec3(.74,.69,.53),vec3(1.1,1.12,.93),smoothstep(.28,.70,tuft));
      c*=mix(earth,vec3(.83)+.34*strata,stony*.71);
      c*=1.0+near*((grain-.45)*.18+(micro-.5)*.105);
      c+=vec3(.095,.100,.097)*quartz;
      c*=1.0-uRain*.14;
      roughness=.86-uRain*.40;
    } else if(vEffect>5.5&&vEffect<6.5) {
      float slabs=terrainNoise(vec2((p.x+p.y)*1.43,vPoint.y*5.1));
      float grit=terrainNoise(p*17.0+vec2(vPoint.y*11.0));
      c*=.77+slabs*.42+near*(grit-.44)*.16;
    } else if(vEffect>6.5&&vEffect<7.5) {
      vec2 plank=vec2(p.x+p.y*.39,vPoint.y+p.y*.47);
      float growth=terrainNoise(vec2(plank.x*2.1,plank.y*18.0));
      float fiber=terrainNoise(vec2(plank.x*9.0,plank.y*106.0));
      c*=.82+.31*growth+near*(fiber-.5)*.13;
    } else if(vEffect>=8.0&&vEffect<9.5){
      float needles=terrainNoise(p*21.3+vec2(vPoint.y*12.1));
      float cluster=terrainNoise(p*4.1+vec2(vPoint.y*2.8));
      float fringe=smoothstep(8.57,8.91,vEffect);
      if(needles<fringe*.42*near)discard;
      c*=.77+cluster*.33+near*needles*.25;
    } else if(vEffect>9.5){
      float weave=terrainNoise(vec2((p.x+p.y)*174.0,vPoint.y*188.0));
      c*=.93+.13*weave;
      roughness=.94;
    }
    float wrap=(vEffect>0.0&&vEffect<1.5||vEffect>=8.0&&vEffect<9.5)?.36:.04;
    float facing=clamp((dot(normal,uSun)+wrap)/(1.0+wrap),0.0,1.0);
    float visibility=sunlightAt(vPoint,normal);
    float diffuse=facing*mix(visibility,1.0,uCover*.68);
    float cloud=sin(vPoint.x*.026+vPoint.z*.031-uTime*.058)*sin(vPoint.z*.032-uTime*.045);
    vec3 ambient=mix(vec3(.73,.80,.88),vec3(.79,.83,.88),uCover);
    vec3 solar=mix(vec3(.41,.38,.32),vec3(.62,.40,.23),uGlow);
    c*=ambient+solar*diffuse*(1.0-uCover*.57);
    c*=1.0+cloud*.051;
    vec3 halfVector=normalize(eye+uSun);
    float gloss=pow(max(0.0,dot(normal,halfVector)),mix(9.0,58.0,1.0-roughness));
    c+=vec3(.092,.087,.070)*gloss*diffuse*(1.0-roughness);
    if(wrap>.1)c+=c*vec3(.12,.13,.032)*max(0.0,dot(-normal,uSun))*visibility;
  }
  float groundMist=exp(-max(0.0,vPoint.y-uWaterline)*.042);
  float fog=1.0-exp(-dist*(.00129+uCover*.00097+uRain*.0018+groundMist*.00083));
  c=c/(.86+.14*max(max(c.r,c.g),c.b));
  gl_FragColor=vec4(mix(c,uFog,clamp(fog*fog*.98,0.0,1.0)),1.0);
}`;
const skyVertex=`
attribute vec2 aScreen;
varying vec2 vScreen;
void main(){vScreen=aScreen;gl_Position=vec4(aScreen,0.0,1.0);}
`;
const skyFragment=`
precision highp float;
uniform vec3 uRight,uUp,uForward,uSky,uFog,uSun;
uniform float uAspect,uTime,uCover,uWind,uGlow;
varying vec2 vScreen;
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.127);}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);
}
void main(){
  vec3 d=normalize(uForward+uRight*vScreen.x*uAspect/1.65+uUp*vScreen.y/1.65);
  float elevation=max(0.0,d.y);
  vec3 zenith=mix(uSky*.89,vec3(.43,.51,.58),uCover*.71);
  vec3 horizon=mix(uFog+vec3(.085,.080,.052),vec3(.96,.78,.56),uGlow*.52);
  vec3 col=mix(horizon,zenith,smoothstep(-.07,.64,d.y));
  vec3 sunDir=normalize(uSun-vec3(0.0,uGlow*.19,0.0));
  float glow=clamp(dot(d,sunDir),0.0,1.0);
  col=mix(col,vec3(1.0,.88,.64), (pow(glow,11.0)*.27+pow(glow,90.0)*.24+smoothstep(.9985,.9996,glow)*.52)*(1.0-uCover*.84));
  vec2 p=d.xz/(.17+elevation)*2.40+vec2(uTime*.012*uWind,1.32);
  float cloud=noise2(p)*.54+noise2(p*2.34+4.1)*.24+noise2(p*5.13)*.135+noise2(p*11.7)*.058+noise2(p*23.3)*.027;
  float edge=.52-uCover*.224;
  float alpha=smoothstep(edge,edge+.142,cloud)*smoothstep(.012,.18,elevation);
  vec3 low=mix(vec3(.72,.80,.86),vec3(.37,.43,.48),uCover*.80);
  vec3 high=mix(vec3(1.0,.98,.92),vec3(.90,.84,.77),uCover*.64);
  col=mix(col,mix(low,high,smoothstep(edge+.03,edge+.26,cloud)),alpha*.90);
  gl_FragColor=vec4(col,1.0);
}`;
function shader(type,source) {
  const s=gl.createShader(type);
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(vs,fs,attributes,uniforms) {
  const p=gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  return {p,attrib:Object.fromEntries(attributes.map(name=>[name,gl.getAttribLocation(p,name)])),
    uni:Object.fromEntries(uniforms.map(name=>[name,gl.getUniformLocation(p,name)]))};
}
function buffer(){return {id:gl.createBuffer(),count:0}}
function upload(buffer,mesh,usage=gl.STATIC_DRAW) {
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer.id);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.values),usage);
  buffer.count=mesh.values.length/7;
}
function initRender() {
  const shared=['uRight','uUp','uForward','uAspect','uTime','uFog','uSky','uWind','uCover','uGlow','uSun'];
  const light=['uLightCenter','uSun','uLightRight','uLightUp'];
  const derivative=gl.getExtension('OES_standard_derivatives')?'#extension GL_OES_standard_derivatives : enable\n#define NORMAL_DERIVATIVES\n':'';
  programs={
    land:program(vertexSource,derivative+fragmentSource,['aPoint','aColor','aEffect'],
      [...shared,...light.filter(name=>name!=='uSun'),'uEye','uRain','uShadowMap','uShadowOn','uReflection','uPlanar','uClip','uViewport','uWaterline']),
    sky:program(skyVertex,skyFragment,['aScreen'],shared),
    shadow:program(shadowVertex,shadowFragment,['aPoint','aEffect'],['uTime','uWind',...light])
  };
  terrainBuffer=buffer();floraBuffer=buffer();townBuffer=buffer();waterBuffer=buffer();actorsBuffer=buffer();screenBuffer=buffer();
  emptyTexture=neutralTexture(gl);
  shadowTarget=createRenderTarget(gl,SHADOW_SIZE,SHADOW_SIZE,gl.NEAREST);
  gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer.id);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  gl.clearDepth(1);
}
function selectProgram(program,time,view) {
  gl.useProgram(program.p);
  const uni=program.uni;
  gl.uniform3fv(uni.uRight,view.r);gl.uniform3fv(uni.uUp,view.u);gl.uniform3fv(uni.uForward,view.f);
  const haze=mix(region.fog,[.62,.70,.76],weather.cover*.43);
  gl.uniform3fv(uni.uFog,haze);gl.uniform3fv(uni.uSky,region.sky);
  gl.uniform3fv(uni.uSun,sunlight);
  gl.uniform1f(uni.uAspect,width/height);gl.uniform1f(uni.uTime,time%1024);
  gl.uniform1f(uni.uWind,weather.wind);gl.uniform1f(uni.uCover,weather.cover);gl.uniform1f(uni.uGlow,weather.glow);
}
function setLight(uniforms) {
  gl.uniform3fv(uniforms.uLightCenter,shadowCenter);gl.uniform3fv(uniforms.uSun,sunlight);
  gl.uniform3fv(uniforms.uLightRight,lightRight);gl.uniform3fv(uniforms.uLightUp,lightUp);
}
function drawBuffer(buffer,attrib) {
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer.id);
  gl.vertexAttribPointer(attrib.aPoint,3,gl.FLOAT,false,28,0);
  gl.vertexAttribPointer(attrib.aEffect,1,gl.FLOAT,false,28,24);
  if(attrib.aColor!==undefined)gl.vertexAttribPointer(attrib.aColor,3,gl.FLOAT,false,28,12);
  gl.drawArrays(gl.TRIANGLES,0,buffer.count);
}
function shadowPass(time) {
  if(!shadowTarget)return;
  if(shadowFrame++%2!==0&&shadowValid)return;
  const snap=3;
  shadowCenter=[Math.round((player.x+camera.f[0]*12)/snap)*snap,
    Math.round(player.y/snap)*snap,Math.round((player.z+camera.f[2]*12)/snap)*snap];
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget.framebuffer);
  gl.viewport(0,0,SHADOW_SIZE,SHADOW_SIZE);
  gl.clearColor(1,1,1,1);
  gl.disable(gl.DITHER);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  const pass=programs.shadow;
  gl.useProgram(pass.p);
  gl.uniform1f(pass.uni.uTime,time%1024);gl.uniform1f(pass.uni.uWind,weather.wind);setLight(pass.uni);
  for(const attrib of Object.values(pass.attrib))gl.enableVertexAttribArray(attrib);
  for(const buffer of [terrainBuffer,floraBuffer,townBuffer,actorsBuffer])drawBuffer(buffer,pass.attrib);
  for(const attrib of Object.values(pass.attrib))gl.disableVertexAttribArray(attrib);
  gl.enable(gl.DITHER);
  shadowValid=true;
}
function scenePass(time,view,target,mirrorAvailable=false) {
  gl.bindFramebuffer(gl.FRAMEBUFFER,target?.framebuffer??null);
  gl.viewport(0,0,target?.width??width,target?.height??height);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);
  selectProgram(programs.sky,time,view);
  const screen=programs.sky.attrib.aScreen;
  gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer.id);gl.enableVertexAttribArray(screen);gl.vertexAttribPointer(screen,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(screen);
  gl.enable(gl.DEPTH_TEST);
  const pass=programs.land,uni=pass.uni;
  selectProgram(pass,time,view);
  gl.uniform3fv(uni.uEye,view.pos);setLight(uni);
  gl.uniform1f(uni.uRain,weather.precipitation);gl.uniform1f(uni.uClip,target?1:0);
  gl.uniform1f(uni.uWaterline,region.waterline);gl.uniform1f(uni.uPlanar,mirrorAvailable?1:0);
  gl.uniform1f(uni.uShadowOn,shadowValid?1:0);gl.uniform2f(uni.uViewport,width,height);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTarget?.texture??emptyTexture);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mirrorAvailable?reflectionTarget.texture:emptyTexture);
  gl.uniform1i(uni.uShadowMap,0);gl.uniform1i(uni.uReflection,1);
  for(const attrib of Object.values(pass.attrib))gl.enableVertexAttribArray(attrib);
  for(const buffer of [terrainBuffer,floraBuffer,townBuffer])drawBuffer(buffer,pass.attrib);
  if(!target)drawBuffer(waterBuffer,pass.attrib);
  drawBuffer(actorsBuffer,pass.attrib);
  for(const attrib of Object.values(pass.attrib))gl.disableVertexAttribArray(attrib);
}
function waterInView() {
  const [x,y,z]=camera.pos, [fx,fy,fz]=camera.f,[rx,,rz]=camera.r,[ux,uy,uz]=camera.u;
  return waterPatches.some(([px,pz])=>{
    const dx=px-x,dz=pz-z,dy=region.waterline-y;
    const depth=dx*fx+dy*fy+dz*fz;
    const across=Math.abs(dx*rx+dz*rz);
    const vertical=Math.abs(dx*ux+dy*uy+dz*uz);
    return depth>-11&&across<depth*.68*width/height+13&&vertical<depth*.68+13;
  });
}
function render(time) {
  const scale=Math.min(devicePixelRatio||1,1.7,1920/Math.max(1,canvas.clientWidth));
  const nw=Math.max(1,Math.round(canvas.clientWidth*scale)),nh=Math.max(1,Math.round(canvas.clientHeight*scale));
  if(nw!==width||nh!==height) {
    width=nw;height=nh;canvas.width=width;canvas.height=height;
    destroyRenderTarget(gl,reflectionTarget);
    const ratio=Math.min(.44,560/width);
    reflectionTarget=createRenderTarget(gl,Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)),gl.LINEAR);
  }
  const mesh=new Mesh();
  for(const boat of boats){
    drawBoat(mesh,boat,region.waterline,time);
    if(Math.abs(boat.speed)>.36)ripples(mesh,boat.x,boat.z,region.waterline,boat.heading,time,1.2);
  }
  if(player.swimming) {
    swimmer(mesh,time);
    ripples(mesh,player.x,player.z,region.waterline,player.heading,time,.45);
  } else if(player.boat)rower(mesh,time);
  else hero(mesh,time);
  waterfallSpray(mesh,region,time,camera.r,camera.u);
  for(const a of creatures)animal(mesh,a,time);
  upload(actorsBuffer,mesh,gl.DYNAMIC_DRAW);
  shadowPass(time);
  const reflectScene=Boolean(reflectionTarget&&waterInView());
  if(reflectScene){
    const mirrorY=2*region.waterline-camera.pos[1],flip=([x,y,z])=>[x,-y,z];
    const view={pos:[camera.pos[0],mirrorY,camera.pos[2]],r:camera.r,u:flip(camera.u),f:flip(camera.f)};
    scenePass(time,view,reflectionTarget);
  }
  scenePass(time,camera,null,reflectScene);
  drawPrecipitation(precipitation,precipitationContext,weather,time,camera.yaw,reducedMotion);
}
function surface(x,z) {
  return land(region,x,z)-Math.min(130,(x*x+z*z)/(2*radius));
}
function updateTerrain(force=false) {
  if(!force&&Math.abs(player.x-meshX)<30&&Math.abs(player.z-meshZ)<30)return;
  meshX=Math.round(player.x/48)*48;meshZ=Math.round(player.z/48)*48;
  const flora=buildFlora(region,meshX,meshZ);
  upload(terrainBuffer,buildTerrain(region,meshX,meshZ,flora.trees));
  upload(floraBuffer,flora.mesh);
  const water=waterMesh(region,meshX,meshZ);
  waterPatches=water.patches;
  upload(waterBuffer,water);
  shadowValid=false;
}
function local(x,y,z,a) {
  const c=Math.cos(a),s=Math.sin(a);
  return (u,v,t)=>[x+u*c-t*s,y+v,z+u*s+t*c];
}
function shadow(mesh,x,z,r,c) {
  const center=[x,surface(x,z)+.036,z];
  for(let i=0;i<12;i++){
    const point=n=>{const a=n*TAU/12,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r*.68;return [u,surface(u,v)+.04,v]};
    mesh.tri(center,point(i),point(i+1),c,false);
  }
}
function travelerHead(mesh,at,y,z,heading,clothes) {
  mesh.material=0;
  mesh.ellipsoid(at(0,y,z),[.112,.149,.112],skin,heading,14,8);
  mesh.ellipsoid(at(0,y+.080,z+.032),[.126,.100,.118],hairColor,heading,12,6);
  mesh.material=10;
  mesh.ellipsoid(at(0,y-.024,z+.069),[.137,.157,.114],clothes.dark,heading,14,7);
  mesh.material=0;
  mesh.ellipsoid(at(0,y-.023,z-.112),[.024,.026,.026],shade(skin,1.06),heading,7,4);
  for(const side of [-1,1]){
    mesh.ellipsoid(at(side*.111,y-.010,z+.009),[.016,.033,.019],skin,heading,7,4);
    mesh.ellipsoid(at(side*.047,y+.017,z-.103),[.021,.010,.007],rgb('45372f'),heading,7,4);
  }
}
function hero(mesh,time) {
  const {x,y,z,heading,speed,gait,grounded}=player;
  const clothes=outfits[outfitId];
  const moving=clamp(speed/4.6,0,1), running=smooth(4.6,8.6,speed), cycle=gait/TAU;
  const bounce=Math.cos(gait*2)*(.014+.021*running)*moving;
  const hipY=grounded?.876-.064*running+bounce:.864;
  const sway=(reducedMotion?.38:1)*Math.sin(gait)*.034*moving;
  const twist=(reducedMotion?.32:1)*Math.cos(gait)*.053*moving;
  const breathing=reducedMotion?0:Math.sin(time*2.3)*.008;
  const lean=-running*.128-moving*.037;
  const at=local(x,y,z,heading), {reach,lift,contact}=travelerGait(speed);
  if(!shadowTarget&&!dockAt(region,x,z))shadow(mesh,x,z,.42,shade(region.tone,.78));
  for(const side of [-1,1]) {
    const phase=cycle+(side+1)*.25;
    const stride=stepPose(phase,reach*moving,lift*moving,contact);
    const ankle=[side*.123,.092+stride.height,stride.travel];
    const step=at(...ankle);
    if(grounded)ankle[1]+=clamp(standingHeight(step[0],step[2])-y,-.12,.17);
    else {
      const tuck=smooth(-5,4,player.vertical);
      ankle[1]+=.10+tuck*(side>0?.26:.13);
      ankle[2]+=side*.14*tuck;
    }
    const hip=[side*.114+sway,hipY,side*twist*.29];
    mesh.material=10;
    bonePair(mesh,at,hip,ankle,[0,0,-1],.430,.411,[.106,.080,.059],[clothes.trouser]);
    mesh.material=0;
    const sole=at(ankle[0],ankle[1]-.056,ankle[2]-.033);
    mesh.box(...sole,.148,.036,.260,shade(clothes.boot,.63),-heading);
    mesh.ellipsoid(at(ankle[0],ankle[1]+.008,ankle[2]-.049),[.077,.078,.146],clothes.boot,heading,10,5);
    const shoulder=[side*.223-sway*.57,hipY+.510+breathing,lean-side*twist];
    const arm=stride.travel*(.74+running*.12),airLift=grounded?0:.075;
    const wrist=[side*(.253+running*.026),hipY+.045+Math.max(0,arm)*.29+airLift,lean-arm-.095];
    mesh.material=10;
    bonePair(mesh,at,shoulder,wrist,[side*.27,-.18,1],.285,.247,[.083,.059,.037],[clothes.shirt]);
    mesh.material=0;
    mesh.ellipsoid(at(...wrist),[.045,.065,.036],skin,heading,7,5);
  }
  mesh.material=10;
  mesh.ellipsoid(at(sway,hipY+.050,.013),[.185,.145,.120],clothes.trouser,heading,12,6);
  mesh.ellipsoid(at(sway*.40,hipY+.250,lean*.37),[.186,.286,.113],clothes.shirt,heading,14,8);
  mesh.ellipsoid(at(-sway*.30,hipY+.412,lean*.87),[.243,.139,.115],clothes.shirt,heading,14,7);
  mesh.material=0;
  mesh.form(...at(sway*.53,hipY+.079,lean*.16),.188,.081,.118,1,strapColor,13,heading);
  mesh.box(...at(sway*.53,hipY+.094,-.126+lean*.16),.081,.051,.021,rgb('b99862'),-heading);
  mesh.ellipsoid(at(-sway*.52,hipY+.523,lean),[.079,.103,.074],skin,heading,11,6);
  travelerHead(mesh,at,hipY+.719+breathing,lean-.007,heading,clothes);
  mesh.material=10;
  const columns=12,rows=12;
  const cloth=(col,row)=>{
    const side=(col-columns*.5)/(columns*.5),t=row/rows;
    const wind=reducedMotion?0:Math.sin(time*3.1+side*4.1+t*4.9)*(.049+weather.wind*.059);
    const fold=Math.cos(side*13+t*.61)*(.010+.021*t);
    return at(side*(.258+.124*t)+wind*t*t*.71-sway*(1-t),
      hipY+.560-t*(1.029-running*.185)+side*side*.097*t+breathing*(1-t),
      .070+(1-side*side)*.094+t*(.084+.365*moving)+fold+wind*t+lean*(1-t));
  };
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const pleat=Math.cos((col+.5-columns*.5)/(columns*.5)*13);
    const trim=row===rows-1||col===0||col===columns-1;
    const c=shade(trim?clothes.trim:clothes.cloak,.83+pleat*.105+row*.010);
    mesh.quad(cloth(col,row),cloth(col+1,row),cloth(col+1,row+1),cloth(col,row+1),c,false);
  }
  mesh.material=0;
  mesh.ellipsoid(at(.103,hipY+.491,lean-.113),[.037,.034,.024],rgb('d6b273'),heading,10,5);
}

function rower(mesh,time) {
  const {x,y,z,heading,boat}=player,clothes=outfits[outfitId];
  const rock=reducedMotion?0:Math.sin(time*1.35)*.037;
  const pulling=Math.min(1,Math.abs(boat.speed)/3);
  const pull=Math.sin(time*5.8)*pulling;
  const at=local(x,y+rock,z,heading);
  const hip=at(0,.18,.57), head=at(0,.97,.49+pull*.11);
  mesh.form(...hip,.180,.65,.117,.76,clothes.shirt,9,heading);
  const capeTop=[at(-.23,.78,.57),at(.23,.78,.57)];
  const capeEnd=[at(-.31,.23,.89),at(.31,.23,.89)];
  mesh.quad(capeTop[0],capeTop[1],capeEnd[1],capeEnd[0],clothes.cloak,false);
  mesh.segment(capeEnd[0],capeEnd[1],.025,.025,clothes.trim,5);
  mesh.pick(...head,.13,.30,.126,skin,heading);
  mesh.pick(...at(0,1.11,.54+pull*.10),.139,.182,.136,clothes.dark,heading);
  for(const side of [-1,1]){
    const knee=at(side*.14,.24,.16), ankle=at(side*.16,.031,-.02);
    mesh.segment(at(side*.12,.25,.56),knee,.106,.088,clothes.trouser,7);
    mesh.segment(knee,ankle,.083,.072,clothes.trouser,7);
    mesh.pick(...ankle,.081,.135,.127,clothes.boot,heading);
    const grip=[side*.18,.60,-.17+pull*.43];
    const shoulder=[side*.21,.73,.44+pull*.21];
    bonePair(mesh,at,shoulder,grip,[side*.8,-.25,0],.340,.296,[.074,.056,.042],[clothes.shirt]);
    mesh.ellipsoid(at(...grip),[.051,.045,.045],skin,heading,8,5);
  }
}
function swimmer(mesh,time) {
  const {x,z,heading,speed}=player;
  const clothes=outfits[outfitId], at=local(x,region.waterline,z,heading);
  const effort=clamp(speed/3,0,1), motion=reducedMotion?0:time;
  const bob=Math.sin(motion*5.5)*.043*(.4+effort);
  const head=at(0,.125+bob,-.32);
  mesh.pick(...head,.144,.30,.148,skin,heading);
  const crown=at(0,.28+bob,-.31);
  mesh.pick(...crown,.150,.14,.150,hairColor,heading);
  const shoulders=at(0,.012+bob,-.14);
  mesh.pick(...shoulders,.225,.15,.28,clothes.cloak,heading);
  for(const side of [-1,1]){
    const phase=motion*(2.0+effort*5.3)+(side+1)*Math.PI*.5;
    const reach=[side*(.31+effort*.14),.037+Math.sin(phase-.48)*.24*effort,-.21-Math.cos(phase-.47)*.48*effort];
    bonePair(mesh,at,[side*.167,.089+bob,-.14],reach,[side,.83,.47],.299,.269,[.075,.055,.037],[clothes.shirt,skin]);
    mesh.ellipsoid(at(...reach),[.048,.028,.074],skin,heading,8,4);
  }
}
function animal(mesh,a,time) {
  const {species,x,z,heading,gait}=a,type=species[3],c=rgb(species[4]),y=surface(x,z);
  const p=local(x,y,z,heading),light=shade(c,1.19),dark=shade(c,.56);
  const phase=gait*TAU;
  const part=(u,v,w,sx,sy,sz,col=c)=>{
    const center=p(u,v+sy*.48,w);
    mesh.ellipsoid(center,[sx,sy*.51,sz],col,heading,9,5);
  };
  const limb=(u,v,w,ux,vy,wz,r,s,col=c)=>mesh.segment(p(u,v,w),p(ux,vy,wz),r,s,col);
  if(type==='crab') {
    if(!shadowTarget)shadow(mesh,x,z,.55,shade(region.tone,.76));
    const bob=Math.sin(phase*2)*.018;
    part(0,.14+bob,0,.395,.285,.28);
    part(0,.31+bob,.03,.325,.11,.23,shade(c,1.14));
    for(const side of [-1,1]){
      for(let k=0;k<4;k++) {
        const t=-.23+k*.153,stride=stepPose(gait+k*.22+(side===1?.47:0),.099,.065,.63);
        const root=[side*.25,.248+bob,t];
        const toe=[side*.57+stride.travel,.019+stride.height,t+.067];
        bonePair(mesh,p,root,toe,[side,.81,-.06],.250,.238,[.040,.027,.012],[c,dark]);
      }
      const grasp=.045*Math.sin(phase+side);
      const claw=[side*.46,.245+bob,-.382];
      bonePair(mesh,p,[side*.24,.234+bob,-.17],claw,[side,.38,.28],.176,.149,[.067,.049,.038],[c]);
      part(claw[0],claw[1]-.076,claw[2],.112,.152,.109,light);
      limb(side*.47,.26+bob,-.41,side*.43,.27+bob,-.577+grasp,.041,.009,light);
      limb(side*.52,.26+bob,-.40,side*.55,.27+bob,-.568-grasp,.043,.008,light);
      limb(side*.12,.37+bob,-.18,side*.139,.49+bob,-.246,.021,.019,dark);
      part(side*.14,.475+bob,-.246,.036,.052,.033,dark);
    }
  } else if(type==='turtle') {
    if(!shadowTarget)shadow(mesh,x,z,1,shade(region.tone,.74));
    const rock=.027*Math.sin(phase*2);
    part(0,.13+rock,0,.67,.61,.78,rgb('527b6f'));part(0,.37+rock,0,.60,.48,.69,c);
    const nod=.037*Math.sin(phase);
    limb(0,.33+rock,-.48,0,.33+nod,-.775,.142,.109,light);
    part(0,.20+nod,-.79,.21,.262,.293,light);
    for(const side of [-1,1])for(const end of [-1,1]){
      const stride=stepPose(gait+(side===1?.50:0)+(end===1?.20:0),.19,.070,.65);
      const root=[side*.355,.29+rock,end*.442];
      const tip=[side*.79,.046+stride.height,end*.59+stride.travel];
      const elbow=bonePair(mesh,p,root,tip,[side,.9,-end*.24],.323,.293,[.124,.099,.048],[light]);
      part(lerp(elbow[0],tip[0],.79),tip[1]-.014,tip[2],.153,.081,.127,light);
    }
    for(let i=0;i<6;i++) {
      const u=i*TAU/6;
      part(Math.sin(u)*.345,.626+rock,Math.cos(u)*.382,.147,.130,.171,shade(c,.84+(i%2)*.26));
    }
  } else {
    const fox=['fox','aurora','hare'].includes(type);
    const hoof=['deer','hart','goat','ibex'].includes(type);
    const ox=type==='ox',drake=type==='drake';
    const h=fox?.43:hoof?.91:ox?.91:drake?.61:.61;
    const w=fox?.23:hoof?.29:ox?.47:drake?.27:.39;
    const d=fox?.42:hoof?.65:ox?.73:drake?.51:.57;
    const body=fox?.31:hoof?.45:ox?.72:.51;
    const bob=Math.cos(phase*2)*h*.026;
    const pitch=Math.sin(phase)*h*.048;
    if(!shadowTarget)shadow(mesh,x,z,d+.22,shade(region.tone,.74));
    mesh.material=10;
    part(0,h+bob,0,w,body,d);
    part(0,h+bob+pitch,d*.375,w*.88,body*.88,d*.69,shade(c,1.04));
    part(0,h+bob-pitch+.022,-d*.39,w*.92,body*.96,d*.55,shade(c,.96));
    for(const side of [-1,1])for(const end of [-1,1]) {
      const cycle=gait+(side===1?.49:0)+(end===1?.24:0);
      const stride=stepPose(cycle,d*(hoof?.31:.28),h*(hoof?.14:.18),.65);
      const flank=side*w*(end===1?.56:.59);
      const root=[flank,h+bob+end*pitch+.10,end*d*.64];
      const paw=[side*w*.66,.049+stride.height,end*d*.68+stride.travel];
      const point=p(...paw);
      paw[1]+=clamp(surface(point[0],point[2])-y,-h*.23,h*.26);
      const reach=h+.14;
      const hoofWidth=hoof?.039:ox?.073:fox?.045:.054;
      bonePair(mesh,p,root,paw,[side*.13,-.055,end===1?1:-1],reach*.55,reach*.51,
        [hoofWidth*1.86,hoofWidth*1.16,hoofWidth*.64],[type==='tapir'?dark:c,shade(c,.77)]);
      part(paw[0],paw[1]-.044,paw[2]-.023,hoofWidth,.085,hoofWidth*1.26,dark);
    }
    mesh.material=0;
    const n=h+body*(hoof?1.08:.66)+bob-pitch+Math.sin(phase)*.024,m=hoof?.24:ox?.29:fox?.15:.21;
    limb(0,h+.16,-d*.51,0,n+.13,-d*.92,m*.92,m*.69);
    part(0,n,-d*.94,m,m*1.56,m*1.38,light);
    part(0,n+.015,-d*1.14,m*.77,m*.76,m*.95,type==='tapir'?c:dark);
    for(const s of [-1,1]){
      part(s*m*.77,n+m*.89,-d*.99,.028,.035,.032,rgb('252c26'));
      if(fox||hoof||drake) {
        const ear=type==='hare'?.35:fox?.20:.14;
        limb(s*m*.67,n+m*1.23,-d*.83,s*m*1.10,n+m*1.24+ear,-d*.73,m*.31,.006,light);
      }
      if(type==='hart'||type==='deer'||type==='ibex'||ox||type==='goat') {
        const high=type==='hart'?.53:type==='ibex'?.43:ox?.14:.28;
        const horn=type==='hart'?rgb('f2d992'):type==='ibex'?rgb('c2e8e7'):rgb('dccbab');
        limb(s*m*.48,n+m*1.31,-d*.88,s*(m+.07),n+m*1.42+high*.54,-d*.76,.041,.024,horn);
        limb(s*(m+.07),n+m*1.42+high*.54,-d*.76,s*(m+.17),n+m*1.42+high,-d*.60,.025,.005,horn);
        if(type==='hart'||type==='deer')for(let k=0;k<3;k++) {
          const u=.15*k;
          limb(s*(m+.06+u),n+m*1.42+high*(.35+u),-d*.70,s*(m+.06+u),n+m*1.42+high*(.78+u),-d*.82,.024,.004,horn);
        }
      }
      if(drake) {
        const wing=(.09+weather.wind*.10)*Math.sin(phase*.72+s*.4);
        mesh.tri(p(s*.14,h+.39,-.30),p(s*.81,h+.58+wing,-.06),p(s*.42,h+.30+wing,.47),rgb('d6a0c6'),false);
        mesh.tri(p(s*.14,h+.39,-.30),p(s*.42,h+.30+wing,.47),p(s*.18,h+.33,.28),rgb('a76b9a'),false);
        limb(s*.14,h+.39,-.30,s*.81,h+.58+wing,-.06,.028,.006,dark);
      }
    }
    if(fox||drake) {
      const tail=type==='aurora'?rgb('76d0be'):light;
      const wiggle=Math.sin(phase*.89)*.16;
      limb(0,h+.15,d*.63,wiggle,h+.24,d*1.27,w*.71,w*.56,tail);
      limb(wiggle,h+.24,d*1.27,wiggle*1.9,h+.37,d*1.67,w*.56,.018,tail);
    }
  }
  if(a.index===1&&!found.has(region.id*2+1)) {
    const gem=rgb('f5e1a2'), top=type==='hart'?2.8:type==='ibex'?2.6:type==='turtle'?1.75:2.05;
    const b=y+top+(reducedMotion?0:Math.sin(time*2.6)*.10);
    mesh.form(x,b-.12,z,.13,.14,.13,0,gem,4,time*.8);
    mesh.form(x,b-.22,z,.02,.11,.02,6.1,gem,4,time*.8);
  }
}

function setCamera(dt,reset=false) {
  const a=camera.yaw,b=camera.pitch,c=Math.cos(b),s=Math.sin(b);
  camera.f=[Math.sin(a)*c,s,-Math.cos(a)*c];
  camera.r=[Math.cos(a),0,Math.sin(a)];
  camera.u=[-Math.sin(a)*s,c,Math.cos(a)*s];
  const target=[player.x,player.y+(player.swimming?1.25:1.16),player.z];
  follow=reset?target:follow.map((p,i)=>lerp(p,target[i],1-Math.exp(-dt*10)));
  const distance=canvas.clientWidth<canvas.clientHeight?5.5:6.5;
  const offset=canvas.clientWidth<canvas.clientHeight?.35:.72;
  camera.pos=follow.map((p,i)=>p-camera.f[i]*distance+camera.r[i]*offset);
  let clearance=Math.max(camera.pos[1],region.waterline+.56);
  for(let i=1;i<=7;i++){
    const t=i/7;
    const x=lerp(follow[0],camera.pos[0],t),z=lerp(follow[2],camera.pos[2],t);
    const floor=standingHeight(x,z)+.36;
    clearance=Math.max(clearance,follow[1]+(floor-follow[1])/t);
  }
  if(camera.pos[1]<clearance){
    camera.pos[1]=clearance;
    const angle=Math.atan2(follow[1]-clearance,distance*c);
    const level=Math.cos(angle), vertical=Math.sin(angle);
    camera.f=[Math.sin(a)*level,vertical,-Math.cos(a)*level];
    camera.u=[-Math.sin(a)*vertical,level,Math.cos(a)*vertical];
  }
}
function nearBuilding(x,z) {
  return structures.some(([bx,bz,w,d,a])=>{
    const dx=x-bx,dz=z-bz;
    return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<w/2+.21&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<d/2+.22;
  });
}
function standingHeight(x,z) {
  const y=surface(x,z),dock=dockAt(region,x,z);
  return dock?Math.max(y,dockHeight(region,dock,x)):y;
}
function boardingPoint(boat,maxDistance) {
  let closest=null;
  for(const dock of HARBORS[region.id]?.docks??[]){
    const point={x:clamp(boat.x,dock.x+.32,dock.end-.32),z:clamp(boat.z,dock.z-dock.width*.32,dock.z+dock.width*.32)};
    const d=Math.hypot(point.x-boat.x,point.z-boat.z);
    if(d<maxDistance&&(!closest||d<closest.distance))closest={...point,distance:d};
  }
  return closest;
}
function moveBoat(dt,f,s) {
  const boat=player.boat;
  boat.speed=lerp(boat.speed,f*(f<0?2.6:6.1),1-Math.exp(-dt*2.8));
  const heading=boat.heading+s*dt*(.94+Math.abs(boat.speed)*.075);
  const dx=Math.sin(heading),dz=-Math.cos(heading),x=boat.x+dx*boat.speed*dt,z=boat.z+dz*boat.speed*dt;
  const navigable=(x,z)=>{
    if(surface(x,z)>region.waterline-.24)return false;
    if((HARBORS[region.id]?.docks??[]).some(d=>x>d.x-.33&&x<d.end+.45&&Math.abs(z-d.z)<d.width*.5+.59))return false;
    return !boats.some(other=>other!==boat&&Math.hypot(x-other.x,z-other.z)<1.52);
  };
  if(navigable(x,z)&&navigable(x+dx*1.54,z+dz*1.54)&&navigable(x-dx*1.25,z-dz*1.25)){
    Object.assign(boat,{x,z,heading});
  }else{
    boat.speed=0;
  }
  Object.assign(player,{x:boat.x,z:boat.z,y:region.waterline+.18,heading:boat.heading,grounded:true,speed:0});
}
function moveOnFoot(dt,f,s) {
  const oldFloor=standingHeight(player.x,player.z);
  const swimming=player.swimming;
  const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const speed=swimming?(run?3.6:2.85):oldFloor<region.waterline-.16?2.48:run?8.6:4.6;
  const len=Math.hypot(s,f);
  let moving=false;
  if(len) {
    const dx=(Math.sin(camera.yaw)*f+Math.cos(camera.yaw)*s)/len;
    const dz=(-Math.cos(camera.yaw)*f+Math.sin(camera.yaw)*s)/len;
    const next=Math.atan2(dx,-dz);
    const turn=Math.atan2(Math.sin(next-player.heading),Math.cos(next-player.heading));
    player.heading+=turn*(1-Math.exp(-dt*15));
    const step=speed*dt,nx=player.x+dx*step,nz=player.z+dz*step;
    const floor=swimming?region.waterline-.53:oldFloor;
    const walk=(x,z)=>{
      const target=standingHeight(x,z);
      const maxRise=step*1.34+.071+Math.max(0,player.y-floor);
      return !nearBuilding(x,z)&&target-floor<maxRise;
    };
    if(Math.abs(dx)>1e-5&&walk(nx,player.z)){player.x=nx;moving=true}
    if(Math.abs(dz)>1e-5&&walk(player.x,nz)){player.z=nz;moving=true}
  }
  player.speed=lerp(player.speed,moving?speed:0,1-Math.exp(-dt*10));
  const {reach,contact}=travelerGait(player.speed);
  player.gait=(player.gait+dt*player.speed*TAU*contact/(2*reach))%TAU;
  const ground=standingHeight(player.x,player.z);
  const deep=ground<region.waterline-.56;
  if(deep&&(swimming||player.y<=region.waterline+.06&&player.vertical<=0)){
    Object.assign(player,{swimming:true,grounded:false,vertical:0,y:region.waterline-.51});
    return;
  }
  player.swimming=false;
  if(swimming){player.y=ground;player.grounded=true}
  if(jumpQueued&&player.grounded&&!deep){player.vertical=5.5;player.grounded=false}
  if(player.grounded&&player.y-ground>.44){player.grounded=false;player.vertical=0}
  if(!player.grounded){
    player.vertical-=15.2*dt;player.y+=player.vertical*dt;
    if(player.y<=ground){player.y=ground;player.vertical=0;player.grounded=true}
  }else player.y=lerp(player.y,ground,1-Math.exp(-dt*30));
}
function placePlayer(x,z) {
  const ground=standingHeight(x,z), swimming=ground<region.waterline-.56;
  Object.assign(player,{x,z,y:swimming?region.waterline-.51:ground,swimming,grounded:!swimming,vertical:0,speed:0});
}
function leaveBoat() {
  const boat=player.boat, deck=boardingPoint(boat,3.9);
  boat.occupant=false;
  player.boat=null;
  boat.speed=0;
  if(deck)placePlayer(deck.x,deck.z);
  else {
    const sideX=Math.cos(boat.heading)*1.29,sideZ=Math.sin(boat.heading)*1.29;
    const x=boat.x+sideX,z=boat.z+sideZ;
    if(nearBuilding(x,z)||surface(x,z)>region.waterline+.97)placePlayer(boat.x-sideX,boat.z-sideZ);
    else placePlayer(x,z);
  }
}
function discoverWaterfall() {
  const f=FALLS[region.id];
  if(!f||fallsFound.has(region.id)||player.z<f.z-2.9||Math.hypot(player.x-f.x,player.z-f.z-3)>14)return;
  fallsFound.add(region.id);
  save('windward-atlas-waterfalls',[...fallsFound]);
  toast(f.name+' discovered. Added to your field journal.');
}
function simulate(dt,time) {
  weatherAge+=dt;
  weather=weatherAt(region,weatherAge);
  const f=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
  const s=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
  if(player.boat)moveBoat(dt,f,s);
  else moveOnFoot(dt,f,s);
  jumpQueued=false;
  discoverWaterfall();
  for(const a of creatures) {
    const type=a.species[3],pace=type==='turtle'?.19:a.index?.33:.45;
    const phase=time*pace+a.index*2.2;
    const rx=a.index?2.5:2.8,rz=a.index?2.1:1.7;
    a.x=a.home.x+Math.cos(phase)*rx;
    a.z=a.home.z+Math.sin(phase)*rz;
    const dx=-Math.sin(phase)*rx,dz=Math.cos(phase)*rz;
    a.heading=Math.atan2(dx,-dz)+(type==='crab'?Math.PI*.5:0);
    const strideLength=type==='crab'?.31:type==='turtle'?.59:
      ['deer','hart','goat','ibex'].includes(type)?.62:['fox','hare','aurora'].includes(type)?.36:.49;
    a.gait=(a.gait+Math.hypot(dx,dz)*pace*dt/strideLength)%1;
  }
}
const radar=$('radar').getContext('2d');
const globe=$('globe').getContext('2d');
const atlas=$('atlas'),journal=$('journal'),wardrobe=$('wardrobe');
const modalOpen=()=>atlas.open||journal.open||wardrobe.open;
function drawRadar() {
  const ctx=radar,n=75;
  ctx.clearRect(0,0,150,150);
  ctx.save();ctx.beginPath();ctx.arc(n,n,69,0,TAU);ctx.clip();
  ctx.fillStyle='#18322ee8';ctx.fillRect(0,0,150,150);
  for(let j=0;j<30;j++)for(let i=0;i<30;i++){
    const wx=player.x+(i*5-n)*.94,wz=player.z+(j*5-n)*.94;
    const y=surface(wx,wz);
    const c=y<region.waterline?shade(region.water,.68):shade(region.tone,.28+(Math.floor(y*.45)%8)*.048);
    ctx.fillStyle='rgb('+c.map(v=>Math.round(v*255)).join(',')+')';ctx.fillRect(i*5,j*5,5,5);
  }
  const localPoint=(x,z)=>[n+(x-player.x)/.94,n+(z-player.z)/.94];
  ctx.beginPath();
  for(const [i,p] of PATH.entries()) {
    const at=localPoint(...p);
    if(i)ctx.lineTo(...at);else ctx.moveTo(...at);
  }
  ctx.strokeStyle='#ecdcb47d';ctx.lineWidth=1.4;ctx.stroke();
  const mark=(x,z,color,size)=>{
    const [u,v]=localPoint(x,z);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(u,v-size);ctx.lineTo(u+size,v);ctx.lineTo(u,v+size);ctx.lineTo(u-size,v);ctx.fill();
  };
  mark(SETTLEMENT.x,SETTLEMENT.z,'#f6dc9c',5);
  mark(CLOTHIER.x,CLOTHIER.z,'#f2aeb3',3.6);
  for(const dock of HARBORS[region.id]?.docks??[])mark(dock.end-1,dock.z,'#a4e6de',3.6);
  for(const boat of boats)mark(boat.x,boat.z,'#cceafa',2.8);
  const waterfall=FALLS[region.id];
  if(waterfall&&fallsFound.has(region.id))mark(waterfall.x,waterfall.z,'#9fe1ff',4.1);
  for(const a of creatures)if(!found.has(region.id*2+a.index))mark(a.x,a.z,a.index?'#e7bdec':'#e3ebc5',3.5);
  ctx.translate(n,n);ctx.rotate(player.heading);
  ctx.fillStyle='#fff7de';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.fill();ctx.restore();
  ctx.strokeStyle='#e6d59d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(n,n,69,0,TAU);ctx.stroke();
  ctx.fillStyle='#f7e8bb';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText('N',n,19);
}
function updateHud() {
  const direction=['N','NE','E','SE','S','SW','W','NW'];
  const heading=(Math.round(camera.yaw/(TAU/8))%8+8)%8;
  const compass=$('compass').children;
  compass[0].textContent=direction[(heading+6)%8];
  compass[2].textContent=direction[heading];
  compass[4].textContent=direction[(heading+2)%8];
  const distanceTo=p=>Math.hypot(p.x-player.x,p.z-player.z);
  const nearby=creatures.filter(a=>!found.has(region.id*2+a.index)).sort((a,b)=>distanceTo(a)-distanceTo(b));
  const next=nearby[0]||SETTLEMENT;
  const angle=Math.atan2(next.x-player.x,player.z-next.z);
  const bearing=direction[(Math.round(angle/(TAU/8))+8)%8];
  const name=nearby.length?next.species[0]:region.home;
  $('tracking-text').textContent=name+' · '+Math.round(distanceTo(next))+' m '+bearing;
  $('count').textContent=found.size+' / 12 wildlife · '+fallsFound.size+' / 2 waterfalls';
  $('settlement-label').textContent=region.home;
  $('objective').textContent=found.size===12?'All wildlife recorded':nearby.length?'Record the wildlife of '+region.climate.toLowerCase():'Choose another destination in the atlas';
  $('weather').textContent=weather.label+' · '+(weather.wind>.64?'Strong wind':weather.wind>.36?'Breezy':'Light wind');
  $('move-label').textContent=player.boat?'Row / steer':player.swimming?'Swim':'Move';
  $('run-control').hidden=Boolean(player.boat);
  $('run-label').textContent=player.swimming?'Swim faster':'Run';
  $('jump-control').hidden=player.swimming||Boolean(player.boat);
  $('jump').hidden=player.swimming||Boolean(player.boat);
  const inRange=nearby.find(a=>distanceTo(a)<3.4);
  const boat=boats.find(b=>distanceTo(b)<3.95&&Math.abs(player.y-region.waterline)<1.75);
  const climb=player.swimming?boardingPoint(player,2.1):null;
  let prompt='';
  if(player.boat){focus=player.boat;prompt=boardingPoint(player.boat,3.9)?'Step onto dock':'Get out and swim'}
  else if(boat){focus=boat;prompt='Board '+boat.name}
  else if(climb){focus=climb;prompt='Climb onto dock'}
  else if(distanceTo(CLOTHIER)<3.25){focus=CLOTHIER;prompt=owned.has(region.id+1)?'Open wardrobe':'Collect '+OUTFITS[region.id+1].name}
  else if(inRange){focus=inRange;prompt='Observe '+inRange.species[0]}
  else if(distanceTo(SETTLEMENT)<3.6){focus=SETTLEMENT;prompt='Read settlement marker'}
  else focus=null;
  $('interact').hidden=!focus;
  $('interact-text').textContent=prompt;
}

function toast(message) {
  $('toast').textContent=message;$('toast').classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4300);
}
function chooseOutfit(id) {
  if(!owned.has(id))return;
  outfitId=id;
  save('windward-atlas-outfit',outfitId);
}
function observe() {
  if(!focus||modalOpen())return;
  if(player.boat){leaveBoat();updateHud();return}
  if(boats.includes(focus)){
    const boat=focus;
    player.boat=boat;boat.occupant=true;
    player.swimming=false;player.vertical=0;player.grounded=true;
    player.x=boat.x;player.z=boat.z;player.y=region.waterline+.18;player.heading=boat.heading;
    if(!reducedMotion)camera.yaw=boat.heading;
    toast('Arrow keys row and steer. Press E to get out.');
    updateHud();return;
  }
  if(focus.distance!==undefined){placePlayer(focus.x,focus.z);updateHud();return}
  if(focus===CLOTHIER){
    const id=region.id+1;
    if(owned.has(id)){showWardrobe();return}
    owned.add(id);save('windward-atlas-outfits',[...owned]);chooseOutfit(id);
    toast(OUTFITS[id].name+' equipped. Press C to change outfits.');
    updateHud();return;
  }
  if(focus===SETTLEMENT){toast(region.home+' · '+region.building);return}
  found.add(region.id*2+focus.index);
  save('windward-atlas-journal',[...found]);
  toast(focus.species[0]+' recorded. '+(found.size===12?'All wildlife recorded.':focus.species[2]));
  updateHud();drawRadar();
}
function travel(index) {
  if(atlas.open)atlas.close();
  if(player.boat){player.boat.occupant=false;player.boat.speed=0}
  region=LOCATIONS[index];
  boats=boatsByRegion[index];
  weatherAge=0;weather=weatherAt(region,weatherAge);
  structures=buildings(region);
  Object.assign(player,{x:0,z:15,y:0,heading:.16,vertical:0,grounded:true,gait:0,speed:0,swimming:false,boat:null});
  player.y=surface(player.x,player.z);
  camera.yaw=.16;camera.pitch=-.16;
  creatures=region.life.map((species,index)=>({species,index,home:WILDLIFE[index],...WILDLIFE[index],heading:-.7,gait:index*.23}));
  setCamera(0,true);
  updateTerrain(true);
  const settlement=buildSettlement(region);
  buildDocks(settlement,region);buildClothier(settlement,region);buildFalls(settlement,region);
  upload(townBuffer,settlement);
  $('region').textContent=region.name;$('tagline').textContent=region.line;$('climate').textContent=region.climate;
  $('arrival').classList.remove('faded');clearTimeout(arrivalTimer);
  arrivalTimer=setTimeout(()=>$('arrival').classList.add('faded'),3800);
  $('toast').classList.remove('visible');
  updateHud();drawRadar();
}

function drawGlobe(selected) {
  const ctx=globe,w=520,h=315,cx=w/2,cy=h/2,R=137, rad=Math.PI/180;
  const lat0=selected.lat*rad,lon0=selected.lon*rad;
  const sl=Math.sin(lat0),cl=Math.cos(lat0);
  ctx.clearRect(0,0,w,h);
  const img=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const a=(x-cx)/R,b=(cy-y)/R, d=1-a*a-b*b;
    if(d<0)continue;
    const k=Math.sqrt(d), lat=Math.asin(cl*b+sl*k),lon=lon0+Math.atan2(a,cl*k-sl*b);
    const gx=Math.cos(lon)*Math.cos(lat),gy=Math.sin(lat),gz=Math.sin(lon)*Math.cos(lat);
    const p=noise(gx*2.8+gy*1.18,gz*2.8+gy*1.97,31)*.70+noise(gx*7.2+gy*4,gz*7.2+gy*6,35)*.30;
    const ice=smooth(1.04,1.45,Math.abs(lat));
    let c=p>.455?mix([.20,.35,.30],[.58,.61,.40],smooth(.45,.72,p)):mix([.12,.28,.33],[.20,.41,.44],smooth(.30,.455,p));
    c=mix(c,[.75,.83,.79],ice*.89);
    const meridian=Math.abs(Math.sin(lon*6))*Math.max(.15,Math.cos(lat));
    const parallel=Math.abs(Math.sin(lat*12));
    if(Math.min(meridian,parallel)<.055)c=mix(c,[.72,.77,.64],.24);
    const light=.73+clamp(.19*(-a+b)+.25*k,0,.32);
    const i=(y*w+x)*4;
    for(let j=0;j<3;j++)img.data[i+j]=c[j]*light*255;
    img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  ctx.strokeStyle='#c7d1a77d';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();
  for(const r of LOCATIONS) {
    const p=r.lat*rad,l=(r.lon-selected.lon)*rad;
    const front=sl*Math.sin(p)+cl*Math.cos(p)*Math.cos(l);
    if(front<.03)continue;
    const x=cx+R*Math.cos(p)*Math.sin(l),y=cy-R*(cl*Math.sin(p)-sl*Math.cos(p)*Math.cos(l));
    ctx.fillStyle=r===selected?'#ffe29d':'#e8efda';
    ctx.beginPath();ctx.arc(x,y,r===selected?5:3,0,TAU);ctx.fill();
    ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillText(r.home,x,y-11);
  }
}
function showAtlas() {
  if(modalOpen())return;
  keys.clear();$('destinations').replaceChildren();
  for(const r of LOCATIONS) {
    const button=document.createElement('button');
    button.className='destination';button.setAttribute('aria-current',String(r===region));
    const name=document.createElement('span'),title=document.createElement('b'),climate=document.createElement('small'),distance=document.createElement('small');
    title.textContent=r.home;climate.textContent=r.kind;name.append(title,climate);
    distance.textContent=r===region?'You are here':worldDistance(region,r).toLocaleString()+' km';
    button.append(name,distance);
    button.addEventListener('pointerenter',()=>drawGlobe(r));
    button.addEventListener('focus',()=>drawGlobe(r));
    button.addEventListener('click',()=>{if(r===region)atlas.close();else travel(r.id)});
    $('destinations').append(button);
  }
  atlas.showModal();drawGlobe(region);
}
function showJournal() {
  if(journal.open||atlas.open)return;
  keys.clear();$('entries').replaceChildren();
  $('journal-intro').textContent=found.size+' of 12 species recorded. Approach a creature and observe it to add it to the journal.';
  for(const r of LOCATIONS)for(const [i,s] of r.life.entries()) {
    const logged=found.has(r.id*2+i);
    const entry=document.createElement('article'),name=document.createElement('strong'),where=document.createElement('small'),description=document.createElement('p');
    entry.className='entry';name.textContent=logged?s[0]:'Unrecorded '+s[1].toLowerCase()+' creature';
    where.textContent=r.name;description.textContent=logged?s[2]:'';
    entry.append(name,where);if(logged)entry.append(description);
    $('entries').append(entry);
  }
  const landmarks=$('landmarks');
  landmarks.replaceChildren();
  for(const r of LOCATIONS){
    const f=FALLS[r.id];
    if(!f)continue;
    const logged=fallsFound.has(r.id),entry=document.createElement('article');
    const title=document.createElement('strong'),description=document.createElement('p');
    entry.className='entry';
    title.textContent=logged?f.name:r.name;
    description.textContent=logged?'Waterfall discovered. Its location is marked on the local map.':f.hint;
    entry.append(title,description);landmarks.append(entry);
  }
  journal.showModal();
}
function wardrobeItems() {
  $('outfits').replaceChildren();
  for(const [id,o] of OUTFITS.entries()){
    const button=document.createElement('button'),sample=document.createElement('span'),details=document.createElement('span');
    const name=document.createElement('b'),source=document.createElement('small'),status=document.createElement('small');
    button.className='destination outfit';sample.className='swatch';sample.style.backgroundColor='#'+o.cloak;
    sample.style.borderBottomColor='#'+o.trim;sample.setAttribute('aria-hidden','true');
    name.textContent=o.name;source.textContent=o.home;
    status.textContent=id===outfitId?'Equipped':owned.has(id)?'Equip':'Visit settlement';
    button.disabled=!owned.has(id);button.setAttribute('aria-current',String(id===outfitId));
    details.append(name,source);button.append(sample,details,status);
    button.addEventListener('click',()=>{
      chooseOutfit(id);wardrobeItems();
      $('outfits').children[id].focus();
    });
    $('outfits').append(button);
  }
}
function showWardrobe() {
  if(modalOpen())return;
  keys.clear();wardrobeItems();wardrobe.showModal();
}
const moveKeys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'];
window.addEventListener('keydown',event=>{
  const code=event.code;
  if(code==='KeyM'&&!event.repeat&&!journal.open&&!wardrobe.open){if(atlas.open)atlas.close();else showAtlas();return}
  if(code==='KeyJ'&&!event.repeat&&!atlas.open&&!wardrobe.open){if(journal.open)journal.close();else showJournal();return}
  if(code==='KeyC'&&!event.repeat&&!atlas.open&&!journal.open){if(wardrobe.open)wardrobe.close();else showWardrobe();return}
  if(modalOpen())return;
  if(event.target instanceof HTMLButtonElement&&code==='Space')return;
  if(moveKeys.includes(code)){event.preventDefault();keys.add(code)}
  if(code==='Space'&&!event.repeat)jumpQueued=true;
  if(code==='KeyE'&&!event.repeat)observe();
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>{keys.clear();pointer=null;});
canvas.addEventListener('pointerdown',event=>{
  if(pointer!==null)return;
  pointer=event.pointerId;canvas.setPointerCapture(pointer);
});
canvas.addEventListener('pointermove',event=>{
  if(pointer!==event.pointerId)return;
  camera.yaw=(camera.yaw-event.movementX*.0043)%TAU;
  camera.pitch=clamp(camera.pitch+event.movementY*.0038,-.85,.38);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>{if(pointer===event.pointerId)pointer=null});
for(const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);keys.add(button.dataset.key)});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>keys.delete(button.dataset.key));
}
$('map-button').addEventListener('click',showAtlas);
$('guide-button').addEventListener('click',showJournal);
$('wardrobe-button').addEventListener('click',showWardrobe);
$('interact').addEventListener('click',observe);
$('jump').addEventListener('click',()=>{jumpQueued=true});
function loop(now) {
  requestAnimationFrame(loop);
  // Allow small timestamp rounding errors on 60 Hz displays without accumulating drift.
  if(now<nextFrameAt-.25)return;
  if(nextFrameAt===undefined||now-nextFrameAt>=FRAME_INTERVAL_MS)nextFrameAt=now;
  nextFrameAt+=FRAME_INTERVAL_MS;
  const dt=clamp((now-(lastTime??now))/1000,0,.057), time=now/1000;
  lastTime=now;
  if(!modalOpen()) {
    simulate(dt,time);setCamera(dt);updateTerrain();
    if(frame++%8===0){updateHud();drawRadar()}
  }
  if(!modalOpen()||frame<2)render(reducedMotion?weatherAge*.3:time);
}
if(gl) {
  try {
    initRender();
    travel(0);
    requestAnimationFrame(loop);
  } catch(error) {
    $('error').hidden=false;
    console.error(error);
  }
} else $('error').hidden=false;
