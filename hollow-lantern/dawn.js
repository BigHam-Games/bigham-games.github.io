"use strict";

const dawnBattles=new WeakMap();
let lanternShatter=null;
let rockDragonSprite=null;
const DRAGON_SCALE=3.5;
const dragonName="The Dawnvault Dragon";
const dragonAttacks=[
  {name:"Burrowing Bite",color:"#ffae78",windup:1.35},
  {name:"Shard Breath",color:"#ffe396",windup:1.12},
  {name:"Faultline Slam",color:"#eb987f",windup:1.02}
];

function inDawnvault() {
  return currentStage()===10 && !state.shaft && !state.inVillage && !state.inSurface;
}

function isDawnBoss(enemy) {
  return enemy.trialBoss && enemy.kind==="dawnwarden" && inDawnvault();
}

function shatterDawnLantern() {
  if (!inDawnvault() || stageTrial().lanternLit || stageTrial().dawnShattered) return false;
  stageTrial().dawnShattered=true;
  lanternShatter=preferences.reducedMotion?null:{time:0};
  caveAudio.effect("arena-crumble");
  saveGame();
  return Boolean(lanternShatter);
}

function showDawnFragments(x,y,t,ash=false) {
  ctx.save();
  ctx.globalAlpha=Math.max(0,1-t);
  for (let i=0;i<38;i++) {
    const angle=i*2.39996;
    const speed=13+(i*37)%70;
    const dx=Math.cos(angle)*speed*t;
    const dy=Math.sin(angle)*speed*t*.4+t*t*26;
    const lift=Math.sin(t*Math.PI*.86)*(8+i%7*5);
    rect(x+dx,y+dy-lift,2+i%3*2,2+i%2*2,ash?["#574654","#887376","#312938"][i%3]:["#ffe393","#ce8050","#695267"][i%3]);
  }
  ctx.restore();
}

function dragonCanvas() {
  const image=document.createElement("canvas");
  image.width=76;
  image.height=47;
  return image;
}

function buildDragonArt() {
  const ink="#1c1b24", dark="#373743", stone="#626571", light="#9c9692", pale="#d1c4a9";
  function layer(shapes) {
    const image=dragonCanvas();
    const brush=image.getContext("2d");
    for (const [color,...points] of shapes) {
      brush.fillStyle=color;
      brush.beginPath();
      points.forEach(([x,y],i)=>i?brush.lineTo(x,y):brush.moveTo(x,y));
      brush.closePath();
      brush.fill();
    }
    brush.globalCompositeOperation="source-atop";
    for (let i=0;i<420;i++) {
      const hash=tileNoise(i,5,777);
      brush.fillStyle=i%5?"#16172542":"#ffddb759";
      brush.fillRect(hash%76,(hash>>>9)%47,1+(hash>>>20)%2,1);
    }
    const pixels=brush.getImageData(0,0,image.width,image.height);
    for (let i=3;i<pixels.data.length;i+=4) pixels.data[i]=pixels.data[i]>=130?255:0;
    brush.putImageData(pixels,0,0);
    return image;
  }
  const ridge=layer([
    [ink,[5,39],[6,27],[10,29],[10,21],[15,25],[17,15],[20,18],[23,13],[28,24],[29,37],[22,42]],
    [dark,[8,37],[8,28],[13,32],[12,24],[17,29],[18,19],[21,24],[24,17],[27,25],[26,37],[21,40]],
    [stone,[12,33],[16,34],[16,28],[19,31],[20,24],[24,27],[24,33],[20,38]],
    [light,[17,19],[20,23],[18,24]],
    [light,[22,23],[24,18],[26,24],[24,25]],
    [ink,[8,35],[14,33],[17,35],[15,38],[11,39]],
  ]);
  const gill=layer([
    [ink,[23,31],[30,23],[39,22],[45,26],[43,33],[36,37],[27,37]],
    [dark,[25,32],[31,25],[39,24],[43,27],[41,33],[35,36],[28,35]],
    [stone,[27,31],[32,26],[37,26],[34,30],[37,32],[33,35],[28,34]],
    [light,[30,29],[33,26],[37,26],[34,28]],
    [ink,[36,28],[41,26],[39,30],[41,31],[36,34],[37,31]],
    ["#ad6b48",[38,30],[39,29],[39,31],[36,33]],
  ]);
  const brow=layer([
    [ink,[43,17],[47,14],[54,14],[59,18],[56,20],[52,18],[47,19]],
    [stone,[45,17],[48,15],[54,15],[57,18],[54,17],[48,18]],
    [light,[48,15],[53,15],[55,16],[50,16]],
  ]);
  const body=layer([
    [ink,[4,46],[8,37],[15,33],[15,28],[11,20],[18,23],[24,16],[25,11],[32,15],[46,15],[51,22],[47,30],[51,37],[59,40],[59,47]],
    [dark,[8,45],[12,38],[20,33],[17,26],[22,27],[28,17],[35,19],[44,17],[48,22],[44,30],[47,40],[55,43],[50,47]],
    [stone,[11,43],[19,38],[29,37],[33,29],[29,25],[34,20],[44,19],[46,23],[39,31],[42,38],[38,44],[24,47]],
    [light,[12,42],[18,38],[27,38],[23,41]],
    [light,[29,36],[34,29],[33,25],[39,22],[44,22],[38,29],[36,35]],
    [ink,[29,30],[32,32],[25,38],[24,38]],
    ["#e5a969",[28,38],[33,33],[34,34],[32,38],[34,40],[32,40],[28,43],[27,42]],
    [dark,[38,40],[42,38],[47,40],[50,44],[43,45]],
    [ink,[17,38],[19,35],[24,36],[21,37],[22,39],[18,42],[18,40]],
    [light,[35,39],[39,37],[40,38],[37,41],[34,42]],
    [ink,[11,44],[16,42],[17,44],[16,46],[13,45]],
  ]);
  const jaw=layer([
    [ink,[37,24],[44,23],[53,25],[63,23],[71,25],[67,31],[59,34],[47,33],[39,30]],
    [dark,[40,26],[48,27],[60,25],[68,25],[65,29],[59,32],[47,31],[41,29]],
    [stone,[45,28],[53,29],[65,27],[59,31],[52,31]],
    [pale,[51,25],[54,25],[53,28]],
    [pale,[59,24],[62,24],[61,27]],
    [pale,[64,24],[67,24],[65,27]],
  ]);
  const skull=layer([
    [ink,[22,20],[20,12],[19,3],[25,7],[31,11],[39,7],[43,1],[45,0],[46,8],[49,10],[54,13],[58,16],[64,16],[72,19],[75,24],[71,28],[64,28],[58,25],[47,26],[43,29],[35,26],[30,27]],
    [dark,[25,20],[23,12],[22,6],[30,13],[40,9],[44,3],[44,10],[49,12],[53,15],[56,18],[65,18],[71,21],[72,24],[67,26],[62,25],[57,23],[46,24],[41,27],[36,23],[32,24]],
    [stone,[25,12],[32,16],[40,12],[44,13],[48,12],[53,17],[58,19],[65,19],[70,22],[62,22],[55,20],[53,23],[45,22],[41,24],[36,21],[31,22]],
    [light,[30,15],[36,12],[42,12],[38,16],[33,17]],
    [light,[41,17],[48,14],[52,16],[54,18],[47,19],[43,21]],
    [pale,[41,8],[44,3],[44,8],[42,12],[40,11]],
    [pale,[23,8],[29,13],[26,13]],
    [light,[57,19],[65,19],[69,21],[63,22]],
    [ink,[47,18],[53,17],[55,19],[53,22],[47,22],[45,20]],
    ["#fc9a53",[47,19],[53,18],[54,19],[52,21],[48,21]],
    ["#fff4af",[50,19],[53,19],[52,20],[50,20]],
    [ink,[66,22],[69,22],[70,23],[67,24]],
    [dark,[28,16],[32,17],[34,20],[39,20],[38,22],[33,22],[31,19],[27,18]],
    [ink,[56,17],[59,18],[58,20],[61,22],[59,23],[56,21],[57,19]],
    [light,[61,17],[64,18],[62,19],[59,19]],
    [pale,[57,23],[60,24],[58,28]],
    [pale,[64,24],[67,25],[65,29]],
  ]);
  const claw=layer([
    [ink,[6,39],[14,34],[22,35],[28,40],[29,45],[26,47],[22,45],[18,47],[14,45],[10,47],[4,45]],
    [dark,[7,41],[15,36],[21,36],[26,41],[25,44],[21,42],[18,45],[15,42],[10,45],[6,44]],
    [stone,[9,40],[15,37],[20,37],[24,40],[18,39],[13,42]],
    [pale,[7,43],[11,42],[10,45],[7,46]],
    [pale,[15,43],[18,42],[18,45],[16,46]],
    [pale,[23,42],[26,42],[26,45],[24,45]],
  ]);
  const image=dragonCanvas();
  return {body,jaw,skull,claw,ridge,gill,brow,image,width:image.width,height:image.height};
}

function dragonArt(pose={}) {
  rockDragonSprite ||= buildDragonArt();
  const {image,body,jaw,skull,claw,ridge,gill,brow}=rockDragonSprite;
  const {headX=0,headY=0,jawDrop=0,clawLift=0,farClaw=0,crestLift=0,gillShift=0,browLift=0}=pose;
  const brush=image.getContext("2d");
  brush.clearRect(0,0,image.width,image.height);
  brush.drawImage(ridge,0,-crestLift);
  brush.drawImage(body,0,0);
  brush.save();
  brush.translate(64,0);
  brush.scale(-1,1);
  brush.drawImage(claw,0,-farClaw);
  brush.restore();
  brush.drawImage(gill,gillShift,Math.round(headY*.4));
  brush.drawImage(jaw,headX-1,headY+jawDrop);
  brush.drawImage(skull,headX,headY);
  brush.drawImage(brow,headX,headY-browLift);
  brush.drawImage(claw,0,-clawLift);
  return rockDragonSprite;
}

function captureDragonCrumble(enemy) {
  const latest=dawnBattles.get(enemy)?.pose;
  const image=dragonCanvas();
  const brush=image.getContext("2d");
  brush.drawImage(dragonArt(latest).image,0,0);
  const {data}=brush.getImageData(0,0,image.width,image.height);
  const pieces=[];
  for (let y=0;y<image.height;y+=2) {
    for (let x=0;x<image.width;x+=2) {
      if (!data[(y*image.width+x)*4+3] && !data[(y*image.width+x+1)*4+3] &&
          !data[((y+1)*image.width+x)*4+3] && !data[((y+1)*image.width+x+1)*4+3]) continue;
      const noise=tileNoise(x,y,875);
      pieces.push({x,y,noise,order:y*.017+(noise%181)/100});
    }
  }
  pieces.sort((a,b)=>a.order-b.order);
  return {image,pieces,width:image.width,height:image.height};
}

const DAWN_CRUMBLE_TIME=4.6;

function drawDragonCrumble(body,time) {
  const {image,pieces,width,height}=body.sprite;
  const [x,y]=screen(body.x,body.y);
  ctx.save();
  drawDragonPit(x,y,Math.max(.2,1-time/DAWN_CRUMBLE_TIME));
  ctx.translate(Math.round(x),Math.round(y+10));
  if (body.flipped) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=false;
  for (const [index,piece] of pieces.entries()) {
    const {x:col,y:row,noise}=piece;
    const fall=time-.18-index/(pieces.length-1)*3.45;
    if (fall>.92) continue;
    const dx=(col-width/2)*DRAGON_SCALE,dy=(row-height)*DRAGON_SCALE;
    if (fall<=0) {
      ctx.globalAlpha=1;
      ctx.drawImage(image,col,row,2,Math.min(2,height-row),dx,dy,2*DRAGON_SCALE,Math.min(2,height-row)*DRAGON_SCALE);
      continue;
    }
    const drift=((noise%21)-10)*fall*4;
    const drop=fall*fall*(110+(noise>>>8)%80);
    ctx.globalAlpha=Math.max(0,1-fall/.92);
    if (fall<.46) ctx.drawImage(image,col,row,2,Math.min(2,height-row),Math.round(dx+drift),
      Math.round(dy+drop),2*DRAGON_SCALE-1,Math.min(2,height-row)*(DRAGON_SCALE-.5));
    else rect(dx+drift*2,dy+drop*.45,2+noise%3,2,noise%3?"#b29796":"#efb684");
  }
  ctx.restore();
}

function dawnBossVulnerable(enemy) {
  const battle=dawnBattles.get(enemy);
  return battle && battle.age>=1.8 && !(battle.attack?.index===0 && battle.attack.time<dragonAttacks[0].windup);
}

function updateDawnBoss(enemy,level,dt) {
  const player=state.player;
  const distance=Math.hypot(player.x-enemy.x,player.y-enemy.y);
  if (!level.bossArena) {
    dawnBattles.delete(enemy);
    if (distance>3.6 || !sight(enemy.x,enemy.y,player.x,player.y)) return;
    sealBossArena(level,enemy);
  }
  let battle=dawnBattles.get(enemy);
  if (!battle) {
    battle={age:0,wait:.9,cycle:[],attack:null};
    dawnBattles.set(enemy,battle);
  }
  const before=battle.age;
  battle.age+=dt;
  if (before<.85 && battle.age>=.85) caveAudio.effect("boss");
  if (battle.age<1.8) return;
  if (battle.attack) {
    const attack=battle.attack;
    const special=dragonAttacks[attack.index];
    const previous=attack.time;
    attack.time+=dt;
    if (previous<special.windup && attack.time>=special.windup) {
      if (attack.index===0) {
        enemy.x=attack.zones[0].x;
        enemy.y=attack.zones[0].y;
      }
      for (const zone of attack.zones) sparks(zone.x,zone.y,special.color);
      caveAudio.effect(attack.index===2?"arena-crumble":"strike");
      if (attack.zones.some(zone=>inBossZone(zone,player) && sight(zone.x,zone.y,player.x,player.y))) {
        hurtPlayer(enemy,attack.index===0?7:attack.index===1?5:6,level.enemies);
      }
    }
    if (attack.time>=special.windup+.4) {
      battle.attack=null;
      battle.wait=1.6;
    }
    return;
  }
  battle.wait-=dt;
  if (battle.wait>0) return;
  if (!battle.cycle.length) {
    battle.cycle=[0,1,2];
    for (let i=2;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [battle.cycle[i],battle.cycle[j]]=[battle.cycle[j],battle.cycle[i]];
    }
    if (battle.cycle[2]===battle.last) [battle.cycle[2],battle.cycle[0]]=[battle.cycle[0],battle.cycle[2]];
  }
  const index=battle.cycle.pop();
  battle.last=index;
  const angle=Math.atan2(player.y-enemy.y,player.x-enemy.x);
  const arena=level.bossArena;
  let zones;
  if (index===0) {
    zones=[{kind:"circle",x:Math.max(arena.left+1.5,Math.min(arena.right-.5,player.x)),
      y:Math.max(arena.top+1.5,Math.min(arena.bottom-.5,player.y)),radius:1.65}];
  } else if (index===1) {
    zones=[-.22,0,.22].map(offset=>({kind:"line",x:enemy.x,y:enemy.y,angle:angle+offset,length:10,width:.54,back:.25}));
  } else {
    zones=[{kind:"ring",x:enemy.x,y:enemy.y,inner:1.25,radius:4.8}];
  }
  battle.attack={index,time:0,zones};
}

function drawDragonPit(x,y,opening,front=false) {
  const widths=[56,75,92,104,111,115,112,105,94,80,61,42];
  if (!front) rect(x-116*opening,y+4,232*opening,16,"#1b152295");
  for (const [row,width] of widths.entries()) {
    if (front && row<6) continue;
    const half=Math.round(width*opening);
    const top=y-17+row*4;
    const offset=(row*13)%7-3;
    const tones=["#67535b","#51424d","#392f40","#292132"];
    rect(x-half+offset,top,half*2,4,tones[Math.min(row%5,3)]);
    if (!front && row>1 && row<10) {
      const inset=(8+row%3*3)*opening;
      rect(x-half+offset+inset,top,2*(half-inset),4,row<5?"#191522":"#100e17");
    }
  }
  for (let i=0;i<26;i++) {
    const hash=tileNoise(i,37,715);
    const side=i%2===0?-1:1;
    const dx=(12+(hash>>>5)%105)*opening*side;
    const dy=front?13+(hash>>>12)%12:-19+(hash>>>12)%14;
    const width=3+hash%7;
    rect(x+dx,y+dy,width,4,"#302434");
    rect(x+dx+1,y+dy,width-1,2,i%3?"#827078":"#a69389");
  }
}

function drawDawnBoss(enemy,time) {
  const battle=dawnBattles.get(enemy);
  if (!battle || battle.age<.85) {
    ctx.save();
    if (battle && !preferences.reducedMotion) ctx.globalAlpha=Math.max(0,1-battle.age/.65);
    if (!battle || !preferences.reducedMotion || battle.age<.4) drawEnemy(enemy,time);
    ctx.restore();
    return;
  }
  const attack=battle.attack;
  const special=attack && dragonAttacks[attack.index];
  const [x,y]=screen(enemy.x,enemy.y);
  const rise=preferences.reducedMotion?1:Math.min(1,(battle.age-.85)/.95);
  const digging=attack?.index===0 && attack.time<special.windup;
  const erupting=attack?.index===0 && attack.time>=special.windup;
  const biteTime=erupting?attack.time-special.windup:0;
  let depth=0;
  if (!preferences.reducedMotion) {
    if (digging) depth=Math.min(1,attack.time/.28);
    if (erupting) depth=Math.max(0,1-biteTime/.20);
  } else if (digging) depth=1;
  const phase=attack?Math.min(1,attack.time/special.windup):0;
  const activeMotion=!preferences.reducedMotion;
  const slam=attack?.index===2;
  const breath=attack?.index===1;
  const pose=activeMotion?{
    headX:Math.round(breath?Math.sin(phase*Math.PI)*3:Math.sin(time*3)*2),
    headY:Math.round(slam && attack.time<special.windup?-5*phase:Math.sin(time*3+1)*2),
    jawDrop:Math.round(erupting?8*Math.sin(Math.min(1,biteTime/.32)*Math.PI):
      breath?3+4*phase:Math.max(0,Math.sin(time*3.5)*2)),
    clawLift:Math.round(slam && attack.time<special.windup?phase*8:Math.max(0,Math.sin(time*2.5)*2)),
    farClaw:Math.round(slam && attack.time<special.windup?phase*6:Math.max(0,Math.sin(time*2.5+2)*3)),
    crestLift:Math.round(breath?phase*4:1+Math.sin(time*3.2)),
    gillShift:Math.round(breath?2+phase:Math.sin(time*3.5+1)),
    browLift:Math.round(breath?phase*2:Math.max(0,Math.sin(time*4)*1.5))
  }:{jawDrop:erupting||breath?5:0};
  battle.pose=pose;
  const sprite=dragonArt(pose);
  const opening=Math.max(.36,rise);
  drawDragonPit(x,y,opening);
  if (depth<1) {
    const ground=y+10;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x-170,ground-210,340,210);
    ctx.clip();
    if (enemy.hit>0) ctx.filter="brightness(1.45)";
    const flipped=state.player.x<enemy.x;
    paintSprite(sprite,x,ground+(1-rise+depth)*sprite.height*DRAGON_SCALE,DRAGON_SCALE,flipped);
    ctx.restore();
    if (rise<1 || digging) showDawnFragments(x,y,rise<1?rise:depth,true);
  }
  drawDragonPit(x,y,opening,true);
  if (attack) drawDragonAttack(enemy,attack,special);
}

function drawDragonShard(x,y,size,angle,lantern) {
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.rotate(angle);
  rect(-size*2,-1,size,2,lantern?"#bbe9eb72":"#a1849060");
  rect(-size*2.5,0,2,2,"#ded8e0a0");
  rect(-size/2,-size/2,size,size,"#261d2b");
  rect(-size/2+2,-size/2+1,size-3,size-3,lantern?"#548e9b":"#8b747f");
  rect(-size/3,-size/3,size/2,2,lantern?"#d9ffff":"#d3aba0");
  rect(size/3,-size/3,2,size/2,lantern?"#8ad3de":"#a78a8b");
  ctx.restore();
}

function drawDragonAttack(enemy,attack,special) {
  const progress=Math.min(1,attack.time/special.windup);
  const aftermath=Math.max(0,(attack.time-special.windup)/.4);
  const [x,y]=screen(enemy.x,enemy.y);
  ctx.save();
  if (attack.index===1) {
    const facing=state.player.x<enemy.x?-1:1;
    const pose=dawnBattles.get(enemy).pose;
    const mouthX=x+facing*(33+(pose.headX || 0))*DRAGON_SCALE;
    const mouthY=y+10+(-20+(pose.headY || 0))*DRAGON_SCALE;
    addGlow(mouthX,mouthY,18+28*progress,"#d4fbffb0","#65aeb867");
    for (const zone of attack.zones) {
      const dx=Math.cos(zone.angle),dy=Math.sin(zone.angle);
      for (let i=1;i<=11;i++) {
        const hash=tileNoise(i,Math.round(zone.angle*16),121);
        const distance=i/12*zone.length*TILE;
        const drift=(hash%15)-7;
        const dustX=x+dx*distance-dy*drift,dustY=y+dy*distance+dx*drift;
        rect(dustX-4,dustY,10,4,"#24212f99");
        if (progress>.24) rect(dustX,dustY-2,3,2,"#9badb58c");
      }
      for (let i=0;i<13;i++) {
        const travel=(progress-.36)*1.58-i*.036+aftermath*.52;
        if (travel<0 || travel>1) continue;
        const distance=travel*zone.length*TILE;
        const drift=Math.sin(i*9)*12*travel;
        drawDragonShard(mouthX*(1-travel)+(x+dx*zone.length*TILE)*travel-dy*drift,
          mouthY*(1-travel)+(y+dy*zone.length*TILE)*travel+dx*drift-Math.sin(travel*Math.PI)*24,
          6+i%4*2,zone.angle+distance*.045+i,i%3!==0);
      }
    }
  } else {
    const zone=attack.zones[0];
    const [zx,zy]=screen(zone.x,zone.y);
    const radius=zone.radius*TILE;
    const bite=attack.index===0;
    if (bite && aftermath===0) {
      drawDragonPit(zx,zy,(.23+progress*.26));
      addGlow(zx,zy,21+progress*22,"#d9e4ed43","#88899b32");
    }
    for (let i=0;i<30;i++) {
      const hash=tileNoise(i,attack.index,704);
      const angle=i*Math.PI/15;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const reach=radius*(aftermath>0?(.23+aftermath*.79):(.45+progress*.55));
      const px=zx+dx*reach,py=zy+dy*reach;
      const offset=4+hash%13;
      rect(px-5,py-2,10,4,"#24202e");
      rect(px+dx*offset*.5,py+dy*offset*.5,6,3,"#575060");
      if (!bite && aftermath===0) {
        rect(zx+dx*zone.inner*TILE,zy+dy*zone.inner*TILE,4,2,"#726875");
      }
      if (progress>.52) {
        const lift=aftermath>0?Math.sin(Math.PI*aftermath)*(18+hash%36):(progress-.52)*18;
        drawDragonShard(px+dx*aftermath*12,py-lift,5+hash%8,angle+aftermath*3,!bite && i%6===0);
        if (aftermath>0) {
          ctx.globalAlpha=(1-aftermath)*.7;
          rect(px-9,py+1,17,5,"#7c7181");
          rect(px-5,py-2,10,4,"#a295a0");
          ctx.globalAlpha=1;
        }
      }
    }
    if (aftermath>0) addGlow(zx,zy,Math.min(radius,34+aftermath*radius),"#c3d3e368","#877aab33");
  }
  ctx.restore();
}

function drawDawnHealth(enemy) {
  const battle=enemy && dawnBattles.get(enemy);
  if (!battle || battle.age<.85 || doorTravel) return;
  const width=Math.min(420,canvas.width-56);
  const x=Math.round((canvas.width-width)/2);
  const health=Math.max(0,enemy.hp/enemyType(enemy).hp);
  ctx.save();
  rect(x-10,15,width+20,48,"#1d1524ee");
  rect(x-6,18,width+12,42,"#7b5144");
  rect(x-4,20,width+8,38,"#322435");
  rect(x,43,width,10,"#1d1422");
  rect(x+2,45,(width-4)*health,6,"#c75c46");
  rect(x+2,45,(width-4)*health,2,"#ffbb70");
  rect(x-10,43,7,10,"#e7a66b");
  rect(x+width+3,43,7,10,"#e7a66b");
  ctx.textAlign="center";
  ctx.font="bold 15px Georgia";
  ctx.fillStyle="#ffdfab";
  ctx.fillText(dragonName,canvas.width/2,37);
  if (battle.attack) {
    ctx.font="bold 12px Georgia";
    ctx.fillStyle=dragonAttacks[battle.attack.index].color;
    ctx.fillText(dragonAttacks[battle.attack.index].name,canvas.width/2,76);
  }
  ctx.restore();
}
