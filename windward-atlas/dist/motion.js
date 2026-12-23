'use strict';

function jointBetween(start,end,upper,lower,bend) {
  const delta=end.map((v,i)=>v-start[i]);
  const length=Math.hypot(...delta);
  const axis=length>.0001?delta.map(v=>v/length):[0,-1,0];
  const reach=clamp(length,Math.abs(upper-lower)+.0001,upper+lower-.0001);
  const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
  const height=Math.sqrt(Math.max(0,upper*upper-along*along));
  const perpendicular=vector=>{
    const projection=vector.reduce((sum,v,i)=>sum+v*axis[i],0);
    return vector.map((v,i)=>v-axis[i]*projection);
  };
  const natural=perpendicular(bend);
  const side=normalized(Math.hypot(...natural)>.0001?natural:perpendicular(Math.abs(axis[1])>.8?[1,0,0]:[0,1,0]));
  return start.map((v,i)=>v+axis[i]*along+side[i]*height);
}

function stepPose(cycle,reach,lift,contact=.61) {
  const phase=((cycle%1)+1)%1;
  if(phase<contact)return {travel:lerp(-reach,reach,phase/contact),height:0};
  const swing=(phase-contact)/(1-contact);
  return {travel:lerp(reach,-reach,smooth(0,1,swing)),height:Math.sin(Math.PI*swing)*lift};
}

function travelerGait(speed) {
  const run=smooth(4.6,8.6,speed);
  return {reach:lerp(.332,.425,run),lift:lerp(.135,.226,run),contact:lerp(.52,.40,run)};
}

function bonePair(mesh,at,root,end,bend,upper,lower,widths,colors) {
  const middle=jointBetween(root,end,upper,lower,bend);
  const a=at(...root), b=at(...middle), c=at(...end);
  mesh.segment(a,b,widths[0],widths[1],colors[0],8);
  mesh.segment(b,c,widths[1],widths[2],colors[1]??colors[0],8);
  return middle;
}
