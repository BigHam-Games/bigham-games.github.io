"use strict";

const surfaceName="Sunrise Meadow";
const dawnExit={x:40.5,y:47.5};
const meadowCave={x:47.5,y:48.5};

function openDawnExit(world) {
  if (!world.trials[10]?.lanternLit) return;
  const level=world[stageKeys[9]];
  if (!level || level.dawnExitOpened) return;
  carveRoom(level.map,40,47,2,2,level.damage);
  carvePassage(level.map,40,47,47,47,1,level.damage);
  level.dawnExitOpened=true;
}

function dawnExitOpen() {
  return inDawnvault() && state.trials[10].lanternLit;
}

function meadowPond(col,row) {
  return ((col-61)/6)**2+((row-41)/4)**2<1;
}

function newSurface(seed) {
  const map=Array.from({length:SIZE},(_,row)=>Array.from({length:SIZE},(_,col)=>
    ((col-48)/28)**2+((row-43)/22)**2>1 || meadowPond(col,row)?BASALT:0));
  return {map,enemies:[],lamps:[],damage:{},seed:seed^0x6152};
}

function travelSurface(entering) {
  const gate=entering?dawnExit:meadowCave;
  const exit=entering?meadowCave:dawnExit;
  beginTravel({
    gate,exit,arrival:{x:exit.x+(entering?0:1.75),y:exit.y+(entering?2:0)},
    color:"sunrise",stage:10,title:entering?surfaceName:stageNames[10],
    caption:entering?"Back in the daylight":"Returning to Dawnvault",
    onArrival() {
      if (entering) state.surface ||= newSurface(state.seed);
      state.inSurface=entering;
      note(entering?"You made it to daylight.":"You returned to Dawnvault.");
    }
  });
}

function drawDaylightArch(point,outdoors=false) {
  const [x,y]=screen(point.x,point.y);
  if (!villageVisible(x,y,88)) return;
  rect(x-34,y+12,68,9,outdoors?"#43573780":"#211625a0");
  const shapes=[[30,-24,40],[24,-38,18],[15,-46,12]];
  for (const [half,top,height] of shapes) {
    rect(x-half,y+top,half*2,height,"#392f36");
    rect(x-half+3,y+top+2,half*2-6,height-2,outdoors?"#928d76":"#b08b79");
  }
  rect(x-23,y-27,46,40,outdoors?"#302732":"#ffe5a3");
  rect(x-16,y-36,32,12,outdoors?"#302732":"#fff0bb");
  rect(x-10,y-40,20,8,outdoors?"#302732":"#fff4cc");
  if (!outdoors) {
    rect(x-15,y-19,29,32,"#fff4c9");
    for (let step=0;step<5;step++) {
      const spread=21+step*5;
      rect(x-spread,y+13+step*4,spread*2,4,step%2?"#ffd3913c":"#ffe7a459");
    }
  }
  for (let side=-1;side<=1;side+=2) {
    for (let i=0;i<4;i++) {
      rect(x+side*27-3,y-21+i*9,6,2,outdoors?"#605e53":"#7a5b58");
    }
  }
}

function drawMeadowTile(col,row,time) {
  const [x,y]=screen(col,row);
  const hash=tileNoise(col,row,state.surface.seed);
  if (meadowPond(col,row)) {
    rect(x,y,TILE,TILE,["#72bcc7","#7bc6cc","#69b3bd"][hash%3]);
    const shimmer=preferences.reducedMotion?0:Math.floor(time*3+hash%11)%6;
    rect(x+4+shimmer,y+9,14,2,"#c4ecdf");
    rect(x+11,y+23,10,2,"#a0e0da");
    return;
  }
  const path=Math.abs(col-47)<=1 && row>=48 && row<58;
  const edge=tile(col,row)===BASALT;
  const colors=edge?["#6b9b56","#63934e","#74a45a"]:path?
    ["#d8bd8b","#d3b683","#ddc395"]:["#a7ca6a","#acd173","#9dc565","#a1c869"];
  ctx.drawImage(groundTexture(colors[hash%colors.length],hash,false),Math.round(x),Math.round(y));
  if (edge || (!path && hash%15===1 && Math.abs(col-47)>2)) {
    rect(x+1,y+16,30,12,"#50764d75");
    rect(x+12,y+11,6,16,"#765c44");
    rect(x+5,y+6,22,14,"#4e844f");
    rect(x+8,y+1,17,14,"#78af5e");
    rect(x+11,y-3,10,9,"#91bf6d");
    rect(x+7,y+8,9,4,"#96c270");
  } else if (!path && hash%5===0) {
    const color=["#fff0ae","#faf6d6","#f2aead"][hash%3];
    const offset=hash%15;
    rect(x+4+offset,y+17,2,6,"#729952");
    rect(x+3+offset,y+15,4,4,color);
    rect(x+16,y+7,3,3,color);
  }
}

function renderSurface(time) {
  for (let row=Math.floor(camera.y);row<=Math.ceil(camera.y+canvas.height/TILE);row++) {
    for (let col=Math.floor(camera.x);col<=Math.ceil(camera.x+canvas.width/TILE);col++) drawMeadowTile(col,row,time);
  }
  drawDaylightArch(meadowCave,true);
  const {player}=state;
  if (doorTravel && !preferences.reducedMotion) drawTravelExplorer(player,time);
  else drawExplorer(player,...screen(player.x,player.y),time);
  if (!doorTravel && Math.hypot(player.x-meadowCave.x,player.y-meadowCave.y)<4) {
    drawPrompt(...screen(meadowCave.x,meadowCave.y),"E · Return to Dawnvault","#382e28ee","#fff3cc");
  }
  drawMinimap([],[],false);
  if (doorTravel) drawDoorTravel();
}
