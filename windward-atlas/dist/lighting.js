'use strict';

const SHADOW_SIZE=1536;
const LIGHT_AREA=59;
const LIGHT_DEPTH=123;
function normalized(vector) {
  const length=Math.hypot(...vector)||1;
  return vector.map(v=>v/length);
}
const sunlight=normalized([-.54,.62,-.57]);
const lightRight=normalized([-sunlight[2],0,sunlight[0]]);
const lightUp=[
  sunlight[1]*lightRight[2]-sunlight[2]*lightRight[1],
  sunlight[2]*lightRight[0]-sunlight[0]*lightRight[2],
  sunlight[0]*lightRight[1]-sunlight[1]*lightRight[0]
];

const gustSource=`
vec3 windPosition(vec3 p,float fx,float time,float wind){
  float sway=fx>=8.0&&fx<9.5?fx-8.0:fx;
  if(sway>0.0&&sway<1.5){
    float gust=sin(p.x*.41+p.z*.31+time*2.7)*.55+sin(p.x*.14+p.z*.10+time*1.25)*.45;
    p.x+=(gust*.29+.11)*sway*wind;
    p.z+=(gust*.16+.07)*sway*wind;
  }
  return p;
}
`;
const lightProjection=`
uniform vec3 uLightCenter,uSun,uLightRight,uLightUp;
vec3 lightCoords(vec3 p){
  vec3 d=p-uLightCenter;
  return vec3(dot(d,uLightRight)/${LIGHT_AREA}.0,dot(d,uLightUp)/${LIGHT_AREA}.0,-dot(d,uSun)/${LIGHT_DEPTH}.0);
}
`;
const shadowVertex=`
precision highp float;
attribute vec3 aPoint;
attribute float aEffect;
uniform float uTime,uWind;
${gustSource}
${lightProjection}
void main(){
  bool details=(aEffect>0.0&&aEffect<1.5)||(aEffect>1.5&&aEffect<2.5)||(aEffect>3.5&&aEffect<5.5);
  vec3 p=windPosition(aPoint,aEffect,uTime,uWind);
  gl_Position=vec4(details?vec3(2.0,2.0,2.0):lightCoords(p),1.0);
}
`;
const shadowFragment=`
precision highp float;
void main(){
  vec2 encoded=fract(vec2(1.0,255.0)*gl_FragCoord.z);
  encoded.x-=encoded.y/255.0;
  gl_FragColor=vec4(encoded,0.0,1.0);
}
`;
const shadowRead=`
uniform sampler2D uShadowMap;
uniform float uShadowOn;
float sampleShadow(vec2 uv,float depth){
  vec2 stored=texture2D(uShadowMap,uv).rg;
  return step(depth,stored.x+stored.y/255.0);
}
float sunlightAt(vec3 point,vec3 normal){
  if(uShadowOn<0.5)return 1.0;
  vec3 sp=lightCoords(point+normal*.085)*.5+.5;
  vec2 edge=min(sp.xy,1.0-sp.xy);
  if(min(edge.x,edge.y)<.002||sp.z<0.0||sp.z>1.0)return 1.0;
  float slope=1.0-max(0.0,dot(normal,uSun));
  float depth=sp.z-.00048-slope*.00049;
  float w=1.65/${SHADOW_SIZE}.0;
  float lit=sampleShadow(sp.xy,depth)*.28;
  lit+=sampleShadow(sp.xy+vec2(-.86,-.63)*w,depth)*.18;
  lit+=sampleShadow(sp.xy+vec2(.75,-.81)*w,depth)*.18;
  lit+=sampleShadow(sp.xy+vec2(.88,.61)*w,depth)*.18;
  lit+=sampleShadow(sp.xy+vec2(-.53,.93)*w,depth)*.18;
  return mix(1.0,lit,smoothstep(.002,.064,min(edge.x,edge.y)));
}
`;

function createRenderTarget(gl,width,height,filter) {
  const texture=gl.createTexture(),depth=gl.createRenderbuffer(),framebuffer=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.bindRenderbuffer(gl.RENDERBUFFER,null);
  gl.bindTexture(gl.TEXTURE_2D,null);
  const target={texture,depth,framebuffer,width,height};
  if(complete)return target;
  destroyRenderTarget(gl,target);
  return null;
}
function destroyRenderTarget(gl,target) {
  if(!target)return;
  gl.deleteTexture(target.texture);gl.deleteRenderbuffer(target.depth);gl.deleteFramebuffer(target.framebuffer);
}
function neutralTexture(gl) {
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.bindTexture(gl.TEXTURE_2D,null);
  return texture;
}
