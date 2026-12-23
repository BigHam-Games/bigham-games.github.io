'use strict';

function waterMesh(r,cx,cz) {
  const mesh=new Mesh(), step=3, reach=132, far=1450, y=r.waterline;
  const shallow=mix(r.dry,rgb('55b5ab'),.64);
  const deep=shade(r.water,.70), points=new Map(), wet=new Map();
  const vertex=(x,z)=>{
    const key=x+':'+z;
    if(points.has(key))return points.get(key);
    const wx=x+cx,wz=z+cz,depth=Math.max(0,y-land(r,wx,wz));
    const color=mix(shallow,deep,smooth(0,6.5,depth));
    const p=[[wx,y,wz],color,2+.40*smooth(0,1.45,depth)];
    points.set(key,p);
    return p;
  };
  for(let x=-reach;x<reach;x+=step)for(let z=-reach;z<reach;z+=step){
    const a=vertex(x,z),b=vertex(x,z+step),c=vertex(x+step,z+step),d=vertex(x+step,z);
    if([a,b,c,d].every(p=>p[2]===2))continue;
    const px=Math.floor(x/12)*12+6,pz=Math.floor(z/12)*12+6;
    wet.set(px+':'+pz,[cx+px,cz+pz]);
    for(const point of [a,b,c,a,c,d])mesh.vertex(...point);
  }
  const outer=(x0,z0,x1,z1)=>mesh.quad([cx+x0,y,cz+z0],[cx+x0,y,cz+z1],[cx+x1,y,cz+z1],[cx+x1,y,cz+z0],deep,false,2.4);
  outer(-far,-far,-reach,far);outer(reach,-far,far,far);outer(-reach,-far,reach,-reach);outer(-reach,reach,reach,far);
  mesh.patches=[...wet.values()];
  return mesh;
}

function buildDocks(mesh,r) {
  mesh.material=7;
  const oak=rgb('947452'), endgrain=rgb('624f40');
  for(const dock of HARBORS[r.id]?.docks??[]) {
    const n=Math.ceil((dock.end-dock.x)/.49),step=(dock.end-dock.x)/n;
    for(let i=0;i<n;i++) {
      const x=dock.x+i*step,z=dock.z,w=dock.width/2;
      const y=dockHeight(r,dock,x),next=dockHeight(r,dock,x+step);
      const color=shade(oak,.72+hash(i,r.id,75)*.37);
      const a=[x,y,z-w],b=[x,y,z+w],c=[x+step-.017,next,z+w],d=[x+step-.017,next,z-w];
      mesh.quad(a,b,c,d,color,false);
      mesh.quad(b,[x,y-.14,z+w],[d[0],next-.14,z+w],c,endgrain,false);
      mesh.quad(a,d,[d[0],next-.14,z-w],[x,y-.14,z-w],endgrain,false);
    }
    for(let x=dock.x+1;x<dock.end;x+=4.1) {
      for(const s of [-1,1]){
        const z=dock.z+s*(dock.width/2-.18);
        const bottom=Math.max(r.waterline-4.3,land(r,x,z)-.12);
        const y=dockHeight(r,dock,x);
        if(bottom<y+.38)mesh.form(x,bottom,z,.135,y-bottom+.38,.135,.86,endgrain,7);
        mesh.form(x,y+.19,z,.155,.065,.155,.94,rgb('b69a70'),7);
        mesh.form(x,y+.275,z,.14,.038,.14,.94,rgb('c0ad8a'),7);
      }
    }
    const x=dock.end-.65,y=dockHeight(r,dock,x),z=dock.z;
    for(const zz of [-.32,.32])mesh.box(x,y-.09,z+zz,.23,.32,.115,endgrain);
    mesh.box(x,y+.24,z,.25,.09,.86,shade(oak,.78));
    for(let i=0;i<3;i++)mesh.box(dock.x+1.2+i*.44,dockHeight(r,dock,dock.x+1.2+i*.44),dock.z-dock.width*.34,.39,.26,.44,shade(oak,.84+i*.07));
  }
  mesh.material=0;
}

function buildClothier(mesh,r) {
  const {x,z}=CLOTHIER, y=land(r,x,z), wood=rgb('66513c');
  const outfit=OUTFITS[r.id+1],cloth=rgb(outfit.cloak),trim=rgb(outfit.trim);
  for(const dx of [-.80,.80])mesh.box(x+dx,y-.08,z,.115,2.39,.115,wood);
  mesh.box(x,y+2.16,z,1.74,.112,.12,wood);
  mesh.box(x,y+.04,z+.16,1.43,.37,.68,shade(wood,1.22));
  for(const [i,dx] of [-.45,0,.45].entries()){
    const u=x+dx,top=y+2.09,end=y+1.15+(i%2)*.16, v=z-.11;
    const color=i===1?trim:shade(cloth,.88+i*.11);
    mesh.quad([u-.17,top,v],[u+.17,top,v],[u+.21,end,v-.13],[u-.21,end,v-.13],color,false);
    mesh.quad([u-.22,end+.13,v-.11],[u+.22,end+.13,v-.11],[u+.21,end,v-.13],[u-.21,end,v-.13],i===1?cloth:trim,false);
  }
  mesh.box(x+.54,y+.44,z+.28,.39,.10,.39,cloth);
  mesh.box(x-.49,y+.44,z+.20,.47,.07,.31,trim);
}

function buildFalls(mesh,r) {
  const f=FALLS[r.id];
  if(!f)return;
  const {x,z,height:h,width:w}=f,y=r.waterline;
  const stages=[[-9,h+.02,.78],[-3.35,h+.05,.99],[-2.12,h-.06,.97],[-1.14,h-.65,.94],[.18,h*.69,.89],[1.62,h*.34,1.04],[3.42,.035,1.38]];
  for(let i=1;i<stages.length;i++){
    const [az,ay,aw]=stages[i-1],[bz,by,bw]=stages[i];
    for(let j=0;j<24;j++){
      const u=(j/24-.5)*w,v=((j+1)/24-.5)*w;
      const point=(s,d,h,k)=>[x+s*k,y+h+Math.sin(s*5.1)*.065,z+d+Math.sin(s*2.9)*.095];
      const c=mix(rgb('64aeb2'),rgb('edfbf1'),.19+hash(j,i,22)*.43);
      mesh.quad(point(u,az,ay,aw),point(v,az,ay,aw),point(v,bz,by,bw),point(u,bz,by,bw),c,false,4);
    }
  }
  for(let j=0;j<36;j++) {
    const s=j<18?-1:1;
    const wx=x+s*(w*.75+hash(j,4,61)*6),wz=z-1+hash(j,8,61)*6.8;
    const wy=land(r,wx,wz), size=.28+hash(j,4,62)*1.3;
    mesh.pick(wx,wy-size*.45,wz,size*1.14,size,size*.81,shade(r.stone,.61+hash(j,4,9)*.48),j*2.4);
  }
}

function drawBoat(mesh,boat,y,time) {
  const blend=boat.occupant?Math.sin(time*1.35)*.037:Math.sin(time*1.6+boat.z)*.045;
  const keel=y-.23+blend, gunwale=y+.49+blend, floor=y+.15+blend;
  const p=local(boat.x,0,boat.z,boat.heading), wood=rgb('9e784e'), dark=rgb('5e4837'), paint=rgb(boat.paint);
  const stations=[[-2.12,0,.19],[-1.63,.48,.055],[-.92,.76,.0],[.06,.85,.0],[.97,.74,.025],[1.59,.59,.09],[1.70,.43,.115]];
  for(let i=1;i<stations.length;i++) {
    const [a,u,l]=stations[i-1],[b,v,k]=stations[i];
    mesh.quad(p(-u*.72,floor,a),p(u*.72,floor,a),p(v*.72,floor,b),p(-v*.72,floor,b),shade(wood,.78+i*.042),false);
    for(const s of [-1,1]) {
      mesh.quad(p(s*u*.48,keel+l,a),p(s*v*.48,keel+k,b),p(s*v,gunwale+k,b),p(s*u,gunwale+l,a),paint,false);
      mesh.quad(p(s*u,gunwale+l,a),p(s*v,gunwale+k,b),p(s*v*.93,gunwale+k-.085,b),p(s*u*.93,gunwale+l-.085,a),shade(wood,1.26),false);
      mesh.quad(p(s*u*.72,floor,a),p(s*u*.93,gunwale+l-.085,a),p(s*v*.93,gunwale+k-.085,b),p(s*v*.72,floor,b),dark,false);
      mesh.segment(p(s*u,gunwale+l,a),p(s*v,gunwale+k,b),.036,.036,shade(wood,1.16),5);
    }
  }
  const [a,w,l]=stations.at(-1);
  mesh.quad(p(-w,gunwale+l,a),p(w,gunwale+l,a),p(w*.48,keel+l,a),p(-w*.48,keel+l,a),paint);
  for(const zz of [-.65,.63]) {
    const seat=p(0,floor+.15,zz);
    mesh.box(...seat,1.32,.12,.26,wood,-boat.heading);
  }
  for(const side of [-1,1]){
    const swing=boat.occupant?Math.sin(time*5.8)*.48*Math.min(1,Math.abs(boat.speed)/3):0;
    const a=p(side*.18,y+.78,-.22+swing),b=p(side*.64,y+.48,.06),c=p(side*1.38,y+.10,.60-swing);
    if(boat.occupant){
      mesh.segment(a,b,.035,.032,wood);mesh.segment(b,c,.032,.025,wood);
      mesh.quad(p(side*1.34,y+.105,.50-swing),p(side*1.77,y+.06,.53-swing),p(side*1.71,y+.027,.80-swing),p(side*1.30,y+.09,.72-swing),shade(wood,1.07),false);
    }
  }
}

function ripples(mesh,x,z,y,heading,time,strength) {
  const p=local(x,y+.025,z,heading),color=rgb('bde4d6');
  for(let j=0;j<3;j++){
    const phase=(time*.58+j/3)%1;
    const length=.16+phase*.93;
    const r=.29+phase*(.54+strength*.32);
    for(let i=0;i<10;i++){
      const a=i*TAU/10,b=(i+1)*TAU/10;
      const pt=(t,s)=>p(Math.cos(t)*r*s,0,Math.sin(t)*r*s+length);
      mesh.quad(pt(a,1),pt(b,1),pt(b,.966),pt(a,.966),shade(color,.97-phase*.25),false,5);
    }
  }
}

function waterfallSpray(mesh,r,time,right,up) {
  const f=FALLS[r.id];
  if(!f)return;
  const y=r.waterline, white=rgb('d5f3ee');
  ripples(mesh,f.x,f.z+3.66,y,Math.PI,time*.7,1.26);
  for(let i=0;i<74;i++){
    const seed=hash(i,33,49),t=(time*(.41+seed*.38)+hash(i,45,86))%1;
    const x=f.x+(hash(i,45,3)-.5)*f.width*(.94+.51*t);
    const z=f.z+2.98+Math.pow(t,.6)*(1.1+seed*1.9);
    const height=y+.06+Math.sin(t*Math.PI)*(.38+seed*1.36);
    const width=.023+seed*.036;
    const at=(a,b)=>[x+right[0]*a+up[0]*b,height+up[1]*b,z+right[2]*a+up[2]*b];
    mesh.quad(at(-width,0),at(0,width*1.86),at(width,0),at(0,-width*1.05),shade(white,.82+seed*.16),false,5);
  }
}

function weatherAt(r,seconds) {
  const t=(seconds+(r.id===3?13:r.id===5?9:r.id===4?3:0))%105;
  const system=smooth(15,31,t)*(1-smooth(65,83,t));
  const shower=smooth(28,37,t)*(1-smooth(58,68,t));
  const glow=smooth(71,88,t)*(1-smooth(98,104,t));
  const dry=r.id===4, snow=r.id===2||r.id===5;
  const precipitation=shower*(dry?.10:r.id===3?.98:.84);
  const wind=.23+system*.58+Math.sin(seconds*1.7+r.id)*.06;
  const label=precipitation>.20?(snow?'Snow':precipitation>.58?'Rain':'Light rain'):system>.49?'Overcast':glow>.47?'Golden light':'Clear';
  return {cover:system*.86+.15,precipitation,wind,glow,label,snow};
}

function drawPrecipitation(canvas,ctx,w,seconds,heading,calm) {
  const amount=w.precipitation;
  if(amount<.018){
    if(canvas.width!==1){canvas.width=1;canvas.height=1}
    return;
  }
  const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  ctx.clearRect(0,0,width,height);
  const wind=Math.cos(heading-.46)*w.wind;
  const count=Math.min(190,Math.round(amount*height*.23*(calm?.42:1)));
  if(w.snow) {
    ctx.fillStyle='rgba(232,245,248,0.60)';
    ctx.beginPath();
    for(let i=0;i<count;i++){
      const f=hash(i,34,11), radius=.8+f*1.65;
      const y=(hash(i,55,15)*height+seconds*(28+f*33))%height;
      const x=((hash(i,47,9)*width+seconds*wind*(16+f*48)+Math.sin(seconds*1.45+f*100)*14)%width+width)%width;
      ctx.moveTo(x+radius,y);ctx.arc(x,y,radius,0,TAU);
    }
    ctx.fill();
    return;
  }
  ctx.strokeStyle='rgba(215,235,245,0.30)';
  ctx.lineWidth=1;
  ctx.beginPath();
  for(let i=0;i<count;i++){
    const f=hash(i,72,11), len=9+f*25, speed=530+f*620;
    const fall=seconds*speed;
    const y=(hash(i,31,45)*height+fall)%(height+len)-len;
    const x=((hash(i,70,9)*width+fall*.29*wind)%width+width)%width;
    ctx.moveTo(x,y);ctx.lineTo(x+wind*len*.35,y+len);
  }
  ctx.stroke();
}
