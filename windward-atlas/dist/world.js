'use strict';

const EARTH_RADIUS_KM = 6371;
const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const lerp = (a, b, t) => a + (b-a)*t;
const smooth = (a, b, n) => { const t=clamp((n-a)/(b-a),0,1); return t*t*(3-2*t); };
const rgb = hex => {
  const n=parseInt(hex,16);
  return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
};
const mix = (a,b,t) => a.map((v,i)=>lerp(v,b[i],t));
const shade = (c,s) => c.map(v=>clamp(v*s,0,1));
function hash(x,z,seed=0) {
  let n=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(seed,144664381);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x,z,seed) {
  const i=Math.floor(x), j=Math.floor(z), a=x-i,b=z-j;
  const u=a*a*(3-2*a),v=b*b*(3-2*b);
  return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),u),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v);
}
const LOCATIONS = [
  { name:'The Viridian Reach',climate:'Temperate woodland',home:'Alderwatch',kind:'Forest village',lat:47,lon:-102,tone:'789d4b',stone:'7c8780',dry:'a4bc62',leaf:'3e7844',sky:'5c9fd0',fog:'b5cfc7',water:'388a88',waterline:0, line:'Cedar hills above a silver tarn.', building:'Timber halls with steep roofs shed the autumn rain.',
    life:[['Red deer','Animal','At dawn, red deer browse the low grasses along the forest edge.','deer','b7774b'],['Lanternhart','Mythical','Its luminous antlers mark the paths between old cedar groves.','hart','d8b371']] },
  { name:'The Glasswater Coast',climate:'Sunlit beach',home:'Tideglass',kind:'Fishing town',lat:27,lon:-37,tone:'d8bb85',stone:'918878',dry:'f0dcb0',leaf:'59804b',sky:'57add5',fog:'bbddd1',water:'259caa',waterline:1.25,line:'Salt wind, bright sand, and the roofs of Tideglass.',building:'Painted homes stand on pilings above the storm tide.',
    life:[['Shore crab','Animal','This crab forages across exposed sand and retreats to burrows at high tide.','crab','c66548'],['Pearlback','Mythical','A giant turtle with a nacre shell that gleams in the shallows.','turtle','a4d9c2']] },
  { name:'The Crownspine',climate:'Alpine mountains',home:'Stonewake',kind:'Mountain town',lat:58,lon:29,tone:'8d9975',stone:'7d8488',dry:'b5af91',leaf:'415f52',sky:'648fb6',fog:'acbcc8',water:'477c9a',waterline:-2,line:'Stone roofs gather below the high passes.',building:'Low stone homes huddle behind walls that break the alpine wind.',
    life:[['Mountain goat','Animal','Broad hooves grip the ledges above Stonewake.','goat','ded8c9'],['Cloud ibex','Mythical','Its glass-blue horns appear along the ridgeline before snow.','ibex','91c3d8']] },
  { name:'The Rainveil Basin',climate:'Tropical rainforest',home:'Canopy Crossing',kind:'Rainforest city',lat:-9,lon:55,tone:'537f45',stone:'677e71',dry:'88a34e',leaf:'2c7550',sky:'61a7bf',fog:'aad5bf',water:'3eac94',waterline:1.25,line:'A city on stilts beneath the broadleaf canopy.',building:'Raised floors and open walls make room for floodwater and cross-breezes.',
    life:[['Tapir','Animal','This quiet browser follows the stream and noses through fallen fruit.','tapir','716362'],['Orchid drake','Mythical','Petal-colored wings unfold when it crosses a clearing.','drake','c492bb']] },
  { name:'The Copper Dunes',climate:'Hot desert',home:'Saffron Wells',kind:'Oasis city',lat:20,lon:124,tone:'c9995c',stone:'9e6849',dry:'e1b97d',leaf:'78844a',sky:'72a2cb',fog:'e1b68b',water:'509a8d',waterline:-1,line:'The wells keep a city alive between the dunes.',building:'Flat adobe roofs and deep shade keep the courtyards cool.',
    life:[['Fennec fox','Animal','Its large ears shed heat and pick up insects moving beneath the sand.','fox','daaa6c'],['Ember hare','Mythical','Glowing ears give this night runner away among the dunes.','hare','d8814f']] },
  { name:'The Whitegrass Expanse',climate:'Ice prairie',home:'Frostwick',kind:'Prairie village',lat:-66,lon:-143,tone:'cddbd8',stone:'8498a2',dry:'edf1e5',leaf:'607b80',sky:'709ac3',fog:'becdd8',water:'78aebc',waterline:-1,line:'Open snow, blue ridges, and the hearths of Frostwick.',building:'Long insulated houses shelter shared hearths from the prairie wind.',
    life:[['Musk ox','Animal','A heavy coat protects the herd as it scrapes for grass under the snow.','ox','655b55'],['Aurora fox','Mythical','Blue-green light runs through its tail when it bounds over crusted snow.','aurora','9ad7d7']] }
];
for(const [i,r] of LOCATIONS.entries()) {
  r.id=i;
  r.north=i===2?9:i===5?6:3;
  for(const key of ['tone','stone','dry','leaf','sky','fog','water']) r[key]=rgb(r[key]);
}
const SETTLEMENT={x:17,z:-40};
const WILDLIFE=[{x:-29,z:-18},{x:47,z:-65}];
const PATH=[[0,16],[5,-7],[17,-40],[36,-53],[47,-65]];
const TARN_DOCK={x:45,end:62,z:-13,width:2.55,ramp:8};
const HARBORS={
  0:{docks:[TARN_DOCK],boats:[{name:'Willow Skiff',x:60,z:-16.1,heading:1.57,paint:'537b6a'}]},
  1:{docks:[{x:60,end:91,z:-24,width:3.2,ramp:13},{x:60,end:89,z:20,width:2.8,ramp:13}],
    boats:[{name:'Sea Lark',x:85,z:-27.4,heading:1.57,paint:'4e7993'},{name:'Salt Finch',x:82,z:23.3,heading:-1.57,paint:'b96a48'}]},
  3:{docks:[TARN_DOCK],boats:[{name:'Rain Reed',x:60,z:-16.1,heading:1.57,paint:'a88252'}]}
};
const FALLS={
  0:{x:94,z:-109,height:12.5,width:4.6,name:'Fernveil Falls',hint:'Look for a fern-filled ravine beyond the eastern ridges of Alderwatch.'},
  3:{x:-60,z:-101,height:16,width:5.4,name:'Rainroot Cascade',hint:'Follow the low ground west of Canopy Crossing after the rain.'}
};
const OUTFITS=[
  {name:'Wayfarer',home:'Starting outfit',cloak:'507946',trim:'c6b77b',shirt:'e2d4b4',trouser:'75664e',boot:'53443a'},
  {name:'Alder Ranger',home:'Alderwatch',cloak:'34564a',trim:'d9af54',shirt:'b59a67',trouser:'4a5040',boot:'504033'},
  {name:'Tideglass Sailor',home:'Tideglass',cloak:'315f82',trim:'cfe2dc',shirt:'ddd6bc',trouser:'606e78',boot:'54483b'},
  {name:'Stonewake Guide',home:'Stonewake',cloak:'845754',trim:'caa78b',shirt:'c8aca0',trouser:'57596b',boot:'423d4b'},
  {name:'Rainveil Weaver',home:'Canopy Crossing',cloak:'376f6b',trim:'ddb977',shirt:'b6c588',trouser:'544d46',boot:'49443f'},
  {name:'Saffron Nomad',home:'Saffron Wells',cloak:'b06f41',trim:'f1d086',shirt:'e5bb86',trouser:'82604b',boot:'503f3b'},
  {name:'Frostwick Keeper',home:'Frostwick',cloak:'6d84a6',trim:'e4e6dd',shirt:'aebac6',trouser:'4f5973',boot:'444552'}
];
const CLOTHIER={x:13.6,z:-29.7};
const dockHeight=(r,dock,x)=>lerp(land(r,dock.x,dock.z)+.09,r.waterline+.56,smooth(dock.x,dock.x+dock.ramp,x));
function dockAt(r,x,z) {
  return HARBORS[r.id]?.docks.find(d=>x>=d.x-.22&&x<=d.end+.16&&Math.abs(z-d.z)<=d.width/2+.10);
}
function fallTerrain(r,h,x,z) {
  const f=FALLS[r.id];
  if(!f||Math.abs(x-f.x)>29||Math.abs(z-f.z)>33)return h;
  const dx=x-f.x,dz=z-f.z;
  const valley=Math.hypot(dx/25,(dz-3)/29);
  const influence=1-smooth(.67,1.15,valley);
  const pool=Math.hypot(dx/(f.width*2.45),(dz-6.6)/12.5);
  const basin=r.waterline-2.8+smooth(.49,1.28,pool)*6.5;
  const shelf=r.waterline+f.height-.21;
  const rim=9*smooth(f.width*.65,f.width*2.30,Math.abs(dx))*
    (1-smooth(16,23,Math.abs(dx)))*(1-smooth(3,13,dz));
  const cut=lerp(basin,shelf,1-smooth(-3.7,1.3,dz))+rim;
  return lerp(h,cut,influence);
}

function worldDistance(a,b) {
  const rad=Math.PI/180, p=a.lat*rad,q=b.lat*rad;
  const h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin((b.lon-a.lon)*rad/2)**2;
  return Math.round(2*EARTH_RADIUS_KM*Math.asin(Math.min(1,Math.sqrt(h))));
}
function pathDistance(x,z) {
  let d=Infinity;
  for(let i=1;i<PATH.length;i++) {
    const [ax,az]=PATH[i-1],[bx,bz]=PATH[i], dx=bx-ax,dz=bz-az;
    const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    d=Math.min(d,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }
  return d;
}
function land(r,x,z) {
  const id=r.id;
  const broad=noise(x*.008,z*.008,9+id);
  const detail=noise(x*.042,z*.042,38+id)-.5;
  const fine=noise(x*.17,z*.17,54+id)-.5;
  const away=smooth(30,130,Math.hypot(x-10,z+28));
  const ridge=smooth(20,120,-z)*smooth(110,5,Math.abs(x+53+Math.sin(z*.012)*45));
  let h;
  if(id===1) {
    const shore=71+Math.sin(z*.028)*12+Math.sin(z*.006)*25;
    h=5.8-9*smooth(28,88,x-(shore-75))+(broad-.5)*7+detail*2;
    h+=ridge*14;
    const harbor=Math.max(1-smooth(4,22,Math.abs(z+24)),1-smooth(4,22,Math.abs(z-20)));
    const inlet=r.waterline+2.8-8.2*smooth(55,103,x);
    h=lerp(h,inlet,harbor*smooth(47,60,x));
  } else if(id===4) {
    const wave=Math.sin(x*.064+z*.026+broad*4);
    const dunes=smooth(18,70,Math.hypot(x-19,z+42));
    h=4+(broad-.5)*6+Math.pow((wave+1)*.5,2)*dunes*15+detail*1.6;
    h-=6*(1-smooth(8,21,Math.hypot(x-43,z+29)));
  } else {
    h=5+(broad-.5)*(id===5?5:13)+detail*(id===5?1.9:4.4)+fine*.7;
    h+=ridge*(id===2?77:id===5?25:39);
    h+=Math.pow(noise(x*.008-8,z*.009+3,id+71),3)*away*(id===2?100:id===5?16:42);
    if(id===0) {
      const peakX=(x-111)*.78,peakZ=(z+268)*.9;
      const bearing=Math.atan2(peakX,peakZ);
      const folds=1+.22*Math.sin(bearing*4.0+.7)+.10*Math.sin(bearing*9);
      const peak=Math.hypot(peakX,peakZ)*folds;
      const buttress=Math.hypot((x-68)*.83,(z+229)*.93);
      h+=84*(1-smooth(2,112,peak))*(.85+noise(x*.034,z*.029,13)*.32);
      h+=30*(1-smooth(1,62,buttress));
      const west=Math.hypot((x+126)*.75,(z+383)*.74);
      h+=111*(1-smooth(0,148,west))*(.84+noise(x*.035,z*.038,15)*.39);
    }
    if(id===0 || id===3) {
      const tarn=Math.hypot((x-77)/34,(z+13)/28);
      const bowl=r.waterline-4.5+smooth(.36,1.12,tarn)*8.4;
      h=lerp(h,bowl,1-smooth(1.02,1.37,tarn));
    }
  }
  const road=1-smooth(2,9,pathDistance(x,z));
  const townLimit=id===3||id===4?45:30;
  const clearing=1-smooth(townLimit-11,townLimit,Math.hypot(x-SETTLEMENT.x,z-SETTLEMENT.z));
  const level=id===1?5.4:id===2?9:id===4?4.8:6.1;
  h=lerp(h,level,clearing*.96);
  h=lerp(h,Math.max(h,r.waterline+.7),road);
  return fallTerrain(r,h,x,z);
}
function groundColor(r,x,z,y,dx,dz) {
  const rough=noise(x*.067,z*.067,28+r.id);
  const grain=noise(x*.68,z*.68,29);
  let c=mix(r.tone,r.dry,clamp(rough*.85+grain*.10-.05,0,1));
  const slope=Math.hypot(dx,dz);
  const shale=mix(shade(r.stone,.69),shade(r.stone,1.09),noise(x*.26+z*.11,z*.31,97));
  c=mix(c,shale,smooth(.35,1.23,slope)*.96);
  if(r.id===2 || r.id===5) c=mix(c,rgb('e0ecec'),smooth(r.id===2?36:14,r.id===2?66:32,y)*(1-smooth(.72,1.4,slope)));
  if(r.id===1) c=mix(rgb('a5ccc1'),c,smooth(r.waterline-4,r.waterline+.8,y));
  if(r.id===0 || r.id===3) c=mix(mix(r.tone,r.stone,.6),c,smooth(r.waterline-.3,r.waterline+2,y));
  if(r.id===4) c=mix(c,rgb('8d984f'),(1-smooth(r.waterline,r.waterline+3.5,y))*.65);
  const trail=(1-smooth(1.35,2.9,pathDistance(x,z)))*.68;
  const plaza=(1-smooth(4.5,8,Math.hypot(x-17,z+40)))*.55;
  c=mix(c,mix(r.dry,rgb('af8456'),.49),Math.max(trail,plaza));
  return shade(c,.81+clamp((.60-dx*.48+dz*.43)/Math.hypot(1,dx,dz),-.22,1)*.23);
}

class Mesh {
  constructor(){this.values=[];this.material=0}
  tri(a,b,c,color,lit=true,fx=this.material) {
    let rgbValue=color;
    if(lit) {
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      rgbValue=shade(color,.86+.14*clamp((-.54*nx+.62*ny-.57*nz)/(Math.hypot(nx,ny,nz)||1),-.50,1));
    }
    this.vertex(a,rgbValue,fx);this.vertex(b,rgbValue,fx);this.vertex(c,rgbValue,fx);
  }
  vertex(p,c,fx=0){this.values.push(p[0],p[1],p[2],c[0],c[1],c[2],fx)}
  quad(a,b,c,d,color,lit=true,fx=this.material){this.tri(a,b,c,color,lit,fx);this.tri(a,c,d,color,lit,fx)}
  form(x,y,z,rx,h,rz,top,c,sides=7,angle=0,dx=0,dz=0) {
    for(let i=0;i<sides;i++) {
      const a=angle+i*TAU/sides,b=angle+(i+1)*TAU/sides;
      const p=[Math.cos(a)*rx,Math.sin(a)*rz],q=[Math.cos(b)*rx,Math.sin(b)*rz];
      const pa=[x+p[0],y,z+p[1]],pb=[x+q[0],y,z+q[1]];
      const pc=[x+q[0]*top+dx,y+h,z+q[1]*top+dz],pd=[x+p[0]*top+dx,y+h,z+p[1]*top+dz];
      this.quad(pa,pd,pc,pb,c);
      if(top>0)this.tri(pd,[x+dx,y+h,z+dz],pc,c);
    }
  }
  pick(x,y,z,sx,sy,sz,c,a=0) {
    this.form(x,y,z,sx,sy*.68,sz,.64,c,7,a,0,0);
    this.form(x,y+sy*.68,z,sx*.64,sy*.32,sz*.64,.22,c,7,a);
  }
  ellipsoid(center,radii,color,angle=0,columns=11,rings=6) {
    const [x,y,z]=center,[rx,ry,rz]=radii,co=Math.cos(angle),si=Math.sin(angle);
    const vertices=[];
    for(let j=0;j<=rings;j++){
      const v=j*Math.PI/rings,sy=Math.cos(v),rs=Math.sin(v);
      for(let i=0;i<=columns;i++){
        const a=i*TAU/columns,sx=Math.cos(a)*rs,sz=Math.sin(a)*rs;
        const nx=sx*co-sz*si,nz=sx*si+sz*co;
        const p=[x+sx*rx*co-sz*rz*si,y+sy*ry,z+sx*rx*si+sz*rz*co];
        const c=shade(color,.83+.21*clamp((-.54*nx+.62*sy-.57*nz),-.62,1));
        vertices.push([p,c]);
      }
    }
    for(let j=0;j<rings;j++)for(let i=0;i<columns;i++){
      const a=j*(columns+1)+i,b=a+columns+1;
      for(const k of [a,b,a+1,a+1,b,b+1])this.vertex(...vertices[k],this.material);
    }
  }
  box(x,y,z,w,h,d,c,a=0) {
    const co=Math.cos(a),si=Math.sin(a);
    const p=(u,v,t)=>[x+u*co+t*si,y+v,z-u*si+t*co];
    const A=p(-w/2,0,-d/2),B=p(w/2,0,-d/2),C=p(w/2,0,d/2),D=p(-w/2,0,d/2);
    const E=p(-w/2,h,-d/2),F=p(w/2,h,-d/2),G=p(w/2,h,d/2),H=p(-w/2,h,d/2);
    this.quad(A,E,F,B,c);this.quad(B,F,G,C,c);this.quad(C,G,H,D,c);this.quad(D,H,E,A,c);
    this.quad(E,H,G,F,c);
  }
  segment(a,b,r,s,c,sides=5) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1;
    let u=Math.abs(dy/len)>.93?[1,0,0]:[dz,0,-dx];
    const l=Math.hypot(...u)||1;u=u.map(n=>n/l);
    const v=[(dy*u[2]-dz*u[1])/len,(dz*u[0]-dx*u[2])/len,(dx*u[1]-dy*u[0])/len];
    const point=(p,rad,i)=>p.map((n,j)=>n+rad*(u[j]*Math.cos(i*TAU/sides)+v[j]*Math.sin(i*TAU/sides)));
    for(let i=0;i<sides;i++)this.quad(point(a,r,i),point(a,r,i+1),point(b,s,i+1),point(b,s,i),c);
  }
}
function canopyShade(trees,x,z) {
  let shadow=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++) {
    const tree=trees.get((Math.floor((x-2)/6)+i)+':'+(Math.floor((z-2)/6)+j));
    if(!tree)continue;
    const [tx,tz,s]=tree,dx=x-tx,dz=z-tz;
    const along=.78*dx+.62*dz, across=.62*dx-.78*dz;
    const canopy=Math.hypot((along-s*.47)*.58,across*.96)/s;
    const trunk=Math.hypot(Math.min(along,0),across*2.8)/s;
    shadow=Math.max(shadow,(1-smooth(.21,.36,canopy))*.12,(1-smooth(.02,.075,trunk))*(1-smooth(s*.21,s*.44,along))*.11);
  }
  return 1-shadow;
}
function buildTerrain(r,cx,cz,trees) {
  const mesh=new Mesh();
  const layers=[[48,1.5],[108,3],[216,6],[432,12],[864,24],[1536,48]];
  let inside=0;
  for(const [radius,step] of layers) {
    const points=new Map();
    const vertex=(x,z)=>{
      const key=x+':'+z;
      if(points.has(key))return points.get(key);
      const wx=cx+x,wz=cz+z,y=land(r,wx,wz)-Math.min(130,(wx*wx+wz*wz)/12742000);
      const dx=(land(r,wx+.85,wz)-land(r,wx-.85,wz))/1.7;
      const dz=(land(r,wx,wz+.85)-land(r,wx,wz-.85))/1.7;
      const color=groundColor(r,wx,wz,y,dx,dz);
      const near=x*x+z*z<151*151?canopyShade(trees,wx,wz):1;
      const item=[[wx,y,wz],shade(color,near),3];
      points.set(key,item);return item;
    };
    for(let z=-radius;z<radius;z+=step)for(let x=-radius;x<radius;x+=step) {
      if(x>=-inside&&x+step<=inside&&z>=-inside&&z+step<=inside)continue;
      const a=vertex(x,z),b=vertex(x+step,z),c=vertex(x+step,z+step),d=vertex(x,z+step);
      const edges=[];
      if(inside&&z===inside&&x>=-inside&&x<inside) edges.push([a,vertex(x+step*.5,z),b,c,d]);
      else if(inside&&z+step===-inside&&x>=-inside&&x<inside) edges.push([c,vertex(x+step*.5,z+step),d,a,b]);
      else if(inside&&x===inside&&z>=-inside&&z<inside) edges.push([d,vertex(x,z+step*.5),a,b,c]);
      else if(inside&&x+step===-inside&&z>=-inside&&z<inside) edges.push([b,vertex(x+step,z+step*.5),c,d,a]);
      if(edges.length) {
        const [p,m,q,u,v]=edges[0];
        for(const item of [p,m,v,m,u,v,m,q,u])mesh.vertex(...item);
      } else for(const item of [a,d,b,b,d,c])mesh.vertex(...item);
    }
    inside=radius;
  }
  return mesh;
}
function plant(mesh,r,x,y,z,size,a,distant) {
  if(distant) {
    const broad=r.id===3||r.id===1||r.id===4;
    mesh.form(x,y,z,size*.069,size*.86,size*.069,.58,rgb('675443'),4,a);
    mesh.form(x,y+size*.42,z,size*.34,size*.69,size*.34,broad?.52:0,r.leaf,5,a);
    if(!broad)mesh.form(x,y+size*.65,z,size*.23,size*.62,size*.24,0,shade(r.leaf,1.14),5,a);
    return;
  }
  const trunk=rgb(r.id===1?'8c795a':'655647'),leaf=r.leaf;
  mesh.material=7;
  if(r.id===1 || r.id===4 || (r.id===3&&a<2.3)) {
    const bend=Math.cos(a)*size*.24, lean=Math.sin(a)*size*.24;
    mesh.form(x,y,z,size*.09,size,size*.09,.55,trunk,6,a,bend,lean);
    mesh.material=8.35;
    for(let i=0;i<8;i++) {
      const t=i*TAU/8+a,dx=Math.cos(t),dz=Math.sin(t), wx=x+bend,wz=z+lean,wy=y+size;
      mesh.quad([wx,wy,wz],[wx+(dx*.48+dz*.13)*size,wy+size*.14,wz+(dz*.48-dx*.13)*size],
        [wx+dx*size*.94,wy-size*.28,wz+dz*size*.94],
        [wx+(dx*.48-dz*.13)*size,wy+size*.08,wz+(dz*.48+dx*.13)*size],shade(leaf,.8+(i%4)*.13));
    }
  } else if(r.id===3) {
    mesh.form(x,y,z,size*.105,size*.89,size*.11,.52,trunk,7,a);
    mesh.material=8.25;
    for(let i=0;i<5;i++) {
      const u=i*TAU/5+a,dx=Math.sin(u)*size*.44,dz=Math.cos(u)*size*.44;
      mesh.segment([x,y+size*.53,z],[x+dx,y+size*.84,z+dz],size*.048,size*.027,trunk);
      mesh.pick(x+dx,y+size*.77,z+dz,size*.48,size*.4,size*.46,shade(leaf,.84+i*.072),u);
    }
  } else {
    const leanX=Math.cos(a)*size*.09,leanZ=Math.sin(a)*size*.09;
    mesh.form(x,y-.08,z,size*.051,size*1.11,size*.055,.15,trunk,8,a,leanX,leanZ);
    for(let i=0;i<6;i++){
      const t=i/6, h=size*(.28+t*.76);
      const px=x+leanX*t,pz=z+leanZ*t;
      for(let j=0;j<8;j++){
        const angle=a+j*TAU/8+i*.63+(hash(i,j,22)-.5)*.28;
        const dx=Math.cos(angle),dz=Math.sin(angle);
        const radius=size*(.36-t*.265)*(.73+hash(i,j+Math.floor(a*20),13)*.43);
        const lift=size*(.105+.051*(1-t));
        const root=[px,y+h+lift,pz];
        const tip=[px+dx*radius,y+h-lift*(.20+hash(i,j,39)*.48),pz+dz*radius];
        const left=[px+(dx*.57+dz*.38)*radius,y+h+lift*.095,pz+(dz*.57-dx*.38)*radius];
        const right=[px+(dx*.57-dz*.36)*radius,y+h+lift*.11,pz+(dz*.57+dx*.36)*radius];
        const ridge=[px+dx*.54*radius,y+h+lift*.55,pz+dz*.54*radius];
        const c=shade(leaf,.78+t*.25+hash(i,j,28)*.26);
        const face=(a,b,d,color,sways)=>{
          mesh.vertex(a,color,8+sways[0]);
          mesh.vertex(b,color,8+sways[1]);
          mesh.vertex(d,color,8+sways[2]);
        };
        face(root,left,ridge,c,[.14,.74,.39]);
        face(ridge,left,tip,shade(c,.88),[.39,.74,.97]);
        face(root,ridge,right,shade(c,1.09),[.14,.39,.75]);
        face(ridge,tip,right,shade(c,1.14),[.39,.97,.75]);
        if(r.id===5&&j%2===0) {
          const snow=rgb('d8e9e5');
          mesh.tri([root[0],root[1]+.025,root[2]],[ridge[0],ridge[1]+.035,ridge[2]],[right[0],right[1]+.025,right[2]],snow,false,8.32);
        }
      }
    }
    mesh.material=8.50;
    mesh.form(x+leanX,y+size*.99,z+leanZ,size*.105,size*.36,size*.112,.018,shade(leaf,1.14),8,a,leanX*.15,leanZ*.15);
  }
  mesh.material=0;
}
function blade(mesh,x,y,z,a,h,w,curve,color) {
  const dx=Math.cos(a),dz=Math.sin(a), mid=[x+dx*curve*.24,y+h*.62,z+dz*curve*.24];
  const baseA=[x+dz*w,y-.045,z-dx*w],baseB=[x-dz*w,y-.045,z+dx*w];
  const midA=[mid[0]+dz*w*.55,mid[1],mid[2]-dx*w*.55],midB=[mid[0]-dz*w*.55,mid[1],mid[2]+dx*w*.55];
  const tip=[x+dx*curve,y+h,z+dz*curve], low=shade(color,.73),high=shade(color,1.21);
  for(const [point,c,sway] of [[baseA,low,.01],[baseB,low,.01],[midA,color,.37],[midA,color,.37],[baseB,low,.01],[midB,color,.37],[midA,color,.37],[midB,color,.37],[tip,high,1]])mesh.vertex(point,c,sway);
}
function flower(mesh,x,y,z,h,p) {
  const sage=rgb('698b45'), petal=rgb(p<.008?'efd06c':p<.016?'ecb5bf':'b8a0d3');
  mesh.segment([x,y,z],[x+.04,y+h,z+.08],.016,.009,sage,4);
  blade(mesh,x,y+h*.43,z,.9,h*.21,.036,.12,sage);
  const top=[x+.04,y+h,z+.08];
  for(let j=0;j<5;j++){
    const a=j*TAU/5,b=a+.53, k=.065;
    mesh.tri(top,[top[0]+Math.cos(a)*k,top[1]+.041,top[2]+Math.sin(a)*k],[top[0]+Math.cos(b)*k,top[1]+.028,top[2]+Math.sin(b)*k],shade(petal,.81+j*.06),false,.8);
  }
}
function fronds(mesh,x,y,z,a,size,color) {
  for(let j=0;j<7;j++){
    const t=a+j*TAU/7,dx=Math.cos(t),dz=Math.sin(t);
    const stem=(m,h)=>[x+dx*size*m,y+size*h,z+dz*size*m];
    for(let k=1;k<=5;k++){
      const m=k*.16,h=Math.sin(m*2.46)*.54;
      const c=shade(color,.73+k*.074), a=stem(m-.11,h*.65),b=stem(m+.11,h);
      for(const side of [-1,1]){
        const w=side*.18*(1.05-m);
        const tip=[x+size*(dx*(m-.09)+dz*w),y+size*(h+.07),z+size*(dz*(m-.09)-dx*w)];
        mesh.tri(a,b,tip,c,false,.79);
      }
    }
  }
}
function buildFlora(r,cx,cz) {
  const mesh=new Mesh(),trees=new Map();
  for(let j=-30;j<=30;j++)for(let i=-30;i<=30;i++) {
    const u=Math.floor(cx/6)+i,v=Math.floor(cz/6)+j;
    const x=(u+hash(u,v,r.id+3))*6,z=(v+hash(u,v,r.id+7))*6;
    const distance=Math.hypot(x-cx,z-cz);
    const distant=distance>87;
    const y=land(r,x,z),chance=hash(u,v,80+r.id), groves=noise(x*.022,z*.022,r.id+59);
    if(distant&&hash(u,v,91)<smooth(87,220,distance)*.64)continue;
    if(y<r.waterline+.32 || Math.hypot(x-17,z+40)<(r.id===3||r.id===4?39:27) || pathDistance(x,z)<4.5)continue;
    if(WILDLIFE.some(p=>Math.hypot(x-p.x,z-p.z)<8)||dockAt(r,x,z))continue;
    const f=FALLS[r.id];
    if(f&&Math.hypot(x-f.x,z-f.z-1)<f.width*.95)continue;
    const threshold=[.71,.9,.88,.6,.97,.985][r.id]-Math.max(0,groves-.5)*.47;
    const isDryOasis=r.id===4&&Math.hypot(x-43,z+29)<31;
    if((chance>threshold&&(r.id!==4&&r.id!==5||groves>.67)) || (isDryOasis&&chance>.58)) {
      const s=3.7+6.5*hash(u,v,17);
      if(y<45) {
        const size=r.id===3?s*1.35:s;
        plant(mesh,r,x,y,z,size,hash(u,v,69)*TAU,distant);
        if(distance<165)trees.set(u+':'+v,[x,z,size]);
      }
    } else if(chance<.11 || r.id===2&&chance<.22) {
      const s=.20+1.05*hash(u,v,55)**2;
      mesh.material=6;
      mesh.pick(x,y-.12,z,s*1.45,s*.89,s,shade(r.stone,.8+hash(u,v,31)*.34),chance*55);
      mesh.material=0;
    }
  }
  for(let j=-45;j<=45;j++)for(let i=-45;i<=45;i++) {
    const u=Math.floor(cx/1.8)+i,v=Math.floor(cz/1.8)+j;
    const x=(u+hash(u,v,83))*1.8,z=(v+hash(u,v,84))*1.8;
    const y=land(r,x,z),p=hash(u,v,r.id+80),distance=Math.hypot(x-cx,z-cz);
    const patch=noise(x*.13,z*.13,23+r.id);
    const cover=[.78,.30,.32,.83,.13,.20][r.id]*lerp(.62,1.22,patch);
    if(p>cover||y<r.waterline+.13||y>47||pathDistance(x,z)<1.95||Math.hypot(x-17,z+40)<11||dockAt(r,x,z))continue;
    const c=mix(r.tone,r.leaf,.39+patch*.28);
    const color=shade(c,(.78+hash(u,v,19)*.49)*canopyShade(trees,x,z));
    const near=distance<47;
    const shoreline=y<r.waterline+1.9 && (r.id===0||r.id===1||r.id===3);
    const size=(.18+hash(u,v,11)**1.64*.62)*(shoreline?1.26:1);
    const count=near?5:3;
    for(let k=0;k<count;k++) {
      const a=hash(u,v,k+15)*TAU,s=size*(.36+.64*k/(count-1));
      if(near)blade(mesh,x+Math.sin(a)*.14,y,z+Math.cos(a)*.14,a,s,.035+s*.046,.17+s*.48,color);
      else mesh.tri([x-Math.cos(a)*.078,y-.06,z-Math.sin(a)*.078],[x+Math.cos(a)*.078,y-.06,z+Math.sin(a)*.078],[x+Math.sin(a)*s*.41,y+s,z-Math.cos(a)*s*.41],color,false,.59);
    }
    if(distance<26&&p<.29&&(r.id===0||r.id===3)){
      const gx=x-.43+hash(u,v,120)*.78,gz=z-.38+hash(u,v,121)*.64;
      const gy=land(r,gx,gz);
      for(let k=0;k<4;k++)blade(mesh,gx,gy,gz,hash(u,v,51+k)*TAU,.21+size*.46,.035,.16+size*.39,shade(color,1.10));
    }
    if(distance<26&&p<.62&&(r.id===0||r.id===3||r.id===2)){
      for(let k=0;k<6;k++){
        const gx=x+(hash(u,v,140+k)-.5)*1.44,gz=z+(hash(u,v,155+k)-.5)*1.50;
        const gy=land(r,gx,gz);
        if(gy<r.waterline+.16)continue;
        const h=.105+hash(u,v,163+k)*.195, a=hash(u,v,183+k)*TAU;
        const grass=mix(color,r.dry,hash(u,v,197+k)*.26);
        blade(mesh,gx,gy,gz,a,h,.014+hash(u,v,207+k)*.016,.05+h*.40,grass);
      }
    }
    if(near&&p<.037&&r.id!==5&&r.id!==4){
      const h=size*.82+.23;
      flower(mesh,x+.18,y,z+.24,h,p);
      if(patch>.53){flower(mesh,x-.08,y,z+.37,h*.69,p);flower(mesh,x+.33,y,z+.09,h*.86,p)}
    }
    if(near&&(r.id===3||r.id===0)&&(p<.035&&patch>.49||shoreline&&p<.16)){
      fronds(mesh,x-.23,y,z+.19,hash(u,v,27)*TAU,.48+hash(u,v,29)*.67,shade(r.leaf,1.11));
    }
  }
  return {mesh,trees};
}

const VILLAGE=[[7,-40,5.8,5,.15],[21,-49,7,6,-.17],[27,-34,6,5,.32],[7,-54,4.9,4,-.20],[32,-50,5,4,.15]];
const CITY_BLOCK=[[34,-28,8,6,0],[39,-38,8,7,0],[14,-59,8,7,0],[-3,-50,7,6,0],[-6,-34,6,7,0],[31,-62,7,6,0],[9,-27,6,5,.18],[42,-53,7,6,0],[3,-65,8,7,.18]];
function buildings(r) {
  if(r.id===3||r.id===4)return [...VILLAGE,...CITY_BLOCK];
  if(r.id===2)return [...VILLAGE,[-2,-46,8,5,-.26],[15,-58,10,5,.12]];
  if(r.id===1)return [...VILLAGE,[34,-20,6,5,.28],[43,-32,7,5,-.12]];
  if(r.id===5)return [[5,-41,9,5,0],[20,-48,13,6,0],[29,-36,9,5,0],[0,-55,8,5,0],[31,-53,9,5,0]];
  return VILLAGE;
}
function building(mesh,r,x,z,w,d,a,index) {
  const y=land(r,x,z)-.17, id=r.id, stilt=id===1||id===3, lift=stilt?1.2:0;
  mesh.material=id===2||id===4?6:7;
  const h=id===5?2.45:2.6+(index%3)*.38;
  const wall=rgb(['b49c6f','e9cf9a','95958a','a49261','cc9b69','a0b4b1'][id]);
  const frame=rgb(['695345','556d6a','5f625a','594836','9c6849','596d71'][id]);
  const roof=rgb(['49665b','4d8492','656d77','675a47','b17b55','829da0'][id]);
  const co=Math.cos(a),si=Math.sin(a), at=(u,v,t)=>[x+u*co+t*si,y+v,z-u*si+t*co];
  const box=(u,v,t,ww,hh,dd,cc)=>{const p=at(u,v,t);mesh.box(...p,ww,hh,dd,cc,a)};
  if(stilt) {
    for(const u of [-w*.40,w*.40])for(const t of [-d*.36,d*.36])box(u,-.35,t,.28,lift+.35,.28,frame);
    for(let k=0;k<5;k++)box(0,k*.24,d*.5+1.35-k*.28,1.35,.24,.42,frame);
    box(0,lift-.24,.3,w+.4,.24,d+1.05,frame);
  }
  box(0,lift,0,w,h,d,wall);
  if(id===0||id===3||id===5){
    for(let k=0;k<10;k++){
      const yy=lift+.15+(h-.21)*k/10;
      box(0,yy,d*.501,w-.02,.022,.023,shade(wall,.76));
      box(-w*.501,yy,0,.023,.022,d-.02,shade(wall,.71));
      box(w*.501,yy,0,.023,.022,d-.02,shade(wall,.79));
    }
    for(const sx of [-1,1])for(const sz of [-1,1])box(sx*w*.484,lift,sz*d*.476,.125,h,.146,frame);
  }
  if(id===2){
    for(let j=0;j<6;j++)for(let k=0;k<6;k++){
      const u=-w*.42+(j+(k%2)*.29)*w*.15,t=lift+.08+k*h*.16;
      const tint=shade(wall,.83+hash(j,k,13)*.35);
      box(u,t,d*.505,w*.128,h*.12,.075,tint);
    }
  }
  if(id===4) {
    box(0,lift+h,0,w+.28,.27,d+.23,roof);
    for(const u of [-w*.46,w*.46])box(u,lift+h+.21,0,.24,.41,d+.25,wall);
    box(0,lift+h+.21,-d*.46,w,.41,.24,wall);
    if(index%2===1)box(-w*.22,lift+h+.25,-d*.2,w*.3,.92,d*.37,shade(wall,1.06));
    const cloth=rgb('a75242');
    mesh.quad(at(-w*.46,lift+1.84,d*.51),at(w*.46,lift+1.84,d*.51),at(w*.46,lift+1.63,d*.84),at(-w*.46,lift+1.63,d*.84),cloth);
    for(const u of [-w*.41,w*.41])box(u,lift,d*.81,.10,1.65,.10,frame);
  } else {
    const e=lift+h-.01,ridge=e+(id===0?1.85:id===5?.92:1.35),ww=w/2+.40,dd=d/2+.42;
    const A=at(-ww,e,-dd),B=at(ww,e,-dd),C=at(ww,e,dd),D=at(-ww,e,dd),E=at(0,ridge,-dd),F=at(0,ridge,dd);
    mesh.quad(A,D,F,E,roof);mesh.quad(B,E,F,C,shade(roof,.88));
    mesh.tri(A,E,B,frame);mesh.tri(D,C,F,shade(wall,.88));
    for(let k=0;k<7;k++) {
      const t=lerp(-dd,dd,k/6);
      mesh.segment(at(-ww,e+.025,t),at(0,ridge+.025,t),.034,.035,shade(roof,.70));
      mesh.segment(at(ww,e+.025,t),at(0,ridge+.025,t),.034,.035,shade(roof,.70));
    }
    for(const side of [-1,1]){
      mesh.segment(at(side*ww,e-.037,-dd),at(side*ww,e-.037,dd),.075,.075,frame,5);
      mesh.segment(at(side*ww,e-.019,dd),at(0,ridge+.014,dd),.060,.063,frame,6);
    }
    if(id===0||id===5){
      box(0,lift+h-.04,d*.507,w,.102,.14,frame);
      box(0,lift+h+.31,d*.505,.115,ridge-(lift+h)-.41,.13,frame);
      box(0,lift+h+.31,d*.545,.54,.45,.085,shade(wall,.70));
      box(0,lift+h+.38,d*.556,.34,.31,.045,shade(frame,.80));
    }
    if(id===2||id===5)box(w*.18,lift+h*.76,-d*.18,.56,2.0,.57,frame);
    if(id!==2)for(const u of [-w*.46,w*.46])box(u,lift,d*.51,.15,h,.14,frame);
  }
  mesh.material=7;
  box(0,lift,d*.507,.94,1.78,.085,frame);
  for(const u of [-w*.31,w*.31]) {
    box(u,lift+1.0,d*.508,.59,.77,.09,frame);
    box(u,lift+1.09,d*.52,.42,.53,.08,rgb(id===5?'e4b978':'d6bc78'));
    box(u,lift+1.09,d*.534,.049,.53,.08,frame);
    box(u,lift+1.33,d*.534,.44,.055,.08,frame);
    box(u,lift+.965,d*.54,.71,.10,.22,frame);
    if(id===0||id===3||id===5){
      for(const side of [-1,1]){
        box(u+side*.411,lift+1.05,d*.518,.189,.65,.077,shade(roof,side===1?1.12:.89));
        box(u+side*.411,lift+1.35,d*.531,.198,.038,.078,frame);
      }
    }
  }
  mesh.material=0;
}
function buildSettlement(r) {
  const mesh=new Mesh();
  for(const [index,coords] of buildings(r).entries())building(mesh,r,...coords,index);
  const x=SETTLEMENT.x,z=SETTLEMENT.z,y=land(r,x,z);
  mesh.form(x,y-.1,z,1.15,.55,1.15,1,r.stone,8);
  mesh.form(x,y+.44,z,.46,1.44,.46,.57,shade(r.stone,1.1),6);
  mesh.pick(x,y+1.86,z,.48,.90,.48,rgb('e1c986'),.22);
  for(const [px,pz] of [[3,-11],[9,-28],[23,-47],[36,-56]]) {
    const py=land(r,px,pz),wood=rgb('775d42');
    mesh.box(px,py-.1,pz,.14,1.85,.14,wood);
    mesh.box(px+.29,py+1.39,pz,.71,.26,.12,wood,.26);
  }
  if(r.id===2) {
    for(let i=0;i<16;i++) {
      const wx=-10+i*2.3,wz=-60+Math.cos(i*.16)*3,wy=land(r,wx,wz)-.23;
      mesh.box(wx,wy,wz,2.34,.96,.83,r.stone,.08);
      if(i%4===0)mesh.box(wx,wy+.91,wz,.78,.73,.91,r.stone,.08);
    }
  }
  if(r.id===1) {
    const dock=rgb('8c7456');
    const level=land(r,43,-25)+.04;
    for(let i=0;i<22;i++) {
      const dx=43+i*.75,dz=-25;
      mesh.box(dx,level,dz,.72,.13,2.1,dock);
      if(i%3===0)for(const s of [-1,1])mesh.box(dx,land(r,dx,dz+s*.89)-.27,dz+s*.89,.16,Math.max(.5,level-land(r,dx,dz+s*.89)+.40),.16,shade(dock,.71));
    }
  }
  if(r.id===3||r.id===4) {
    const textile=rgb(r.id===3?'a9a96c':'bb6849'), poles=rgb('7e5e43');
    for(const wz of [-31,-45,-54]) {
      const wx=r.id===3?30:11,wy=land(r,wx,wz);
      const corners=[[-1.65,-1.25],[1.65,-1.25],[1.65,1.25],[-1.65,1.25]];
      const cloth=corners.map(([dx,dz])=>[wx+dx,wy+2.2+(dz*.18),wz+dz]);
      corners.forEach(([dx,dz],i)=>{
        const py=land(r,wx+dx,wz+dz);
        mesh.box(wx+dx,py-.13,wz+dz,.10,cloth[i][1]-py+.13,.10,poles);
      });
      mesh.quad(...cloth,textile,false);
    }
  }
  if(r.id===5) {
    const wood=rgb('635e55');
    for(let i=0;i<13;i++) {
      const wx=-3+i*2.1,wz=-23+Math.cos(i*.3)*2,wy=land(r,wx,wz)-.08;
      mesh.box(wx,wy,wz,.15,1.10,.15,wood);
      if(i!==6&&i!==7)mesh.box(wx-1,wy+.52,wz,2,.14,.13,wood,i*.035);
    }
  }
  return mesh;
}
