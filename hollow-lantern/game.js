"use strict";

const canvas = document.querySelector("#world");
const ctx = canvas.getContext("2d");
const byId = id => document.getElementById(id);
const TILE = 32;
const LEGACY_SIZE = 95;
const SIZE = 145;
const meadows = [
  [18,29,13,16], [75,24,17,16], [111,23,20,15], [112,55,22,15],
  [76,86,20,14], [119,88,18,16], [111,119,21,17], [68,119,19,16], [26,96,18,18]
];
const CENTER = 47;
const vaultGate={x:51.5,y:47.5};
const grottoGate={x:43.5,y:47.5};
const stageNames={1:"A VACANT LANTERN",2:"The Ember Vault",3:"The Crystal Grotto",4:"The Sunken Archive",5:"Starfall Keep",6:"The Moonroot Wilds",
  7:"Frostglass Halls",8:"The Brassworks",9:"The Umbral Library",10:"Dawnvault"};
const stageLinks=[
  {...vaultGate,color:"violet"},{...grottoGate,color:"green"},
  {...vaultGate,color:"rose"},{...grottoGate,color:"gold"},
  {...vaultGate,color:"teal"},{...grottoGate,color:"ice"},
  {...vaultGate,color:"copper"},{...grottoGate,color:"indigo"},{...vaultGate,color:"sunrise"}
];
const stageKeys=[null,"stageTwo","stageThree","stageFour","stageFive","stageSix","stageSeven","stageEight","stageNine","stageTen"];
const stageBuilders=[null,newStageTwo,newStageThree,newStageFour,newStageFive,newStageSix,newStageSeven,newStageEight,newStageNine,newStageTen];
const gateColors={
  blue:{light:"#65c9ff",frame:"#286aa8",core:"#e0f6ff",ink:"#d3efff",shade:"#142639"},
  violet:{light:"#cda1f6",frame:"#725b9a",core:"#ffeacb",ink:"#efd9ff",shade:"#2c1b3c"},
  green:{light:"#76dcc8",frame:"#2c887f",core:"#dbfff1",ink:"#d4fff4",shade:"#153732"},
  rose:{light:"#f793bf",frame:"#a8517d",core:"#ffe8f3",ink:"#ffe0ef",shade:"#3d2036"},
  gold:{light:"#ffcf73",frame:"#a87938",core:"#fff4ce",ink:"#fff0cc",shade:"#3c2b19"},
  teal:{light:"#7af4e7",frame:"#287e86",core:"#e0fff5",ink:"#d1fff7",shade:"#17343a"},
  ice:{light:"#b9f4ff",frame:"#4f9cba",core:"#f5fdff",ink:"#dcfbff",shade:"#23394c"},
  copper:{light:"#f1a678",frame:"#985753",core:"#ffe5b6",ink:"#fff1d5",shade:"#482b2f"},
  indigo:{light:"#a8a8ff",frame:"#6966bb",core:"#ebe8ff",ink:"#e2deff",shade:"#2f254b"},
  sunrise:{light:"#ffd19c",frame:"#b97753",core:"#fff1b2",ink:"#fff0d5",shade:"#4a2c38"},
  amber:{light:"#f8c285",frame:"#9c6244",shade:"#2e201c"},
  crimson:{light:"#ff9b99",frame:"#9d444f",shade:"#290f1b"}
};
const campLantern={x:47.5,y:47.5};
const villageName="Underkeep";
const villageGate={x:47.5,y:51.5,color:"copper",label:"Enter Underkeep"};
const villageExit={x:47.5,y:54.5,color:"copper"};
const VILLAGE_LAYOUT=2;
const villageHouse={halfWidth:56,setback:32,depth:42};
const VILLAGER_SCALE=4;
const villageLandmarks=[
  {x:30.5,y:49.5,kind:"basket",label:"Check the garden basket",color:"#c2a572"},
  {x:47.5,y:33.5,kind:"spring",label:"Rest at the spring",color:"#8ed7d5"},
  {x:66.5,y:49.5,kind:"bell",label:"Ring the lantern bell",color:"#e1b777"}
];
const villagePond={x:47.5,y:28.5,rx:2.5,ry:1.45};
const villageSigns=[
  {x:38.5,y:45.5,text:"← Mushroom Gardens"},
  {x:56.5,y:45.5,text:"Lantern Row →"},
  {x:47.5,y:38.5,text:"↑ Echo Pond"}
];
const villageGardenBeds=[
  [25.5,45.5],[26.5,50.5],[29.5,51.5],[33.5,44.5],[34.5,49.5],[36.5,46.5]
];
const villageResidents=[
  {x:47.5,y:42.5,name:"Mira",role:"Village elder",color:"#729c8b",sign:"Hall",
    greeting:"Welcome to Underkeep. Visit the Mushroom Gardens to the west, the workshops on Lantern Row to the east, or follow the north passage to Echo Pond."},
  {x:42.5,y:46.5,name:"Tess",role:"Supply merchant",color:"#bb7d6d",sign:"Supplies",
    greeting:"I take gems for medicines and lanterns. If you’re short, Orrin trades gems for cave materials.",
    offers:[
      {name:"Lanterns ×3",cost:{gem:2},item:"lamp",count:3},
      {name:"Healing salves ×3",cost:{gem:2},item:"salve",count:3},
      {name:"Gem salves ×4",cost:{gem:3},item:"gemSalve",count:4}
    ]},
  {x:52.5,y:46.5,name:"Orrin",role:"Gem trader",color:"#7b98b3",sign:"Trade",
    greeting:"I buy materials from the caves. Bring me gel, silver, or moonstone and I’ll pay you in gems.",
    offers:[
      {name:"1 gem",cost:{gel:12},item:"gem",count:1},
      {name:"2 gems",cost:{silver:4},item:"gem",count:2},
      {name:"2 gems",cost:{moonstone:3},item:"gem",count:2}
    ]},
  {x:47.5,y:48.5,name:"Branna",role:"Blacksmith",color:"#b59a61",sign:"Forge",
    greeting:"There’s good metal down here. I sell tools and a ward that can help you survive the deeper caves.",
    offers:[
      {name:"Iron pickaxe",cost:{gem:4},unlock:"ironPick",effect:"Deals 4 mining damage."},
      {name:"Silver blade",cost:{gem:5},unlock:"silverBlade",effect:"Deals 6 damage per strike."},
      {name:"Underkeep ward",cost:{gem:7},unlock:"villageWard",effect:"Permanently adds 2 maximum health."}
    ]},
  {x:30.5,y:44.5,name:"Fern",role:"Mushroom grower",color:"#9d8ebc",sign:"Gardens",
    greeting:"The mushrooms here grow by lantern light. There’s a welcome basket by the southern beds. I can also swap spare fiber for bandages and lanterns.",
    offers:[
      {name:"Healing salves ×2",cost:{fiber:7},item:"salve",count:2},
      {name:"Lanterns ×2",cost:{fiber:4},item:"lamp",count:2}
    ]},
  {x:64.5,y:44.5,name:"Ivo",role:"Lampwright",color:"#c28261",sign:"Workshop",
    greeting:"The old lantern bell still works. You’ll find it southeast of my shop. If you bring me moonstone, I can fit a stronger light to your gear.",
    offers:[
      {name:"Moonstone lantern",cost:{moonstone:4,gem:3},unlock:"moonLantern",effect:"Permanently increases light and minimap reveal range."},
      {name:"Lanterns ×5",cost:{copper:5},item:"lamp",count:5}
    ]},
  {x:54.5,y:29.5,name:"Nell",role:"Pond keeper",color:"#6fa2a5",sign:"Boathouse",
    greeting:"Those little flashes in the pond are cavefish. The spring on the south bank is clean. Rest there whenever you need to recover."},
  {x:41.5,y:29.5,name:"Soren",role:"Village archivist",color:"#a78e6f",sign:"Archive",
    greeting:"Travelers used to ring the lantern bell when they made it home. When the Sovereign sealed the passage, this pond went quiet. It’s good to hear footsteps again."}
];
const runeStones=[
  {name:"Root",glyph:"R",color:"#93d38c",x:44.5,y:campLantern.y-2},
  {name:"Flame",glyph:"F",color:"#ffa16a",x:47.5,y:44.5},
  {name:"Moon",glyph:"M",color:"#c4adff",x:50.5,y:campLantern.y-2}
];
const trialBosses=["lanternbreaker","cinderking","regent","curator","sovereign","moonancient","frostmantle","forgekeeper","inksage","dawnwarden"];
const bossSpecials={
  lanternbreaker:{name:"Lantern Spark Sweep",shape:"fan",color:"#ffc073",windup:.78,cooldown:2.2,range:2.8},
  cinderking:{name:"Cinder Rush",shape:"rush",color:"#ff8258",windup:.86,cooldown:2.5,range:5},
  regent:{name:"Prism Cross",shape:"cross",color:"#e997ff",windup:.86,cooldown:2.45,range:4.6},
  curator:{name:"Archive Undertow",shape:"pool",color:"#82dfff",windup:.9,cooldown:2.3,range:6},
  sovereign:{name:"Falling Star Shards",shape:"meteors",color:"#ffe08c",windup:.88,cooldown:2.25,range:6},
  moonancient:{name:"Moonroot Ring",shape:"ring",color:"#aeea87",windup:.87,cooldown:2.1,range:4.2},
  frostmantle:{name:"Glacier Lanes",shape:"lanes",color:"#b2efff",windup:.88,cooldown:2.15,range:5},
  forgekeeper:{name:"Piston Grid",shape:"pistons",color:"#ffb383",windup:.91,cooldown:2.1,range:5.7},
  inksage:{name:"Ink Eclipse",shape:"eclipse",color:"#c4a8ff",windup:.94,cooldown:2.05,range:5.5},
  dawnwarden:{name:"Dawnwheel",shape:"wheel",color:"#ffe493",windup:.85,cooldown:1.98,range:5.8}
};
const runeOrders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const runeTrials=[
  {extra:[],hint:""},
  {extra:[0],hint:"Then return to the starting stone."},
  {extra:[1,0],hint:"Then retrace your steps to the starting stone."},
  {extra:[1,0,2],hint:"Retrace your steps to the starting stone, then jump straight to the last."},
  {extra:[1,0,1,2],hint:"Retrace your steps to the starting stone, then follow the same route forward."},
  {extra:[1,0,2,0,1],hint:"Retrace your steps to the starting stone. Jump to the last, jump back to the start, then finish on the middle stone."},
  {extra:[1,0,2,0,1,2],hint:"Walk backward to the start. Jump to the last, then to the first, and follow the route forward to the last."},
  {extra:[1,0,2,1,0,1,2],hint:"Walk backward to the start. Jump to the last, walk backward to the start again, then follow the route forward."},
  {extra:[1,0,2,0,1,2,1,0],hint:"Walk backward to the start. Jump to the last and back to the first. Follow the route forward to the last, then retrace it to the first."},
  {extra:[1,0,2,1,0,1,2,0,1],hint:"Walk backward to the start. Jump to the last and retrace the route to the start again. Walk forward to the last, then jump to the first and finish at the middle."}
];
const shaftSites={
  1:[[19,31],[77,26],[78,88]],
  2:[[50,28],[32,35],[64,55]],
  3:[[44,32],[71,65],[28,58]],
  4:[[35,33],[65,32],[49,70]],
  5:[[47,27],[70,55],[30,61]],
  6:[[49,26],[70,66],[25,56]],
  7:[[48,27],[75,63],[25,33]],8:[[47,26],[77,66],[22,39]],
  9:[[46,24],[73,74],[20,61]],10:[[48,24],[80,73],[24,75]]
};
const shaftExit={x:47.5,y:47.5};
const shaftChest={x:47.5,y:32.5};
const shaftGear={
  1:{key:"stonefang",name:"Stonefang blade",effect:"Deals 5 damage per strike."},
  2:{key:"prospector",name:"Prospector’s pick",effect:"Mines faster and yields one extra copper per vein."},
  3:{key:"ward",name:"Crystal guard",effect:"Reduces incoming damage by one, to a minimum of one."},
  4:{key:"swiftstep",name:"Swiftstep greaves",effect:"Reduces your dash cooldown to 1.2 seconds."},
  5:{key:"starblade",name:"Starfall blade",effect:"Deals 7 damage per strike and strengthens dash attacks."},
  6:{key:"moonlens",name:"Moonroot lens",effect:"Lights a wider area around your explorer."},
  7:{key:"frostPick",name:"Frostglass pick",effect:"Breaks moonstone in one hit and yields extra copper."},
  8:{key:"brassGuard",name:"Brass ward",effect:"Reduces incoming damage by one. Stacks with the Crystal guard."},
  9:{key:"inkMantle",name:"Umbral mantle",effect:"Reduces your dash cooldown to one second."},
  10:{key:"dawnBlade",name:"Dawnsteel blade",effect:"Deals 8 damage per strike and strengthens dash attacks."}
};
const enemyTypes = {
  crawler:{name:"Cave crawler",hp:3,speed:2.15,damage:1,gel:1},
  warden:{name:"Echo Warden",hp:9,speed:2.55,damage:2,gel:3},
  ember:{name:"Ember skitter",hp:5,speed:3.65,damage:1,gel:2},
  sentinel:{name:"Obsidian sentinel",hp:13,speed:1.8,damage:3,gel:4},
  prism:{name:"Prism hunter",hp:8,speed:4.1,damage:2,gel:3},
  bulwark:{name:"Grotto bulwark",hp:18,speed:2.25,damage:4,gel:5},
  silt:{name:"Silt stalker",hp:10,speed:4.3,damage:3,gel:4},
  archivist:{name:"Archive keeper",hp:21,speed:2.4,damage:4,gel:6,heavy:true},
  meteor:{name:"Meteor hound",hp:13,speed:4.6,damage:3,gel:5},
  astral:{name:"Astral knight",hp:26,speed:2.75,damage:5,gel:7,heavy:true},
  briar:{name:"Briar prowler",hp:16,speed:4.75,damage:4,gel:6},
  rootguard:{name:"Moonroot guardian",hp:31,speed:2.9,damage:5,gel:8,heavy:true},
  frostfox:{name:"Frostglass stalker",hp:18,speed:4.75,damage:4,gel:6},
  iceguard:{name:"Rime guard",hp:34,speed:3,damage:5,gel:9,heavy:true},
  gearling:{name:"Gearling",hp:20,speed:4.5,damage:4,gel:7},
  ironmarshal:{name:"Brass marshal",hp:36,speed:3.15,damage:6,gel:9,heavy:true},
  inkstalker:{name:"Inkshade",hp:21,speed:4.9,damage:5,gel:7},
  bookguard:{name:"Archive phantom",hp:39,speed:3.25,damage:6,gel:10,heavy:true},
  sunhound:{name:"Sun hound",hp:23,speed:4.85,damage:5,gel:8},
  auroraguard:{name:"Aurora guard",hp:42,speed:3.38,damage:7,gel:11,heavy:true},
  icebeast:{name:"Rime behemoth",hp:66,speed:3.2,damage:6,gel:15,boss:true},
  brassmaw:{name:"Brass maw",hp:71,speed:3.34,damage:6,gel:16,boss:true},
  inkmaw:{name:"Inkbound horror",hp:77,speed:3.5,damage:7,gel:17,boss:true},
  sunvault:{name:"Vault of embers",hp:84,speed:3.6,damage:7,gel:18,boss:true},
  foreman:{name:"Lost Foreman",hp:18,speed:2.5,damage:2,gel:5,boss:true},
  furnace:{name:"Furnace Maw",hp:27,speed:3.05,damage:3,gel:7,boss:true},
  geomancer:{name:"Crystal Colossus",hp:36,speed:2.4,damage:4,gel:9,boss:true},
  leviathan:{name:"Drowned Leviathan",hp:43,speed:2.8,damage:5,gel:11,boss:true},
  starwarden:{name:"Starfall Warden",hp:52,speed:3.2,damage:5,gel:12,boss:true},
  rootheart:{name:"Ancient Rootheart",hp:60,speed:3.15,damage:6,gel:14,boss:true},
  lanternbreaker:{name:"Lanternbreaker",hp:15,speed:2.5,damage:2,gel:5,boss:true},
  cinderking:{name:"Cinder King",hp:23,speed:3.1,damage:3,gel:7,boss:true},
  regent:{name:"Prism Regent",hp:30,speed:3.25,damage:4,gel:9,boss:true},
  curator:{name:"Drowned Curator",hp:38,speed:2.9,damage:4,gel:11,boss:true},
  sovereign:{name:"Astral Sovereign",hp:46,speed:3.4,damage:5,gel:13,boss:true},
  moonancient:{name:"Moonroot Ancient",hp:55,speed:3.5,damage:6,gel:15,boss:true},
  frostmantle:{name:"Frostmantle",hp:61,speed:3.58,damage:6,gel:16,boss:true},
  forgekeeper:{name:"The Forgekeeper",hp:68,speed:3.64,damage:6,gel:17,boss:true},
  inksage:{name:"The Ink Sage",hp:74,speed:3.74,damage:7,gel:18,boss:true},
  dawnwarden:{name:"The Dawn Warden",hp:160,speed:3.85,damage:7,gel:20,boss:true}
};
const SAVE_KEY = "hollow-lantern-v1";
const PREFERENCES_KEY = "hollow-lantern-preferences-v1";
const materialNames = { gem:"Gems", stone:"Stone", fiber:"Fiber", copper:"Copper", gel:"Gel", shard:"Echo shards", lamp:"Lanterns", salve:"Salves", gemSalve:"Gem salves", iron:"Iron", silver:"Silver", moonstone:"Moonstone" };
const BASALT = 4;
const BOSS_WALL = -2;
const ARENA_PADDING=5;
const DAWN_ARENA_PADDING=8;
const ARENA_RISE=1.08;
const ARENA_CRUMBLE=1.24;
let arenaAnimation=null;
const basalt = {body:"#373b49",edge:"#67677a",fleck:"#a1a0bc"};
const tiles = {
  1:{ name:"Stone", drop:"stone", hp:2, body:"#604b41", edge:"#8b6a54", fleck:"#9a7860" },
  2:{ name:"Fiber", drop:"fiber", hp:1, body:"#4c5040", edge:"#7d8051", fleck:"#aab275" },
  3:{ name:"Copper", drop:"copper", hp:3, body:"#594339", edge:"#835744", fleck:"#dc8959" },
  5:{ name:"Iron", drop:"iron", hp:4, body:"#48414a", edge:"#786775", fleck:"#baaaa3" },
  6:{ name:"Silver", drop:"silver", hp:5, body:"#3a4c5d", edge:"#68899b", fleck:"#c3e9ed" },
  7:{ name:"Moonstone", drop:"moonstone", hp:6, body:"#493b62", edge:"#7a639a", fleck:"#dcb2ff" }
};
const pickaxeMining={
  flintPick:{power:1,interval:.5},
  copperPick:{power:3,interval:.36},
  ironPick:{power:4,interval:.26},
  prospectorPick:{power:5,interval:.19},
  frostPick:{power:6,interval:.17}
};
const oreTiers=[
  {type:5,stage:1,threshold:8},
  {type:6,stage:2,threshold:14},
  {type:7,stage:3,threshold:19}
];
const materialKeys=["stone","fiber","copper","iron","silver","moonstone","gel","gem","shard"];
const hotbarSlots=Array.from({length:10},(_,index)=>byId("slot-"+(index+1)));
const hotbarMaterials=[
  {key:"stone",use:"Used for stone tools and pickaxes."},
  {key:"fiber",use:"Used for lanterns, healing salves, and the stone blade."},
  {key:"copper",use:"Used for copper tools and the silver blade."},
  {key:"gel",use:"Used for healing salves, lanterns, and the copper blade."},
  {key:"shard",use:"Bring all three Echo Shards to the Stage 1 camp lantern."}
];
const recipes = [
  {name:"Stone blade", cost:{stone:4,fiber:2}, unlock:"blade", effect:"Deals 3 damage per strike."},
  {name:"Copper pickaxe", cost:{stone:5,copper:5}, unlock:"pick", effect:"Swings faster than flint and breaks copper in one hit."},
  {name:"Copper blade", cost:{copper:7,gel:2}, unlock:"sword", effect:"Deals 4 damage per strike."},
  {name:"Iron pickaxe",cost:{iron:6,stone:3},unlock:"ironPick",effect:"Swings faster than copper and deals 4 mining damage."},
  {name:"Silver blade",cost:{silver:6,copper:2},unlock:"silverBlade",effect:"Deals 6 damage per strike and improves dash attacks."},
  {name:"Moonstone lantern",cost:{moonstone:6,fiber:3},unlock:"moonLantern",effect:"Permanently increases your light and minimap reveal radius."},
  {name:"Lantern ×2", cost:{fiber:2,gel:1}, item:"lamp", count:2},
  {name:"Healing salve", cost:{fiber:2,gel:1}, item:"salve", count:1},
  {name:"Gem salve ×2", cost:{gem:2}, item:"gemSalve", count:2}
];
const keys = new Set();
const villageDialog=byId("village-dialog");
const hitEffects = [];
const impacts=[];
const SWING_DURATION=.24;
const HURT_DURATION=.32;
const ENEMY_SWING_DURATION=.34;
let enemySwings=new WeakMap();
let bossAttacks=new WeakMap();
let enemyGaits=new WeakMap();
let swing=null;
let itemUse=null;
let hurtDirection={x:0,y:0};
const savedGame = loadGame();
let state = savedGame || newGame();
expandWorld(state);
prepareOres(state);
let wildlife = spawnWildlife();
const saveStatus = byId("save-status");
if (savedGame) {
  saveStatus.dataset.state = "saved";
  saveStatus.textContent = "✓ Saved expedition loaded";
}
const DASH_DURATION=.19;
const DASH_ECHO_DURATION=.24;
const dashEchoes=[];
const DASH_COOLDOWN=1.6;
let dash=null;
let dashCooldown=0;
const TRAVEL_DURATION=4.0;
const TRAVEL_FADE=.9;
const TRAVEL_COVER_START=.62;
const TRAVEL_REVEAL_START=2.33;
const TRAVEL_EXIT_START=3.11;
const PORTAL_FALL=.56;
const PORTAL_TREMOR=.3;
const PORTAL_ARRIVAL_START=TRAVEL_EXIT_START-.12;
const PORTAL_ARRIVAL_HOLD=.6;
const portalDrops=new WeakMap();
const DEATH_TIMING={duration:6.4,fall:1.05,fade:1.35,coverStart:1.12,revealStart:3.9};
const DEATH_ZOOM=2.25;
const DEATH_ZOOM_DURATION=1.3;
let doorTravel=null;
let camera = {x:0,y:0};
let cursor = null;
let cooldown = 0;
let damageFlash = 0;
let invulnerability = 0;
let saveClock = 0;
let noticeTimer = 0;
let upgradeTimer = 0;
let activeRecipe=null;
let gamePaused=false;
let selected = 1;

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function randomRock(rng) {
  const roll = rng();
  return roll > .93 ? 3 : roll > .72 ? 2 : 1;
}

function carveRoom(map,cx,cy,rx,ry,damage) {
  for (let row=cy-ry;row<=cy+ry;row++) {
    for (let col=cx-rx;col<=cx+rx;col++) {
      if (((row-cy)/ry)**2 + ((col-cx)/rx)**2 <= 1 && !damage?.[col+","+row]) {
        map[row][col]=0;
      }
    }
  }
}

function carvePassage(map,ax,ay,bx,by,radius,damage) {
  const steps=Math.max(Math.abs(ax-bx),Math.abs(ay-by));
  for (let i=0;i<=steps;i++) {
    const x=Math.round(ax+(bx-ax)*i/steps);
    const y=Math.round(ay+(by-ay)*i/steps);
    carveRoom(map,x,y,radius,radius,damage);
  }
}

function newGame() {
  const seed = Date.now() >>> 0;
  const rng = randomFrom(seed);
  const map = Array.from({length:SIZE}, () => Array.from({length:SIZE}, () => randomRock(rng)));
  carveRoom(map,CENTER,CENTER,8,7);
  const sites = [[47,25],[68,57],[26,59]];
  const enemies = [];
  for (const [index,[x,y]] of sites.entries()) {
    const midX = Math.round((x+CENTER)/2) + (index===0 ? 4 : 0);
    const midY = Math.round((y+CENTER)/2);
    carvePassage(map,CENTER,CENTER,midX,midY,2);
    carvePassage(map,midX,midY,x,y,2);
    carveRoom(map,midX,midY,4,4);
    carveRoom(map,x,y,6,5);
    enemies.push(makeEnemy(midX+.5,midY+.5,"crawler"),makeEnemy(x+.5,y+.5,"warden"),makeEnemy(x+2.5,y-1.5,"crawler"));
    map[y-3][x-4]=3;
    map[y-3][x+4]=3;
  }
  for (let x=41;x<=45;x++) map[42][x] = x%2 ? 2 : 1;
  for (let y=45;y<=49;y++) map[y][39] = y===47 ? 3 : 1;
  return {
    map, enemies, seed, lamps:[], damage:{}, upgrades:{}, won:false,
    bag:{stone:0,fiber:0,copper:0,gel:0,shard:0,lamp:0,salve:0},
    player:{x:47.5,y:49.5,hp:10,fx:0,fy:-1}
  };
}

function buildStage(seed,chambers,passages,inhabitants) {
  const rng=randomFrom(seed);
  const map=Array.from({length:SIZE},()=>Array.from({length:SIZE},()=>randomRock(rng)));
  for (const [x,y,rx,ry] of chambers) carveRoom(map,x,y,rx,ry);
  for (const [from,to] of passages) {
    const [ax,ay]=chambers[from], [bx,by]=chambers[to];
    carvePassage(map,ax,ay,bx,by,3);
  }
  const enemies=inhabitants.map(([x,y,kind])=>makeEnemy(x+.5,y+.5,kind));
  const level={map,enemies,lamps:[],damage:{},seed};
  addBasalt(level);
  return level;
}

function newStageTwo(seed) {
  return buildStage(seed ^ 0x2ef119,[
    [47,47,8,7],[47,29,8,6],[29,32,9,7],[66,31,10,8],
    [66,53,9,7],[29,55,10,8],[46,69,11,8]
  ],[[0,1],[0,4],[0,5],[1,2],[1,3],[2,5],[3,4],[4,6],[5,6]],[
    [47,29,"ember"],[29,32,"sentinel"],[65,33,"ember"],[69,29,"sentinel"],
    [66,53,"ember"],[29,55,"ember"],[46,69,"sentinel"]
  ]);
}

function newStageThree(seed) {
  return buildStage(seed ^ 0x353ecd,[
    [47,47,8,7],[41,30,11,8],[59,26,10,9],[75,44,10,9],
    [68,63,13,10],[46,70,11,9],[27,55,10,11],[24,36,9,8]
  ],[[0,1],[0,4],[0,6],[1,2],[1,7],[2,3],[3,4],[4,5],[5,6],[6,7]],[
    [40,30,"prism"],[58,28,"bulwark"],[62,25,"prism"],[75,45,"prism"],
    [67,64,"bulwark"],[46,70,"bulwark"],[27,55,"prism"],[24,36,"bulwark"]
  ]);
}

function newStageFour(seed) {
  return buildStage(seed ^ 0x46bb8d,[
    [47,47,8,7],[35,33,10,8],[48,23,9,7],[65,32,11,8],[70,52,10,8],
    [61,68,9,7],[49,70,10,8],[28,57,10,10],[25,42,7,8]
  ],[[0,1],[0,4],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,1]],[
    [33,32,"silt"],[44,24,"archivist"],[51,23,"silt"],[65,30,"archivist"],
    [71,52,"silt"],[61,67,"archivist"],[46,72,"silt"],[28,59,"archivist"],[25,41,"silt"]
  ]);
}

function newStageFive(seed) {
  return buildStage(seed ^ 0x58d26a,[
    [47,47,8,7],[47,27,10,8],[67,29,10,8],[78,43,9,8],[70,55,11,9],
    [64,73,10,9],[45,78,11,8],[30,61,12,9],[23,42,9,8],[29,24,8,7]
  ],[[0,1],[0,4],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,1]],[
    [47,25,"astral"],[50,28,"meteor"],[67,29,"meteor"],[78,43,"astral"],[71,55,"meteor"],
    [63,73,"astral"],[45,77,"astral"],[31,62,"meteor"],[23,43,"astral"],[28,23,"meteor"]
  ]);
}

function newStageSix(seed) {
  return buildStage(seed ^ 0x6c92b1,[
    [47,47,8,7],[49,26,12,9],[68,25,10,7],[83,39,10,10],
    [70,66,13,11],[54,79,11,8],[36,73,9,9],[25,56,12,9],
    [23,37,9,8],[34,21,9,7]
  ],[[0,1],[0,4],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,1]],[
    [46,29,"briar"],[51,24,"rootguard"],[68,25,"briar"],[83,38,"rootguard"],
    [76,66,"briar"],[70,63,"rootguard"],[54,79,"rootguard"],[36,73,"briar"],
    [26,55,"briar"],[23,37,"rootguard"],[34,20,"briar"]
  ]);
}

function newStageSeven(seed) {
  return buildStage(seed ^ 0x7ce815,[
    [47,47,8,7],[48,27,11,8],[68,24,9,7],[81,41,10,9],[75,63,12,9],
    [57,77,11,8],[35,73,9,9],[24,53,11,8],[25,33,10,8],[34,19,8,7]
  ],[[0,1],[0,4],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,1]],[
    [48,25,"frostfox"],[51,29,"iceguard"],[69,24,"frostfox"],[79,42,"iceguard"],
    [76,62,"frostfox"],[71,65,"iceguard"],[56,79,"frostfox"],[35,73,"iceguard"],
    [24,52,"frostfox"],[23,33,"frostfox"],[27,35,"iceguard"],[34,18,"iceguard"]
  ]);
}

function newStageEight(seed) {
  return buildStage(seed ^ 0x8bd649,[
    [47,47,8,7],[47,26,8,9],[69,27,11,7],[81,45,13,7],[77,66,9,10],
    [59,83,11,8],[39,77,10,9],[22,61,10,9],[22,39,9,8],[30,21,10,7]
  ],[[0,1],[0,3],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,1],[1,8]],[
    [48,25,"gearling"],[46,28,"ironmarshal"],[68,27,"gearling"],[78,45,"gearling"],
    [84,44,"ironmarshal"],[75,66,"ironmarshal"],[79,65,"gearling"],[58,81,"ironmarshal"],
    [41,77,"gearling"],[21,60,"ironmarshal"],[25,62,"gearling"],[23,40,"ironmarshal"],[29,22,"gearling"]
  ]);
}

function newStageNine(seed) {
  return buildStage(seed ^ 0x9fc852,[
    [47,47,8,7],[46,24,12,7],[66,23,8,9],[84,35,10,7],[84,55,9,10],
    [73,74,11,7],[55,83,11,8],[33,78,10,9],[20,61,9,10],[22,39,10,8],[27,21,8,8]
  ],[[0,1],[0,4],[0,8],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,1],[7,0]],[
    [45,23,"inkstalker"],[50,25,"bookguard"],[66,23,"bookguard"],[82,36,"inkstalker"],
    [86,34,"bookguard"],[83,54,"inkstalker"],[74,73,"bookguard"],[55,84,"inkstalker"],
    [58,81,"bookguard"],[32,77,"inkstalker"],[21,62,"bookguard"],[18,59,"inkstalker"],
    [22,39,"inkstalker"],[27,21,"bookguard"]
  ]);
}

function newStageTen(seed) {
  return buildStage(seed ^ 0x10dab3,[
    [47,47,8,7],[48,24,11,9],[67,20,9,7],[86,32,10,8],[90,53,10,10],
    [80,73,9,12],[63,86,12,8],[43,83,10,8],[24,75,12,8],[19,54,10,10],
    [22,34,11,8],[30,18,9,7]
  ],[[0,1],[0,4],[0,9],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,1],[7,0]],[
    [47,22,"sunhound"],[52,25,"auroraguard"],[68,20,"sunhound"],[86,33,"auroraguard"],
    [89,52,"sunhound"],[93,55,"auroraguard"],[79,71,"sunhound"],[82,76,"auroraguard"],
    [63,87,"sunhound"],[43,82,"auroraguard"],[25,74,"auroraguard"],[22,77,"sunhound"],
    [18,53,"sunhound"],[22,34,"auroraguard"],[30,18,"sunhound"]
  ]);
}

function currentStage() {
  return state.stage || 1;
}

function activeLevel() {
  if (state.inSurface) return state.surface;
  if (state.inVillage) return state.village;
  if (state.shaft) return state.shafts[state.shaft];
  const key=stageKeys[currentStage()-1];
  return key?state[key]:state;
}

function availableDoorways() {
  const stage=currentStage();
  if (state.inVillage) return [{...villageExit,label:"Return to Stage "+stage}];
  if (state.shaft || state.inSurface) return [];
  const back=stageLinks[stage-2];
  const next=stageLinks[stage-1];
  const doors=back?[{...back,destination:stage-1,color:"blue",back:true}]:[];
  if (next) doors.push({...next,destination:stage+1,back:false});
  doors.push(villageGate);
  return doors;
}

function portalKey(gate) {
  return gate.x+","+gate.y+":"+gate.color;
}

function portalHasLanded(gate) {
  return preferences.reducedMotion || Boolean(activeLevel().landedPortals?.[portalKey(gate)]);
}

function visiblePortals(level,doors,time) {
  let drops=portalDrops.get(level);
  if (!drops) {
    drops=new Map();
    portalDrops.set(level,drops);
  }
  const {player}=state;
  const visible=[];
  for (const gate of doors) {
    const key=portalKey(gate);
    let drop=drops.get(key);
    const appearingAtArrival=doorTravel?.arrived && doorTravel.arrivalPortal===key;
    const nearby=!doorTravel && Math.hypot(player.x-gate.x,player.y-gate.y)<7;
    if (!drop && !level.landedPortals?.[key] && (appearingAtArrival || nearby)) {
      const delay=appearingAtArrival?PORTAL_ARRIVAL_START-doorTravel.elapsed:0;
      if (preferences.reducedMotion) {
        (level.landedPortals ||= {})[key]=true;
      } else {
        drop={start:time+delay};
        drops.set(key,drop);
      }
    }
    if (!drop) {
      if (level.landedPortals?.[key]) visible.push(gate);
      continue;
    }
    const elapsed=time-drop.start;
    if (elapsed<0) continue;
    if (elapsed>=PORTAL_FALL && !level.landedPortals?.[key]) {
      (level.landedPortals ||= {})[key]=true;
      caveAudio.effect("portal-land");
    }
    if (elapsed>=PORTAL_FALL+PORTAL_TREMOR) drops.delete(key);
    visible.push({...gate,dropTime:elapsed});
  }
  return visible;
}

function portalLift(gate) {
  const fall=Math.min(1,(gate.dropTime ?? PORTAL_FALL)/PORTAL_FALL);
  return Math.round((1-fall*fall)*canvas.height*.85);
}

function stageTrial() {
  return state.trials[currentStage()];
}

function trialIsReady() {
  return currentStage()===1?state.won:activeLevel().enemies.every(enemy=>enemy.trialBoss || enemy.hp<=0);
}

function runeOrder() {
  const opening=runeOrders[tileNoise(currentStage(),47,state.seed)%runeOrders.length];
  const {extra}=runeTrials[currentStage()-1];
  return [...opening,...extra.map(index=>opening[index])];
}

function runeClue() {
  const [first,second,third]=runeOrder().map(index=>runeStones[index].name);
  const {hint}=runeTrials[currentStage()-1];
  const opening=third+" comes after "+second+". "+first+" comes before "+second+".";
  return hint?"First three steps: "+opening+" "+hint:opening;
}

function summonTrialBoss(trial) {
  const level=activeLevel();
  carveRoom(level.map,47,60,7,5,level.damage);
  carvePassage(level.map,47,51,47,60,3,level.damage);
  const spawn=[[47.5,60.5],[48.5,60.5],[46.5,60.5],[47.5,59.5],[47.5,61.5]].find(([x,y])=>fits(x,y));
  if (!spawn) {
    trial.progress=0;
    note("The arena is blocked. Mine a space south of camp and try the runes again.");
    return;
  }
  mapLevel=null;
  const boss=makeEnemy(...spawn,trialBosses[currentStage()-1]);
  boss.trialBoss=true;
  if (boss.kind==="dawnwarden") boss.dawnHealthMax=enemyTypes.dawnwarden.hp;
  level.enemies.push(boss);
  trial.bossSummoned=true;
  caveAudio.effect("boss");
  note("The runes summon "+enemyType(boss).name+". Enter the arena south of camp.");
}

function activateRune(index) {
  const trial=stageTrial();
  const order=runeOrder();
  if (order[trial.progress]===index) {
    trial.progress++;
    const rune=runeStones[index];
    sparks(rune.x,rune.y,rune.color);
    caveAudio.effect("rune");
    if (trial.progress===order.length) summonTrialBoss(trial);
    else note(rune.name+" rune activated. "+trial.progress+" of "+order.length+".");
  } else {
    trial.progress=0;
    caveAudio.effect("wrong");
    note("Wrong rune. The stones reset. "+runeClue());
  }
  updatePanel();
  saveGame();
}

function mainObjective(stage) {
  const trial=stageTrial();
  const villageClue=" The portal south of camp leads to Underkeep village.";
  if (trial.lanternLit) return stageClearMessage(stage)+villageClue;
  if (stage===10 && trial.dawnLantern) return trial.dawnLantern.carried
    ?"Bring the recovered lantern to camp and press E to relight it."
    :"Recover the lantern from the dragon’s remains with E.";
  if (trial.bossDefeated) return "Boss defeated. Return to the camp lantern and press E to light it."+villageClue;
  if (trial.bossSummoned) return stage===10?"Approach the Dawn Warden south of camp.":
    "Defeat "+enemyTypes[trialBosses[stage-1]].name+" in the arena south of camp.";
  if (trialIsReady()) return "Activate the three rune stones near camp with E. "+runeClue()+" ("+trial.progress+"/"+runeOrder().length+")";
  if (stage===1) return "Defeat the three Echo Wardens and bring their shards to the camp lantern. Press E to offer them. ("+state.bag.shard+"/3)";
  const remaining=activeLevel().enemies.filter(enemy=>!enemy.trialBoss && enemy.hp>0).length;
  return "Clear the cave to unlock the camp runes. Enemies remaining: "+remaining+".";
}

function stageDirection(gate) {
  return gate.x>CENTER?"east":"west";
}

function stageClearMessage(stage) {
  if (stage===10) return "The Dawn Lantern is lit. A cave exit west of camp leads to daylight.";
  const next=stageLinks[stage-1];
  const allCleared=stageKeys.every((_,index)=>state.trials[index+1].lanternLit);
  const progress=allCleared?"You cleared all "+stageKeys.length+" stages. ":stageNames[stage]+" is clear. ";
  return progress+(next ?
    "The "+next.color+" doorway "+stageDirection(next)+" of camp leads to Stage "+(stage+1)+"." :
    "The blue doorway returns to Stage "+(stage-1)+".");
}

function stageShafts() {
  const stage=currentStage();
  return shaftSites[stage].map(([x,y],index)=>({x:x+.5,y:y+.5,id:stage+"-"+index,index}));
}

function maxHealth() {
  return 10+(state.upgrades.hearts || 0)*2+(state.upgrades.villageWard?2:0);
}

function newVillage(seed) {
  const map=Array.from({length:SIZE},()=>Array(SIZE).fill(BASALT));
  carveRoom(map,47,47,10,7);
  carveRoom(map,47,41,6,4);
  carvePassage(map,47,49,47,54,3);
  carveRoom(map,30,47,8,7);
  carvePassage(map,36,47,42,47,3);
  carveRoom(map,64,47,8,7);
  carvePassage(map,52,47,58,47,3);
  carveRoom(map,47,29,11,7);
  carvePassage(map,47,35,47,41,3);
  const lamps=[[46,43],[48,43],[41,47],[53,47],[45,49],[49,49],[45,53],[49,53],
    [26,47],[32,45],[34,51],[38,48],[56,48],[60,45],[64,47],[69,50],
    [46,37],[48,34],[42,31],[52,31],[47,24]]
    .map(([x,y])=>({x:x+.5,y:y+.5}));
  return {map,enemies:[],lamps,damage:{},seed:seed ^ 0x5a72a,layout:VILLAGE_LAYOUT};
}

function prepareVillage(world) {
  if (world.village?.layout===VILLAGE_LAYOUT) return;
  world.village={...world.village,...newVillage(world.seed)};
}

function travelVillage(entering) {
  // Visiting the village keeps the origin stage in the save's existing stage field.
  const stage=currentStage();
  const gate=entering?villageGate:villageExit;
  const exit=entering?villageExit:villageGate;
  beginTravel({
    gate,exit,arrival:{x:exit.x,y:exit.y-2},color:gate.color,
    stage,title:entering?villageName:stageNames[stage],
    caption:entering?"Underground village":"Returning to camp",
    onArrival() {
      if (entering) prepareVillage(state);
      state.inVillage=entering;
      note(entering?"Welcome to Underkeep. Walk up to a villager and press E to talk.":"You returned to Stage "+stage+": "+stageNames[stage]+".");
    }
  });
}

function newShaft(index) {
  const stage=currentStage();
  const kind=["supply","gems","boss"][(state.seed%3+stage+index)%3];
  const boss=["foreman","furnace","geomancer","leviathan","starwarden","rootheart","icebeast","brassmaw","inkmaw","sunvault"][stage-1];
  const side=index%2===0?-1:1;
  const enemies=kind==="boss"?[[47,34,boss]]:[];
  const level=buildStage(state.seed ^ (stage*997+index*5857),[
    [47,47,5,4],[47+side*4,41,6,4],[47,34,kind==="boss"?8:5,5]
  ],[[0,1],[1,2]],enemies);
  seedOres(level,stage);
  return {...level,kind,claimed:false};
}

function relocate(arrival,exit) {
  arenaAnimation=null;
  const dx=arrival.x-exit.x,dy=arrival.y-exit.y;
  const distance=Math.hypot(dx,dy)||1;
  Object.assign(state.player,arrival,{fx:dx/distance,fy:dy/distance});
  keys.clear();
  hitEffects.length=impacts.length=dashEchoes.length=0;
  swing=null;
  itemUse=null;
  enemySwings=new WeakMap();
  bossAttacks=new WeakMap();
  enemyGaits=new WeakMap();
  cooldown=damageFlash=invulnerability=0;
  revealMinimap();
  updatePanel();
  saveGame();
}

function enterShaft(entrance) {
  beginTravel({
    gate:entrance,exit:shaftExit,arrival:{x:47.5,y:49.5},color:"amber",
    stage:currentStage(),title:"Abandoned Mineshaft",
    onArrival() {
      const shaft=state.shafts[entrance.id] ||= newShaft(entrance.index);
      state.shaft=entrance.id;
      note(!shaftChestHasReward(shaft) ? "You return to a cleared mineshaft." :
        shaft.enemies.some(enemy=>enemy.hp>0) ? enemyType(shaft.enemies[0]).name+" guards this mineshaft’s chest." :
        "Follow the old rails to the chest.");
    }
  });
}

function shaftChestHasReward(level) {
  return !level?.claimed || (level.kind==="boss" && !state.upgrades[shaftGear[currentStage()].key]);
}

function interactInShaft() {
  const {player,bag,upgrades}=state;
  const level=activeLevel();
  if (Math.hypot(player.x-shaftExit.x,player.y-shaftExit.y)<1.6) {
    const entrance=stageShafts().find(site=>site.id===state.shaft);
    const stage=currentStage();
    beginTravel({
      gate:shaftExit,exit:entrance,arrival:{x:entrance.x,y:entrance.y+2},color:"amber",
      stage,title:stageNames[stage],
      onArrival() {
        state.shaft=null;
        note("You climbed back into "+stageNames[stage]+".");
      }
    });
    return;
  }
  if (Math.hypot(player.x-shaftChest.x,player.y-shaftChest.y)>=1.6) {
    note("Follow the rails to the chest, or climb out at the entrance.");
    return;
  }
  if (!shaftChestHasReward(level)) {note("This chest is empty.");return;}
  if (level.enemies.some(enemy=>enemy.hp>0)) {note("Defeat the boss to unlock the chest.");return;}
  const stage=currentStage();
  const gear=shaftGear[stage];
  const earnsUpgrade=level.kind==="boss" && !upgrades[gear.key];
  const gems=level.claimed?0:(level.kind==="boss"?5:3)+stage;
  bag.gem+=gems;
  if (earnsUpgrade) {
    upgrades[gear.key]=true;
    upgrades.hearts=(upgrades.hearts || 0)+1;
    player.hp=maxHealth();
    notifyUpgrade(gear.name,"+2 maximum health. "+gear.effect+(gems?" Also found "+gems+" gems.":""));
    note("Found "+gear.name+" and a heart crystal.");
  } else {
    notifyReward("Chest reward","+"+gems+" gems","Use gems to craft salves at camp.");
    note("Recovered "+gems+" gems. Use them to craft salves at camp.");
    caveAudio.effect("loot");
  }
  level.claimed=true;
  sparks(shaftChest.x,shaftChest.y,"#ffde8c");
  updatePanel();
  saveGame();
}

function enemyType(enemy) {
  return enemyTypes[enemy.kind || (enemy.guardian?"warden":"crawler")];
}

function tileNoise(col,row,seed) {
  let hash = Math.imul(col,374761393) ^ Math.imul(row,668265263) ^ seed;
  hash = Math.imul(hash ^ (hash >>> 13),1274126177);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function addBasalt(world) {
  for (let row=1;row<SIZE-1;row++) {
    for (let col=1;col<SIZE-1;col++) {
      if (world.basaltAdded && row<LEGACY_SIZE && col<LEGACY_SIZE) continue;
      if (world.map[row][col] !== 1 || world.damage[col+","+row]) continue;
      if (Math.hypot(col-CENTER,row-CENTER)<11) continue;
      const vein=tileNoise(Math.floor(col/4),Math.floor(row/4),world.seed);
      if (vein%7===0 && tileNoise(col,row,world.seed)%5!==0) world.map[row][col]=BASALT;
    }
  }
  world.basaltAdded=true;
}

function seedOres(level,stage) {
  if (level.oresSeeded) return;
  const {map,damage,seed}=level;
  const unlocked=oreTiers.filter(ore=>stage>=ore.stage);
  const remaining=[];
  const counts=new Map(unlocked.map(ore=>[ore.type,0]));
  for (let y=1;y<SIZE-1;y++) {
    for (let x=1;x<SIZE-1;x++) {
      if (map[y][x]!==1 || damage[x+","+y]) continue;
      if (map[y-1][x] && map[y+1][x] && map[y][x-1] && map[y][x+1]) continue;
      const roll=tileNoise(Math.floor(x/2),Math.floor(y/2),seed^0x0ae63)%100;
      const ore=unlocked.find(entry=>roll<entry.threshold);
      if (ore) {
        map[y][x]=ore.type;
        counts.set(ore.type,counts.get(ore.type)+1);
      } else remaining.push({x,y});
    }
  }
  remaining.sort((a,b)=>Math.hypot(a.x-CENTER,a.y-CENTER)-Math.hypot(b.x-CENTER,b.y-CENTER));
  let index=0;
  for (const ore of unlocked) {
    const minimum=ore.stage===stage?4:3;
    for (let n=counts.get(ore.type);n<minimum && index<remaining.length;n++) {
      const {x,y}=remaining[index++];
      map[y][x]=ore.type;
    }
  }
  // Always leave a couple of iron veins on the walls near the first camp.
  if (stage===1) {
    const nearby=remaining.slice(index).filter(({x,y})=>Math.hypot(x-CENTER,y-CENTER)<10).slice(0,3);
    for (const {x,y} of nearby) map[y][x]=5;
  }
  level.oresSeeded=true;
}

function prepareOres(world) {
  for (const ore of oreTiers) world.bag[tiles[ore.type].drop] ??= 0;
  seedOres(world,1);
  for (let index=1;index<stageKeys.length;index++) {
    const level=world[stageKeys[index]];
    if (level) seedOres(level,index+1);
  }
  for (const [id,shaft] of Object.entries(world.shafts)) seedOres(shaft,Number(id.split("-")[0]));
}

function expandWorld(world) {
  world.bag.gem ??= 0;
  world.bag.gemSalve ??= 0;
  world.shafts ??= {};
  for (const shaft of Object.values(world.shafts)) delete shaft.bossArena;
  const legacyTrials=!world.trials;
  world.trials ??= {};
  for (let stage=1;stage<=stageKeys.length;stage++) {
    const nextKey=stageKeys[stage];
    const priorLevel=world[stageKeys[stage-1]];
    const legacyUnlocked=legacyTrials && (stage===1?world.won:priorLevel?.enemies.every(enemy=>enemy.hp<=0));
    const previouslyOpened=Boolean(nextKey && (world[nextKey] || legacyUnlocked));
    world.trials[stage] ??= {progress:0,bossSummoned:previouslyOpened,bossDefeated:previouslyOpened,lanternLit:previouslyOpened};
  }
  const dawnBoss=world[stageKeys[9]]?.enemies.find(enemy=>enemy.trialBoss && enemy.kind==="dawnwarden");
  if (dawnBoss?.hp>0 && !dawnBoss.dawnHealthMax) {
    dawnBoss.dawnHealthMax=enemyTypes.dawnwarden.hp;
    dawnBoss.hp=Math.min(dawnBoss.dawnHealthMax,Math.ceil(dawnBoss.hp/82*dawnBoss.dawnHealthMax));
  }
  openDawnExit(world);
  if (world.inSurface) world.surface ||= newSurface(world.seed);
  if (world.inVillage || world.village) prepareVillage(world);
  if (world.expanded) return;
  const rng=randomFrom(world.seed ^ 0x5fa10);
  const {map,damage}=world;
  for (const row of map) {
    while (row.length<SIZE) row.push(randomRock(rng));
  }
  while (map.length<SIZE) map.push(Array.from({length:SIZE},()=>randomRock(rng)));
  for (const [x,y,rx,ry] of meadows) carveRoom(map,x,y,rx,ry,damage);

  const routes=[
    [40,46,18,29], [53,45,75,24], [54,38,94,38], [75,24,111,23],
    [111,23,112,55], [68,57,112,55], [52,50,76,86], [112,55,119,88],
    [76,86,119,88], [119,88,111,119], [111,119,68,119], [76,86,68,119],
    [68,119,26,96], [26,59,26,96], [26,96,18,29]
  ];
  for (const [ax,ay,bx,by] of routes) carvePassage(map,ax,ay,bx,by,4,damage);
  addBasalt(world);
  world.expanded=true;
}

function spawnWildlife() {
  const habitats=[[50,50,5.5],[42,47,5.5],...meadows.flatMap(([x,y])=>[[x-4,y,6],[x+4,y+2,6]])];
  return habitats.flatMap(([x,y,radius],index)=>{
    const homeX=x+.5,homeY=y+.5;
    if (state.map[y][x]!==0) return [];
    return [{x:homeX,y:homeY,homeX,homeY,radius,tx:homeX,ty:homeY,
      wait:0,direction:index%2?1:-1,kind:index%2?"mole":"hare"}];
  });
}

function updateWildlife(dt) {
  for (const animal of wildlife) {
    if (Math.hypot(animal.x-state.player.x,animal.y-state.player.y)>20) continue;
    animal.wait-=dt;
    if (animal.wait<=0) {
      const angle=Math.random()*Math.PI*2;
      const distance=Math.random()*animal.radius;
      const tx=animal.homeX+Math.cos(angle)*distance;
      const ty=animal.homeY+Math.sin(angle)*distance;
      if (fits(tx,ty) && sight(animal.x,animal.y,tx,ty)) {
        animal.tx=tx;
        animal.ty=ty;
      }
      animal.wait=2+Math.random()*4;
    }
    const dx=animal.tx-animal.x,dy=animal.ty-animal.y;
    const distance=Math.hypot(dx,dy);
    if (distance<.1) continue;
    const step=Math.min(distance,dt*(animal.kind==="hare"?1.65:1.1));
    move(animal,dx/distance*step,dy/distance*step);
    if (Math.abs(dx)>.1) animal.direction=Math.sign(dx);
  }
}

function makeEnemy(x,y,kind) {
  return {x,y,homeX:x,homeY:y,hp:enemyTypes[kind].hp,kind,guardian:kind==="warden",hit:0};
}

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if ([LEGACY_SIZE,SIZE].includes(saved?.map?.length) && saved.player && saved.bag && saved.enemies) return saved;
  } catch {}
  return null;
}

function saveGame(manual=false) {
  if (doorTravel?.death && !doorTravel.arrived) return false;
  try {
    const snapshot = JSON.stringify(state);
    if (!manual && saveStatus.dataset.state === "saved" && localStorage.getItem(SAVE_KEY) === snapshot) return true;
    localStorage.setItem(SAVE_KEY, snapshot);
    if (localStorage.getItem(SAVE_KEY) !== snapshot) {
      throw new Error("Saved data did not match the expedition.");
    }
    saveStatus.dataset.state = "saved";
    saveStatus.textContent = "✓ Saved at " + new Date().toLocaleTimeString();
    if (manual) note("Expedition saved.");
    return true;
  } catch {
    saveStatus.dataset.state = "error";
    saveStatus.textContent = "Save failed";
    if (manual) note("The browser could not save your expedition.");
    return false;
  }
}

function note(message) {
  byId("message").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    byId("message").textContent = "Green walls yield fiber. Amber veins hold copper. Blue-gray basalt is decorative.";
  },5500);
}

function notifyUpgrade(name,effect) {
  caveAudio.effect("upgrade");
  notifyReward("Upgrade acquired",name,effect);
}

function notifyReward(heading,name,effect) {
  byId("reward-heading").textContent=heading;
  const toast=byId("upgrade-notification");
  byId("upgrade-name").textContent=name;
  byId("upgrade-effect").textContent=effect;
  toast.hidden=false;
  clearTimeout(upgradeTimer);
  upgradeTimer=setTimeout(()=>{toast.hidden=true;},6000);
}

function campDistance() {
  return Math.hypot(state.player.x-47.5,state.player.y-47.5);
}

function openRecipes() {
  if (doorTravel || gamePaused) return;
  const picker=byId("recipe-select");
  activeRecipe=recipes[Number(picker.value) || 0];
  byId("recipe-popup").hidden=false;
  updateRecipePopup();
  picker.focus();
}

function closeRecipe() {
  activeRecipe=null;
  byId("recipe-popup").hidden=true;
}

function activateSlot(number) {
  if (doorTravel || gamePaused) return;
  if (number<=3) {equipTool(number);return;}
  if (number===4 || number===10) {
    useHealingSalve(number===4?"salve":"gemSalve",number===4?5:8);
    return;
  }
  const {key,use}=hotbarMaterials[number-5];
  byId("hotbar-detail").textContent=materialNames[key]+" · "+state.bag[key]+" in your bag. "+use;
  for (const [index,slot] of hotbarSlots.entries()) {
    slot.dataset.inspected=String(index===number-1);
  }
}

function updateRecipePopup() {
  const recipe=activeRecipe;
  if (!recipe) return;
  const ingredients=Object.entries(recipe.cost).map(([item,count])=>
    count+" "+materialNames[item].toLowerCase()+" ("+state.bag[item]+" owned)");
  const ready=canCraft(recipe);
  const crafted=Boolean(recipe.unlock && state.upgrades[recipe.unlock]);
  byId("recipe-title").textContent=recipe.name;
  byId("recipe-cost").textContent=preferences.creativeMode?"Free in Creative Mode":ingredients.join(" · ");
  byId("recipe-status").textContent=crafted?"Already crafted." :
    preferences.creativeMode?"Craft anywhere." :
    recipe.unlock==="sword" && !state.upgrades.blade?"Craft the stone blade first." :
    activeLevel().bossArena?"Defeat the boss before crafting." :
    state.shaft || state.inVillage || campDistance()>4?"Return to the camp lantern to craft." :
    ready?"":"Gather the missing materials.";
  byId("craft-recipe").disabled=!ready;
}

function craftActiveRecipe() {
  const recipe=activeRecipe;
  if (!recipe || !canCraft(recipe)) return;
  craftRecipe(recipe);
  saveGame();
  canvas.focus();
}

function craftRecipe(recipe) {
  if (!preferences.creativeMode) {
    for (const [item,count] of Object.entries(recipe.cost)) state.bag[item]-=count;
  }
  if (recipe.unlock) {
    state.upgrades[recipe.unlock]=true;
    notifyUpgrade(recipe.name,recipe.effect);
  } else state.bag[recipe.item]+=recipe.count;
  note("Crafted "+recipe.name.toLowerCase()+".");
  updatePanel();
}

function equipTool(tool) {
  if (doorTravel) return;
  if (tool===2 && equipmentKeys()[1]==="unarmed") {
    note("Craft or find a blade before equipping it.");
    return;
  }
  if (tool===3 && !state.bag.lamp) {
    note("Craft a lantern before equipping it.");
    return;
  }
  if (selected!==tool) caveAudio.effect("select");
  changeTool(tool);
}

function useHealingSalve(item,amount) {
  if (doorTravel) return;
  if (heal(item,amount)) beginItemUse(item,.48);
  else note(state.bag[item]?"Health is already full.":"No "+materialNames[item].toLowerCase()+" in your bag.");
}

function changeTool(tool) {
  selected = tool;
  updatePanel();
}

function canCraft(recipe) {
  if (gamePaused || doorTravel || state.upgrades[recipe.unlock]) return false;
  if (preferences.creativeMode) return true;
  return !state.shaft && !state.inVillage && !state.inSurface && !activeLevel().bossArena && campDistance() <= 4 &&
    (recipe.unlock !== "sword" || state.upgrades.blade) &&
    Object.entries(recipe.cost).every(([item,count]) => state.bag[item]>=count);
}

function updatePanel() {
  const {bag,player} = state;
  if (selected===3 && !bag.lamp) selected=1;
  byId("health").textContent = "♥ " + player.hp + " / " + maxHealth();
  const equipment=equipmentKeys();
  const pickaxe=equipmentNames[equipment[0]];
  const blade=equipmentNames[equipment[1]];
  byId("tool").textContent = [pickaxe, blade, "Lantern ("+bag.lamp+")"][selected-1];
  hotbarSlots[0].querySelector("span").textContent=pickaxe;
  hotbarSlots[1].querySelector("span").textContent=blade;
  for (let index=0;index<3;index++) hotbarSlots[index].setAttribute("aria-pressed",String(selected===index+1));
  drawEquipmentIcons(equipment);
  for (const {key} of hotbarMaterials) byId("hotbar-"+key+"-count").textContent=bag[key];
  for (const item of [...materialKeys,"lamp","salve"]) {
    byId(item+"-count").textContent = bag[item];
  }
  byId("gem-salve-count").textContent=bag.gemSalve;
  updateDashIndicator();
  const stage=currentStage();
  byId("depth").textContent = state.inSurface?surfaceName:"Stage "+stage+(state.inVillage?" · "+villageName:
    state.shaft?" · Abandoned mineshaft":" · Camp "+Math.floor(campDistance())+" tiles away");
  if (state.inSurface) {
    byId("objective").textContent="Explore Sunrise Meadow. Press E at the cave mouth to return to Dawnvault.";
  } else if (activeLevel().bossArena) {
    byId("objective").textContent="Arena sealed. Defeat the boss to bring down the wall.";
  } else if (state.inVillage) {
    byId("objective").textContent="Explore Mushroom Gardens to the west, Lantern Row to the east, and Echo Pond to the north. Press E to interact. The south portal returns to Stage "+stage+".";
  } else if (state.shaft) {
    const level=activeLevel();
    byId("objective").textContent=!shaftChestHasReward(level)?"Chest recovered. Press E at the entrance to climb out." :
      level.enemies.some(enemy=>enemy.hp>0) ? "Defeat "+enemyType(level.enemies[0]).name+" to unlock the chest." :
      "Find the chest at the end of the rails and press E to open it.";
  } else {
    byId("objective").textContent=mainObjective(stage);
  }
  updateRecipePopup();
}

function arenaContains(arena,x,y,margin=0) {
  return arena && x>=arena.left-margin && x<=arena.right+margin &&
    y>=arena.top-margin && y<=arena.bottom+margin;
}

function tile(x,y) {
  if (x<1 || y<1 || x>=SIZE-1 || y>=SIZE-1) return -1;
  const level=activeLevel();
  const arena=level.bossArena;
  if (arenaContains(arena,x,y) &&
      (x===arena.left || x===arena.right || y===arena.top || y===arena.bottom)) return BOSS_WALL;
  return level.map[y][x];
}

function fits(x,y) {
  const margin = .25;
  if (state.inVillage) {
    if (Math.hypot((x-villagePond.x)/(villagePond.rx+margin),(y-villagePond.y)/(villagePond.ry+margin))<1) return false;
    if (villageResidents.some(resident=>{
      const front=resident.y-villageHouse.setback/TILE;
      return Math.abs(x-resident.x)<villageHouse.halfWidth/TILE+margin &&
        y>front-villageHouse.depth/TILE-margin && y<front+margin;
    })) return false;
  }
  return tile(Math.floor(x-margin),Math.floor(y-margin))===0 &&
    tile(Math.floor(x+margin),Math.floor(y-margin))===0 &&
    tile(Math.floor(x-margin),Math.floor(y+margin))===0 &&
    tile(Math.floor(x+margin),Math.floor(y+margin))===0;
}

function move(actor,dx,dy) {
  if (fits(actor.x+dx,actor.y)) actor.x+=dx;
  if (fits(actor.x,actor.y+dy)) actor.y+=dy;
}

function sight(ax,ay,bx,by,includeTargetWall=false) {
  const steps = Math.ceil(Math.hypot(bx-ax,by-ay)*6);
  for (let i=1;i<steps;i++) {
    const col=Math.floor(ax+(bx-ax)*i/steps);
    const row=Math.floor(ay+(by-ay)*i/steps);
    if (tile(col,row)) return includeTargetWall && col===Math.floor(bx) && row===Math.floor(by);
  }
  return true;
}

function sparks(x,y,color) {
  for(let i=0;i<9;i++) {
    const angle = Math.random()*Math.PI*2;
    const speed = .8+Math.random()*3;
    hitEffects.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,color,life:.35});
  }
}

function showImpact(x,y,color,label="") {
  impacts.push({x,y,color,label,life:.48});
  if (!preferences.reducedMotion) sparks(x,y,color);
}

function beginSwing() {
  const {fx,fy}=state.player;
  itemUse=null;
  swing={angle:Math.atan2(fy,fx),tool:selected,item:equipmentKeys()[selected-1],life:SWING_DURATION};
}

function beginItemUse(item,duration) {
  swing=null;
  const {fx,fy}=state.player;
  itemUse={item,duration,life:duration,angle:Math.atan2(fy,fx)};
}

function animatePlayerHit(enemy,damage) {
  const {x,y}=state.player;
  const dx=x-enemy.x,dy=y-enemy.y;
  const distance=Math.hypot(dx,dy)||1;
  hurtDirection={x:dx/distance,y:dy/distance};
  enemySwings.set(enemy,{angle:Math.atan2(dy,dx),life:ENEMY_SWING_DURATION});
  damageFlash=HURT_DURATION;
  swing=null;
  itemUse=null;
  showImpact(x,y,"#ff867f","−"+damage);
  caveAudio.effect("hurt");
}

function widenBossArena(bounds,extra,padding=ARENA_PADDING) {
  return {
    left:Math.max(1,bounds.left-extra),right:Math.min(SIZE-2,bounds.right+extra),
    top:Math.max(1,bounds.top-extra),bottom:Math.min(SIZE-2,bounds.bottom+extra),
    padding
  };
}

function clearBossArenaTerrain(level) {
  const arena=level.bossArena;
  for (let y=Math.max(1,arena.top-1);y<=Math.min(SIZE-2,arena.bottom+1);y++) {
    for (let x=Math.max(1,arena.left-1);x<=Math.min(SIZE-2,arena.right+1);x++) {
      level.map[y][x]=0;
      delete level.damage[x+","+y];
    }
  }
}

function sealBossArena(level,boss) {
  if (state.shaft || level.bossArena) return;
  const {player}=state;
  const padding=isDawnBoss(boss)?DAWN_ARENA_PADDING:ARENA_PADDING;
  level.bossArena=widenBossArena({
    left:Math.floor(Math.min(player.x,boss.x,boss.homeX)),
    right:Math.floor(Math.max(player.x,boss.x,boss.homeX)),
    top:Math.floor(Math.min(player.y,boss.y,boss.homeY)),
    bottom:Math.floor(Math.max(player.y,boss.y,boss.homeY))
  },padding,padding);
  clearBossArenaTerrain(level);
  if (!preferences.reducedMotion) arenaAnimation={level,arena:level.bossArena,time:0};
  mapLevel=null;
  revealMinimap(true);
  if (activeRecipe) {
    closeRecipe();
    canvas.focus({preventScroll:true});
  }
  note("An unbreakable wall seals the arena!");
  caveAudio.effect("arena-rise");
  updatePanel();
  saveGame();
}

function unsealBossArena(level) {
  if (!level.bossArena) return;
  delete level.bossArena;
  mapLevel=null;
  revealMinimap(true);
}

function strikeEnemy(target,damage) {
  const {player,bag}=state;
  const level=activeLevel();
  const type=enemyType(target);
  const dragon=isDawnBoss(target);
  if (dragon && !dawnBossVulnerable(target)) return;
  if (type.boss) sealBossArena(level,target);
  target.hp-=damage;
  caveAudio.effect("strike");
  target.hit=.2;
  const gap=Math.hypot(target.x-player.x,target.y-player.y) || 1;
  if (!dragon) move(target,(target.x-player.x)/gap*.5,(target.y-player.y)/gap*.5);
  showImpact(target.x,target.y,target.guardian?"#e9a9ff":currentStage()===3?"#8fe6ce":"#ffe1a2",String(damage));
  if (target.hp<=0) {
    if (type.boss && !state.shaft) {
      if (!preferences.reducedMotion) {
        const art=variantSprites[target.kind] || wardenSprite;
        const sprite=dragon?captureDragonCrumble(target):largeEnemySprite(target.kind,art) || enemySpriteAtScale(art,4);
        const gait=enemyGaits.get(target);
        const flipped=gait?.walking?gait.direction<0:player.x<target.x;
        arenaAnimation={level,arena:level.bossArena,time:0,body:{x:target.x,y:target.y,sprite,flipped,dragon}};
      }
      caveAudio.effect("arena-crumble");
      unsealBossArena(level);
    }
    bag.gel+=type.gel;
    if (target.guardian) {
      bag.shard++;
      caveAudio.effect("loot");
    }
    if (state.shaft && type.boss) {
      note(type.name+" defeated. The chest is unlocked.");
    } else if (target.trialBoss) {
      stageTrial().bossDefeated=true;
      if (dragon) {
        stageTrial().dawnLantern={x:target.x,y:target.y,carried:false};
        note(dragonName+" crumbled. Recover the lantern from its remains.");
      } else note(type.name+" defeated. Return to camp and light the lantern.");
    } else if (!state.shaft && currentStage()>1 && trialIsReady()) {
      note("The camp runes are ready. "+runeClue());
    } else {
      note(type.name+" defeated. "+(target.guardian?"Echo shard recovered.":"Gel collected."));
    }
    updatePanel();
    saveGame();
  }
}

function act(x,y,fromKeyboard=false) {
  if (cooldown>0 || doorTravel || lanternShatter || dash || gamePaused || state.inVillage || state.inSurface) return;
  const {player,bag,upgrades} = state;
  const level=activeLevel();
  const dx=x-player.x, dy=y-player.y, distance=Math.hypot(dx,dy);
  if (distance>.05) {
    player.fx=dx/distance;
    player.fy=dy/distance;
  }
  if (selected!==3) {
    const target = level.enemies.filter(enemy => enemy.hp>0 && Math.hypot(enemy.x-player.x,enemy.y-player.y)<1.8 &&
      (fromKeyboard ? (enemy.x-player.x)*player.fx+(enemy.y-player.y)*player.fy>-.05 : Math.hypot(enemy.x-x,enemy.y-y)<.72) &&
      sight(player.x,player.y,enemy.x,enemy.y))
      .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
    if (target) {
      cooldown=selected===2?.29:.48;
      const blade=upgrades.dawnBlade?8:upgrades.starblade?7:upgrades.silverBlade?6:upgrades.stonefang?5:upgrades.sword?4:upgrades.blade?3:1;
      beginSwing();
      strikeEnemy(target,selected===2?blade:1);
      return;
    }
  }
  const col=Math.floor(x), row=Math.floor(y);
  const kind=tile(col,row);
  const rock=tiles[kind];
  const mining=pickaxeMining[equipmentKeys()[0]];
  if (selected===1 && (kind===BASALT || kind===BOSS_WALL) && Math.hypot(col+.5-player.x,row+.5-player.y)<=2.25) {
    cooldown=mining.interval;
    beginSwing();
    showImpact(col+.5,row+.5,kind===BOSS_WALL?"#d8a9ff":basalt.fleck);
    caveAudio.effect("mine");
    const message=kind===BOSS_WALL?"Defeat the boss to bring down the arena wall.":"Basalt is solid and can’t be mined.";
    if (byId("message").textContent!==message) note(message);
    return;
  }
  if (selected===1 && rock && Math.hypot(col+.5-player.x,row+.5-player.y)<=2.25 &&
    sight(player.x,player.y,col+.5-(col+.5-player.x)*.55,row+.5-(row+.5-player.y)*.55)) {
    cooldown=mining.interval;
    const key=col+","+row;
    level.damage[key]=(level.damage[key] || 0)+mining.power;
    beginSwing();
    showImpact(col+.5,row+.5,rock.fleck);
    caveAudio.effect(level.damage[key]>=rock.hp?"break":"mine");
    if (level.damage[key]>=rock.hp) {
      level.map[row][col]=0;
      mapLevel=null;
      revealMinimap(true);
      delete level.damage[key];
      const yieldCount=kind===3?(upgrades.prospector || upgrades.frostPick?3:2):kind>BASALT?2:1;
      bag[rock.drop]+=yieldCount;
      updatePanel();
    }
  }
  if (selected===3 && distance<=2.5 && !tile(col,row) && sight(player.x,player.y,col+.5,row+.5)) {
    if (!bag.lamp) { note("Craft more lanterns at camp."); return; }
    if (level.lamps.some(lamp=>lamp.x===col+.5 && lamp.y===row+.5)) return;
    cooldown=.25;
    beginItemUse("lantern",.28);
    level.lamps.push({x:col+.5,y:row+.5});
    bag.lamp--;
    caveAudio.effect("select");
    updatePanel();
    saveGame();
  }
}

function useFacing() {
  const {x,y,fx,fy}=state.player;
  let distance=1.1;
  if (selected===1) {
    for (let step=.15;step<=1.8;step+=.15) {
      if (tile(Math.floor(x+fx*step),Math.floor(y+fy*step))) { distance=step;break; }
    }
  }
  act(x+fx*distance,y+fy*distance,true);
}

function beginTravel(route) {
  closeRecipe();
  dash=null;
  itemUse=null;
  const {x,y}=state.player;
  doorTravel={...route,elapsed:0,origin:{x,y},arrived:false};
  caveAudio.effect(route.death?"death":"portal");
  keys.clear();
}

function advanceDoorTravel(dt) {
  const travel=doorTravel;
  travel.elapsed+=dt;
  const duration=travel.death?DEATH_TIMING.duration:TRAVEL_DURATION;
  if (!travel.arrived && travel.elapsed>=duration/2) {
    travel.onArrival();
    travel.arrived=true;
    if (!travel.death) {
      const gate=availableDoorways().find(door=>door.x===travel.exit.x && door.y===travel.exit.y);
      if (gate && !activeLevel().landedPortals?.[portalKey(gate)]) travel.arrivalPortal=portalKey(gate);
    }
    if (!fits(travel.arrival.x,travel.arrival.y)) travel.arrival={x:travel.exit.x,y:travel.exit.y};
    relocate(travel.arrival,travel.exit);
  }
  const hold=travel.arrivalPortal && !preferences.reducedMotion?PORTAL_ARRIVAL_HOLD:0;
  if (travel.elapsed>=duration+hold) {
    doorTravel=null;
    if (!travel.death && !shatterDawnLantern()) startStageStory();
  }
}

function resetEnemy(enemy) {
  Object.assign(enemy,{x:enemy.homeX,y:enemy.homeY,hp:enemyType(enemy).hp,hit:0});
}

function applyDeathPenalty() {
  const losses=[];
  let total=0,shardsLost=0;
  for (const [item,count] of Object.entries(state.bag)) {
    const lost=Math.floor(count/2);
    if (!lost) continue;
    state.bag[item]-=lost;
    total+=lost;
    const name=(materialNames[item] || item).toLowerCase();
    losses.push(lost+" "+(lost===1?name.replace(/s$/,""):name));
    if (item==="shard") shardsLost=lost;
  }
  if (shardsLost && !state.won) {
    const guardians=state.enemies.filter(enemy=>enemy.guardian && enemy.hp<=0);
    for (const guardian of guardians.slice(0,shardsLost)) resetEnemy(guardian);
  }
  notifyReward("Death penalty",total?"Lost "+total+(total===1?" item":" items"):"No items lost",
    losses.join(" · "));
}

function beginDeathTransition(enemies) {
  const inShaft=Boolean(state.shaft);
  const arrival={x:47.5,y:49.5};
  beginTravel({
    death:true,color:"crimson",stage:currentStage(),title:"You have fallen",
    caption:inShaft?"Returning to the mineshaft entrance":"Returning to camp",
    exit:{x:arrival.x,y:arrival.y+1},arrival,
    onArrival() {
      unsealBossArena(activeLevel());
      state.player.hp=maxHealth();
      for (const foe of enemies) {
        if (foe.hp>0) resetEnemy(foe);
      }
      applyDeathPenalty();
      note(inShaft?"You woke at the shaft entrance.":"You woke at camp.");
    }
  });
  updatePanel();
}

function canOfferShards() {
  return !state.shaft && currentStage()===1 && !state.won && state.bag.shard>=3 && campDistance()<=4;
}

function villageOfferStatus(offer) {
  if (offer.unlock && state.upgrades[offer.unlock]) return "Owned";
  if (Object.entries(offer.cost).some(([item,count])=>(state.bag[item] || 0)<count)) return "Need materials";
  return offer.item==="gem"?"Trade":"Buy";
}

function villageInventoryText(items) {
  return Object.entries(items).map(([item,count])=>count+" "+materialNames[item].toLowerCase().replace(/s$/,count===1?"":"s")).join(" · ");
}

function completeVillageOffer(resident,offer,index) {
  if (!state.inVillage || !villageDialog.open || !["Trade","Buy"].includes(villageOfferStatus(offer))) return;
  const {bag,upgrades,player}=state;
  const before={...bag};
  const health=player.hp;
  for (const [item,count] of Object.entries(offer.cost)) bag[item]-=count;
  if (offer.item) bag[offer.item]=(bag[offer.item] || 0)+offer.count;
  if (offer.unlock) upgrades[offer.unlock]=true;
  if (offer.unlock==="villageWard") player.hp+=2;
  if (!saveGame()) {
    Object.assign(bag,before);
    if (offer.unlock) delete upgrades[offer.unlock];
    player.hp=health;
    byId("village-status").textContent="The sale couldn’t be saved. Your items were returned.";
    return;
  }
  updatePanel();
  caveAudio.effect(offer.unlock?"upgrade":"loot");
  byId("village-status").textContent="Received "+offer.name+".";
  renderVillageOffers(resident);
  const button=byId("village-offers").children[index]?.lastElementChild;
  (button && !button.disabled?button:byId("village-close")).focus();
}

function renderVillageOffers(resident) {
  const offers=resident.offers || [];
  const currencies=[...new Set(offers.flatMap(offer=>Object.keys(offer.cost)))];
  byId("village-wallet").textContent=currencies.length?
    "In your bag · "+villageInventoryText(Object.fromEntries(currencies.map(item=>[item,state.bag[item]]))):"";
  byId("village-offers").replaceChildren(...offers.map((offer,index)=>{
    const row=document.createElement("li");
    const details=document.createElement("div");
    const name=document.createElement("strong");
    name.textContent=offer.name;
    const cost=document.createElement("small");
    cost.textContent=villageInventoryText(offer.cost)+(offer.effect?" · "+offer.effect:"");
    details.append(name,cost);
    const button=document.createElement("button");
    const status=villageOfferStatus(offer);
    button.type="button";
    button.textContent=status;
    button.disabled=status!=="Buy" && status!=="Trade";
    button.setAttribute("aria-label",status+" · "+offer.name+" · "+villageInventoryText(offer.cost));
    button.onclick=()=>completeVillageOffer(resident,offer,index);
    row.append(details,button);
    return row;
  }));
}

function useVillageLandmark(landmark) {
  if (landmark.kind==="spring") {
    if (state.player.hp>=maxHealth()) {note("You rest at the spring. Your health is already full.");return;}
    state.player.hp=maxHealth();
    caveAudio.effect("heal");
    note("The spring restored your health.");
    updatePanel();
    saveGame();
  } else if (landmark.kind==="basket") {
    if (state.village.harvested) {note("You already collected Fern’s welcome basket.");return;}
    const {bag,village}=state;
    bag.fiber+=6;
    bag.salve+=2;
    village.harvested=true;
    if (!saveGame()) {
      bag.fiber-=6;
      bag.salve-=2;
      delete village.harvested;
      note("The basket couldn’t be saved. Its supplies are still here.");
      return;
    }
    caveAudio.effect("loot");
    notifyReward("Garden basket","Supplies collected","6 fiber · 2 healing salves");
    updatePanel();
  } else {
    caveAudio.effect("rune");
    note("The lantern bell rings across Underkeep.");
  }
  sparks(landmark.x,landmark.y,landmark.color);
}

function interactInVillage() {
  const {x,y}=state.player;
  if (Math.hypot(x-villageExit.x,y-villageExit.y)<1.6) {
    travelVillage(false);
    return;
  }
  const landmark=villageLandmarks.find(site=>Math.hypot(x-site.x,y-site.y)<1.6);
  if (landmark) {useVillageLandmark(landmark);return;}
  const resident=villageResidents.find(person=>Math.hypot(x-person.x,y-person.y)<1.55);
  if (!resident) {note("Follow the signposts and press E at villagers and landmarks.");return;}
  closeRecipe();
  keys.clear();
  byId("village-title").textContent=resident.name;
  byId("village-role").textContent=resident.role;
  byId("village-greeting").textContent=resident.greeting;
  byId("village-status").textContent="";
  renderVillageOffers(resident);
  villageDialog.showModal();
}

function interact() {
  if (doorTravel || lanternShatter) return;
  if (activeLevel().bossArena) {note("Defeat the boss to leave the arena.");return;}
  const {player,bag}=state;
  if (state.inSurface) {
    if (Math.hypot(player.x-meadowCave.x,player.y-meadowCave.y)<2) travelSurface(false);
    return;
  }
  if (dawnExitOpen() && Math.hypot(player.x-dawnExit.x,player.y-dawnExit.y)<2) {
    travelSurface(true);
    return;
  }
  if (state.inVillage) {interactInVillage();return;}
  if (state.shaft) {interactInShaft();return;}
  const shaft=stageShafts().find(site=>Math.hypot(player.x-site.x,player.y-site.y)<1.6);
  if (shaft) {enterShaft(shaft);return;}
  const gate=availableDoorways().find(door=>Math.hypot(player.x-door.x,player.y-door.y)<1.6);
  if (gate) {
    if (gate===villageGate) {travelVillage(true);return;}
    const stage=gate.destination;
    beginTravel({
      gate,exit:gate,arrival:{x:gate.x+(gate.x>CENTER?-2:2),y:gate.y},color:gate.color,
      stage,title:stageNames[stage],
      onArrival() {
        const key=stageKeys[stage-1];
        if (key) {
          state[key] ||= stageBuilders[stage-1](state.seed);
          seedOres(state[key],stage);
        }
        state.stage=stage;
        note("Stage "+stage+": "+stageNames[stage]+".");
      }
    });
    return;
  }
  const trial=stageTrial();
  if (!trial.bossSummoned && trialIsReady()) {
    const rune=runeStones.findIndex(stone=>Math.hypot(player.x-stone.x,player.y-stone.y)<1.25);
    if (rune>=0) {activateRune(rune);return;}
  }
  const recovered=inDawnvault()?trial.dawnLantern:null;
  if (recovered && !recovered.carried && !arenaAnimation?.body &&
      Math.hypot(player.x-recovered.x,player.y-recovered.y)<2) {
    recovered.carried=true;
    notifyReward("Quest item recovered","Dawn Lantern","Bring it to camp and press E to relight it.");
    updatePanel();
    saveGame();
    return;
  }
  if (trial.bossDefeated && !trial.lanternLit && campDistance()<2) {
    if (recovered && !recovered.carried) {
      note("Recover the lantern from the dragon’s remains first.");
      return;
    }
    trial.lanternLit=true;
    if (currentStage()===10) openDawnExit(state);
    player.hp=maxHealth();
    sparks(campLantern.x,campLantern.y,"#ffe3a4");
    caveAudio.effect("upgrade");
    note(stageClearMessage(currentStage()));
    updatePanel();
    saveGame();
    return;
  }
  if (campDistance()>4) {
    const animal=currentStage()===1 && wildlife.find(animal=>Math.hypot(animal.x-player.x,animal.y-player.y)<1.5 &&
      sight(player.x,player.y,animal.x,animal.y));
    note(animal ? "You greet the cave "+animal.kind+"." : "Return to the camp lantern to rest.");
    if (animal) sparks(animal.x,animal.y,"#f1c996");
    return;
  }
  if (canOfferShards()) {
    bag.shard-=3;
    state.won=true;
    note("The shards wake the rune stones. "+runeClue());
  } else if (!trial.bossSummoned && trialIsReady()) {
    note(runeClue()+" Press E at each rune stone.");
  } else if (trial.bossDefeated && !trial.lanternLit) {
    note("Move closer to the camp lantern and press E to light it.");
  } else {
    note("You rested at camp. Health restored.");
  }
  player.hp=maxHealth();
  updatePanel();
  saveGame();
}

function heal(item,amount) {
  if (!state.bag[item] || state.player.hp===maxHealth()) return false;
  state.bag[item]--;
  caveAudio.effect("heal");
  state.player.hp=Math.min(maxHealth(),state.player.hp+amount);
  note((item==="gemSalve"?"Gem salve":"Healing salve")+" restored up to "+amount+" health.");
  updatePanel();
  saveGame();
  return true;
}

function updateDashIndicator() {
  const indicator=byId("dash-status");
  const label=dashCooldown>0 ? "Dash "+(Math.ceil(dashCooldown*10)/10).toFixed(1)+"s" : "Dash ready";
  if (indicator.textContent!==label) indicator.textContent=label;
}

function movementDirection() {
  return {
    x:Number(keys.has("arrowright"))-Number(keys.has("arrowleft")),
    y:Number(keys.has("arrowdown"))-Number(keys.has("arrowup"))
  };
}

function startDash() {
  if (dashCooldown>0 || doorTravel || lanternShatter) return;
  const {player,upgrades}=state;
  const direction=movementDirection();
  const moving=direction.x || direction.y;
  const dx=moving?direction.x:player.fx;
  const dy=moving?direction.y:(player.fx || player.fy ? player.fy : -1);
  const length=Math.hypot(dx,dy);
  swing=null;
  itemUse=null;
  player.fx=dx/length;
  player.fy=dy/length;
  dash={x:player.fx,y:player.fy,time:DASH_DURATION,hits:new Set(),item:equipmentKeys()[1],
    color:upgrades.dawnBlade?"#ffd584":upgrades.starblade?"#b9b5ff":"#8cdfee",
    lastX:player.x,lastY:player.y,damage:upgrades.dawnBlade?6:upgrades.starblade || upgrades.silverBlade?5:upgrades.sword || upgrades.stonefang?4:upgrades.blade?3:2};
  dashCooldown=upgrades.inkMantle?1:upgrades.swiftstep?1.2:DASH_COOLDOWN;
  invulnerability=Math.max(invulnerability,DASH_DURATION);
  if (!preferences.reducedMotion) {
    recordDashEcho();
    sparks(player.x,player.y,dash.color);
  }
  caveAudio.effect("dash");
  updateDashIndicator();
}

function recordDashEcho() {
  const {x,y}=state.player;
  dashEchoes.push({x,y,fx:dash.x,fy:dash.y,color:dash.color,life:DASH_ECHO_DURATION});
  dash.lastX=x;
  dash.lastY=y;
}

function updateDash(dt) {
  const player=state.player;
  const elapsed=Math.min(dt,dash.time);
  const distance=elapsed*17;
  const steps=Math.max(1,Math.ceil(distance/.18));
  const step=distance/steps;
  const {enemies}=activeLevel();
  for (let index=0;index<steps;index++) {
    move(player,dash.x*step,dash.y*step);
    if (!preferences.reducedMotion && Math.hypot(player.x-dash.lastX,player.y-dash.lastY)>.55) recordDashEcho();
    for (const enemy of enemies) {
      const dx=enemy.x-player.x,dy=enemy.y-player.y;
      if (enemy.hp<=0 || dash.hits.has(enemy) || dx*dash.x+dy*dash.y<-.35 ||
        Math.hypot(dx,dy)>1 || !sight(player.x,player.y,enemy.x,enemy.y)) continue;
      dash.hits.add(enemy);
      strikeEnemy(enemy,dash.damage);
    }
  }
  dash.time-=elapsed;
  if (dash.time<=0) dash=null;
}

function hurtPlayer(enemy,baseDamage,enemies) {
  if (invulnerability>0) return;
  const damage=Math.max(1,baseDamage-Number(Boolean(state.upgrades.ward))-Number(Boolean(state.upgrades.brassGuard)));
  state.player.hp=Math.max(0,state.player.hp-damage);
  animatePlayerHit(enemy,damage);
  invulnerability=.85;
  if (!state.player.hp) beginDeathTransition(enemies);
  else updatePanel();
}

function bossAttackZones(enemy,shape) {
  const {x,y}=enemy;
  const player=state.player;
  const angle=Math.atan2(player.y-y,player.x-x);
  const line=(bearing,length,width,back=0)=>({kind:"line",x,y,angle:bearing,length,width,back});
  const circle=(cx,cy,radius)=>({kind:"circle",x:cx,y:cy,radius});
  switch (shape) {
    case "fan": return [{kind:"fan",x,y,angle,radius:3.1,spread:.79}];
    case "rush": return [line(angle,5.1,.81,.25)];
    case "cross": return [line(0,4.8,.54,4.8),line(Math.PI/2,4.8,.54,4.8)];
    case "pool": return [circle(player.x,player.y,2.05)];
    case "meteors": return [
      circle(player.x,player.y,1.02),
      circle(player.x+1.95,player.y-.72,1.15),
      circle(player.x-1.65,player.y+1.18,1.15)
    ];
    case "ring": return [{kind:"ring",x,y,inner:1.28,radius:3.9}];
    case "lanes": return [-1.65,0,1.65].map(offset=>({
      ...line(angle,5.8,.49,.45),x:x-Math.sin(angle)*offset,y:y+Math.cos(angle)*offset
    }));
    case "pistons": return [[0,0],[-2,0],[2,0],[0,-2],[0,2]].map(([dx,dy])=>
      ({kind:"box",x:Math.floor(player.x)+.5+dx,y:Math.floor(player.y)+.5+dy,radius:.78}));
    case "eclipse": return [circle(player.x,player.y,.83),{kind:"ring",x:player.x,y:player.y,inner:1.78,radius:3.5}];
    case "wheel": return [circle(x,y,.94),...Array.from({length:3},(_,index)=>line(angle+index*Math.PI*2/3,5.9,.55))];
  }
}

function inBossZone(zone,player) {
  const dx=player.x-zone.x,dy=player.y-zone.y;
  const distance=Math.hypot(dx,dy);
  if (zone.kind==="circle") return distance<=zone.radius;
  if (zone.kind==="box") return Math.max(Math.abs(dx),Math.abs(dy))<=zone.radius;
  if (zone.kind==="ring") return distance>=zone.inner && distance<=zone.radius;
  const forward=Math.cos(zone.angle)*dx+Math.sin(zone.angle)*dy;
  if (zone.kind==="fan") return distance<=zone.radius && forward>=distance*Math.cos(zone.spread);
  const across=-Math.sin(zone.angle)*dx+Math.cos(zone.angle)*dy;
  return forward>=-zone.back && forward<=zone.length && Math.abs(across)<=zone.width;
}

function updateBossAttack(enemy,special,chasing,range,dt,enemies) {
  let attack=bossAttacks.get(enemy);
  if (!attack) {
    attack={cooldown:.7,zones:null,time:0};
    bossAttacks.set(enemy,attack);
  }
  if (attack.zones) {
    const before=attack.time;
    attack.time+=dt;
    if (before<special.windup && attack.time>=special.windup) {
      const player=state.player;
      const struck=(activeLevel().bossArena || campDistance()>4) && attack.zones.some(zone=>inBossZone(zone,player) &&
        sight(zone.x,zone.y,player.x,player.y));
      for (const zone of attack.zones) showImpact(zone.x,zone.y,special.color);
      if (special.shape==="rush") {
        const {angle}=attack.zones[0];
        for (let i=0;i<20;i++) moveEnemy(enemy,Math.cos(angle)*.2,Math.sin(angle)*.2);
      }
      if (struck) hurtPlayer(enemy,enemyType(enemy).damage+1,enemies);
    }
    if (attack.time>=special.windup+.37) {
      attack.zones=null;
      attack.art=null;
      attack.cooldown=special.cooldown;
    }
    return true;
  }
  attack.cooldown=Math.max(0,attack.cooldown-dt);
  if (chasing && range<=special.range && !attack.cooldown) {
    attack.zones=bossAttackZones(enemy,special.shape);
    attack.art=makeHazardArt(attack.zones,special.shape);
    attack.time=0;
    caveAudio.effect("boss");
    return true;
  }
  return false;
}

const hazardPalettes={
  fan:["#6d4437","#b76b45","#ffd28e"],
  rush:["#74323a","#d15539","#ffaa61"],
  cross:["#52356f","#aa63a9","#f5c5ff"],
  pool:["#294a67","#4e91b3","#aff4ef"],
  meteors:["#624754","#ca8156","#fff0a5"],
  ring:["#35493e","#739462","#c7eda0"],
  lanes:["#31455e","#6799b6","#d7f7ff"],
  pistons:["#5d3438","#ab6249","#ffd6a1"],
  eclipse:["#342c60","#735c9e","#e2ceff"],
  wheel:["#684044","#ca8653","#fff4b0"]
};

// Pixel-art silhouettes for the effects that rise off each attack's floor pattern.
const hazardBurstPixels={
  fan:[
    "......s.......","......m.......",".....mll..s...",".....mll.m....",
    "....mlll.ml...","...smllklml...","..m.mlkklmll..","..mlmlkklllm..",
    ".mllmlkkklllm.",".smlkkklllmms.","..ssmmmmmmss..","....ssssss...."
  ],
  rush:[
    "..............","..s...........","...ml...s.....","....mll..ml...",
    ".....mklmmll..","...mmllkkkklm.","..mllkkkklmss.","...smmllmms...",
    ".....ssss.....",".............."
  ],
  cross:[
    "......k.......","......l.......",".....lll......","....mlklm.....",
    "....mlklm.....","...mlkklm.....",".lllkklklll...",".mmlkklkmmm...",
    "...mllllm.....","....mllm......",".....ss......."
  ],
  pool:[
    "..l.......l...","..lm.....ml...","...l.....l....","l..lm...ml..l.",
    ".lm.l...l.ml..","..l.ml.ll.l...","..mlmlllmml...","...mlkkklm....",
    ".llmmlklmml...",".mlllmmlllm...","...mmmmmm....."
  ],
  meteors:[
    "............l.","..........ml..","..l......lm...","...m....lm....",
    "....m..ml..l..","...mlmml..m...","..mllkllmm....",".mllkkkkllm...",
    "..mlllkllm....","...mllllm.....","....ssss......"
  ],
  ring:[
    "........l.....","........ml....",".......ml.....","..l...ml......",
    "..ml..ml...l..","...ml.ml..ml..","...mlmll.mm...",
    ".l..mlllmml...",".mlmmllkmm....","..mmmlklsm....","...smsmss....."
  ],
  lanes:[
    ".......k......","......ll......","......lm......",".....lkm...l..",
    "..l..lkm..ll..","..lmlklm.llm..","..lmlkkm.llm..",
    ".mlllkklmlkm..","..mllllllkm...","...mmlllms....",".....sss......"
  ],
  pistons:[
    "....sssss.....","...sllllls....","..sllkkllms...","..sllllmmms...",
    "..smlmmmlms...","...smlmlms....","...smlmlms....","...smlmlms....",
    "..smmlmlmms...","..smmmmmmms...","...sssssss...."
  ],
  eclipse:[
    ".....llll.....","...llm........","..lmm......l..","..lm......lm..",
    ".lkm.....lkm..",".lkl..k..lkm..","..lklml.lkl...","...mlkkklm....",
    "....mlllm.....","..m..sss..m...",".............."
  ],
  wheel:[
    "......l.......","......k.......",".....lkl......",".....lkl......",
    ".ll..lkl..ll..","..lkllkllkl...","...lkkkkkl....","..lkllkllkl...",
    ".ll..lkl..ll..",".....lkl......","......k.......","......l......."
  ]
};
const hazardBurstSprites=new Map();

function hazardBurstPoints(zones,shape) {
  const points=[];
  for (const zone of zones) {
    const add=(angle,radius)=>{
      const x=zone.x+Math.cos(angle)*radius;
      const y=zone.y+Math.sin(angle)*radius;
      if (inBossZone(zone,{x,y}) && tile(Math.floor(x),Math.floor(y))===0) points.push({x,y,angle});
    };
    if (zone.kind==="line") {
      for (let step=-zone.back+.35;step<zone.length;step+=shape==="lanes"?1:.78) add(zone.angle,step);
    } else if (zone.kind==="fan") {
      for (const radius of [1.15,2,2.75]) {
        for (const offset of [-.53,0,.53]) add(zone.angle+offset,radius);
      }
    } else if (zone.kind==="ring" || shape==="pool") {
      const radius=zone.kind==="ring"?(zone.inner+zone.radius)/2:zone.radius*.62;
      const count=zone.kind==="ring"?12:8;
      for (let index=0;index<count;index++) add(index*Math.PI*2/count,radius);
    } else {
      add(0,0);
    }
  }
  return points;
}

function drawHazardBursts(shape,points,elapsed) {
  const reduced=preferences.reducedMotion;
  let sprite=hazardBurstSprites.get(shape);
  if (!sprite) {
    const [dark,mid,light]=hazardPalettes[shape];
    sprite=makeSprite(hazardBurstPixels[shape],{s:dark,m:mid,l:light,k:"#fff6dc"},true);
    hazardBurstSprites.set(shape,sprite);
  }
  ctx.save();
  for (const [index,point] of points.entries()) {
    const progress=reduced?.38:(elapsed-index%4*.018)/.31;
    if (progress<0 || progress>=1) continue;
    const lift=Math.sin(progress*Math.PI);
    const directional=shape==="rush" || shape==="wheel";
    const travel=directional?progress*14:0;
    const [x,y]=screen(point.x,point.y);
    ctx.globalAlpha=reduced?.74:Math.min(1,.72+progress*2,1.65-progress*1.55);
    const size=progress<.18?2:shape==="meteors"?5:4;
    if (shape==="rush") {
      ctx.save();
      ctx.translate(Math.round(x+Math.cos(point.angle)*travel),Math.round(y+Math.sin(point.angle)*travel-lift*6));
      ctx.rotate(point.angle);
      paintSprite(sprite,0,5,size);
      ctx.restore();
    } else {
      paintSprite(sprite,x+Math.cos(point.angle)*travel,y+4+Math.sin(point.angle)*travel-lift*10,
        size,!reduced && index%2>0);
    }
  }
  ctx.restore();
}

function hazardPattern(shape,x,y,zone,grain) {
  const radius=Math.floor(Math.hypot(x,y));
  const along=zone.kind==="line"?Math.floor(x*Math.cos(zone.angle)+y*Math.sin(zone.angle)):0;
  const across=zone.kind==="line"?Math.abs(Math.floor(-x*Math.sin(zone.angle)+y*Math.cos(zone.angle))):0;
  x=Math.floor(x);
  y=Math.floor(y);
  switch (shape) {
    case "fan": return radius%6===0 || grain%23===0;
    case "rush": return (along-across)%7===0;
    case "cross": return across===0 || along%6===0;
    case "pool": return radius%5===0 || grain%29===0;
    case "meteors": return Math.abs(x)===Math.abs(y) || radius%6===0;
    case "ring": return (x+Math.floor(y/2))%7===0 || radius%8===0;
    case "lanes": return across===1 || (along%6===0 && across<3);
    case "pistons": return x%4===0 || y%4===0;
    case "eclipse": return radius%5===0 || (x+y)%9===0;
    case "wheel": return (along+across)%5===0 || grain%23===0;
  }
}

function makeHazardArt(zones,shape) {
  const cell=4;
  const extents=zones.map(zone=>{
    const radius=zone.radius ?? (Math.max(zone.back,zone.length)+zone.width);
    return {left:zone.x-radius,right:zone.x+radius,top:zone.y-radius,bottom:zone.y+radius};
  });
  const left=Math.floor(Math.min(...extents.map(box=>box.left))*TILE/cell);
  const top=Math.floor(Math.min(...extents.map(box=>box.top))*TILE/cell);
  const right=Math.ceil(Math.max(...extents.map(box=>box.right))*TILE/cell);
  const bottom=Math.ceil(Math.max(...extents.map(box=>box.bottom))*TILE/cell);
  const warning=document.createElement("canvas"),impact=document.createElement("canvas");
  warning.width=impact.width=(right-left)*cell;
  warning.height=impact.height=(bottom-top)*cell;
  const warn=warning.getContext("2d"),hit=impact.getContext("2d");
  const [dark,mid,light]=hazardPalettes[shape];
  const floor=new Map();
  const sparks=[];
  const step=cell/TILE;
  for (let y=top;y<bottom;y++) {
    for (let x=left;x<right;x++) {
      const point={x:(x+.5)*step,y:(y+.5)*step};
      const zone=zones.find(area=>inBossZone(area,point));
      if (!zone) continue;
      const col=Math.floor(point.x),row=Math.floor(point.y);
      const key=col+","+row;
      if (!floor.has(key)) floor.set(key,tile(col,row)===0);
      if (!floor.get(key)) continue;
      const edge=!inBossZone(zone,{x:point.x-step,y:point.y}) ||
        !inBossZone(zone,{x:point.x+step,y:point.y}) ||
        !inBossZone(zone,{x:point.x,y:point.y-step}) ||
        !inBossZone(zone,{x:point.x,y:point.y+step});
      const grain=tileNoise(x,y,71);
      const pattern=hazardPattern(shape,x+.5-zone.x/step,y+.5-zone.y/step,zone,grain);
      const px=(x-left)*cell,py=(y-top)*cell;
      warn.fillStyle=edge?dark:pattern?mid+"c4":dark+"76";
      warn.fillRect(px,py,cell,cell);
      if (edge) {
        warn.fillStyle=light;
        warn.fillRect(px,py+1,cell,2);
      }
      hit.fillStyle=edge?mid:dark+"da";
      hit.fillRect(px,py,cell,cell);
      if (pattern || edge) {
        hit.fillStyle=light;
        hit.fillRect(px,py+1,cell,2);
        if (pattern) {
          hit.fillStyle="#fff5d3";
          hit.fillRect(px+1,py+1,2,1);
        }
      }
      if (sparks.length<30 && (pattern || edge) && grain%9===0) sparks.push({px,py,grain});
    }
  }
  return {warning,impact,sparks,bursts:hazardBurstPoints(zones,shape),x:left*step,y:top*step};
}

function drawBossAttacks(enemies) {
  for (const enemy of enemies) {
    const attack=bossAttacks.get(enemy);
    if (enemy.hp<=0 || !attack?.zones) continue;
    const special=bossSpecials[enemy.kind];
    const firing=attack.time>=special.windup;
    const art=attack.art;
    const [x,y]=screen(art.x,art.y);
    if (x>canvas.width || y>canvas.height || x+art.impact.width<0 || y+art.impact.height<0) continue;
    const progress=Math.min(1,attack.time/special.windup);
    const after=Math.max(0,attack.time-special.windup);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=firing?Math.max(.09,.96-after*2.35):.68+progress*.26;
    ctx.drawImage(firing?art.impact:art.warning,Math.round(x),Math.round(y));
    ctx.restore();
    if (firing) drawHazardBursts(special.shape,art.bursts,after);
    if (firing && !preferences.reducedMotion) {
      ctx.save();
      ctx.globalAlpha=Math.max(0,1-after/.37);
      for (const {px,py,grain} of art.sparks) {
        const drift=((grain%13)-6)*after*4;
        const lift=after*(38+grain%48);
        rect(x+px+drift,y+py-lift,2+grain%3,2,special.color);
        rect(x+px+drift,y+py-lift-1,1,2,"#fff5d3");
      }
      ctx.restore();
    }
    if (!firing && special.shape==="meteors" && !preferences.reducedMotion && progress>.48) {
      for (const zone of attack.zones) {
        const [targetX,targetY]=screen(zone.x,zone.y);
        const remaining=(1-progress)*91;
        const shardX=targetX-remaining*.43,shardY=targetY-remaining;
        rect(shardX-8,shardY-13,3,8,"#a8605b");
        rect(shardX-5,shardY-8,4,8,"#e58d58");
        rect(shardX-2,shardY-4,7,10,"#e9ae65");
        rect(shardX,shardY-2,4,7,"#fff0a5");
        rect(shardX+1,shardY,2,4,"#ffffe2");
      }
    }
    if (!firing) drawPrompt(...screen(enemy.x,enemy.y-.95),special.name,"#241c2bea",special.color);
  }
}

function update(dt) {
  if (lanternShatter) {
    lanternShatter.time+=dt;
    if (lanternShatter.time>=1.05) {
      lanternShatter=null;
      startStageStory();
    }
    return;
  }
  if (arenaAnimation) {
    arenaAnimation.time+=dt;
    const duration=arenaAnimation.body?.dragon?DAWN_CRUMBLE_TIME:arenaAnimation.body?ARENA_CRUMBLE:ARENA_RISE;
    if (arenaAnimation.time>=duration) arenaAnimation=null;
  }
  cooldown=Math.max(0,cooldown-dt);
  if (dashCooldown>0) {
    dashCooldown=Math.max(0,dashCooldown-dt);
    updateDashIndicator();
  }
  damageFlash=Math.max(0,damageFlash-dt);
  if (swing && (swing.life-=dt)<=0) swing=null;
  if (itemUse && (itemUse.life-=dt)<=0) itemUse=null;
  invulnerability=Math.max(0,invulnerability-dt);
  const player=state.player;
  const startX=player.x,startY=player.y;
  if (dash) updateDash(dt);
  else {
    const {x,y}=movementDirection();
    if (x || y) {
      const magnitude=Math.hypot(x,y);
      player.fx=x/magnitude;
      player.fy=y/magnitude;
      move(player,player.fx*dt*5,player.fy*dt*5);
    }
    if (keys.has(" ")) useFacing();
  }
  if (player.x!==startX || player.y!==startY) revealMinimap();
  if (currentStage()===1 && !state.shaft) updateWildlife(dt);
  const level=activeLevel();
  const {enemies}=level;
  for (const enemy of enemies) {
    if (enemy.hp<=0) continue;
    const gait=enemyGaits.get(enemy);
    if (gait) gait.walking=false;
    const attack=enemySwings.get(enemy);
    if (attack && (attack.life-=dt)<=0) enemySwings.delete(enemy);
    const type=enemyType(enemy);
    enemy.hit=Math.max(0,enemy.hit-dt);
    if (isDawnBoss(enemy)) {
      updateDawnBoss(enemy,level,dt);
      if (doorTravel) return;
      continue;
    }
    const range=Math.hypot(enemy.x-player.x,enemy.y-player.y);
    const chasing=(campDistance()>4 || (type.boss && level.bossArena)) && range<7 && sight(enemy.x,enemy.y,player.x,player.y);
    if (type.boss && chasing) sealBossArena(level,enemy);
    const special=bossSpecials[enemy.kind];
    if (special && updateBossAttack(enemy,special,chasing,range,dt,enemies)) {
      if (doorTravel) return;
      continue;
    }
    const tx=chasing?player.x:enemy.homeX, ty=chasing?player.y:enemy.homeY;
    const gap=Math.hypot(tx-enemy.x,ty-enemy.y);
    if (gap>.15 && enemy.hit===0) {
      const speed=chasing?type.speed:1.5;
      moveEnemy(enemy,(tx-enemy.x)/gap*speed*dt,(ty-enemy.y)/gap*speed*dt);
    }
    if (chasing && range<.68) {
      hurtPlayer(enemy,type.damage,enemies);
      if (doorTravel) return;
    }
  }
  for (let i=hitEffects.length-1;i>=0;i--) {
    const spark=hitEffects[i];
    spark.life-=dt;
    spark.x+=spark.dx*dt;
    spark.y+=spark.dy*dt;
    if (spark.life<=0) hitEffects.splice(i,1);
  }
  for (let index=impacts.length-1;index>=0;index--) {
    impacts[index].life-=dt;
    if (impacts[index].life<=0) impacts.splice(index,1);
  }
  for (let i=dashEchoes.length-1;i>=0;i--) {
    dashEchoes[i].life-=dt;
    if (dashEchoes[i].life<=0) dashEchoes.splice(i,1);
  }
  saveClock+=dt;
  if(saveClock>=7) {saveClock=0;saveGame();}
}

function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

const deepCaveFloors={
  2:["#493031","#503536","#473038","#55383a"],
  3:["#263a40","#2c4246","#30424e","#283c4b"],
  4:["#28353c","#2d3e48","#2f4148","#2d3948"],
  5:["#433644","#3b3040","#483944","#4c3a40"],
  6:["#263e32","#2d4436","#32483c","#2a403a"],
  7:["#354455","#394b60","#405264","#3b475d"],
  8:["#44343a","#50393b","#4c3736","#56413b"],
  9:["#302b48","#37334d","#3e3754","#34334f"],
  10:["#543d42","#5a4146","#56434b","#63494a"]
};

const caveShadowTints=[
  "21,14,22","32,13,22","10,24,28","10,17,32","22,14,33",
  "13,23,22","12,22,37","27,17,24","19,12,34","31,16,22"
];

// Each pass extends the same fracture, from a hairline to a split across the rock face.
const rockFractures=[
  [
    [[12,8],[14,11],[13,14],[18,17],[17,21]],
    [[13,14],[10,15],[8,17]]
  ],[
    [[12,8],[9,6],[9,3]],
    [[17,21],[20,24],[19,27]],
    [[18,17],[21,16],[22,13],[26,11]],
    [[8,17],[5,16],[3,18]],
    [[14,11],[17,9],[18,6]]
  ],[
    [[9,3],[6,2],[5,0]],
    [[19,27],[23,29],[22,31]],
    [[26,11],[28,12],[31,10]],
    [[3,18],[2,21],[0,22]],
    [[20,24],[25,23],[27,25]],
    [[21,16],[24,18],[26,18],[29,21]],
    [[10,15],[10,19],[7,22],[8,25]]
  ]
];
const crackSprites=new Map();

function drawRockCrack(x,y,damage,hp,noise) {
  const stage=Math.min(2,Math.ceil(damage/hp*3)-1);
  const mirrored=Boolean(noise&1);
  const key=stage*2+Number(mirrored);
  let image=crackSprites.get(key);
  if (!image) {
    image=document.createElement("canvas");
    image.width=image.height=TILE;
    const pixels=image.getContext("2d");
    for (const lip of [true,false]) {
      pixels.fillStyle=lip?"#f6d7b384":"#17111cf2";
      for (let layer=0;layer<=stage;layer++) {
        const width=(stage>0 && layer===0) || (stage===2 && layer===1)?2:1;
        for (const path of rockFractures[layer]) {
          for (let point=1;point<path.length;point++) {
            const [ax,ay]=path[point-1];
            const [bx,by]=path[point];
            const steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
            for (let step=0;step<=steps;step++) {
              const px=Math.round(ax+(bx-ax)*step/steps);
              const py=Math.round(ay+(by-ay)*step/steps);
              pixels.fillRect(mirrored?TILE-width-px:px,py+(lip?width:0),width,width);
            }
          }
        }
      }
    }
    if (stage===2) {
      for (const [px,py] of [[7,13],[17,14],[20,19],[23,21],[12,20],[15,25]]) {
        pixels.fillStyle="#211726";
        const chipX=mirrored?TILE-2-px:px;
        pixels.fillRect(chipX,py,2,1);
        pixels.fillStyle="#cfaf8b90";
        pixels.fillRect(chipX,py+1,1,1);
      }
    }
    crackSprites.set(key,image);
  }
  ctx.drawImage(image,Math.round(x),Math.round(y));
}

function drawBossArenaWall(col,row,x,y,arena,noise) {
  const horizontal=row===arena.top || row===arena.bottom;
  const vertical=col===arena.left || col===arena.right;
  const corner=horizontal && vertical;
  const pillar=corner || (horizontal?col-arena.left:row-arena.top)%3===0;
  rect(x,y,TILE,TILE,"#211829");
  rect(x+1,y+1,30,30,noise%3===0?"#48374e":"#3f3046");
  rect(x+2,y+2,28,2,"#725574");
  rect(x+2,y+27,28,3,"#2b2034");
  rect(x+7+noise%19,y+5,4,1,"#8f6d8c");
  rect(x+5,y+23,7,1,"#271d32");
  rect(x+4,y+7,5,1,"#aa85a64d");
  rect(x+23,y+24,6,2,"#21192b80");
  if (horizontal) {
    rect(x,y+9,32,14,"#2d2139");
    rect(x,y+9,32,2,"#be9369");
    rect(x,y+21,32,2,"#805448");
    rect(x,y+15,32,2,"#ad6cad");
    rect(x,y+16,32,1,"#ecc5f8");
  }
  if (vertical) {
    rect(x+9,y,14,32,"#2d2139");
    rect(x+9,y,2,32,"#be9369");
    rect(x+21,y,2,32,"#805448");
    rect(x+15,y,2,32,"#ad6cad");
    rect(x+16,y,1,32,"#ecc5f8");
  }
  if (pillar) {
    rect(x+5,y+5,22,22,"#23192d");
    rect(x+7,y+7,18,18,"#906973");
    rect(x+8,y+8,16,16,"#49344f");
    rect(x+13,y+11,6,10,"#bb7dca");
    rect(x+11,y+13,10,6,"#bb7dca");
    rect(x+14,y+13,4,5,corner?"#fff0bb":"#f9d0ff");
    rect(x+8,y+8,2,2,"#e3b88c");
    rect(x+22,y+22,2,2,"#d89979");
  }
}

function drawArenaWallTransition(col,row,x,y,arena,noise,animation) {
  if (!animation) {
    drawBossArenaWall(col,row,x,y,arena,noise);
    return;
  }
  const wave=(col-arena.left+row-arena.top)/(arena.right-arena.left+arena.bottom-arena.top);
  const collapsing=Boolean(animation.body);
  const progress=collapsing?(animation.time-.3*wave)/.8:(animation.time-.5*wave)/.48;
  if (collapsing && progress>=1) return;
  if (!collapsing && progress>=1) {
    drawBossArenaWall(col,row,x,y,arena,noise);
    return;
  }
  const amount=Math.max(0,progress);
  const shift=Math.round(TILE*(collapsing?amount*amount:1-amount));
  if (!collapsing) {
    rect(x+2,y+14,28,4,"#9a4fba93");
    rect(x+5,y+15,22,2,"#f0c0ecb5");
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(Math.round(x),Math.round(y),TILE,TILE);
  ctx.clip();
  ctx.globalAlpha=collapsing?1-amount*.92:1;
  drawBossArenaWall(col,row,x,y+shift,arena,noise);
  ctx.restore();
  if (amount<=0) return;
  ctx.save();
  ctx.globalAlpha=(1-amount)*.78;
  for (let i=0;i<5;i++) {
    const grain=(noise>>>(i*5))&31;
    const size=2+grain%4;
    const spread=amount*((grain%13)-6)*3;
    const lift=Math.sin(amount*Math.PI)*(4+grain%14);
    rect(x+5+grain%23+spread,y+24-lift,size,size,i%3?"#936b90":"#e8c59c");
  }
  ctx.restore();
}

const mineralPixels={
  2:[
    "....h.......","...hh.d.....","...mhdd.h...","..hdmmdhh...",
    ".lhmmhmdm...","..mhdmmdh...","...odmhmmh..","...odhdmh...",
    "..odmhld....","..odhld....h",".odhld....hm","..odl....hm."
  ],
  3:[
    "....oo......","...ohmo.....","..ohlmd.o...","..ohmddohmo.",
    ".olmdddlmdo.",".ohmdddmmdo.","..odmdomdo..","....oo.oo...",
    "......oo....",".....ohmo...",".....omdo...","......oo...."
  ],
  5:[
    "...ooo......","..ommdo.....",".omhddoo....",".omddddmo...",
    "..ooddhhdo..","....oddmmdo.","...odmdddo..","..odmddoo...",
    "..odddo..oo.","...ooo..olmo","........oddo",".........oo."
  ],
  6:[
    ".......lo...","......lmo...","...o.lmo....","..ololmo....",
    "..omllhoo...","...omllldo..","....omldoo..","....hlmdo...",
    "...hlmdo....","..hlmdo.....","..omdo..lh..","...oo..hmo.."
  ],
  7:[
    "......o.....",".....olo....",".....olho...","..o..olhdo..",
    ".olo.olhdo..",".olhoolmdo.o",".olhdolmdoho","..ohlhlmdmdo",
    "..odmhlmddo.","...odmhddo..","....odddo...",".....ooo...."
  ]
};
const blockTextures=new Map();
const groundTextures=new Map();

function terrainPixels(pixels,x,y,width,height) {
  pixels.fillRect(Math.floor(x/2)*2,Math.floor(y/2)*2,Math.ceil(width/2)*2,Math.ceil(height/2)*2);
}

function groundTexture(color,noise,paved) {
  const grain=(noise>>>9)&7;
  const key=color+":"+grain+":"+Number(paved);
  let image=groundTextures.get(key);
  if (image) return image;
  image=document.createElement("canvas");
  image.width=image.height=TILE;
  const pixels=image.getContext("2d");
  pixels.fillStyle=color;
  pixels.fillRect(0,0,TILE,TILE);
  for (let chip=0;chip<18;chip++) {
    const hash=tileNoise(chip,grain,817);
    const x=hash%29,y=(hash>>>10)%30;
    pixels.fillStyle=chip%3===0?"#ecd7af23":chip%3===1?"#ffffff0d":"#19132046";
    terrainPixels(pixels,x,y,1+(hash>>>20)%3,chip%4===0?2:1);
  }
  if (!paved) {
    const x=3+grain*2,y=6+(grain*13)%16;
    pixels.fillStyle="#d7c0a014";
    terrainPixels(pixels,x,y,12,4);
    terrainPixels(pixels,x+3,y-2,6,2);
    pixels.fillStyle="#1c14232c";
    terrainPixels(pixels,x+1,y+4,13,2);
    terrainPixels(pixels,x+9,y+2,5,2);
  }
  groundTextures.set(key,image);
  return image;
}

function blockTexture(kind,noise,front,left) {
  const type=tiles[kind]?kind:BASALT;
  const variant=(noise>>>8)&3;
  const key=type+":"+variant+":"+Number(front)+Number(left);
  let image=blockTextures.get(key);
  if (image) return image;
  image=document.createElement("canvas");
  image.width=image.height=TILE;
  const pixels=image.getContext("2d");
  const rock=type===BASALT?basalt:tiles[type];
  const draw=(x,y,w,h,color)=>{
    pixels.fillStyle=color;
    terrainPixels(pixels,x,y,w,h);
  };
  const sediment=spriteShade(rock.body,.085);
  const shadow=spriteShade(rock.body,-.27);
  draw(0,0,TILE,TILE,rock.body);
  // Stagger the strata so walls read as rock faces rather than a grid of identical squares.
  for (let layer=0;layer<3;layer++) {
    const seam=6+layer*9+(variant+layer*3)%4;
    const step=7+(layer*13+variant*3)%15;
    draw(0,seam,step,2,shadow);
    draw(step,seam-2,32-step,2,shadow);
    draw(0,seam-3,step,1,sediment);
    draw(step,seam-5,32-step,1,sediment);
  }
  for (let chip=0;chip<16;chip++) {
    const hash=tileNoise(chip,variant,type*311);
    draw(2+hash%27,2+(hash>>>11)%26,1+(hash>>>22)%3,1,chip%3===0?"#e2c2ad3a":"#21192b53");
  }
  if (type===BASALT || type===1) {
    const facet=type===BASALT?
      ["..hh..",".hmmh.","hmmds.",".mmdss","..dss."]:
      ["..hh..",".hmmm.","hmmmdd",".mmds.","...s.."];
    const tones={h:rock.edge,m:sediment,d:rock.body,s:shadow};
    const centers=[[3+variant,5+variant],[17-variant,11-variant]];
    for (const [index,[x,y]] of centers.entries()) {
      for (const [row,line] of facet.entries()) {
        for (const [column,ink] of [...line].entries()) {
          if (ink!==".") draw(x+(index===0?column:5-column)*2,y+row*2,2,2,tones[ink]);
        }
      }
    }
  } else {
    const inks={o:"#271e29",d:spriteShade(rock.fleck,-.47),m:rock.fleck,
      h:spriteShade(rock.fleck,.32),l:spriteShade(rock.fleck,.62)};
    const shape=mineralPixels[type];
    for (const [row,line] of shape.entries()) {
      for (const [column,ink] of [...line].entries()) {
        if (ink===".") continue;
        const x=4+variant+(variant&1?11-column:column)*2;
        draw(x,3+row*2,2,2,inks[ink]);
      }
    }
    draw(3+variant,13,2,1,inks.h);
    draw(22+variant,6,3,1,inks.m);
  }
  if (front) {
    draw(0,20,32,2,rock.edge);
    draw(2,20,12+variant,1,"#f2c4a15b");
    draw(0,22,32,10,"#17122174");
    draw(6+variant,23,2,6,"#20162980");
    draw(18+variant,26,7,1,"#ead3be30");
    draw(0,31,32,1,"#171221");
  }
  if (left) {
    draw(0,0,2,front?21:31,rock.edge);
    draw(2,2,1,front?17:26,"#e9c9ad45");
  }
  blockTextures.set(key,image);
  return image;
}

function drawCaveFloor(col,row,x,y,noise) {
  const damp=row>CENTER+3 && col<CENTER-8;
  const dusty=col>CENTER+8;
  const paved=state.inVillage && ((col>=46 && col<=48 && row>=31) || (row>=46 && row<=47));
  const palette=state.inVillage?(paved?["#6b5247","#685044","#5f4b47","#66534e"]:
    col<38?["#3a4639","#444a3b","#3c4135","#4b4c3e"]:
    row<39?["#39434a","#414547","#3d4148","#444b4e"]:["#4b3b39","#50413a","#453a3c","#52443b"]):
    state.shaft?["#322829","#3b3030","#392d2b","#40332e"]:
    deepCaveFloors[currentStage()] || (damp?["#273733","#2c3c37","#293934","#304039"]:
    dusty?["#43342b","#49392d","#45372c","#4b3b30"]:["#362e29","#3b322c","#392f29","#41372f"]);
  ctx.drawImage(groundTexture(palette[noise%4],noise,paved),Math.round(x),Math.round(y));
  if (paved) {
    rect(x+1,y+1,30,1,"#9d80634d");
    rect(x+1,y+29,30,2,"#362a33a0");
    rect(x+29,y+2,1,27,"#3d30366b");
  }
  if (tile(col,row-1)) {
    rect(x,y,TILE,6,"#16121b88");
    rect(x,y+6,TILE,3,"#16121b33");
  }
  if (tile(col-1,row)) rect(x,y,3,TILE,"#18121a48");
  if (!paved && noise%6===0) {
    const veinX=x+3+(noise>>>7)%8,veinY=y+6+(noise>>>12)%17;
    const tint=caveMoteColors[currentStage()-1];
    rect(veinX,veinY,6,1,tint+"45");
    rect(veinX+5,veinY+1,8,1,tint+"35");
    rect(veinX+12,veinY+2,5,1,"#18131c70");
  }
  if (noise%11===0) {
    const pebbleX=x+7+noise%15;
    const pebbleWidth=5+(noise>>>9)%3;
    rect(pebbleX-1,y+19,pebbleWidth+3,3,"#18121a85");
    rect(pebbleX,y+17,pebbleWidth,3,"#b3a28e3d");
    rect(pebbleX+1,y+16,pebbleWidth-2,2,"#edc9a452");
    rect(pebbleX+2,y+16,2,1,"#ffe4bd70");
  }
  if (!state.shaft && !state.inVillage && noise%17===0 && Math.hypot(col-CENTER,row-CENTER)>3) {
    const prop=caveProps[currentStage()-1];
    const px=x+6+(noise>>>8)%19,py=y+15+(noise>>>14)%15;
    const scale=noise%3===0?3:2;
    const flipped=Boolean(noise&1);
    drawSpriteShadow(prop,px,py,scale,flipped);
    paintSprite(prop,px,py,scale,flipped);
  }
}

function drawGround(col,row,x,y,type,animation) {
  const level=activeLevel();
  const noise=tileNoise(col,row,level.seed);
  const arena=level.bossArena || animation?.arena;
  if (arenaContains(arena,col,row,1)) {
    const inside=arenaContains(arena,col,row);
    let opacity=1;
    if (animation?.body) {
      const delay=.05+(noise%13)*.013;
      opacity=1-Math.max(0,Math.min(1,(animation.time-delay)/.99));
      if (opacity<1) drawCaveFloor(col,row,x,y,noise);
    }
    if (opacity>0) {
      if (opacity<1) {ctx.save();ctx.globalAlpha*=opacity;}
      rect(x,y,TILE,TILE,inside?(noise%3===0?"#3f3646":"#39323e"):"#302934");
      rect(x,y,TILE,1,"#574758");
      rect(x+31,y+1,1,31,"#292333");
      rect(x+4+noise%18,y+6+(noise>>>5)%19,6,1,"#67536780");
      if (inside && (col===arena.left+1 || col===arena.right-1 || row===arena.top+1 || row===arena.bottom-1)) {
        rect(x+12,y+14,8,4,"#6c4c75");
        rect(x+14,y+15,4,2,"#ad79a1");
      }
      if (opacity<1) ctx.restore();
    }
    if (type===BOSS_WALL || (animation?.body && inside &&
        (col===arena.left || col===arena.right || row===arena.top || row===arena.bottom))) {
      drawArenaWallTransition(col,row,x,y,arena,noise,animation);
    }
    return;
  }
  if (!type) {
    drawCaveFloor(col,row,x,y,noise);
    return;
  }
  const front=tile(col,row+1)===0;
  const left=tile(col-1,row)===0;
  ctx.drawImage(blockTexture(type,noise,front,left),Math.round(x),Math.round(y));
  const damage=level.damage[col+","+row];
  if (damage>0 && tiles[type]) drawRockCrack(x,y,damage,tiles[type].hp,noise);
}

const shade=document.createElement("canvas");
shade.width=canvas.width;
shade.height=canvas.height;
const lightCtx=shade.getContext("2d");
const caveEdges=document.createElement("canvas");
caveEdges.width=canvas.width;
caveEdges.height=canvas.height;
const edgePixels=caveEdges.getContext("2d");
const edgeFade=edgePixels.createRadialGradient(canvas.width/2,canvas.height*.48,canvas.height*.31,
  canvas.width/2,canvas.height*.48,Math.hypot(canvas.width,canvas.height)/2);
edgeFade.addColorStop(0,"#17122100");
edgeFade.addColorStop(.73,"#17122128");
edgeFade.addColorStop(1,"#100d1c9c");
edgePixels.fillStyle=edgeFade;
edgePixels.fillRect(0,0,canvas.width,canvas.height);

function addLight(x,y,radius,strength) {
  if (x<-radius || y<-radius || x>canvas.width+radius || y>canvas.height+radius) return;
  const glow=lightCtx.createRadialGradient(x,y,5,x,y,radius);
  glow.addColorStop(0,"rgba(0,0,0,"+strength+")");
  glow.addColorStop(.56,"rgba(0,0,0,"+(strength*.8)+")");
  glow.addColorStop(1,"rgba(0,0,0,0)");
  lightCtx.fillStyle=glow;
  lightCtx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function castHeadlamp(x,y,player,range) {
  lightCtx.save();
  lightCtx.translate(x+player.fx*range*.52,y+player.fy*range*.52-9);
  lightCtx.rotate(Math.atan2(player.fy,player.fx));
  lightCtx.scale(1,.43);
  addLight(0,0,range,.62);
  lightCtx.restore();
}

function screen(x,y) {
  return [(x-camera.x)*TILE,(y-camera.y)*TILE];
}

function lanternPulse(x,y,time) {
  if (preferences.reducedMotion) return 1;
  const phase=x*.71+y*1.19;
  return 1+.115*Math.sin(time*2.65+phase)+.054*Math.sin(time*6.1+phase*1.7)+.022*Math.sin(time*13.2+phase);
}

function drawLantern(x,y,large,time,flame="#ffbb65") {
  const [px,py]=screen(x,y);
  const size=large?2:1;
  const item=flame==="#373044"?itemSprites.dormantLantern:flame==="#ffd580"?itemSprites.royalLantern:itemSprites.lantern;
  drawSpriteShadow(item,px,py+7*size,size*2);
  rect(px-5*size,py+6*size,10*size,2*size,"#372732");
  rect(px-3*size,py+6*size,6*size,size,"#b58458");
  rect(px-2*size,py,4*size,7*size,"#a3764c");
  paintSprite(item,px,py+6*size,size*2);
  if (flame!=="#373044") {
    const pulse=lanternPulse(x,y,time);
    const flameHeight=Math.max(size,Math.round(size*2*pulse));
    const drift=Math.round((pulse-1)*3);
    rect(px-size,py+size,size*2,size,"#ffe0a5");
    rect(px+drift,py+size-flameHeight,size,flameHeight,"#fff1bf");
    rect(px-3*size,py-2*size,size,2*size,"#fff0c070");
  }
}

function drawWildlife(animal,time) {
  const [x,y]=screen(animal.x,animal.y);
  if (x < -20 || x > canvas.width+20 || y < -20 || y > canvas.height+20) return;
  const hare=animal.kind==="hare";
  const direction=animal.direction;
  const head=x+direction*6;
  const moving=Math.hypot(animal.tx-animal.x,animal.ty-animal.y)>.1;
  const bob=moving && !preferences.reducedMotion?Math.max(0,Math.sin(time*(hare?11:7)+animal.homeX))*(hare?4:2):0;
  const py=y-bob;
  const coat=hare?"#dec4a0":"#a78ca3";
  rect(x-6,y+7,15,hare?3:4,"#17111e99");
  rect(head-1,y+8,7,3,"#17111e77");
  if (hare) {
    rect(head+1,y+11,2,2,"#17111e77");
    rect(head+5,y+11,2,2,"#17111e77");
  }
  rect(x-8,py-3,15,10,coat);
  rect(head-4,py-6,8,9,coat);
  rect(x-direction*9-2,py-2,4,4,hare?"#f6dcc0":"#816a80");
  rect(head+direction*2-1,py-4,2,2,"#312637");
  if (hare) {
    rect(head-3,py-13,3,7,coat);
    rect(head+1,py-12,3,6,"#c99792");
  } else {
    rect(head+direction*4-2,py-1,4,3,"#d9a2aa");
    rect(x-6,py+5,4,3,"#dcc2b4");
  }
}

const SPRITE_DENSITY=2;

function spriteShade(hex,amount) {
  const rgb=Number.parseInt(hex.slice(1),16);
  const target=amount>0?[255,233,201]:[29,22,43];
  const channels=[rgb>>16,(rgb>>8)&255,rgb&255];
  return "rgb("+channels.map((value,index)=>Math.round(value+(target[index]-value)*Math.abs(amount))).join(",")+")";
}

function makeSprite(rows,palette,authored=false) {
  const image=document.createElement("canvas");
  const density=authored?1:SPRITE_DENSITY;
  image.width=Math.max(...rows.map(row=>row.length))*density;
  image.height=rows.length*density;
  const pixels=image.getContext("2d");
  const shades=Object.fromEntries(Object.entries(palette).map(([ink,color])=>
    [ink,authored?{color}:{color,light:spriteShade(color,.29),edge:spriteShade(color,.15),shade:spriteShade(color,-.26)}]));
  for (const [y,row] of rows.entries()) {
    for (const [x,ink] of [...row].entries()) {
      if (ink===".") continue;
      const tone=shades[ink];
      const left=x*density,top=y*density;
      pixels.fillStyle=tone.color;
      pixels.fillRect(left,top,density,density);
      if (authored || ink==="o") continue;
      const above=rows[y-1]?.[x], below=rows[y+1]?.[x];
      if (above!==ink) {
        pixels.fillStyle=above==="o" || !above?tone.light:tone.edge;
        pixels.fillRect(left,top,row[x-1]===ink?2:1,1);
      }
      if (below!==ink && (below==="o" || row[x+1]!==ink)) {
        pixels.fillStyle=tone.shade;
        pixels.fillRect(left+1,top+1,1,1);
      }
    }
  }
  return {image,width:image.width/SPRITE_DENSITY,height:image.height/SPRITE_DENSITY};
}

const pickPixels=[
  "....ooooo....",
  "..oopppppoo..",
  ".opHHHpppPoo.",
  "opHpppPPpPDDo",
  "ooppPDooDPDDo",
  "..ooowoo.ooo.",
  ".....owo.....",
  ".....oWo.....",
  ".....oWo.....",
  ".....oWo.....",
  ".....oWo.....",
  ".....oWo.....",
  ".....oWo.....",
  ".....owo.....",
  ".....oWo.....",
  ".....ooo....."
];
const swordPixels=[
  ".....o.....",
  "....oHo....",
  "....oHpo...",
  "...oHHpo...",
  "...oHpDo...",
  "...oHpDo...",
  "...oHpDo...",
  "...oHpDo...",
  "...oHpDo...",
  "...oHpDo...",
  "...oHpDo...",
  "....oDo....",
  ".oooodoooo.",
  ".oGGgGgGoo.",
  "..ooooooo..",
  "....oWo....",
  "....owo....",
  "....oWo....",
  "....oGo....",
  "....ooo...."
];
const lanternPixels=[
  "....oooo....",
  "...og..go...",
  "...og..go...",
  "..oggggggo..",
  ".ogGGGGgggo.",
  "..oLfflLo...",
  "..oLfFlLo...",
  "..oLFFfLo...",
  "..oLfffLo...",
  "..oLfflLo...",
  ".ogGGGGggo..",
  ".oggggggggo.",
  "..oooooooo.."
];
const vialPixels=[
  "....oooo....",
  "...oWwWwo...",
  "...oooooo...",
  "....oGo.....",
  "....oGo.....",
  "...ooGoo....",
  "..oGgGGGo...",
  ".oGgggGGGo..",
  ".oGgLffGGo..",
  ".oGgLllfGo..",
  ".oGgFllfGo..",
  ".oGgffflGo..",
  "..oGffGGo...",
  "...ooooo...."
];
const toolPalette={o:"#231b24",p:"#929da1",P:"#66717b",H:"#e3e3d3",D:"#4b4f60",d:"#82766a",
  W:"#9a6141",w:"#5f3e35",g:"#9d724b",G:"#d5ab68"};
const copperMetal={p:"#bf7652",P:"#97563f",H:"#f1b589",D:"#754552"};
const gemMetal={p:"#77b1a7",P:"#436f77",H:"#c8ede0",D:"#435963"};
const goldMetal={p:"#bf9253",P:"#9b7249",H:"#ffe0a0",D:"#725845"};
const lanternPalette={o:"#221a22",g:"#735346",G:"#d0a26a",L:"#806055",f:"#ffbf65",l:"#d48951",F:"#fff2b3"};
const bottlePalette={o:"#251c2b",W:"#a97b54",w:"#7d553f",G:"#7f8d9b",g:"#3b495e",L:"#ffd1c8",
  F:"#ffb795",f:"#8f3e55",l:"#d06b73"};
const caveProps=[
  makeSprite(["...hh....","..hHHh...","..hhhh...","....w.mm.","....w.mM.","....w.ww.",".ddwwwwd."],
    {h:"#9d656c",H:"#edb18b",w:"#c39175",m:"#916381",M:"#ddb2a3",d:"#2a252c"},true),
  makeSprite(["......o....","...offo....","..ofFfo....","..offoo....",".ocfooooc..",".ocoofFfc..","..oooffoo..","....oooo..."],
    {o:"#302326",c:"#783f40",f:"#e06b42",F:"#ffcf79"},true),
  makeSprite([".....o.....","....oLo....","...oLlo....","...oLbo.o..","..oLLboobo.","..oLbbobLo.","...obbbbo..","...ooooo..."],
    {o:"#243038",L:"#bce9d8",l:"#7ec9be",b:"#537e87"},true),
  makeSprite(["....ssss....","..sswwwwss..",".swwwwwllws.","swwllwwwwws.","swwwwwwlwws.",".sswwwwwws..","...ssssss..."],
    {s:"#253341",w:"#48758b",l:"#7ab8c6"},true),
  makeSprite([".....o.....","....oGo....","...oGgGo...","..ooGggoo..",".oGGggggGo.","..oGGgggo..","...ooooo..."],
    {o:"#3a2b37",G:"#dfbc77",g:"#987055"},true),
  makeSprite(["...g...g....","...Gg.gG.g..","....GgG.gG..","...rrggrGg..","..rrGgrrrr..",".rrrroorrr..","...oo..oor.."],
    {g:"#648156",G:"#a0c077",r:"#65584a",o:"#30313a"},true),
  makeSprite([".....I.....","....oIo....","...oIio....","..oIiio....","..oiiioo...","...oooo...."],{I:"#dff5ff",o:"#425672",i:"#8fbcd3"},true),
  makeSprite(["...o.o.o...","..oGoGoGo..",".oGgggggGo.","..oGoGoGo..","....o.o...."],{o:"#352633",G:"#d6ac76",g:"#805d58"},true),
  makeSprite(["..oooooo...","..oLlllLo..","..oLlLlLo..","..oLlllLo..","..oooooo..."],{o:"#2a203d",L:"#c7acd8",l:"#76628c"},true),
  makeSprite(["....oGo....","...oGgGo...","..oGgggGo..","..oGgggGo..","...ooooo..."],{o:"#452d3b",G:"#f9d595",g:"#aa756e"},true)
];
const campStone=[
  ["#44353e","#59464a","#775b56","#b18b6c"],
  ["#50303b","#68414a","#875349","#d3865c"],
  ["#303944","#45495e","#69627c","#ae91c5"],
  ["#2a3b48","#3d5361","#637581","#9bc3c3"],
  ["#493340","#644452","#86616a","#d2a978"],
  ["#293a39","#3d5145","#66765a","#a7bd83"],
  ["#304252","#4a5e68","#748ba2","#bddceb"],
  ["#46363e","#685051","#976d5e","#e5a977"],
  ["#322d49","#49405e","#746589","#b19ae4"],
  ["#503844","#74515a","#a37b6d","#f4c986"]
];

function buildCampFloor(colors) {
  const image=document.createElement("canvas");
  image.width=110;
  image.height=76;
  const art=image.getContext("2d");
  const [dark,base,edge,trim]=colors;
  const outline=[[14,6],[95,6],[107,18],[107,58],[95,70],[14,70],[2,58],[2,18]];
  art.beginPath();
  outline.forEach(([x,y],index)=>index?art.lineTo(x,y):art.moveTo(x,y));
  art.closePath();
  art.save();
  art.clip();
  art.fillStyle=dark;
  art.fillRect(0,0,110,76);
  for (let y=8;y<69;y+=9) {
    for (let x=3-(y%2)*8;x<110;x+=16) {
      const variation=tileNoise(x,y,17);
      art.fillStyle=variation%7===0?edge:base;
      art.fillRect(x,y,15,8);
      art.fillStyle="#ecd0ba21";
      art.fillRect(x+1,y+1,12,1);
      art.fillStyle="#1c162545";
      art.fillRect(x+1,y+6,13,1);
      if (variation%5===1) {
        art.fillRect(x+7,y+3,3,1);
        art.fillRect(x+9,y+4,1,2);
      }
    }
  }
  art.restore();
  art.strokeStyle=edge;
  art.lineWidth=3;
  art.stroke();
  art.strokeStyle=trim;
  art.lineWidth=1;
  art.setLineDash([5,3]);
  art.stroke();
  art.setLineDash([]);
  art.fillStyle=dark;
  art.fillRect(36,23,38,30);
  art.fillStyle=edge;
  art.fillRect(38,25,34,26);
  art.fillStyle=base;
  art.fillRect(40,27,30,22);
  art.fillStyle=trim;
  for (const side of [-1,1]) {
    for (let i=0;i<8;i++) {
      art.fillRect(54+side*i,29+i,2,1);
      art.fillRect(54+side*i,46-i,2,1);
    }
    art.fillRect(54+side*13,37,3,2);
  }
  return image;
}

const campFloors=campStone.map(buildCampFloor);
const campLandmarks=[
  makeSprite(["........R......",".......oRo.....",".....oopPpoo...","....opPpppPo...","...opPoooPpo...",
    "...opP...Ppo...","..oopP...Ppoo..","..oPpp...ppPo..","..oPpp.o.ppPo..","..oppporoppo...",
    "..oPpooLooPpo..","..opppRLRpppo..",".opppppppppppo.",".oPpPpPpPpPpPo.","..ooooooooooo.."],
    {o:"#262029",p:"#65535b",P:"#9b8381",R:"#bd7750",r:"#ef9d64",L:"#ffe59f"},true),
  makeSprite(["....R.....R....","....oR...Ro....","...ooR...Roo...","...opR...Rpo...","..oppRo.oRppo..",
    "..opppLoLpppo..","..oppLoLoLppo..",".opppoRLRopppo.",".oppopRLRpoppo.",".oppRppppRpPpo.",
    "..oppRppRpppo..","..oppoppopppo..","...opppppppo...","...oPpPpPpPo...","....ooooooo...."],
    {o:"#2d2130",p:"#60404d",P:"#935954",R:"#cc633e",L:"#ffbd72"},true),
  makeSprite([".......o.......","......oLo..o...",".....oLLo.oLo..",".....oLbOoLbo..","....oLbbOoLbo..",
    "..o.oLbbOLbbo..",".oLoLbbbObbbo..","oLboLbbbObbo...","oLboLbbbObboo..","obboLbbObbooo..",
    ".oboLbbOboopo..","..ooLboooopoo..","...oboooppPo...","....ooopPpoo...",".......oooo...."],
    {o:"#292739",O:"#436075",L:"#adf2dc",b:"#6595a4",p:"#69577f",P:"#a493bb"},true),
  makeSprite(["...ooooooooo...","...oPpPpPpPo...","..opgppppgppo..","..opGpPpPppo...","...oppppppo....",
    "...opwppwpo....","...oPwpPppo....","...opwgGppo....","...opGgGppo....","...oPpppPpo....",
    "...oppppppo....","..opwwppwppo...","..oPgppppgPo...",".opggPppPggppo.","..ooooooooooo.."],
    {o:"#25313a",p:"#546977",P:"#8ca0a0",w:"#435564",g:"#607c65",G:"#8baf7f"},true),
  makeSprite([".....G.........","....oGo........","....oGGo.......","...oGgGGo......","...oGggGo......",
    "..oGggggGo.....","..oGggGgGo..o..",".oGgggGgg.oGo..",".oGgggGggoGGo..","..oGgggggoGgo..",
    "..opggggoGggo..","...opggogGgo...","..opppppggooo..",".oppPppPppppo..","..oooooooooo..."],
    {o:"#322436",p:"#654957",P:"#926d71",G:"#fce4a0",g:"#b78864"},true),
  makeSprite(["..g.......gG...","..gG..g..gG....","...gG.g.gG.....","...rgGgggR.....","....rgRgR......",
    "....rRRro......","....rRrro.g....","...orRrro.gG...","...orRrrorGg...","..orrRrrrrgg...",
    ".ororRrrRrRo...",".orrRRrrRrro...","orrrrorrRrrro..","orrro..orrrro..",".ooo....oooo..."],
    {o:"#283534",r:"#596051",R:"#8b8562",g:"#608355",G:"#afd486"},true),
  makeSprite([".......I.......","......oIo......",".....oIIIo.....","....oIiiIo.....","...oIiiiIo.....",
    "..oIiiiiIo.I...","..oIiiiiIooIo..","...oIiiiIoIio..","....oiiioIiiio.","...ooiioIiiio..",
    "..oooiioiioo...","..ooiiiiooo....","...ooooooo....."],{o:"#2d3447",I:"#d8f4ff",i:"#779eb7"},true),
  makeSprite(["....o.o.o......","...oGoGoGo.....","..oGGgggGGo....",".oGGgooogGGo...",
    ".oGgooFoogGo...",".oGgoFFFogGo...","..oGogFgogo....","...ogggggo.....",
    "....ogGgo......","...oogogoo.....","..oGGgggGGo....","...ooooooo....."],{o:"#2e2534",G:"#bf966d",g:"#815554",F:"#ffc78a"},true),
  makeSprite(["...ooooooooo...","...oLLlLlLo....","...olLlloLo....","...oLoVooLo....",
    "...olVVVllo....","...oLoVooLo....","...olLLLllo....","...oLlllLLo....",
    "...olLoLlLo....","...oLLlLlLo....","..oollllloo....","..ooooooooo...."],{o:"#29243d",L:"#9a80b2",l:"#65547f",V:"#e0c8ff"},true),
  makeSprite([".......G.......","......oGo......",".....oGGGo.....","....oGGgGGo....",
    "...oGGgggGGo...","..oGggGEgggGo..","..oGggEGEggGo..","...ogggEgggo...",
    "....ogggggo....","...oGGgggGo....","..oGGgggGGGo...","..ooooooooo...."],{o:"#3c293b",G:"#f9cb81",g:"#bc856c",E:"#fff4c8"},true)
];

function drawCampScenery() {
  const index=currentStage()-1;
  const [x,y]=screen(campLantern.x,campLantern.y);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(campFloors[index],Math.round(x)-110,Math.round(y)-76,220,152);
  ctx.restore();
  for (const side of [-1,1]) {
    const [px,py]=screen(campLantern.x+side*3.25,campLantern.y+2.6);
    const landmark=campLandmarks[index];
    drawSpriteShadow(landmark,px,py,3,side>0);
    paintSprite(landmark,px,py,3,side>0);
  }
}

const caveMoteColors=["#e6bb7c","#ff8a53","#87eddd","#99dbea","#ffda90","#b5e88a","#c5ecff","#f1ad7c","#c3a8f6","#ffe2a1"];

function drawCaveMotes(time) {
  const stage=currentStage();
  const color=state.shaft?"#d4b28b":caveMoteColors[stage-1];
  const player=state.player;
  const startX=Math.floor(player.x/3)*3,startY=Math.floor(player.y/3)*3;
  for (let row=startY-6;row<=startY+6;row+=3) {
    for (let col=startX-6;col<=startX+6;col+=3) {
      if (tile(col,row) || Math.hypot(col+.5-player.x,row+.5-player.y)>5.8) continue;
      const seed=tileNoise(col,row,stage);
      const drift=preferences.reducedMotion?0:time*.92;
      const [x,y]=screen(col+.25+(seed%50)/100,row+.28+((seed>>>7)%40)/100);
      const dx=Math.sin(drift+seed%12)*5,dy=Math.cos(drift*.69+seed%9)*6;
      rect(x+dx,y+dy,seed%5===0?2:1,seed%5===0?2:1,color+"91");
    }
  }
}

const oreChunkPixels=[
    ".....oooo.....","....oHhhoo....","..ooHhDHHhoo..","..oHhDhHHhho..",
    ".oHhDDDhhHhDo.",".ohDDDhhDDooo.","..ooDDDDooo...","....oooo......"
  ];
const shardPixels=[
    "......oo......",".....oLLo.....","....oLlffo....","...oLlfFffo...",
    "...oLlfFffo...","...olFfFfDo...","....oFfFDo....",
    ".....offo.....","......oo......"
  ];
const itemSprites={
  flintPick:makeSprite(pickPixels,toolPalette,true),
  copperPick:makeSprite(pickPixels,{...toolPalette,...copperMetal},true),
  ironPick:makeSprite(pickPixels,{...toolPalette,p:"#aba4a2",H:"#eadccd",D:"#615668"},true),
  prospectorPick:makeSprite(pickPixels,{...toolPalette,...goldMetal},true),
  frostPick:makeSprite(pickPixels,{...toolPalette,p:"#7eb1c9",H:"#dcf9ff",D:"#49688f"},true),
  stoneBlade:makeSprite(swordPixels,toolPalette,true),
  copperBlade:makeSprite(swordPixels,{...toolPalette,...copperMetal},true),
  silverBlade:makeSprite(swordPixels,{...toolPalette,p:"#83adb7",H:"#e4ffff",D:"#536c95"},true),
  stonefangBlade:makeSprite(swordPixels,{...toolPalette,...gemMetal},true),
  starfallBlade:makeSprite(swordPixels,{...toolPalette,...goldMetal},true),
  dawnBlade:makeSprite(swordPixels,{...toolPalette,p:"#e9a978",H:"#fff4c1",D:"#9a5f61",G:"#ffe8a4"},true),
  unarmed:makeSprite([
    "....oooo....","...oHHhho...","..oHHhwho...","..oHhwhhho..",
    "..ohhHHhho..",".oHhHhwwho..",".owHHhhwho..","..owhhwho...",
    "...owwwo....","....OOO.....","....ooo....."
  ],{o:"#211d29",O:"#3f4f54",H:"#dca587",h:"#ac7866",w:"#734955"},true),
  lantern:makeSprite(lanternPixels,lanternPalette,true),
  royalLantern:makeSprite(lanternPixels,{...lanternPalette,f:"#ffd884",F:"#fff7cc"},true),
  dormantLantern:makeSprite(lanternPixels,{...lanternPalette,f:"#373044",l:"#2d2839",F:"#605066"},true),
  salve:makeSprite(vialPixels,bottlePalette,true),
  gemSalve:makeSprite(vialPixels,{...bottlePalette,L:"#d7fff6",F:"#c6edff",f:"#395879",l:"#68b8c0"},true),
  stone:makeSprite([
    "....oooo......","...oHHhhoo....","..oHhhHHhho...","..oHhhmhhmho..",
    ".ommHhmmmDDDo.",".ommhmmDDDDoo.","..omDDDDoDoo..","...oooooooo..."
  ],{o:"#251f2b",H:"#b4a29b",h:"#8e7974",m:"#6b6064",D:"#514653"},true),
  fiber:makeSprite([
    "...o......o...","..ogo....ogo..","..ogGoo.ogGo..",
    "...ogGogGGo...","..ogogoGgo....","...ogGGgo.....",
    "..oooooo......","..owWWoo......","...owggo......","....ooo......."
  ],{o:"#212528",g:"#61794a",G:"#b1ba67",w:"#784f3f",W:"#d1a676"},true),
  copper:makeSprite(oreChunkPixels,{o:"#2b212b",H:"#efae80",h:"#b87554",D:"#774d49"},true),
  iron:makeSprite(oreChunkPixels,{o:"#29212e",H:"#d6c4bb",h:"#9c8f91",D:"#625563"},true),
  silver:makeSprite(oreChunkPixels,{o:"#222435",H:"#dbf9f8",h:"#96c2cf",D:"#557384"},true),
  gel:makeSprite([
    ".....ooo......","....oLllo.....","....oLlffo....","...oLllfffo...",
    "..oLllffFFfo..",".oLllffFFfffo.",".oLfffffffllo.","..offllflloo..","...ooooooo...."
  ],{o:"#1b2330",L:"#cff4b1",l:"#91c379",f:"#619b7b",F:"#7dbbab"},true),
  shard:makeSprite(shardPixels,{o:"#28213b",L:"#edd8ff",l:"#bca4ef",F:"#bc77e0",f:"#9463c5",D:"#613e91"},true),
  moonstone:makeSprite(shardPixels,{o:"#332947",L:"#fff1fd",l:"#dfc5fa",F:"#d6a7fa",f:"#9c7cdb",D:"#645198"},true),
  gem:makeSprite(shardPixels,{o:"#28312d",L:"#fff7c3",l:"#f2da7d",F:"#8ed5a5",f:"#57a58b",D:"#37685d"},true)
};
const equipmentNames={
  flintPick:"Flint pickaxe",copperPick:"Copper pickaxe",ironPick:"Iron pickaxe",prospectorPick:"Prospector’s pick",frostPick:"Frostglass pick",
  unarmed:"Unarmed",stoneBlade:"Stone blade",copperBlade:"Copper blade",
  stonefangBlade:"Stonefang blade",silverBlade:"Silver blade",starfallBlade:"Starfall blade",dawnBlade:"Dawnsteel blade"
};

function equipmentKeys() {
  const {upgrades}=state;
  const pick=upgrades.frostPick?"frostPick":upgrades.prospector?"prospectorPick":upgrades.ironPick?"ironPick":upgrades.pick?"copperPick":"flintPick";
  const blade=upgrades.dawnBlade?"dawnBlade":upgrades.starblade?"starfallBlade":upgrades.silverBlade?"silverBlade":upgrades.stonefang?"stonefangBlade":
    upgrades.sword?"copperBlade":upgrades.blade?"stoneBlade":"unarmed";
  return [pick,blade,"lantern"];
}

function drawItemIcon(icon,key) {
  const image=itemSprites[key].image;
  const pixels=icon.getContext("2d");
  pixels.clearRect(0,0,icon.width,icon.height);
  pixels.imageSmoothingEnabled=false;
  const scale=Math.min((icon.width-2)/image.width,(icon.height-2)/image.height);
  const width=Math.round(image.width*scale),height=Math.round(image.height*scale);
  pixels.drawImage(image,Math.floor((icon.width-width)/2),Math.floor((icon.height-height)/2),width,height);
}

const equipmentIcons=new WeakMap();
function drawEquipmentIcons(equipment) {
  for (const [index,key] of equipment.entries()) {
    const icon=byId("item-icon-"+(index+1));
    if (equipmentIcons.get(icon)===key) continue;
    drawItemIcon(icon,key);
    equipmentIcons.set(icon,key);
  }
}

function drawHeldItem(key,x,y,bearing) {
  if (key==="unarmed") return;
  const image=itemSprites[key].image;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.imageSmoothingEnabled=false;
  if (key==="lantern") {
    ctx.drawImage(image,-image.width/2,-1);
  } else if (key==="salve" || key==="gemSalve") {
    ctx.rotate(bearing);
    ctx.drawImage(image,-Math.floor(image.width/2),-7);
  } else {
    ctx.rotate(bearing+Math.PI/2);
    const grip=key.endsWith("Pick")?12:16;
    ctx.drawImage(image,-Math.floor(image.width/2),-grip);
  }
  ctx.restore();
}

const explorerPixels=[
  ".................oooooo...........",
  ".............ooooooooTTpooo.......",
  "............ooaaaaaaaooTTTpp......",
  "..........oooaAoooooaaoooppppo....",
  ".........ooaaooobbbboAAaoooopppo..",
  ".........oaAmobbgggbooAAao.oooo...",
  "........ooAmoogGKKGgboAAao....o...",
  "........oAmmobgGGGGgboAAAao.......",
  "........oAmmooggggggboAAAao.......",
  ".......oAHlllobbbbboolHHHao.......",
  ".......ojHHHHoooooooooHHHao.......",
  ".......ojooEEEeeffoeEEeoojao......",
  ".......ojooeeeeeoooeeeeoojao......",
  ".......ojoooooooooooooooojao......",
  ".......ojammmmmAAoAmmmAAajao......",
  ".......oagaAAAAAAAAAAAAgajo.......",
  ".......oojaAjAAjAAjAAjaajao.......",
  "........oojajAAjAAjAAjajao........",
  ".....ooHooojjaAaaaaaajjaooHoo.....",
  "....oaHHssooojaaaaajjaaoosHHao....",
  "...oaAmmmmsooojjjjjaoooosmmmAao...",
  "..oammmmmAoaaoooooooooaoAmmmmmao..",
  "..aAmmmAAAoAmmooooooAaaoAAAmmmAa..",
  "..aggAAAAoaAmmmmjAAAAaaaoAAAAgga..",
  ".oagggggAoggmmmjgggjAggaoAgggggao.",
  ".oaaggggaoAAAAjgKggjAaaoaaggggaao.",
  ".oojjjjjaoaAmAjgGggAmaaoaajjjjjoo.",
  ".ooAAAAjaooaAAjgjgjAaaaopajAAAAoo.",
  "..jAgggAjpoaaaAjgjaaaaotpjAgggAj..",
  "..jAggAjjpobBBBBBBBBBbbopjjAggAj..",
  "..oAAAAjooabbbbbbbbbbbbooojAAAAo..",
  "..oojjjjooAggAooaooaAggaoojjjjoo..",
  ".ooppotpoaAAAAAaooaaAAAaaoppoTToo.",
  ".ooopptpommmmAaaooaAmmmAaooppppo..",
  "..oopooooAAAAAaaoooAAAAaaooooooo..",
  "...o...ooaooooooo.oaaaaaaoooooo...",
  "........oooooooo..ooooooo........."
];
const explorerBackPixels=[
  ".................oooooo...........",
  ".............ooooooooTTpooo.......",
  "............ooaaaaaaaooTTTpp......",
  "..........oooaAAAAAAaaoooppppo....",
  ".........ooaaAmlHHAAAAAaoooopppo..",
  ".........oaAmmmlHHAAAAAAao.oooo...",
  "........ooAmmmAlHHAAAAAAao....o...",
  "........oAmmmAAlHHAAAAAAAao.......",
  "........oAmmAAAHHHAAAAAAAao.......",
  ".......oAmAaaaagggaaaaaAAao.......",
  ".......oAAaaaAAAAAAAAaaaAao.......",
  ".......oAaaammmmmmAAAAaaaaao......",
  ".......oaaAAAAAAAAAAAAAAaaao......",
  ".......oaaAAAAAAAAAAAAAAaaao......",
  ".......oaaAAAAAAAAAAAAAAaaao......",
  ".......oaaAAAAAAAAAAAAAAaao.......",
  ".......ooaaaAAAAAAAAAAaaaao.......",
  "........ooaajmmmmmmjjjaaao........",
  ".....ooHoooajjjjjjjjjjaaooHoo.....",
  "....oaHHssoooaaaaaaaaaaoosHHao....",
  "...oaAmmmmooooaaaaaaooooommmAao...",
  "..oammmmmAoBBoooooooooBbommmmmao..",
  "..aAmmmAAAoBBBooooooBBBboAAmmmAa..",
  "..aggAAAAAoBBBBBBBBBBBBboAAAAgga..",
  ".oagggggAaoBBBBBBBBBBBBboAgggggao.",
  ".oaaggggaobbBBgGGggBBBbboaggggaao.",
  ".oojjjjjaoqqqqgggggqqqqqoajjjjjoo.",
  ".ooAAAAjaoqqqqgggggqqqqqoajAAAAoo.",
  "..jAgggAjobbbbbbbbbbbbbbojAgggAj..",
  "..jAggAjjoobbbbbbbbbbbbbojjAggAj..",
  "..oAAAAjooobbbbbbbbbbboooojAAAAo..",
  "..oojjjjooAooooooooooooaoojjjjoo..",
  ".ooppotpoaAAAAAaaoaaAAAaaoppoTToo.",
  ".ooopptpommmmAaaooaAmmmAaooppppo..",
  "..oopooooAAAAAaaoooAAAAaaooooooo..",
  "...o...ooaooooooo.oaaaaaaoooooo...",
  "........oooooooo..ooooooo........."
];
const explorerPalette={o:"#251d29",h:"#855039",H:"#ce8250",l:"#efaa6d",
  G:"#fff097",f:"#d49a72",e:"#4c6073",E:"#d4f7ff",s:"#e9a85b",p:"#39645d",
  t:"#527e78",T:"#8fba9f",b:"#795047",B:"#b78459",g:"#dbb874",q:"#5d3b40",n:"#a57156",u:"#e9b490",j:"#392f40",a:"#565462",A:"#818794",m:"#bdc2c5",K:"#fff9cf"};
const coatColors={
  teal:{}, moss:{p:"#56633b",t:"#72824c",T:"#b7c483"},
  plum:{p:"#65465f",t:"#885b7a",T:"#d095b1"},navy:{p:"#394962",t:"#506c8e",T:"#8daece"},
  rust:{p:"#703d42",t:"#9e514b",T:"#e68a71"},sand:{p:"#78654d",t:"#ad9363",T:"#e4c993"}
};
const helmetColors={
  copper:{}, slate:{h:"#48546a",H:"#74849d",l:"#a8bada"},
  gold:{h:"#8d6835",H:"#bb934b",l:"#e6c774"},iron:{h:"#585866",H:"#88909a",l:"#c7cace"},
  pine:{h:"#43594c",H:"#66836b",l:"#a5bf92"}
};
const skinColors={tan:"#d49a72",light:"#f0c6a2",deep:"#916044",fair:"#ffd8c4",brown:"#ad7257"};
const scarfColors={amber:"#e9a85b",ivory:"#ded7bb",crimson:"#d9676e",violet:"#b587cd"};
const goggleColors={
  smoked:{},emerald:{e:"#42796d",E:"#bcf5b2"},ice:{e:"#5678a6",E:"#c2ecff"},rose:{e:"#97556e",E:"#ffc8d4"}
};
const backpackColors={
  leather:{},canvas:{b:"#88765c",B:"#cfb68b"},charcoal:{b:"#4b4c61",B:"#797b87"},
  wine:{b:"#743f55",B:"#a96578"}
};
const appearanceControls={coat:coatColors,helmet:helmetColors,skin:skinColors,scarf:scarfColors,
  goggles:goggleColors,backpack:backpackColors};
const darkness={default:.91,brighter:.77,brightest:.61};

function loadPreferences() {
  let saved;
  try { saved=JSON.parse(localStorage.getItem(PREFERENCES_KEY)); } catch {}
  return {
    ...Object.fromEntries(Object.entries(appearanceControls).map(([key,choices])=>
      [key,Object.hasOwn(choices,saved?.[key])?saved[key]:Object.keys(choices)[0]])),
    musicTheme:caveAudio.hasTheme(saved?.musicTheme)?saved.musicTheme:"reel",
    brightness:Object.hasOwn(darkness,saved?.brightness)?saved.brightness:"default",
    musicVolume:Number.isFinite(saved?.musicVolume)?Math.min(100,Math.max(0,saved.musicVolume)):35,
    effectsVolume:Number.isFinite(saved?.effectsVolume)?Math.min(100,Math.max(0,saved.effectsVolume)):55,
    frameRate:Number.isFinite(saved?.frameRate)?Math.min(60,Math.max(20,Math.round(saved.frameRate/5)*5)):60,
    creativeMode:false,
    reducedMotion:typeof saved?.reducedMotion==="boolean"?saved.reducedMotion:
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };
}

const preferences=loadPreferences();
const capePixels=[
  ".......oooooo....",".....oopppppo....","....oppttttto....","...optttttppo....",
  "..optttttpppo....","..opttttppppo....",".opttttpppppo....",".optttppppppo....",
  "optttpppppppo....","opttpppppppo.....","otpppppppooo.....","oTTpppooo........",
  "oooooo..........."
];
let explorerSprite,explorerBack,explorerCape,explorerRigFront,explorerRigBack;
let previewBack=false;
function explorerWithMovingArm(rows,palette,facingAway=false) {
  const armEdge=[24,24,24,24,24,24,25,25,25,25];
  // The rear artwork carries the old holding-side outline down beside the boot.
  if (facingAway) armEdge.push(25,25,25,25);
  const body=rows.map((row,index)=>{
    const edge=armEdge[index-22];
    return edge===undefined?row:(row.slice(0,edge)+"o").padEnd(row.length,".");
  });
  return makeSprite(body,palette,true);
}

function updateExplorerSprites() {
  const skin=skinColors[preferences.skin];
  const palette={...explorerPalette,...coatColors[preferences.coat],...helmetColors[preferences.helmet],
    ...goggleColors[preferences.goggles],...backpackColors[preferences.backpack],
    s:scarfColors[preferences.scarf],f:skin,n:spriteShade(skin,-.3),u:spriteShade(skin,.28)};
  explorerSprite=makeSprite(explorerPixels,palette,true);
  explorerBack=makeSprite(explorerBackPixels,palette,true);
  explorerCape=makeSprite(capePixels,palette,true);
  explorerRigFront=explorerWithMovingArm(explorerPixels,palette);
  explorerRigBack=explorerWithMovingArm(explorerBackPixels,palette,true);
  drawCharacterPreview();
}

function drawCharacterPreview() {
  const preview=byId("character-preview");
  const previewCtx=preview.getContext("2d");
  previewCtx.clearRect(0,0,preview.width,preview.height);
  previewCtx.imageSmoothingEnabled=false;
  const pose=(previewBack?explorerBack:explorerSprite).image;
  const scale=Math.min(48/pose.width,48/pose.height);
  const width=Math.round(pose.width*scale),height=Math.round(pose.height*scale);
  previewCtx.drawImage(pose,Math.floor((preview.width-width)/2),Math.floor((preview.height-height)/2),width,height);
  preview.setAttribute("aria-label","Character preview, "+(previewBack?"back":"front")+" view");
  byId("preview-direction").textContent=previewBack?"Show front":"Show back";
}
function makeEnemySprite(rows,palette,authored=false) {
  return {rows,palette:{...palette,o:explorerPalette.o},cellSize:authored?.5:1,sprites:new Map()};
}

function enemySpriteAtScale(art,scale) {
  const cached=art.sprites.get(scale);
  if (cached) return cached;

  const {rows,palette,cellSize}=art;
  const cell=cellSize*scale;
  const width=Math.max(...rows.map(row=>row.length))*cellSize;
  const height=rows.length*cellSize;
  const image=document.createElement("canvas");
  image.width=Math.ceil(width*scale);
  image.height=Math.ceil(height*scale);
  const pixels=image.getContext("2d");
  const tones=Object.fromEntries(Object.entries(palette).map(([ink,color])=>[ink,{
    color, highlight:spriteShade(color,.4), light:spriteShade(color,.19),
    shade:spriteShade(color,-.26), deep:spriteShade(color,-.43)
  }]));

  for (const [y,row] of rows.entries()) {
    const top=Math.floor(y*cell),bottom=Math.floor((y+1)*cell);
    for (const [x,ink] of [...row].entries()) {
      if (ink===".") continue;
      const left=Math.floor(x*cell),right=Math.floor((x+1)*cell);
      const tone=tones[ink];
      const above=rows[y-1]?.[x],below=rows[y+1]?.[x];
      const before=row[x-1],after=row[x+1];
      const grain=tileNoise(x,y,83);
      // Shade the inside of each color region while preserving its pixel outline.
      pixels.fillStyle=ink!=="o" && grain%7===0?tone.light:tone.color;
      pixels.fillRect(left,top,right-left,bottom-top);
      if (ink==="o") continue;
      if (below!==ink || after!==ink) {
        pixels.fillStyle=below==="o" || after==="o"?tone.deep:tone.shade;
        pixels.fillRect(right-1,bottom-1,1,1);
        if (below!==ink && right-left>2) pixels.fillRect(left+1,bottom-1,right-left-2,1);
      }
      if (above!==ink || before!==ink) {
        pixels.fillStyle=above==="o" || before==="o"?tone.highlight:tone.light;
        pixels.fillRect(left,top,above!==ink?Math.max(1,right-left-1):1,1);
      } else if (after===ink && below===ink && grain%9===0) {
        // A one-pixel glint breaks up large surfaces without blurring the sprite.
        pixels.fillStyle=tone.highlight;
        pixels.fillRect(left,top,1,1);
      }
    }
  }
  const sprite={image,width,height};
  art.sprites.set(scale,sprite);
  return sprite;
}

const crawlerSprite=makeEnemySprite([
  "............................",
  "..........oooooooo..........",
  ".........oodmmmmmooo........",
  ".......ooodmMMMMmmmoo.......",
  "......oodmMMMMMMMmmmmoo.....",
  ".....oodmMMMmmmmMMMMmmoo....",
  "....oomMMMMMmmmmMMMMMmdo....",
  "....odmmMmmmmmmmmmmMmmmoo...",
  "...oommmmmmmmmmmmmmmmdddoo..",
  "...odddmmmmooooooommddddBo..",
  "..ommMMmoooooooooooddddddoo.",
  ".oommmmmooVVeBBBVVeoommmdBo.",
  ".ommmmmmooeeeBBBeeeooddddBoo",
  "oBmmmmmmooBBBBBBBBBoddddddBo",
  "ooBBmBBooooodddddooodddddBoo",
  "ooBBBBooooooooooooooooBdBBoo",
  "..ooooooo..........ooooooo..",
  "...ooooo............ooooo..."
],
  {m:"#637b51",M:"#abc181",d:"#52655f",B:"#3d4953",e:"#dce48a",V:"#fff4b3"},true);
const wardenSprite=makeEnemySprite([
  "o.................................o.",
  "ooooo...........................ooo.",
  ".oCooo.........................oCoo.",
  ".ooCCCo......................ooCCo..",
  "..olCCCoo...................ooCCCo..",
  "..ooCCCooo......oooooo.....ooCCClo..",
  "...olCCCloo....oooooooo...oollCloo..",
  "....olCCCloooooolllllllo.oolllloo...",
  "....oollllloooolCCCCCClloollllloo...",
  ".....oolllllollllllllllllolllloo....",
  "......ooolllolvvvvvvvvvvoolloooo....",
  "......oooolooollllllllllooloooooo...",
  ".....oobbbbooeeeeeeeeeeeoobbbbooo...",
  "....oobBBBBooeEEEeeeEEEeooBBBBbooo..",
  "...oobBBBBBoeeEEEeeeEEEeeoBBBBBooo..",
  "..oobbBBBBBdoeeeeeeeeeeeodBBBBBboo..",
  "..obbBBBBBBpoeeeeeeeeeeeopBBBBBBboo.",
  ".oobBBBBBBBppoeeeeeeeeeoppBBBBBBBoo.",
  ".oobBBBBBBdppoooooooooooppdBBBBBBooo",
  "oooBppppBddppppoovvvvoppppddBppppooo",
  "oooBppppbddpppoovEEEvoopppddbppppboo",
  "ooobppppbddpppovvEEEvvoppddbbppppboo",
  ".oobbbbbbdddpppovVVVvopppddbbbbbbbo.",
  ".oooobbbooddddpoovvvooppdddobbbbooo.",
  "...ooobooodddddppovoppddddooobooooo.",
  "....oooooodBBBBbddoddBBBbdooooooo...",
  ".........oobbbbbddoddbbbbooo...o....",
  ".........oobbbbbdooodbbbboo.........",
  "..........oooooooo..ooooooo.........",
  "..........ooooooo....oooooo........."
],
  {l:"#9f60bb",C:"#e7b2f1",d:"#49384f",p:"#78567d",v:"#bc6cce",
    V:"#efa2d2",b:"#624e67",B:"#b297ae",e:"#30253a",E:"#fff0e5"},true);

const emberSprite=makeEnemySprite([
  ".....o.o.....",
  "....oryro....",
  "..ooryyyroo..",
  ".oroyyYyyoro.",
  "orrorrYrrorro",
  ".orooeoeooro.",
  "..oorrrrroo..",
  ".oo..ooo..oo."
],{o:"#321e2a",r:"#a74635",y:"#f88b4d",Y:"#ffce77",e:"#fff2b0"});
const sentinelSprite=makeEnemySprite([
  ".....oooo.....",
  "....oGhGho....",
  "...ooGhGhoo...",
  "..ogoeoeoggo..",
  ".oGGogGgogGGo.",
  ".oggoGeGogGgo.",
  "oGodogegodoGgo",
  "ogodogGgodoGgo",
  "ooooodddoooooo",
  "...odgoodgo...",
  "..odgo..odgo..",
  "..oooo..oooo.."
],{o:"#211a29",g:"#68566b",G:"#948291",h:"#b9a6ad",e:"#ffc77a",d:"#494051"});

const prismSprite=makeEnemySprite([
  ".....o.o.....","....ocbco....","...ocbBbco...","..ocbBYBbco..",
  ".ocbBBYBBbco.","ocoobbobbooco",".oooeoooeooo.","....oo.oo...."
],{o:"#192738",c:"#3a796f",b:"#59b7ad",B:"#9bf2db",Y:"#e3fff2",e:"#f6ffb8"});
const bulwarkSprite=makeEnemySprite([
  "....o....o....","...oco..oco...","..ocboccobco..",
  "..obbcbccbbo..",".obobYeYbobo..","oBbobbbbboBbBo",
  "obdocdcdcodbo.","odoodbcbdooodo","....obcbo.....","...obdddbo....",
  "..obdo.odo....","..oooo.oooo..."
],{o:"#192539",c:"#52ab9d",b:"#486d80",B:"#91c4bc",Y:"#c8ffdf",e:"#fbffe4",d:"#30465b"});
const shaftBossPixels=[
  ".oo..........................oo.",
  ".oC..........................Co.",
  "..oC........................Co..",
  "..oC........................Co..",
  "...oC........oooooo........Co...",
  "...oCB.....oohHHHHhoo.....BCo...",
  "....oCB...ooBBBBhhhhoo...BCo....",
  "....oCB...ohhhhEEhhhho...BCo....",
  ".....oCB..oohhhhhhhhoo..BCo.....",
  ".....oCBooooooooooooooooBCo.....",
  ".......oooooooooooooooooo.......",
  "......oodddoEOEooEOEodddoo......",
  ".....oodddhoEEEooEEEohdddoo.....",
  "....oodddhhHoooooooohhhdddoo....",
  "...oodddhhHHHooooooHHhhhdddoo...",
  "..obbbbbbhHHHHooooHHhhhbbbbbbo..",
  ".ooBBBBBBhHHHHooooHHhhhBBBBBBoo.",
  ".odbbbbbbhhhhooVVoohhhhbbbbbbdo.",
  ".odbbbbbbhhhooVVVVoohhhbbbbbbdo.",
  ".oddddddddhhhVOOOVVhhhddddddddo.",
  ".oobHHHbdddhhoVOVVohhhdbHHHbdoo.",
  "..obbbbbdddhhhoVVohhhddbbbbboo..",
  "...bbbbbddddhhhhhhhhhddbbbbbo...",
  "....ooodddddddddddddddddooo.....",
  "....ooodHHHHddddddddHHHHooo.....",
  "......oddddddddddddddddddo......",
  ".....obbbbbbddddddddbbbbbbo.....",
  "....oooooooooooooooooooooooo...."
];
const bossPalette={o:"#231b27",C:"#d3a06d",d:"#503c42",h:"#805952",H:"#b18772",E:"#ffe69f",
  b:"#684c48",B:"#b48b6d",V:"#e9c28b",O:"#fff0b6"};
const shaftBossSprite=makeEnemySprite(shaftBossPixels,bossPalette,true);
const furnaceBossSprite=makeEnemySprite(shaftBossPixels,{...bossPalette,C:"#e18d52",d:"#532c3c",h:"#9a5248",H:"#cf7951",V:"#ffaa57"},true);
const crystalBossSprite=makeEnemySprite(shaftBossPixels,{...bossPalette,C:"#a093db",d:"#403758",h:"#75648e",H:"#aba0cf",B:"#82759e",V:"#e89bd8",O:"#ffdcf1"},true);
const leviathanSprite=makeEnemySprite(shaftBossPixels,{...bossPalette,C:"#8dc7d2",d:"#29414f",h:"#4a6a79",H:"#8dadb3",V:"#85e5d2",O:"#ddfff5"},true);
const starwardenSprite=makeEnemySprite(shaftBossPixels,{...bossPalette,C:"#fed899",d:"#46384f",h:"#806487",H:"#b99ba2",V:"#f6bd68",O:"#fff1bd"},true);
const rootheartSprite=makeEnemySprite(shaftBossPixels,{...bossPalette,C:"#b1d481",d:"#34443b",h:"#557654",H:"#8ca977",V:"#abe28a",O:"#eaffb4"},true);
const siltSprite=makeEnemySprite([
  "...o......o...","..oboo..oobo..",".obbBbooBbbo..","obbbBBbbBBbbbo",
  "obbceceeecbbbo",".oobceeeecboo.","...ooobbooo...","..oo..oo..oo.."
],{o:"#192331",b:"#3c687e",B:"#82aab1",c:"#47627b",e:"#b9edf0"});
const archiveSprite=makeEnemySprite([
  "...oCo..oCo...","..occcooocco..","..ocBBcBBcco..",".ocbboeoBBbco.",
  "ocBbbbeebbbBco","ocbbcooccoBbco",".ocbcoVocoBco.","..occeVeccco..",
  "...obddddbo...","...odboobdo...","...oooo.oooo.."
],{o:"#171f32",C:"#b8d2db",c:"#597780",B:"#98b9c5",b:"#597091",e:"#b9fff2",V:"#d3eaa4",d:"#36435d"});
const meteorSprite=makeEnemySprite([
  "..o..........o","..oro..oo..oro",".orYYoorroryoo",
  "orrYYryyyYrrro","orrYreeeerYrro",".orryeeeeyrro.",
  "..ooooorooooo.",".ooo...oo.ooo."
],{o:"#2e1e2e",r:"#ab553a",Y:"#fac465",y:"#e7864c",e:"#ffe79a"});
const astralSprite=makeEnemySprite([
  ".....oo.......","....oYYo......","...oYbbYo.....","..obbEeBbo....",
  ".oBBbooboBBo..","oBBBboVobBBBo.","obobddVddobbo.","ooobdxVxdbooo.",
  "...obddddbo...","...oddooddo...","...oooo.oooo.."
],{o:"#221a2a",Y:"#e7b964",b:"#71566e",B:"#b99285",E:"#fff1c9",e:"#f7c257",V:"#ffdb7e",x:"#ae774e",d:"#574654"});
const briarSprite=makeEnemySprite([
  "..o...o...o..",".obo.oco.obo.",
  ".obbocccobbo.","obcbccBccbcbo","obccBeeeBccbo",
  ".oobbeeebboo.","..obbooobbo..","..ooo...ooo.."
],{o:"#162b28",b:"#4b785a",c:"#60986c",B:"#a5bb76",e:"#edffb4"});
const rootguardSprite=makeEnemySprite([
  "...o..o..o...","..oCooCooCo..","..occoCocco..",
  ".ocbboooBbco.","ocBBboeobBBco","ocbgbeeebgbco",
  ".obbggEggbbo.","..obdgggdbo..","..obddgddbo..",
  "...oddoddo...","..oooo.oooo.."
],{o:"#152b27",C:"#8dd2a7",c:"#548974",b:"#536b52",B:"#9dba7d",g:"#7ba46f",e:"#dcfdbd",E:"#fdffe1",d:"#3c5949"});
const lanternbreakerSprite=makeEnemySprite([
  "..........ooo.......",".......ooogGgoo.....","...oo..ogggGggo..oo.","..oggo.ogGGgggo.oggo",
  "..ogggoodoooodooggggo",".ogggGoodeeedooGgggo",".oGgGgoddEVEddoGgGgo","..oGooodddVdddooGo..",
  "..oooodggggggdoooo..","...ododgGgGgGdodo...","...odoggggggggodo...","....ooddoooddoo.....",
  "....odgdo.ogddo.....","...ooooo...ooooo...."
],{o:"#211a2a",g:"#765845",G:"#b48a58",d:"#594050",e:"#442c3e",E:"#ffe1a0",V:"#e58e58"});
const cinderKingSprite=makeEnemySprite([
  "....o.....o.....o...","...oro...oYo...oro..","..oryoo.oYfYo.oYyro.","..oryryorYfYroyrYro.",
  "...oryyyYfffYyyro...","....oYryyyyyrrYo....","...orrrRoEEoRrrro...","..orRrrroEEorrrRro..",
  ".oRrrrrRRffRRrrrrRo.","oRrRrooRyfyrRoorRrRo","oorrroorryrooorrrroo",".oroo..orRro..ooro..",
  "..oo....ooo....oo...",".....o...o...o......"
],{o:"#2b1929",r:"#924438",R:"#b65a42",y:"#ec7d4c",Y:"#ffb456",f:"#ffe5a0",E:"#fff6ca"});
const regentSprite=makeEnemySprite([
  "........o..........",".......oPo.........","..o...oPLPo...o....",".odo..oPLPo..odo...",
  ".oPDooooLooooDPo...","..oPLPGgLgGPLPo....","..ooPLGgEgGLPoo....","..oPGgLoEoLgGPo....",
  "...oPGLoVoLGPo.....","....ooLVPVLoo......","......oVLVoo.......","......odPdo........",
  "......oDPo.........",".......oo.........."
],{o:"#231d3d",d:"#654776",D:"#9467a5",P:"#b677d4",L:"#edbcfa",G:"#a084cb",g:"#7b66a6",E:"#fff0fb",V:"#f2a8e1"});
const curatorSprite=makeEnemySprite([
  "......oooooo........","....oocbbcbboo......","...ocbbBbBbcboo.....","..ocbboooobbcboo....",
  "..ocboEeEEobcboo....",".ocbboeeeeobbcboo...",".oBobbceecbboBboo...","oBoobccVcbbooBoobo..",
  "obooobcVcbooobooobo.","ooboobVVVboobooobbo.","..oboobbbooboooboo..","...ooobbboooooboo...",
  ".....oobboobooo.....",".......ooooo........"
],{o:"#182238",c:"#486e81",b:"#536586",B:"#799bb1",E:"#d0f6f4",e:"#2c4264",V:"#8be8dc"});
const sovereignSprite=makeEnemySprite([
  "........o...........", "......ooYoo.........",".....oYyYyYo........","....oYyyYyyYo.......",
  "..ooobboEobbooo.....",".oBbybboEobbybBo....","oBbbbybYVYbybbbBo...","oBBBboYYVYYobBBBo...",
  "oBBooobyVybooBBo...",".oo..obyVybo..oo....",".....obydybo........","....obyd.dybo.......",
  "...oBdy...ydBo......","...oooo...oooo......","......o...o........."
],{o:"#201d2e",Y:"#ffe08a",y:"#b99c62",b:"#6d5874",B:"#aa8497",E:"#fff7d7",V:"#f6d78b",d:"#574358"});
const moonAncientSprite=makeEnemySprite([
  ".o....o......o....o.",".oCo..oCo..oCo..oCo.","..oCooocooooooCoo...",".oocBcccGccccBcoo...",
  "oocBGGccGccGGBcco...","ocBgggooEoogggBco...","oBgggboeEeobgggBco..","ogggbgggVgggbgggco..",
  "ogbgcgbVVVbgcgbgco..","ocbbggbvVvbggbbco...","..obgggbbbgggbo.....","...obggbbbggbo......",
  "..ocbggoodggbco.....",".ocooog..ogoooco....","..ooo......ooo......"
],{o:"#182c29",C:"#c4df97",c:"#527452",G:"#90b779",B:"#779764",g:"#466b59",b:"#344f48",E:"#f4ffc3",e:"#1e423b",V:"#aadf88",v:"#78b574",d:"#264036"});
const frostfoxSprite=makeEnemySprite([
  ".oo......oo..",".oLo....oLo..","..obb..bbo...","..obBooBbo...",
  ".obbBLBLbbo..","obbLoEEoLbbo.","oobbbLLbbboo.",".oo..oo..oo.."
],{L:"#b8e5ed",b:"#527e9e",B:"#7ba9ce",E:"#edffff"});
const iceguardSprite=makeEnemySprite([
  ".....oooo.....","...ooLLLoo....","..obLLLbbbo...",".obbooEobbbo..",
  "obBbboEobBbbo.","obLBboEobLBbo.",".obbbLLbbbbo..","..obbLLbbbo...",
  "...obbobbo....","...ooo.ooo...."
],{L:"#c1e3ed",b:"#526e88",B:"#83a1b8",E:"#f1faff"});
const gearlingSprite=makeEnemySprite([
  "...o.o.o.....","..oGoGoGo....",".oGggGggGoo..","ooGgoEoggGoo.",
  "oGggoEoggGoo.","ooGgggGgGoo..",".oGoGoGoGoo..","..oo...oo...."
],{G:"#c99d62",g:"#786052",E:"#ffd9a0"});
const ironmarshalSprite=makeEnemySprite([
  "....oooooo....","...oGGggGgo...","...oggoEggo...","..ogGGoEGggo..",
  ".oGggoogggGgo.","oGgggoEogggGgo","ogGgggEgggGgo.","..ogggEggooo..",
  "...oggoggo....","...ooo.ooo...."
],{G:"#bf986c",g:"#765562",E:"#ffcc88"});
const inkstalkerSprite=makeEnemySprite([
  "....oooo.....","...obLbo.....","..obLLbo.....",".obLbEboo....",
  "obLbEEbbbbo..","oobbbbbbbboo.","..oobboobboo.","...oo....oo.."
],{b:"#51436b",L:"#8976a5",E:"#d7bbff"});
const bookguardSprite=makeEnemySprite([
  ".....oooo.....","....obLbo.....","...obLLbbo....","..oobbEbbbo...",
  ".obbbBEbbBbo..","obLBbBEBbBLbo.","obbbboEobbbbo.","..obbbEbbbo...",
  "...obbbbbo....","...oo...oo...."
],{b:"#55466e",B:"#777099",L:"#8875a7",E:"#e3c8fa"});
const sunhoundSprite=makeEnemySprite([
  "...oo...oo...","..oGo...oGo..","..oGo.o.oGo..",".oGGogoGgGGo.",
  "oGgggEeggggGo","ogGGgEggGGggo",".ogggggggggo.","..ooo...ooo.."
],{G:"#deb17d",g:"#a1645f",E:"#fff0b3",e:"#ffdd92"});
const auroraguardSprite=makeEnemySprite([
  ".....o.o......","....oGooG.....","...oGGgGGo....","..ogGgEgGgo...",
  ".oGgggEgggGo..","oGGggoEogGGGo.","ogGgggEgggGgo.","..ogggEgggo...",
  "...oggoggo....","...ooo.ooo...."
],{G:"#e6b67b",g:"#946875",E:"#fff1c3"});
const frostmantleSprite=makeEnemySprite([
  "....o.....o.....","...oLo...oLo....","..oLLLoooLLLo...","..oLLoLLLoLLo...",
  ".oLbooEbEooLbo..","oLbLboEbEobLbLo.","obLbbbLLLbbbLbo.","oLbBBbLELbBBbLo.",
  ".oLbboEoEobLbo..","..oLbboEobLbo...","...obbLELbbo....","....obLLLbo.....",
  "...obLboLbbo....","...oooo.oooo...."
],{L:"#c2eef7",b:"#5b779a",B:"#97bfd9",E:"#f5ffff"});
const forgekeeperSprite=makeEnemySprite([
  "..o..o..o..o....",".oGooGooGooGo...","oGGgGGgGGgGGGo..","oGGgggoEgggGGo..",
  "ogGGbgoEogbGgo..",".ogGbgoEogbGo...","oGGGbbGFGbbGGGo.","ogggbbGFGbbgggo.",
  "ogGgggGFGgggGgo",".oGggggEggggGo.","..oGgggEgggGo..","...ogggggggo...",
  "...oggoooggo...","...oooo.oooo...."
],{G:"#d29c61",g:"#89584e",b:"#614853",F:"#ffc176",E:"#ffe4a4"});
const inksageSprite=makeEnemySprite([
  ".......ooo......","......obLbo.....",".....obbLbbo....","....obbLLbbbo...",
  "...obbbLELbbbo..","..obbbbLELbbbbo.",".obbbbooEoobbbbo","obBbboooVooobBbo",
  "obBBbbooVooBBbbo",".obbbboVVVobbo..","..obbbobVobbo...","...obbbbbbo.....",
  "....oobboo......",".....oo........."
],{b:"#62507c",B:"#927fb9",L:"#ae94ca",E:"#ead2ff",V:"#c484de"});
const dawnwardenSprite=makeEnemySprite([
  "......oGo.......",".....oGGGo......","..ooogGGGgooo...",".oGGbogEogobGGo.",
  "oGGggogEogoggGGo","oGgggbbEbbgggGGo",".oGgBBgEgBBgGo..","..oGbgFVFgbGo...",
  "...obgFVFgbo....","...obgFVFgbo....","....obgVgbo.....","....obgggbo.....",
  "...obggoGgbo....","...oooo.oooo...."
],{G:"#f6ca82",g:"#a57472",b:"#76526d",B:"#c69177",E:"#fff5d7",F:"#ed9a71",V:"#fff0ad"});
const variantSprites={warden:wardenSprite,ember:emberSprite,sentinel:sentinelSprite,prism:prismSprite,bulwark:bulwarkSprite,
  silt:siltSprite,archivist:archiveSprite,meteor:meteorSprite,astral:astralSprite,briar:briarSprite,rootguard:rootguardSprite,
  lanternbreaker:lanternbreakerSprite,cinderking:cinderKingSprite,regent:regentSprite,
  curator:curatorSprite,sovereign:sovereignSprite,moonancient:moonAncientSprite,
  foreman:shaftBossSprite,furnace:furnaceBossSprite,geomancer:crystalBossSprite,
  leviathan:leviathanSprite,starwarden:starwardenSprite,rootheart:rootheartSprite,
  frostfox:frostfoxSprite,iceguard:iceguardSprite,gearling:gearlingSprite,ironmarshal:ironmarshalSprite,
  inkstalker:inkstalkerSprite,bookguard:bookguardSprite,sunhound:sunhoundSprite,auroraguard:auroraguardSprite,
  frostmantle:frostmantleSprite,forgekeeper:forgekeeperSprite,inksage:inksageSprite,dawnwarden:dawnwardenSprite,
  icebeast:iceguardSprite,brassmaw:ironmarshalSprite,inkmaw:bookguardSprite,sunvault:auroraguardSprite};

// Atlas rows contain stage bosses, mineshaft bosses, then large regular enemies.
const largeEnemySpriteOrder=[...trialBosses,
  "foreman","furnace","geomancer","leviathan","starwarden","rootheart","icebeast","brassmaw","inkmaw","sunvault",
  "warden","sentinel","bulwark","archivist","astral","rootguard","iceguard","ironmarshal","bookguard","auroraguard"];
const largeEnemyAtlas=new Image();
largeEnemyAtlas.src="large-enemy-sprites.png";
const largeEnemySprites=new Map();

function largeEnemySprite(kind,art) {
  const cached=largeEnemySprites.get(kind);
  if (cached) return cached;
  const index=largeEnemySpriteOrder.indexOf(kind);
  if (index<0 || !largeEnemyAtlas.complete || !largeEnemyAtlas.naturalWidth) return null;

  const size=48;
  const image=document.createElement("canvas");
  image.width=image.height=size;
  const pixels=image.getContext("2d");
  pixels.drawImage(largeEnemyAtlas,index%5*size,Math.floor(index/5)*size,size,size,0,0,size,size);
  const width=Math.max(...art.rows.map(row=>row.length))*art.cellSize;
  const height=art.rows.length*art.cellSize;
  const sprite={image,width,height};
  largeEnemySprites.set(kind,sprite);
  return sprite;
}

function paintSprite(sprite,x,y,scale,flipped=false) {
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if (flipped) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sprite.image,-Math.floor(sprite.width*scale/2),-sprite.height*scale,sprite.width*scale,sprite.height*scale);
  ctx.restore();
}

function moveEnemy(enemy,dx,dy) {
  const {x,y}=enemy;
  move(enemy,dx,dy);
  const distance=Math.hypot(enemy.x-x,enemy.y-y);
  if (distance<.001) return;
  let gait=enemyGaits.get(enemy);
  if (!gait) {
    gait={phase:0,direction:state.player.x<enemy.x?-1:1,walking:false};
    enemyGaits.set(enemy,gait);
  }
  gait.phase=(gait.phase+distance*10)%(Math.PI*2);
  if (Math.abs(enemy.x-x)>.005) gait.direction=Math.sign(enemy.x-x);
  gait.walking=true;
}

const limbStyles={
  crawler:["claw","#303d47","#465c57","#99af71"],
  ember:["claw","#6e343c","#a74635","#f88b4d"],
  prism:["shard","#3a796f","#59b7ad","#9bf2db"],
  silt:["fin","#304758","#3c687e","#82aab1"],
  meteor:["paw","#69384a","#ab553a","#e7864c"],
  briar:["root","#263d36","#4b785a","#60986c"],
  frostfox:["claw","#3a5875","#527e9e","#7ba9ce"],
  gearling:["claw","#4d3d46","#786052","#c99d62"],
  inkstalker:["claw","#382b53","#51436b","#8976a5"],
  sunhound:["paw","#633f50","#a1645f","#deb17d"]
};

function pixelLimb(x,y,endX,endY,width,color) {
  const steps=Math.ceil(Math.hypot(endX-x,endY-y)/2.5);
  for (let i=0;i<=steps;i++) {
    const offset=i/(steps||1);
    rect(x+(endX-x)*offset-width/2,y+(endY-y)*offset-width/2,width,width,color);
  }
}

function limbTip(x,y,angle,size,style) {
  const [shape,shadow,body,light]=style;
  const tipX=x+Math.cos(angle)*size/2,tipY=y+Math.sin(angle)*size/2;
  if (shape==="shard") {
    pixelLimb(x,y,tipX,tipY,size,shadow);
    rect(tipX-1,tipY-1,3,3,light);
  } else if (shape==="paw") {
    rect(x-size/2,y-size/3,size,size*.7,shadow);
    rect(x-size/2+1,y-size/3,size-2,size*.45,body);
    rect(x-size/2+2,y-size/3,size-4,1,light);
  } else {
    const spread=shape==="fin"?.64:.42;
    for (const side of [-1,1]) {
      const bearing=angle+spread*side;
      const fx=x+Math.cos(bearing)*size*.65,fy=y+Math.sin(bearing)*size*.65;
      pixelLimb(x,y,fx,fy,shape==="fin"?3:2,body);
      rect(fx-1,fy-1,2,2,light);
    }
  }
}

const stepSprites=new WeakMap();

function makeEnemyStep(sprite,stride) {
  const source=sprite.image;
  const {width,height}=source;
  const density=width/sprite.width;
  const pad=Math.round(density);
  const image=document.createElement("canvas");
  image.width=width+pad*2;
  image.height=height;
  const pixels=image.getContext("2d");
  const knee=Math.floor(height*.68);
  const middle=Math.floor(width/2);
  pixels.drawImage(source,0,0,width,knee,pad,0,width,knee);
  for (let row=knee;row<height;row++) {
    const flex=(row-knee)/Math.max(1,height-knee-1);
    for (const side of [-1,1]) {
      const x=side<0?0:middle;
      const span=side<0?middle:width-middle;
      const foot=stride*side;
      if (foot>0 && row===height-1) continue;
      const offset=Math.round(foot*flex*pad);
      pixels.drawImage(source,x,row,span,1,pad+x+offset,row,span,1);
    }
  }
  return {image,width:sprite.width+pad*2/density,height:sprite.height};
}

function steppingSprite(sprite,gait) {
  if (preferences.reducedMotion || !gait?.walking) return sprite;
  const stride=Math.sin(gait.phase);
  if (Math.abs(stride)<.38) return sprite;
  let steps=stepSprites.get(sprite);
  if (!steps) {
    steps=[makeEnemyStep(sprite,-1),makeEnemyStep(sprite,1)];
    stepSprites.set(sprite,steps);
  }
  return steps[stride<0?0:1];
}

function drawEnemyHand(x,y,bodyWidth,style,side,bearing) {
  const [,shadow,body,light]=style;
  const shoulderX=x+side*bodyWidth*.28;
  const shoulderY=y-3;
  const reach=14;
  const handX=shoulderX+Math.cos(bearing)*reach;
  const handY=shoulderY+Math.sin(bearing)*reach;
  const elbowX=shoulderX+Math.cos(bearing-.4*side)*reach*.55;
  const elbowY=shoulderY+Math.sin(bearing-.4*side)*reach*.55;
  const width=3;
  pixelLimb(shoulderX,shoulderY,elbowX,elbowY,width+2,shadow);
  pixelLimb(shoulderX,shoulderY,elbowX,elbowY,width,body);
  pixelLimb(elbowX,elbowY,handX,handY,width,body);
  pixelLimb(elbowX,elbowY-1,handX,handY-1,2,light);
  limbTip(handX,handY,bearing,6,style);
}

const spriteShadows=new WeakMap();

function drawSpriteShadow(sprite,x,y,scale,flipped=false,rotation=0) {
  let shadow=spriteShadows.get(sprite);
  if (!shadow) {
    shadow=document.createElement("canvas");
    shadow.width=sprite.image.width;
    shadow.height=sprite.image.height;
    const pixels=shadow.getContext("2d");
    pixels.drawImage(sprite.image,0,0);
    pixels.globalCompositeOperation="source-in";
    pixels.fillStyle="#17111e";
    pixels.fillRect(0,0,shadow.width,shadow.height);
    spriteShadows.set(sprite,shadow);
  }
  const width=sprite.width*scale,height=sprite.height*scale;
  ctx.save();
  ctx.globalAlpha*=.56;
  ctx.imageSmoothingEnabled=false;
  // Project the sprite down onto the floor, keeping its feet at the anchor.
  ctx.transform(1,0,-.16,-.24,Math.round(x),Math.round(y));
  if (rotation) ctx.rotate(rotation);
  if (flipped) ctx.scale(-1,1);
  ctx.drawImage(shadow,-Math.floor(width/2),-height,width,height);
  ctx.restore();
}

function drawEnemy(enemy,time) {
  const [x,y]=screen(enemy.x,enemy.y);
  if (x < -40 || x > canvas.width+40 || y < -40 || y > canvas.height+40) return;
  const type=enemyType(enemy);
  const kind=enemy.kind || (enemy.guardian?"warden":"crawler");
  const heavy=enemy.guardian || kind==="warden" || kind==="sentinel" || kind==="bulwark" || type.boss || type.heavy;
  const bob=preferences.reducedMotion?0:Math.round(Math.sin(time*(heavy?4:8)+enemy.homeX)*(heavy?2:1));
  const scale=type.boss?4:heavy?3:2;
  const art=variantSprites[kind] || crawlerSprite;
  const sprite=(heavy && largeEnemySprite(kind,art)) || enemySpriteAtScale(art,scale);
  const attack=enemySwings.get(enemy);
  const progress=attack?1-attack.life/ENEMY_SWING_DURATION:0;
  const lunge=attack && !preferences.reducedMotion ? Math.sin(progress*Math.PI)*(heavy?8:5) : 0;
  const spriteX=x+(attack?Math.cos(attack.angle)*lunge:0);
  const spriteY=y+(attack?Math.sin(attack.angle)*lunge:0);
  const gait=enemyGaits.get(enemy);
  const side=gait?.walking?gait.direction:state.player.x<enemy.x?-1:1;
  const poseSprite=steppingSprite(sprite,gait);
  drawSpriteShadow(poseSprite,spriteX,spriteY+9,scale,side<0);
  ctx.save();
  if (enemy.hit>0) ctx.filter="brightness(1.7) saturate(.65)";
  if (attack && !heavy) {
    const sweep=preferences.reducedMotion?0:(progress-.3)*1.9;
    drawEnemyHand(spriteX,spriteY+bob,sprite.width*scale,limbStyles[kind],side,attack.angle+sweep);
  }
  paintSprite(poseSprite,spriteX,spriteY+9+bob,scale,side<0);
  ctx.restore();
  if (attack) drawEnemySwing(spriteX,spriteY-1,attack,progress,heavy,type.boss);
  if (heavy) {
    const top=y+4-sprite.height*scale;
    rect(x-16,top,32,4,"#281d36");
    rect(x-15,top+1,30*enemy.hp/type.hp,2,enemy.guardian?"#ed9cda":enemy.kind==="bulwark"?"#91ebd0":"#efaa6d");
  }
}

function drawBossCrumble({body,time}) {
  if (body.dragon) {drawDragonCrumble(body,time);return;}
  const {sprite,flipped}=body;
  const [x,y]=screen(body.x,body.y);
  const {image}=sprite;
  const width=sprite.width*4,height=sprite.height*4;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y+9));
  if (flipped) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=false;
  ctx.filter="saturate(.36) sepia(.23)";
  const chip=8;
  for (let row=0;row<image.height;row+=chip) {
    for (let col=0;col<image.width;col+=chip) {
      const grain=tileNoise(col,row,651);
      const delay=(1-row/image.height)*.27+(grain%8)*.022;
      const elapsed=Math.max(0,time-delay);
      if (elapsed>=.79) continue;
      const sw=Math.min(chip,image.width-col),sh=Math.min(chip,image.height-row);
      const sx=(col/image.width-.5)*width;
      const sy=(row/image.height-1)*height;
      const dx=(sx*1.05+(grain%13)-6)*elapsed;
      const dy=elapsed*elapsed*84-elapsed*(5+(grain>>>12)%23);
      ctx.globalAlpha=Math.max(0,1-elapsed/.79);
      ctx.drawImage(image,col,row,sw,sh,Math.round(sx+dx),Math.round(sy+dy),sw/image.width*width,sh/image.height*height);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha=Math.max(0,1-time/ARENA_CRUMBLE)*.64;
  for (let i=0;i<14;i++) {
    const angle=i*Math.PI*2/14;
    const spread=10+time*(22+i%4*12);
    const lift=Math.sin(Math.min(1,time/.82)*Math.PI)*(8+i%5*4);
    rect(x+Math.cos(angle)*spread,y+9+Math.sin(angle)*spread*.32-lift,2+i%4,2,i%3?"#a0829d":"#e3b480");
  }
  ctx.restore();
}

function drawEnemySwing(x,y,attack,progress,heavy,boss) {
  const reduced=preferences.reducedMotion;
  const angle=attack.angle+(reduced?0:(progress-.3)*1.9);
  const radius=heavy?24:17;
  ctx.save();
  ctx.globalAlpha=Math.min(1,attack.life*7);
  if (boss) {
    const segments=reduced?11:22;
    for (let layer=0;layer<3;layer++) {
      const color=["#502842","#e16a58","#fff0be"][layer];
      for (let index=0;index<segments;index++) {
        const tail=index/(segments-1);
        const bearing=angle-tail*1.65;
        const arc=radius-4*tail;
        const size=Math.max(1,Math.round((layer===0?10:layer===1?7:3)*(1-tail*.81)));
        rect(x+Math.cos(bearing)*arc-size/2,y+Math.sin(bearing)*arc-size/2,size,size,color);
      }
    }
    if (!reduced) {
      for (let index=0;index<5;index++) {
        const bearing=angle-index*.23;
        const reach=radius+4+progress*(5+index);
        rect(x+Math.cos(bearing)*reach,y+Math.sin(bearing)*reach,2,2,index%2?"#ff946c":"#fff0b6");
      }
    }
    ctx.restore();
    return;
  }
  const segments=reduced?3:heavy?9:7;
  for (let i=0;i<segments;i++) {
    const bearing=angle-i*.17;
    const size=i<3?5:3;
    const dx=Math.cos(bearing)*radius,dy=Math.sin(bearing)*radius;
    rect(x+dx-size/2,y+dy-size/2,size,size,i<3?"#ffe0a9":"#ff997a");
    if (!reduced && heavy) rect(x+dx*.76-1,y+dy*.76-1,2,2,"#c66769");
  }
  ctx.restore();
}

function drawSwing(x,y) {
  const progress=1-swing.life/SWING_DURATION;
  const angle=swing.angle+(progress-.5)*1.65;
  const radius=swing.tool===2?26:21;
  const color=swing.tool===2?"#fff0c9":"#d5eff4";
  ctx.save();
  ctx.globalAlpha=Math.min(1,swing.life*9);
  const segments=swing.tool===2?8:5;
  for (let index=0;index<segments;index++) {
    const segment=angle-index*.14;
    const size=index<3?4:2;
    rect(x+Math.cos(segment)*radius-size/2,y+Math.sin(segment)*radius-size/2,size,size,color);
  }
  ctx.restore();
}

function drawImpacts() {
  ctx.save();
  ctx.textAlign="center";
  ctx.font="bold 13px monospace";
  for (const effect of impacts) {
    const [x,y]=screen(effect.x,effect.y);
    const progress=1-effect.life/.48;
    ctx.globalAlpha=Math.min(1,effect.life*5);
    const radius=preferences.reducedMotion?7:5+progress*18;
    if (progress<.55) {
      for (const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        rect(x+dx*radius-2,y+dy*radius-2,4,4,effect.color);
      }
    }
    if (effect.label) {
      const top=y-16-(preferences.reducedMotion?0:progress*21);
      ctx.fillStyle="#241822";
      ctx.fillText(effect.label,Math.round(x)+1,Math.round(top)+1);
      ctx.fillStyle=effect.color;
      ctx.fillText(effect.label,Math.round(x),Math.round(top));
    }
  }
  ctx.restore();
}

function addGlow(x,y,radius,color,midColor) {
  if (x<-radius || y<-radius || x>canvas.width+radius || y>canvas.height+radius) return;
  const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,color);
  if (midColor) glow.addColorStop(.38,midColor);
  glow.addColorStop(1,"#00000000");
  ctx.fillStyle=glow;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function drawLanternGlow(x,y,radius,pulse) {
  const heat=pulse*pulse;
  addGlow(x,y-2,radius*pulse,"rgba(255,219,155,"+(.34*heat)+")","rgba(243,144,70,"+(.14*heat)+")");
}

function drawDashEchoes() {
  if (preferences.reducedMotion || doorTravel) return;
  ctx.save();
  for (const echo of dashEchoes) {
    const [x,y]=screen(echo.x,echo.y);
    const fade=echo.life/DASH_ECHO_DURATION;
    ctx.globalAlpha=.47*fade;
    paintSprite(echo.fy<-.55?explorerBack:explorerSprite,x,y+12,2,echo.fx<-.25);
    const sideX=-echo.fy,sideY=echo.fx;
    for (const edge of [-1,1]) {
      for (let i=0;i<=4;i++) {
        const px=x-echo.fx*i*4+sideX*edge*(10+i);
        const py=y-echo.fy*i*4+sideY*edge*(10+i);
        rect(px-2,py-1,5-i*.5,2,echo.color);
      }
    }
  }
  ctx.restore();
}

function drawDashSlash(x,y) {
  if (!dash || doorTravel) return;
  const reduced=preferences.reducedMotion;
  const facing=Math.atan2(dash.y,dash.x);
  const progress=1-dash.time/DASH_DURATION;
  const radius=reduced?24:24+progress*8;
  const sweep=reduced?facing:facing+(progress-.5)*.58;
  ctx.save();
  ctx.globalAlpha=reduced?.88:Math.min(1,(1-progress)*3+.2);
  const segments=reduced?4:10;
  for (let i=-segments;i<=segments;i++) {
    const angle=sweep+i*(reduced?.19:.09);
    const thickness=Math.max(2,7-Math.abs(i)*.45);
    const px=x+Math.cos(angle)*radius,py=y+Math.sin(angle)*radius;
    rect(px-thickness/2,py-thickness/2,thickness,thickness,dash.color);
    if (Math.abs(i)<segments-1) {
      rect(px-Math.cos(angle)*2-1,py-Math.sin(angle)*2-1,3,2,"#fff6cb");
    }
  }
  ctx.restore();
}

function drawExplorerArm(x,y,bob,stride,facingAway,side) {
  const shoulderX=x+side*11;
  const shoulderY=y-bob-4;
  let key=equipmentKeys()[selected-1];
  let bearing=facingAway?-Math.PI/2:side>0?-.93:-Math.PI+.93;
  let handX=x+side*(facingAway?6:13);
  let handY=y-bob+(facingAway?-14:5)+stride*.5;
  if (facingAway && key==="lantern") {
    handX=x+side*11;
    handY=y-bob-6;
  }
  if (!preferences.reducedMotion && !doorTravel) {
    if (dash) {
      key=dash.item;
      bearing=Math.atan2(dash.y,dash.x);
      handX=shoulderX+dash.x*12;
      handY=shoulderY+dash.y*13+3;
    } else if (swing) {
      key=swing.item;
      const progress=1-swing.life/SWING_DURATION;
      const reach=8+6*Math.sin(progress*Math.PI);
      bearing=swing.angle+(progress-.5)*1.65;
      handX=shoulderX+Math.cos(bearing)*reach;
      handY=shoulderY+Math.sin(bearing)*reach+3;
    } else if (itemUse) {
      key=itemUse.item;
      const progress=1-itemUse.life/itemUse.duration;
      const reach=Math.sin(progress*Math.PI);
      if (key==="lantern") {
        handX=shoulderX+side*2+Math.cos(itemUse.angle)*reach*10;
        handY=shoulderY+8+Math.sin(itemUse.angle)*reach*7+3*reach;
      } else {
        handX+=((x+side*4)-handX)*reach;
        handY+=((y-bob-14)-handY)*reach;
        bearing=side*.85*reach;
      }
    }
  }
  const elbowX=(shoulderX+handX)/2+side*2;
  const elbowY=(shoulderY+handY)/2+2;
  const {o:ink,a:dark,A:steel,m:light,g:gold,j:leather}=explorerPalette;
  pixelLimb(shoulderX,shoulderY,elbowX,elbowY,7,ink);
  pixelLimb(elbowX,elbowY,handX,handY,6,ink);
  pixelLimb(shoulderX,shoulderY,elbowX,elbowY,5,steel);
  pixelLimb(elbowX,elbowY,handX,handY,4,dark);
  pixelLimb(elbowX,elbowY-1,handX,handY-1,2,steel);
  rect(shoulderX-2,shoulderY-2,3,1,light);
  rect(elbowX-2,elbowY-1,4,2,gold);
  rect(handX-3,handY-3,7,7,ink);
  rect(handX-2,handY-2,5,5,leather);
  drawHeldItem(key,handX,handY,bearing);
  rect(handX-2,handY-1,5,3,steel);
  rect(handX-1,handY-1,3,1,light);
}

function drawExplorer(player,x,y,time,walking=false,lighting=null) {
  const moving=!preferences.reducedMotion && (walking || dash ||
    ["arrowup","arrowdown","arrowleft","arrowright"].some(key=>keys.has(key)));
  const stride=moving?Math.round(Math.sin(time*15)*2):0;
  const facingAway=player.fy<-.55;
  const armor=steppingSprite(facingAway?explorerRigBack:explorerRigFront,{walking:moving,phase:time*15});
  const flipped=player.fx<-.25;
  const side=flipped?-1:1;
  const bob=Math.abs(stride);
  const feetY=y+12-bob;
  drawSpriteShadow(armor,x,feetY,2,flipped);
  ctx.save();
  if (damageFlash) ctx.filter="brightness(1.25) sepia(.85) hue-rotate(-45deg) saturate(2)";
  if (moving) {
    const direction=Math.sign(player.fx || 1);
    const sway=Math.round(Math.sin(time*12)*2);
    paintSprite(explorerCape,x-direction*(10+sway),y+10-player.fy*4,2,direction<0);
  }
  if (facingAway) drawExplorerArm(x,y,bob,stride,true,side);
  const image=lighting?.paint(armor.image,flipped) || armor.image;
  paintSprite({...armor,image},x,feetY,2,flipped);
  if (!facingAway) drawExplorerArm(x,y,bob,stride,false,side);
  ctx.restore();
}

function drawDoorway(gate,time) {
  const [x,groundY]=screen(gate.x,gate.y);
  if (!villageVisible(x,groundY,64)) return;
  const colors=gateColors[gate.color];
  const phase=preferences.reducedMotion?0:time;
  const y=groundY-portalLift(gate);
  rect(x-26,groundY+15,52,5,"#100d1799");
  if (groundY-y>64 && y<-32) return;
  rect(x-22,y-27,44,40,"#241d30");
  rect(x-18,y-37,36,12,"#241d30");
  rect(x-12,y-43,24,7,"#241d30");
  rect(x-15,y-36,30,9,"#877184");
  rect(x-11,y-41,22,6,"#ad9296");
  rect(x-9,y-35,18,44,colors.frame);
  rect(x-13,y-28,26,38,colors.frame);
  for (let band=0;band<8;band++) {
    const height=(phase*18+band*5)%40;
    const wave=Math.sin(height*.22+phase*3);
    const width=8+Math.round((wave+1)*5);
    rect(x-width/2,y+8-height,width,3,band%3===0?colors.core:colors.light);
  }
  for (const side of [-1,1]) {
    const pillar=x+side*17;
    rect(pillar-4,y-28,8,41,side<0?"#7a6077":"#59455e");
    rect(pillar-3,y-26,2,34,"#bc9b9b");
    for (const joint of [-22,-10,2]) rect(pillar-4,y+joint,8,2,"#39283f");
    rect(pillar-2,y-19,4,5,colors.light);
    rect(pillar-1,y-18,2,2,colors.core);
    rect(pillar-5,y+7,10,4,"#957687");
  }
  rect(x-3,y-40,6,8,colors.frame);
  rect(x-2,y-39,4,5,colors.light);
  rect(x-1,y-38,2,3,colors.core);
  rect(x-24,y+11,48,5,"#6b526c");
  rect(x-20,y+10,40,2,"#b79da6");
  rect(x-10,y+14,20,1,colors.light);
  if (!preferences.reducedMotion) {
    for (let mote=0;mote<5;mote++) {
      const rise=(phase*(10+mote)+mote*11)%56;
      const dx=Math.cos(mote*2.4+phase*.9)*(11+mote*3);
      rect(x+dx,y+10-rise,mote%2+1,2,(mote%2?colors.core:colors.light)+"a0");
    }
    const impact=(gate.dropTime-PORTAL_FALL)/PORTAL_TREMOR;
    if (impact>=0 && impact<1) {
      ctx.save();
      ctx.globalAlpha=(1-impact)*.85;
      for (let index=0;index<12;index++) {
        const side=index%2?1:-1;
        const px=x+side*(16+impact*(18+(index%6)*7));
        const py=groundY+14-Math.sin(impact*Math.PI)*(4+(index%4)*5);
        rect(px,py,2+index%3,2,index%3?colors.light:"#ddc2a2");
      }
      ctx.restore();
    }
  }
}

function drawDoorTravel() {
  const {elapsed,stage,title,color,caption,death}=doorTravel;
  const fade=death?DEATH_TIMING.fade:TRAVEL_FADE;
  const coverStart=death?DEATH_TIMING.coverStart:TRAVEL_COVER_START;
  const revealStart=death?DEATH_TIMING.revealStart:TRAVEL_REVEAL_START;
  const coverage=Math.max(0,Math.min(1,(elapsed-coverStart)/fade,(revealStart+fade-elapsed)/fade));
  const colors=gateColors[color];
  const width=canvas.width, height=canvas.height;
  const centerX=width/2, centerY=height/2;
  const backdrop=colors.shade;
  if (preferences.reducedMotion) {
    ctx.save();
    ctx.globalAlpha=coverage;
    rect(0,0,width,height,backdrop);
    ctx.restore();
  } else {
    const size=24;
    const halfCols=Math.ceil(centerX/size),halfRows=Math.ceil(centerY/size);
    const reach=Math.hypot(centerX,centerY);
    for (let row=-halfRows;row<halfRows;row++) {
      for (let col=-halfCols;col<halfCols;col++) {
        const range=Math.hypot((col+.5)*size,(row+.5)*size)/reach;
        const grain=(tileNoise(col,row,stage)%100)/100;
        const threshold=range*(.76+grain*.22);
        if (coverage<=threshold) continue;
        const edge=coverage-threshold<.18 && coverage<.98;
        rect(centerX+col*size,centerY+row*size,size,size,edge?colors.frame:backdrop);
      }
    }
  }
  if (coverage>.72) {
    ctx.save();
    ctx.globalAlpha=Math.min(1,(coverage-.72)/.28);
    ctx.textAlign="center";
    ctx.fillStyle=colors.light;
    ctx.textBaseline="middle";
    ctx.font="bold 16px monospace";
    ctx.fillText(caption?caption.toUpperCase():"STAGE "+stage,centerX,centerY-20);
    ctx.fillStyle="#fff0d8";
    ctx.font="bold 28px monospace";
    ctx.fillText(title.toUpperCase(),centerX,centerY+11);
    ctx.restore();
  }
}

function drawFallenExplorer(player,x,y) {
  const progress=preferences.reducedMotion?1:Math.min(1,doorTravel.elapsed/DEATH_TIMING.fall);
  const direction=hurtDirection.x<0?-1:1;
  const sprite=player.fy<-.55?explorerBack:explorerSprite;
  const rotation=direction*progress*Math.PI/2;
  drawSpriteShadow(sprite,x,y+7,2,direction<0,rotation);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y+5));
  ctx.rotate(rotation);
  ctx.filter="brightness(.78) saturate(.72)";
  paintSprite(sprite,0,2,2,direction<0);
  ctx.restore();
}

function drawTravelExplorer(player,time) {
  const {origin,elapsed,gate,exit,arrival,arrived,arrivalPortal}=doorTravel;
  const opening=arrived?exit:gate;
  const threshold={x:opening.x,y:opening.y-.35};
  const from=arrived?threshold:origin;
  const to=arrived?arrival:threshold;
  const start=arrived?TRAVEL_EXIT_START+(arrivalPortal?PORTAL_ARRIVAL_HOLD:0):0;
  if (arrived && arrivalPortal && elapsed<start) return;
  const duration=arrived?TRAVEL_DURATION-TRAVEL_EXIT_START:.95;
  const progress=Math.max(0,Math.min(1,(elapsed-start)/duration));
  const dx=to.x-from.x,dy=to.y-from.y;
  const distance=Math.hypot(dx,dy)||1;
  const [x,y]=screen(from.x+dx*progress,from.y+dy*progress);
  const pose={...player,fx:dx/distance,fy:dy/distance};
  drawExplorer(pose,x,y,time,progress>0 && progress<1);
}

const shaftPortalPixels=[
  "..........ooooooo...........",
  "........ooHHmHHhhoo.........",
  "......ooHHhmmHhmmhhoo.......",
  ".....oHhhhmmohmmDDhhho......",
  "....oHhmhoohoommdDmmhho.....",
  "...oHhmmmoowoooohmmDmhho....",
  "...ohHhmooWBBWBBoommhDho....",
  "..oHhmmooWBBBWBBwwoommDho...",
  "..ohmDooWBBbBbbBbwwoohhDho..",
  ".oHhmoowbbobbbbbobwwoommDo..",
  ".ohmowBBoiiiiiiiiobbwomhDo..",
  ".omhobBoiiiIiiiiiioBbomDdo..",
  ".oDdowBolIIIIIIIIioBbomDdo..",
  ".oHhowBolIIlIlIIIioBbomhDo..",
  ".ohmowBollIIIIIlIioBbomDho..",
  ".omdowBollIlIIIIIioBbomhmo..",
  ".oDdowBollIIIIlIIioBbomhDo..",
  ".oHhowBollyIlIIIyioBbomhDo..",
  ".ohmowBollytttttyioBboDDdo..",
  ".ohmowBolIyIIIIIyioBbommDo..",
  "ohDmowBolyYIIIIIyYoBbommDdo.",
  "oHmmowBolyYTTtttyYoBbomDhDo.",
  "ohDDowBolyYIIIIIyYoBbommDDoo",
  ".oDooWBoyYIIIIIIIyYBBoommDmo",
  "..oohbbtyYTTTttttyYtbowDDoo.",
  ".ohhmoobyY.......yYoodoo....",
  "oHmDdo.yY.........yYHmDo....",
  ".oodo.tyYTTTTtttttyYtoo.....",
  ".......Y.o......o..Y........",
];
const shaftPortalPalette={
  o:"#211925",H:"#aa9291",h:"#8a747d",m:"#6b5966",D:"#50414f",d:"#3c323e",
  W:"#d6aa7d",B:"#a67555",b:"#734c40",w:"#4a3338",
  i:"#201926",I:"#2c2332",l:"#493439",T:"#796258",t:"#503e3a",Y:"#ae9482",y:"#65545a"
};
function makeShaftPortalSprite(palette) {
  const width=shaftPortalPixels[0].length*2;
  const height=shaftPortalPixels.length*2;
  const image=document.createElement("canvas");
  image.width=width;
  image.height=height;
  const pixels=image.getContext("2d");
  const stone=blockTexture(1,0,false,false);
  for (const [row,line] of shaftPortalPixels.entries()) {
    for (const [column,ink] of [...line].entries()) {
      if (ink===".") continue;
      const x=column*2,y=row*2;
      pixels.fillStyle=palette[ink];
      terrainPixels(pixels,x,y,2,2);
      if ("HhmDd".includes(ink)) {
        pixels.globalAlpha=.38;
        pixels.drawImage(stone,x%TILE,y%TILE,2,2,x,y,2,2);
        pixels.globalAlpha=1;
      }
    }
  }
  return {image,width,height};
}

const shaftPortalSprite=makeShaftPortalSprite(shaftPortalPalette);
const shaftExitSprite=makeShaftPortalSprite({
  ...shaftPortalPalette,i:"#252635",I:"#394b50",l:"#516366",T:"#898078",t:"#645853",Y:"#c0aa91",y:"#766a64"
});
const shaftLampOffset={x:12,y:-16};

function drawShaftEntrance(site,time,exit=false) {
  const [x,y]=screen(site.x,site.y);
  if (!villageVisible(x,y,60)) return;
  const sprite=exit?shaftExitSprite:shaftPortalSprite;
  drawSpriteShadow(sprite,x,y+18,1);
  paintSprite(sprite,x,y+18,1);
  const lampX=x+shaftLampOffset.x,lampY=y+shaftLampOffset.y;
  paintSprite(itemSprites.lantern,lampX,lampY+7,1);
  if (lanternPulse(site.x,site.y,time)>1) rect(lampX,lampY+1,1,2,"#fff3c6");
}

function drawShaftInterior(level,time) {
  const index=Number(state.shaft.split("-")[1]);
  const side=index%2===0?-1:1;
  for (let row=34;row<=47;row++) {
    const bend=row>=41?(47-row)/6:(row-34)/7;
    const [x,y]=screen(47.5+side*4*bend,row+.5);
    rect(x-10,y-9,20,4,"#503a32");
    rect(x-10,y+8,20,4,"#503a32");
    rect(x-6,y-16,2,32,"#8c7670");
    rect(x+5,y-16,2,32,"#8c7670");
  }
  drawShaftEntrance(shaftExit,time,true);
  const [x,y]=screen(shaftChest.x,shaftChest.y);
  rect(x-11,y+8,24,4,"#17111e99");
  rect(x-8,y+12,20,2,"#17111e77");
  rect(x-12,y-9,24,18,"#251723");
  rect(x-10,y-6,20,12,"#926047");
  rect(x-10,y-6,20,3,"#d59e64");
  if (!shaftChestHasReward(level)) rect(x-9,y-9,18,7,"#302128");
  else rect(x-2,y-3,4,7,"#ffcf78");
}

const villagerPixels=[
  ".....oooo.....","....ohHHho....","...ohHHHHho...","...ohffffho...",
  "...ofeffefo...","...offpfffo...","....ofLffo....","...ooTTToo...",
  "..oAAaTaAAo..",".oAAaaTaaAAo.",".oAAaaTaaAAo.",".ofAaaTaaAfo.",
  "..oAabBbaAo..","...obbBbbo...","...oaaTaao...","...oaaoaao...",
  "...ooo.ooo...","...oo...oo..."
];
const villagerSprites=villageResidents.map((resident,index)=>makeSprite(villagerPixels,{
  o:"#281d2a",h:["#675660","#713d31","#564335","#552f36","#683e58","#574548","#413949","#6e6262"][index],
  H:["#a29598","#a06142","#826345","#865348","#aa7399","#943950","#74677d","#a39587"][index],
  f:["#c79876","#e4aa84","#b87a50","#d79d78","#bc8a70","#e0a375","#d1a783","#a76d56"][index],
  e:"#3a2732",p:"#b3715e",L:"#ffe0b3",
  a:"#4e3c47",A:resident.color,T:"#ded2b8",b:"#6a493c",B:"#edbe75"
},true));

function villageVisible(x,y,padding=88) {
  return x>=-padding && x<=canvas.width+padding && y>=-padding && y<=canvas.height+padding;
}

function drawVillagePond(time) {
  const [x,y]=screen(villagePond.x,villagePond.y);
  const rx=villagePond.rx*TILE,ry=villagePond.ry*TILE;
  if (!villageVisible(x,y,rx+4)) return;
  for (let row=-Math.floor(ry);row<=ry;row+=4) {
    const width=Math.round(rx*Math.sqrt(1-(row/ry)**2));
    rect(x-width-3,y+row,width*2+6,4,"#282830");
    rect(x-width,y+row,width*2,4,row%12===2?"#36575e":"#304b55");
  }
  const t=preferences.reducedMotion?0:time;
  for (let fish=0;fish<7;fish++) {
    const angle=t*(.55+fish*.035)+fish*2.4;
    const fx=x+Math.cos(angle)*rx*(.24+fish*.076);
    const fy=y+Math.sin(angle)*ry*.68;
    rect(fx-3,fy-1,7,2,fish%2?"#80c6c6":"#b5e0d3");
    rect(fx+Math.sign(Math.sin(angle))*4,fy-2,2,4,"#63929d");
  }
  for (const [dx,dy] of [[-51,17],[-43,-22],[-25,27],[20,-27],[34,23],[49,-14]]) {
    rect(x+dx,y+dy,12,2,"#82a9ad75");
    rect(x+dx+3,y+dy-1,5,1,"#9bc4c4a0");
  }
}

function drawVillage(time) {
  drawVillagePond(time);
  for (const [gx,gy] of villageGardenBeds) {
    const [x,y]=screen(gx,gy);
    if (!villageVisible(x,y,32)) continue;
    rect(x-23,y-14,46,22,"#463635");
    rect(x-21,y-12,42,18,"#665047");
    rect(x-23,y+5,46,3,"#a47f55");
    for (const [dx,dy,color] of [[-14,-4,"#b27eae"],[-4,1,"#db9290"],[8,-5,"#d3b47c"],[16,0,"#a188bf"]]) {
      rect(x+dx-1,y+dy-3,3,8,"#e4caad");
      rect(x+dx-5,y+dy-5,11,4,"#3b2c3b");
      rect(x+dx-4,y+dy-6,9,4,color);
      rect(x+dx-2,y+dy-7,4,2,"#eccabc");
    }
  }
  for (const sign of villageSigns) {
    const [x,y]=screen(sign.x,sign.y);
    if (villageVisible(x,y,75)) {
      rect(x-2,y-8,4,13,"#9d7454");
      drawPrompt(x,y+11,sign.text,"#3c2c2b","#e7c88e");
    }
  }
  for (const site of villageLandmarks) {
    const [x,y]=screen(site.x,site.y);
    if (!villageVisible(x,y,32)) continue;
    if (site.kind==="basket") {
      rect(x-13,y-6,26,14,"#302433");
      rect(x-11,y-4,22,10,"#ac7652");
      rect(x-13,y-4,26,3,"#e1b879");
      for (const dx of [-7,-2,3,8]) rect(x+dx,y,2,5,"#d49863");
      if (!state.village.harvested) {
        rect(x-8,y-8,6,4,"#a5ba76");
        rect(x+1,y-10,6,6,"#d5918f");
        rect(x+3,y-12,2,2,"#fff0bb");
      }
    } else if (site.kind==="spring") {
      rect(x-18,y-6,36,15,"#2e2d3e");
      rect(x-16,y-8,32,13,"#847c80");
      rect(x-13,y-6,26,8,"#5eb6be");
      rect(x-5,y-18,10,12,"#545666");
      rect(x-2,y-15,4,12,"#adf2e2");
      rect(x-9,y-3,18,1,"#d0fff4");
    } else {
      rect(x-14,y+3,28,4,"#2c242d");
      rect(x-11,y-27,3,32,"#755443");
      rect(x+8,y-27,3,32,"#755443");
      rect(x-13,y-27,26,4,"#bb9367");
      rect(x-5,y-20,10,13,"#bd8548");
      rect(x-7,y-10,14,4,"#e6ba72");
      rect(x-3,y-18,2,7,"#ffdc98");
      rect(x-1,y-6,3,3,"#ffd8a3");
    }
  }
}

function drawVillageHouse(resident,x,y) {
  const {halfWidth}=villageHouse;
  const roof="#39303d";
  rect(x-halfWidth-5,y-4,halfWidth*2+10,9,"#241b29a0");
  rect(x-halfWidth,y-66,halfWidth*2,66,"#34292f");
  rect(x-halfWidth+4,y-64,halfWidth*2-8,60,"#795944");
  for (let row=-57;row<-4;row+=9) rect(x-halfWidth+5,y+row,halfWidth*2-10,1,"#a779564f");
  for (const side of [-1,1]) {
    const windowX=x+side*35;
    rect(windowX-11,y-44,22,23,"#3b2931");
    rect(windowX-8,y-41,16,17,resident.sign==="Trade"?"#b5dfce":"#f5b97b");
    rect(windowX-1,y-41,2,17,"#825442");
    rect(windowX-8,y-34,16,2,"#825442");
    rect(windowX-12,y-22,24,3,"#be8d65");
    rect(x+side*(halfWidth-3)-2,y-64,5,64,"#513a3d");
  }
  rect(x-20,y-47,40,47,"#2e2531");
  rect(x-18,y-44,36,43,"#67504a");
  for (const offset of [-8,0,8]) rect(x+offset,y-42,1,39,"#48363c");
  rect(x+8,y-22,3,3,"#f4c681");
  rect(x-21,y-2,42,4,"#ad917b");
  rect(x-halfWidth-5,y-69,halfWidth*2+10,9,roof);
  rect(x-halfWidth,y-79,halfWidth*2,12,resident.color);
  rect(x-46,y-87,92,9,resident.color);
  rect(x-34,y-94,68,8,resident.color);
  rect(x-21,y-98,42,5,"#d4b498");
  rect(x-51,y-74,102,2,"#231c3270");
  rect(x-43,y-82,86,2,"#231c3250");
  rect(x-31,y-90,62,2,"#231c3250");
  for (const offset of [-41,-28,-13,8,26,40]) rect(x+offset,y-72,2,5,"#211a2b66");
  rect(x-29,y-64,58,14,"#39292e");
  ctx.save();
  ctx.textAlign="center";
  ctx.font="bold 10px monospace";
  ctx.fillStyle="#ffe0ac";
  ctx.fillText(resident.sign,Math.round(x),Math.round(y)-54);
  ctx.restore();
}

function drawVillageBuildings(playerY,foreground) {
  for (const [index,resident] of villageResidents.entries()) {
    const [x,y]=screen(resident.x,resident.y);
    if (!villageVisible(x,y,136)) continue;
    const houseFront=y-villageHouse.setback;
    if ((playerY+12<houseFront)===foreground) drawVillageHouse(resident,x,houseFront);
    if ((playerY<y)===foreground) {
      const sprite=villagerSprites[index];
      drawSpriteShadow(sprite,x,y+12,VILLAGER_SCALE);
      paintSprite(sprite,x,y+12,VILLAGER_SCALE);
    }
  }
}

function drawPrompt(x,y,label,shade,ink) {
  ctx.save();
  ctx.font="12px system-ui";
  ctx.textAlign="center";
  const width=Math.ceil(ctx.measureText(label).width)+16;
  rect(x-width/2,y-51,width,18,shade);
  ctx.fillStyle=ink;
  ctx.fillText(label,Math.round(x),Math.round(y-38));
  ctx.restore();
}

function drawRuneStone(stone,ready,activated,lastPressed) {
  const [x,y]=screen(stone.x,stone.y);
  rect(x-7,y+6,14,3,"#17111e99");
  rect(x-5,y+9,11,2,"#17111e77");
  rect(x-7,y-12,14,19,"#504955");
  rect(x-5,y-13,10,4,"#827483");
  rect(x-5,y-9,10,12,activated?stone.color:"#272433");
  if (lastPressed) rect(x-5,y-14,10,2,"#fff1c8");
  ctx.save();
  ctx.font="bold 10px monospace";
  ctx.textAlign="center";
  ctx.fillStyle=activated?"#241e2c":ready?stone.color:"#928798";
  ctx.fillText(stone.glyph,Math.round(x),Math.round(y));
  ctx.restore();
}

function render(time) {
  const {player}=state;
  const level=activeLevel();
  const {enemies}=level;
  const animation=arenaAnimation?.level===level?arenaAnimation:null;
  const arena=level.bossArena || animation?.arena;
  const doors=arena?[]:visiblePortals(level,availableDoorways(),time);
  let tremor=0;
  if (!preferences.reducedMotion) {
    for (const gate of doors) {
      const elapsed=gate.dropTime-PORTAL_FALL;
      if (elapsed>=0 && elapsed<PORTAL_TREMOR) {
        tremor=Math.max(tremor,1-elapsed/PORTAL_TREMOR);
      }
    }
  }
  camera.x=player.x-canvas.width/TILE/2+Math.round(Math.sin(time*112)*tremor*2)/TILE;
  camera.y=player.y-canvas.height/TILE/2+Math.round(Math.cos(time*93)*tremor*3)/TILE;
  if (state.inSurface) {renderSurface(time);return;}
  const deathCloseup=doorTravel?.death && !doorTravel.arrived;
  if (deathCloseup) {
    const progress=preferences.reducedMotion?1:Math.min(1,doorTravel.elapsed/DEATH_ZOOM_DURATION);
    const eased=progress*progress*(3-2*progress);
    const scale=1+(DEATH_ZOOM-1)*eased;
    const centerX=canvas.width/2,centerY=canvas.height/2;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(centerX,centerY);
    ctx.scale(scale,scale);
    ctx.translate(-centerX,-centerY);
  }
  for (let row=Math.floor(camera.y);row<=Math.ceil(camera.y+canvas.height/TILE);row++) {
    for (let col=Math.floor(camera.x);col<=Math.ceil(camera.x+canvas.width/TILE);col++) {
      const [x,y]=screen(col,row);
      drawGround(col,row,x,y,tile(col,row),animation);
    }
  }
  const [px,py]=screen(player.x,player.y);
  const lamps=state.inVillage?level.lamps.filter(lamp=>villageVisible(...screen(lamp.x,lamp.y),180)):
    arena?level.lamps.filter(lamp=>tile(Math.floor(lamp.x),Math.floor(lamp.y))!==BOSS_WALL):level.lamps;
  const shafts=state.shaft || state.inVillage || arena?[]:stageShafts();
  const shaftPortals=state.shaft && !arena?[shaftExit]:shafts;
  const trial=state.shaft || state.inVillage || arena?null:stageTrial();
  const ready=trial && !trial.bossSummoned && trialIsReady();
  const awaitingLantern=trial && trial.bossDefeated && !trial.lanternLit;
  const missingLantern=trial && inDawnvault() && trial.dawnShattered && !trial.lanternLit;
  const droppedLantern=trial && inDawnvault() && !trial.lanternLit && !trial.dawnLantern?.carried
    && !animation?.body ? trial.dawnLantern : null;
  const campPulse=trial && !awaitingLantern?lanternPulse(campLantern.x,campLantern.y,time):1;
  if (state.inVillage) {
    drawVillage(time);
    drawVillageBuildings(py,false);
  } else if (state.shaft && !arena) drawShaftInterior(level,time);
  else if (trial) {
    drawCampScenery();
    if (!missingLantern) drawLantern(campLantern.x,campLantern.y,true,time,awaitingLantern?"#373044":trial.lanternLit?"#ffd580":"#ffbb65");
    const powered=runeOrder().slice(0,trial.progress);
    runeStones.forEach((stone,index)=>drawRuneStone(stone,ready,powered.includes(index),ready && powered.at(-1)===index));
  }
  if (!arena && dawnExitOpen()) drawDaylightArch(dawnExit);
  for (const shaft of shafts) drawShaftEntrance(shaft,time);
  for (const gate of doors) drawDoorway(gate,time);
  for (const lamp of lamps) drawLantern(lamp.x,lamp.y,false,time);
  if (lanternShatter) {
    const [x,y]=screen(campLantern.x,campLantern.y);
    showDawnFragments(x,y-12,lanternShatter.time/1.05);
  }
  if (droppedLantern) drawLantern(droppedLantern.x,droppedLantern.y,false,time,"#ffd580");
  let dawnBoss=null;
  for (const enemy of enemies) {
    if (enemy.hp<=0) continue;
    if (isDawnBoss(enemy)) {
      dawnBoss=enemy;
      drawDawnBoss(enemy,time);
    } else drawEnemy(enemy,time);
  }
  if (animation?.body) drawBossCrumble(animation);
  if (currentStage()===1 && !state.shaft) for (const animal of wildlife) drawWildlife(animal,time);
  drawDashEchoes();
  if (deathCloseup) drawFallenExplorer(player,px,py);
  else if (doorTravel && !doorTravel.death && !preferences.reducedMotion) drawTravelExplorer(player,time);
  else {
    const recoil=preferences.reducedMotion?0:Math.sin(damageFlash/HURT_DURATION*Math.PI)*7;
    const lighting=knightLighting();
    const add=(point,radius,color,power,offsetY=0)=>{
      const [x,y]=screen(point.x,point.y);
      lighting.add(x-px,y+offsetY-(py-10),radius,color,power);
    };
    if (trial && !awaitingLantern && !missingLantern) {
      add(campLantern,(trial.lanternLit?230:165)*campPulse,"#ffe1a5",.52);
      if (ready) for (const stone of runeStones) add(stone,46,stone.color,.29);
    }
    for (const lamp of lamps) add(lamp,118*lanternPulse(lamp.x,lamp.y,time),"#ffdb9e",.45);
    for (const gate of doors) add(gate,105,gateColors[gate.color].light,.50,-10-portalLift(gate));
    for (const shaft of shaftPortals) {
      const [x,y]=screen(shaft.x,shaft.y);
      lighting.add(x+shaftLampOffset.x-px,y+shaftLampOffset.y-(py-10),95,"#ffd09d",.33);
    }
    if (state.shaft && !arena) {
      if (shaftChestHasReward(level)) add(shaftChest,85,"#ffda97",.33);
    }
    if (state.inVillage) add(villagePond,145,"#abf7f2",.37);
    drawExplorer(player,px+hurtDirection.x*recoil,py+hurtDirection.y*recoil,time,false,lighting);
  }
  if (state.inVillage) drawVillageBuildings(py,true);
  for (const spark of hitEffects) {
    const [x,y]=screen(spark.x,spark.y);
    rect(x,y,3,3,spark.color);
  }
  lightCtx.globalCompositeOperation="source-over";
  lightCtx.clearRect(0,0,shade.width,shade.height);
  const shadowTint=state.inVillage?"22,15,19":state.shaft?"23,16,19":caveShadowTints[currentStage()-1];
  lightCtx.fillStyle="rgba("+shadowTint+","+darkness[preferences.brightness]+")";
  lightCtx.fillRect(0,0,shade.width,shade.height);
  lightCtx.globalCompositeOperation="destination-out";
  addLight(px,py,172+(state.upgrades.moonlens?62:0)+(state.upgrades.moonLantern?42:0),1);
  if (!doorTravel) castHeadlamp(px,py,player,117+(state.upgrades.moonLantern?37:0));
  if (arena) {
    for (const [x,y] of [[player.x,arena.top+.5],[player.x,arena.bottom+.5],
        [arena.left+.5,player.y],[arena.right+.5,player.y]]) {
      const [lx,ly]=screen(x,y);
      if (villageVisible(lx,ly,110)) addLight(lx,ly,110,.8);
    }
  } else if (state.inVillage) {
    for (const point of [...villageResidents,...villageLandmarks,villagePond]) {
      const [x,y]=screen(point.x,point.y-.65);
      if (villageVisible(x,y,146)) addLight(x,y,145,.86);
    }
  } else if (state.shaft) {
    if (shaftChestHasReward(level)) addLight(...screen(shaftChest.x,shaftChest.y),85,.7);
  } else {
    if (!missingLantern) addLight(...screen(campLantern.x,campLantern.y),(trial.lanternLit?315:awaitingLantern?165:224)*campPulse,1);
    if (ready) for (const stone of runeStones) addLight(...screen(stone.x,stone.y),38,.65);
  }
  for (const shaft of shaftPortals) {
    const [x,y]=screen(shaft.x,shaft.y);
    addLight(x+shaftLampOffset.x,y+shaftLampOffset.y,shaft===shaftExit?143:88,.8);
  }
  for (const gate of doors) {
    const [x,y]=screen(gate.x,gate.y);
    addLight(x,y-portalLift(gate),100,1);
  }
  for (const lamp of lamps) addLight(...screen(lamp.x,lamp.y),155*lanternPulse(lamp.x,lamp.y,time),1);
  if (!arena && dawnExitOpen()) addLight(...screen(dawnExit.x,dawnExit.y),130,1);
  if (droppedLantern) addLight(...screen(droppedLantern.x,droppedLantern.y),95,.85);
  if (lanternShatter) addLight(...screen(campLantern.x,campLantern.y),120,Math.max(0,.86-lanternShatter.time));
  ctx.drawImage(shade,0,0);
  ctx.drawImage(caveEdges,0,0);
  if (trial && !awaitingLantern && !missingLantern) drawLanternGlow(...screen(campLantern.x,campLantern.y),124,campPulse);
  if (droppedLantern) drawLanternGlow(...screen(droppedLantern.x,droppedLantern.y),37,1);
  if (ready) for (const stone of runeStones) addGlow(...screen(stone.x,stone.y),25,stone.color+"42");
  for (const lamp of lamps) drawLanternGlow(...screen(lamp.x,lamp.y),83,lanternPulse(lamp.x,lamp.y,time));
  for (const shaft of shaftPortals) {
    const [x,y]=screen(shaft.x,shaft.y);
    const pulse=lanternPulse(shaft.x,shaft.y,time);
    addGlow(x+shaftLampOffset.x,y+shaftLampOffset.y,34*pulse,"#ffdb936b","#d985443b");
  }
  for (const gate of doors) {
    const [x,y]=screen(gate.x,gate.y);
    const colors=gateColors[gate.color];
    addGlow(x,y-10-portalLift(gate),77,colors.light+"53",colors.light+"27");
  }
  drawCaveMotes(time);
  if (!doorTravel && player.fy>=-.55) {
    addGlow(px+player.fx*2,py-17,25,"#ffd89766","#ffae4644");
  }
  drawDashSlash(px,py);
  if (swing && !preferences.reducedMotion && !doorTravel) drawSwing(px,py);
  drawImpacts();
  if (!doorTravel) drawBossAttacks(enemies);
  if (deathCloseup) ctx.restore();

  if (cursor && !doorTravel) {
    const x=cursor.x/TILE+camera.x, y=cursor.y/TILE+camera.y;
    const [left,top]=screen(Math.floor(x),Math.floor(y));
    const close=Math.hypot(x-player.x,y-player.y)<2.3;
    const kind=tile(Math.floor(x),Math.floor(y));
    const blocked=selected===1 && (kind===BASALT || kind===BOSS_WALL);
    ctx.strokeStyle=close?(blocked?"#b19bcc":"#f2c68a"):"#a89b8755";
    ctx.lineWidth=1;
    ctx.strokeRect(Math.round(left)+.5,Math.round(top)+.5,TILE-1,TILE-1);
  }
  if (!doorTravel) {
    if (!arena && dawnExitOpen() && Math.hypot(player.x-dawnExit.x,player.y-dawnExit.y)<4) {
      drawPrompt(...screen(dawnExit.x,dawnExit.y),"E · Step into daylight","#483426ee","#fff0bc");
    }
    if (ready) {
      const stone=runeStones.find(rune=>Math.hypot(player.x-rune.x,player.y-rune.y)<2);
      if (stone) drawPrompt(...screen(stone.x,stone.y),"E · "+stone.name+" rune","#292135ee",stone.color);
    }
    if (canOfferShards()) {
      drawPrompt(...screen(campLantern.x,campLantern.y),"E · Place the Echo Shards","#292135ee","#efd9ff");
    } else if (awaitingLantern && !droppedLantern && campDistance()<4) {
      drawPrompt(...screen(campLantern.x,campLantern.y),"E · Light the camp lantern","#382519ee","#ffe1ae");
    }
    if (droppedLantern && Math.hypot(player.x-droppedLantern.x,player.y-droppedLantern.y)<4) {
      drawPrompt(...screen(droppedLantern.x,droppedLantern.y),"E · Recover the Dawn Lantern","#382519ee","#ffe1ae");
    }
    for (const gate of doors) {
      if (!portalHasLanded(gate) || Math.hypot(player.x-gate.x,player.y-gate.y)>=5) continue;
      const colors=gateColors[gate.color];
      drawPrompt(...screen(gate.x,gate.y-.45),"E · "+(gate.label || (gate.back?"Back to":"Enter")+" Stage "+gate.destination),
        colors.shade+"ee",colors.ink);
    }
    if (state.inVillage) {
      const resident=villageResidents.find(person=>Math.hypot(player.x-person.x,player.y-person.y)<2.2);
      if (resident) drawPrompt(...screen(resident.x,resident.y),"E · "+resident.name+" · "+resident.role,"#30232bee","#ffe1ad");
      const landmark=villageLandmarks.find(site=>Math.hypot(player.x-site.x,player.y-site.y)<2.2);
      if (landmark) {
        const label=landmark.kind==="basket" && state.village.harvested?"Empty garden basket":"E · "+landmark.label;
        drawPrompt(...screen(landmark.x,landmark.y),label,"#30232bee",landmark.color);
      }
    }
    const nearby=shafts.find(shaft=>Math.hypot(player.x-shaft.x,player.y-shaft.y)<4);
    if (nearby) drawPrompt(...screen(nearby.x,nearby.y),"E · Enter abandoned mineshaft","#382519ee","#ffe1ae");
    if (state.shaft && !arena && Math.hypot(player.x-shaftExit.x,player.y-shaftExit.y)<4) {
      drawPrompt(...screen(shaftExit.x,shaftExit.y),"E · Climb out","#382519ee","#ffe1ae");
    }
    if (state.shaft && !arena && Math.hypot(player.x-shaftChest.x,player.y-shaftChest.y)<4) {
      const label=!shaftChestHasReward(level)?"Empty chest":level.enemies.some(foe=>foe.hp>0)?"Boss guards the chest":"E · Open chest";
      drawPrompt(...screen(shaftChest.x,shaftChest.y),label,"#382519ee","#ffe1ae");
    }
  }
  if (!doorTravel?.death) drawMinimap(doors,shafts,ready);
  drawDawnHealth(dawnBoss);
  if (doorTravel) drawDoorTravel();
}

const MAP_SPAN=37;
const MAP_TILE=3;
const mapImage=document.createElement("canvas");
mapImage.width=mapImage.height=MAP_SPAN;
const mapPixels=mapImage.getContext("2d");
const mapColors=["#aa8c69","#463c4b","#849654","#d78e60","#5f647d","#baaaa3","#c3e9ed","#dcb2ff"];
let mapLevel=null,mapLeft=0,mapTop=0;

let surveyedLevel=null,surveyedCol=-1,surveyedRow=-1;

function mapExplored(level,col,row) {
  if (col<1 || row<1 || col>=SIZE-1 || row>=SIZE-1) return false;
  return Boolean(level.explored?.[row]?.[col>>5] & (1<<(col&31)));
}

function revealMinimap(force=false) {
  const level=activeLevel(),{player}=state;
  const col=Math.floor(player.x),row=Math.floor(player.y);
  if (!force && surveyedLevel===level && surveyedCol===col && surveyedRow===row) return;
  surveyedLevel=level;
  surveyedCol=col;
  surveyedRow=row;
  const radius=5+(state.upgrades.moonlens?2:0)+(state.upgrades.moonLantern?1:0);
  const explored=level.explored ||= {};
  for (let y=Math.max(1,row-radius);y<=Math.min(SIZE-2,row+radius);y++) {
    for (let x=Math.max(1,col-radius);x<=Math.min(SIZE-2,col+radius);x++) {
      if (Math.hypot(x-col,y-row)>radius || mapExplored(level,x,y) ||
        !sight(player.x,player.y,x+.5,y+.5,true)) continue;
      const chunks=explored[y] ||= [];
      chunks[x>>5]=(chunks[x>>5] || 0) | (1<<(x&31));
      mapLevel=null;
    }
  }
}

function updateMinimap(level,left,top) {
  if (mapLevel===level && mapLeft===left && mapTop===top) return;
  mapLevel=level;
  mapLeft=left;
  mapTop=top;
  for (let row=0;row<MAP_SPAN;row++) {
    for (let col=0;col<MAP_SPAN;col++) {
      const x=left+col,y=top+row;
      const kind=tile(x,y);
      mapPixels.fillStyle=mapExplored(level,x,y)?(state.inSurface?(meadowPond(x,y)?"#7bc6cc":kind===BASALT?"#61924e":"#a7ca6a"):kind===BOSS_WALL?"#b781d7":mapColors[kind]):"#000000";
      mapPixels.fillRect(col,row,1,1);
    }
  }
}

function drawMinimap(doors,shafts,runesReady) {
  const level=activeLevel(), {player}=state;
  const left=Math.floor(player.x)-Math.floor(MAP_SPAN/2);
  const top=Math.floor(player.y)-Math.floor(MAP_SPAN/2);
  updateMinimap(level,left,top);
  const size=MAP_SPAN*MAP_TILE,radius=size/2;
  const x=canvas.width-size-17,y=31;
  ctx.save();
  rect(x-4,y-16,size+8,14,"#211a20");
  ctx.font="8px system-ui";
  ctx.textAlign="left";
  ctx.fillStyle="#e1c5a9";
  ctx.fillText(state.inSurface?surfaceName:state.inVillage?villageName:state.shaft?"Mineshaft":"Stage "+currentStage(),x,y-5);
  ctx.textAlign="right";
  ctx.fillText("↑ N",x+size,y-5);
  ctx.imageSmoothingEnabled=false;
  ctx.beginPath();
  ctx.arc(x+radius,y+radius,radius,0,Math.PI*2);
  ctx.save();
  ctx.clip();
  ctx.drawImage(mapImage,x,y,size,size);
  ctx.restore();
  ctx.strokeStyle="#876b59";
  ctx.lineWidth=1;
  ctx.stroke();

  function position(point,clamp=false) {
    const dx=(point.x-left)*MAP_TILE-size/2;
    const dy=(point.y-top)*MAP_TILE-size/2;
    const ratio=Math.hypot(dx,dy)/(radius-5);
    if (!clamp && ratio>1) return null;
    const fit=Math.max(1,ratio);
    return {x:x+size/2+dx/fit,y:y+size/2+dy/fit,edge:ratio>1};
  }

  function mark(point,color,kind,clamp=false) {
    if (!mapExplored(level,Math.floor(point.x),Math.floor(point.y))) return;
    const place=position(point,clamp);
    if (!place) return;
    const {x:mx,y:my,edge}=place;
    if (edge) {
      rect(mx-2,my-2,5,5,"#201a22");
      rect(mx-1,my-1,3,3,color);
    } else if (kind==="gate") {
      rect(mx-3,my-4,7,9,"#19151e");
      rect(mx-2,my-3,5,7,color);
      rect(mx-1,my-1,3,5,"#2d2533");
    } else if (kind==="shaft") {
      rect(mx-4,my-3,9,7,"#211821");
      rect(mx-3,my-2,7,2,color);
      rect(mx-3,my-1,2,4,color);
      rect(mx+2,my-1,2,4,color);
    } else if (kind==="boss") {
      rect(mx-3,my-3,7,7,"#261925");
      rect(mx-2,my-2,5,5,color);
      rect(mx-1,my-1,3,3,"#f9c5b2");
    } else {
      rect(mx-2,my-2,5,5,"#201a22");
      rect(mx-1,my-1,3,3,color);
    }
  }

  const foes=level.enemies.filter(enemy=>enemy.hp>0);
  const nearest=foes.reduce((best,foe)=>
    !best || Math.hypot(foe.x-player.x,foe.y-player.y)<Math.hypot(best.x-player.x,best.y-player.y)?foe:best,null);
  for (const foe of foes) {
    const keyTarget=foe.guardian || foe.trialBoss || enemyType(foe).boss;
    mark(foe,keyTarget?"#f294b2":"#ef8579",keyTarget?"boss":"dot",keyTarget || (currentStage()>1 && foe===nearest));
  }
  for (const lamp of level.lamps) mark(lamp,"#f6bd74","dot");
  if (state.inSurface) {
    mark(meadowCave,"#ffe3a1","gate",true);
  } else if (state.inVillage) {
    mark(villageExit,gateColors[villageExit.color].light,"gate",true);
    for (const resident of villageResidents) mark(resident,resident.color,"dot",true);
    for (const site of villageLandmarks) mark(site,"#8ed7d5","dot",true);
  } else if (state.shaft) {
    mark(shaftExit,"#ffce89","shaft",true);
    if (shaftChestHasReward(level)) mark(shaftChest,"#f7d985","dot",true);
  } else {
    mark(campLantern,"#ffe3a1","boss",true);
    if (dawnExitOpen()) mark(dawnExit,"#fff0bc","gate",true);
    for (const shaft of shafts) mark(shaft,shaftChestHasReward(state.shafts[shaft.id])?"#eec68a":"#997a64","shaft",true);
    for (const door of doors) mark(door,gateColors[door.color].light,"gate",true);
    if (runesReady) for (const rune of runeStones) mark(rune,rune.color,"dot");
  }

  const here=position(player);
  if (mapExplored(level,Math.floor(player.x),Math.floor(player.y))) {
    ctx.translate(here.x,here.y);
    ctx.rotate(Math.atan2(player.fy,player.fx)+Math.PI/2);
    ctx.fillStyle="#fff3ce";
    ctx.strokeStyle="#26202b";
    ctx.beginPath();
    ctx.moveTo(0,-5);
    ctx.lineTo(4,4);
    ctx.lineTo(0,2);
    ctx.lineTo(-4,4);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign="left";
  ctx.font="8px system-ui";
  rect(x-4,y+size+4,size+8,14,"#211a20");
  const legend=state.inVillage?[["#f1a678","Exit"],["#729c8b","Villager"],["#8ed7d5","Site"]]:
    state.shaft?[["#ffce89","Exit"],["#f7d985","Chest"],["#ef8579","Enemy"]]:
    [["#ffe3a1","Camp"],["#eec68a","Shaft"],["#79d5e7","Portal"],["#ef8579","Enemy"]];
  let labelX=x;
  for (const [color,label] of legend) {
    rect(labelX,y+size+8,4,4,color);
    ctx.fillStyle="#dfccb5";
    ctx.fillText(label,labelX+6,y+size+13);
    labelX+=ctx.measureText(label).width+9;
  }
  ctx.restore();
}

function canvasPoint(event) {
  const box=canvas.getBoundingClientRect();
  return {x:(event.clientX-box.left)*canvas.width/box.width,y:(event.clientY-box.top)*canvas.height/box.height};
}

function showPointer(event) {
  canvas.style.cursor="";
  cursor=canvasPoint(event);
}

canvas.addEventListener("pointermove",showPointer);
canvas.addEventListener("pointerleave",()=>{cursor=null;});
canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0) return;
  canvas.focus();
  showPointer(event);
  act(cursor.x/TILE+camera.x,cursor.y/TILE+camera.y);
});
const movement = ["arrowup","arrowleft","arrowdown","arrowright"," "];
const instructionsDialog=byId("instructions");
function toggleInstructions() {
  if (!instructionsDialog) return;
  if (instructionsDialog.open) {
    instructionsDialog.close();
    if (!home.open) canvas.focus({preventScroll:true});
  } else {
    keys.clear();
    closeRecipe();
    instructionsDialog.showModal();
  }
}
byId("open-instructions").onclick=toggleInstructions;
byId("home-instructions").onclick=toggleInstructions;
byId("close-instructions").onclick=toggleInstructions;
instructionsDialog.addEventListener("close",()=>{if (!home.open) canvas.focus({preventScroll:true});});

window.addEventListener("keydown",event=>{
  const key=event.key.toLowerCase();
  const inText=event.target && (event.target.tagName==="INPUT" || event.target.tagName==="TEXTAREA" || event.target.tagName==="SELECT");
  if (key==="i" && !event.ctrlKey && !event.altKey && !event.metaKey && !inText && !byId("confirm").open && !stageStory.active()) {
    event.preventDefault();
    if (!event.repeat) toggleInstructions();
    return;
  }
  if (instructionsDialog?.open) return;
  if (home.open || byId("confirm").open || villageDialog.open || stageStory.active() || event.target?.tagName==="SELECT" ||
    (event.target instanceof HTMLButtonElement && key===" ")) return;
  if (key==="p" && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    if (!event.repeat) toggleGamePause();
    return;
  }
  if (doorTravel || gamePaused) {
    if (movement.includes(key)) event.preventDefault();
    return;
  }
  const numberSlot=/^[1-9]$/.test(key) ? Number(key) :
    /^Numpad[1-9]$/.test(event.code) ? Number(event.code.slice(-1)) : 0;
  if (numberSlot && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    if (!event.repeat) activateSlot(numberSlot);
    return;
  }
  if (movement.includes(key)) {
    event.preventDefault();
    canvas.style.cursor="none";
    cursor=null;
    keys.add(key);
  }
  if (event.repeat) return;
  if (key==="f" && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    toggleFullscreen();
  }
  if (key==="e") interact();
  if (!event.ctrlKey && !event.altKey && !event.metaKey) {
    if (key==="h") activateSlot(4);
    if (key==="g") activateSlot(10);
    if (key==="r") openRecipes();
  }
  if (key==="shift" && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    startDash();
  }
});
window.addEventListener("keyup",event=>keys.delete(event.key.toLowerCase()));
window.addEventListener("blur",()=>{keys.clear();if (!home.open) saveGame();});
window.addEventListener("pagehide",()=>{
  if (doorTravel?.death && !doorTravel.arrived) advanceDoorTravel(DEATH_TIMING.duration);
  else if (!home.open) saveGame();
});
const hotbar = document.querySelector(".hotbar");
new ResizeObserver(()=>{
  document.body.style.setProperty("--hotbar-height",hotbar.offsetHeight+"px");
}).observe(hotbar);
for (const [index,button] of hotbarSlots.entries()) {
  button.onclick=()=>{activateSlot(index+1);canvas.focus();};
}
const recipePicker=byId("recipe-select");
for (const [index,recipe] of recipes.entries()) {
  const option=document.createElement("option");
  option.value=index;
  option.textContent=recipe.name;
  recipePicker.append(option);
}
recipePicker.onchange=openRecipes;
byId("open-recipes").onclick=openRecipes;
byId("craft-recipe").onclick=craftActiveRecipe;
byId("close-recipe").onclick=()=>{closeRecipe();canvas.focus();};
villageDialog.addEventListener("close",()=>canvas.focus({preventScroll:true}));
const pauseButton=byId("pause-game");
function setGamePaused(paused) {
  gamePaused=paused;
  caveAudio.setMusicPaused(paused);
  keys.clear();
  pauseButton.textContent=paused?"Resume game":"Pause";
  byId("pause-banner").hidden=!paused;
}

function toggleGamePause() {
  if (home.open || byId("confirm").open) return;
  setGamePaused(!gamePaused);
  if (gamePaused) closeRecipe();
  else canvas.focus({preventScroll:true});
}

pauseButton.onclick=toggleGamePause;
const fullscreenButton = byId("fullscreen");
document.addEventListener("fullscreenchange",() => {
  fullscreenButton.querySelector("span").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
});
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    canvas.focus({preventScroll:true});
  } catch {
    note("Full screen is unavailable in this browser window.");
  }
}
fullscreenButton.addEventListener("click",toggleFullscreen);
byId("save").onclick=()=>{if (!doorTravel) {saveGame(true);canvas.focus();}};
byId("reset").onclick=()=>{if (!doorTravel) {keys.clear();byId("confirm").showModal();}};
const home=byId("home");

function updateHomeProgress() {
  const total=stageKeys.length;
  const cleared=stageKeys.filter((_,index)=>state.trials[index+1].lanternLit).length;
  byId("stages-cleared").textContent=cleared+" of "+total+" stages cleared";
  byId("stages-remaining").textContent=(total-cleared)+" to go";
  const rows=stageKeys.map((_,index)=>{
    const stage=index+1;
    const stageName=stage===1?"A Vacant Lantern":stageNames[stage];
    const row=document.createElement("li");
    const done=state.trials[stage].lanternLit;
    row.dataset.cleared=String(done);
    row.setAttribute("aria-label","Stage "+stage+", "+stageName+(done?", cleared":", remaining"));
    const number=document.createElement("span");
    number.className="stage-number";
    number.textContent=stage;
    const name=document.createElement("span");
    name.className="stage-name";
    name.textContent=stageName;
    row.append(number,name);
    return row;
  });
  const list=byId("stage-progress-list");
  list.style.setProperty("--stage-count",total);
  list.replaceChildren(...rows);
}

function showHomeView(view) {
  if (view==="progress") updateHomeProgress();
  for (const name of ["customize","settings","progress"]) {
    const active=view===name;
    byId(name).hidden=!active;
    byId("show-"+name).setAttribute("aria-expanded",String(active));
  }
}

function openHome() {
  keys.clear();
  const canResume=Boolean(loadGame());
  byId("resume").disabled=!canResume;
  byId("home-status").textContent=canResume?"Resume your saved expedition.":"Play to start your first expedition.";
  showHomeView("customize");
  home.showModal();
}

function chapterTitle(stage) {
  return stage===1?"A Vacant Lantern":stageNames[stage];
}

function playStageStory(stage,onFinish) {
  if (stageStory.active()) return;
  keys.clear();
  closeRecipe();
  caveAudio.setMusicPaused(true);
  const walk=[0,Math.PI/2,0,-Math.PI/2].map(phase=>steppingSprite(explorerSprite,{walking:true,phase}).image);
  const poses={walk,back:explorerBack.image};
  stageStory.start(stage,chapterTitle(stage),poses,preferences.effectsVolume/100,preferences.reducedMotion,()=>{
    caveAudio.setMusicPaused(gamePaused);
    onFinish();
  });
}

function startStageStory() {
  const stage=currentStage();
  if (state.shaft || state.inVillage || state.inSurface || activeLevel().bossArena || state.storySeen?.[stage]===stageStory.revision) return;
  playStageStory(stage,()=>{
    (state.storySeen ||= {})[stage]=stageStory.revision;
    saveGame();
    canvas.focus({preventScroll:true});
  });
}

function enterGame(world) {
  doorTravel=dash=null;
  lanternShatter=null;
  arenaAnimation=null;
  dashCooldown=0;
  byId("upgrade-notification").hidden=true;
  closeRecipe();
  setGamePaused(false);
  state=world;
  expandWorld(state);
  const level=activeLevel();
  const padding=inDawnvault()?DAWN_ARENA_PADDING:ARENA_PADDING;
  if (level.bossArena && (level.bossArena.padding ?? 3)<padding) {
    const extra=padding-(level.bossArena.padding ?? 3);
    level.bossArena=widenBossArena(level.bossArena,extra,padding);
    clearBossArenaTerrain(level);
    mapLevel=null;
  }
  if (state.inVillage && !fits(state.player.x,state.player.y)) {
    const {x,y}=state.player;
    const open=[{x,y:y+1},{x,y:y-1},{x:x+1,y},{x:x-1,y}].find(point=>fits(point.x,point.y));
    Object.assign(state.player,open || {x:villageExit.x,y:villageExit.y-2});
  }
  prepareOres(state);
  wildlife=spawnWildlife();
  hitEffects.length=impacts.length=dashEchoes.length=0;
  swing=null;
  itemUse=null;
  enemySwings=new WeakMap();
  bossAttacks=new WeakMap();
  enemyGaits=new WeakMap();
  cooldown=damageFlash=invulnerability=saveClock=0;
  keys.clear();
  if (home.open) home.close();
  changeTool(1);
  note(activeLevel().bossArena?"The arena is sealed. Defeat the boss to leave.":
    state.inVillage?"You resumed in Underkeep.":state.shaft?"You resumed inside an abandoned mineshaft.":
    "The portals near camp are open. Press E at a portal to travel.");
  saveGame();
  canvas.focus();
  if (!shatterDawnLantern()) startStageStory();
}

function changePreference(key,value) {
  preferences[key]=value;
  if (Object.hasOwn(appearanceControls,key)) updateExplorerSprites();
  if (key==="musicTheme") caveAudio.setTheme(value);
  try {
    localStorage.setItem(PREFERENCES_KEY,JSON.stringify({...preferences,creativeMode:false}));
    byId("home-status").textContent=key==="creativeMode"
      ? (value?"Creative Mode enabled for this session.":"Creative Mode turned off.")
      : "Preferences saved.";
  } catch {
    byId("home-status").textContent="Preferences applied for this session.";
  }
}

for (const key of [...Object.keys(appearanceControls),"brightness"]) {
  const control=byId(key);
  control.value=preferences[key];
  control.onchange=()=>changePreference(key,control.value);
}
byId("preview-direction").onclick=()=>{
  previewBack=!previewBack;
  drawCharacterPreview();
};
const musicThemeControl=byId("music-theme");
musicThemeControl.value=preferences.musicTheme;
musicThemeControl.onchange=()=>changePreference("musicTheme",musicThemeControl.value);
caveAudio.setTheme(preferences.musicTheme);

function applyAudioVolumes() {
  caveAudio.setVolumes(preferences.musicVolume,preferences.effectsVolume);
}

for (const [key,id] of [["musicVolume","music-volume"],["effectsVolume","effects-volume"]]) {
  const control=byId(id);
  const label=byId(id+"-value");
  control.value=preferences[key];
  label.value=control.value+"%";
  control.oninput=()=>{
    preferences[key]=Number(control.value);
    label.value=control.value+"%";
    applyAudioVolumes();
  };
  control.onchange=()=>{
    control.oninput();
    changePreference(key,preferences[key]);
    if (key==="effectsVolume") caveAudio.effect("loot");
  };
}
applyAudioVolumes();
document.addEventListener("pointerdown",caveAudio.start,{capture:true});
document.addEventListener("keydown",caveAudio.start,{capture:true});
const motionControl=byId("reduced-motion");
motionControl.checked=preferences.reducedMotion;
home.dataset.reducedMotion=String(preferences.reducedMotion);
motionControl.onchange=()=>{
  changePreference("reducedMotion",motionControl.checked);
  home.dataset.reducedMotion=String(motionControl.checked);
};
const frameRateControl=byId("frame-rate");
const frameRateValue=byId("frame-rate-value");
frameRateControl.value=preferences.frameRate;
frameRateValue.value=preferences.frameRate+" FPS";
frameRateControl.oninput=()=>{
  preferences.frameRate=Number(frameRateControl.value);
  frameRateValue.value=preferences.frameRate+" FPS";
};
frameRateControl.onchange=()=>{
  frameRateControl.oninput();
  changePreference("frameRate",preferences.frameRate);
};
byId("show-customize").onclick=()=>showHomeView("customize");
byId("show-settings").onclick=()=>showHomeView("settings");
byId("show-progress").onclick=()=>showHomeView("progress");
const settingsTabs=["general","cutscenes","creative"].map(section=>byId("settings-"+section+"-tab"));
function selectSettingsTab(selectedTab) {
  for (const tab of settingsTabs) {
    const active=tab===selectedTab;
    tab.setAttribute("aria-selected",String(active));
    tab.tabIndex=active?0:-1;
    byId(tab.getAttribute("aria-controls")).hidden=!active;
  }
}
for (const [index,tab] of settingsTabs.entries()) {
  tab.onclick=()=>selectSettingsTab(tab);
  tab.onkeydown=event=>{
    const {key}=event;
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(key)) return;
    event.preventDefault();
    const target=key==="Home"?settingsTabs[0]:key==="End"?settingsTabs.at(-1):settingsTabs[(index+(key==="ArrowRight"?1:-1)+settingsTabs.length)%settingsTabs.length];
    selectSettingsTab(target);
    target.focus();
  };
}
const creativeToggle=byId("creative-enabled");
const creativeActions=byId("creative-actions");
const creativeRecipe=byId("creative-recipe");
const creativeStage=byId("creative-stage");
creativeToggle.checked=preferences.creativeMode;
creativeActions.disabled=!creativeToggle.checked;
creativeToggle.onchange=()=>{
  changePreference("creativeMode",creativeToggle.checked);
  creativeActions.disabled=!creativeToggle.checked;
};
for (const [index,recipe] of recipes.entries()) {
  creativeRecipe.add(new Option(recipe.name,index));
}
for (const [index] of stageKeys.entries()) {
  const stage=index+1;
  creativeStage.add(new Option(stage+" · "+chapterTitle(stage),stage));
}

byId("creative-craft").onclick=()=>{
  if (!preferences.creativeMode) return;
  const recipe=recipes[Number(creativeRecipe.value)];
  if (recipe.unlock && state.upgrades[recipe.unlock]) {
    byId("home-status").textContent=recipe.name+" already crafted.";
    return;
  }
  craftRecipe(recipe);
  const saved=saveGame();
  if (saved) byId("resume").disabled=false;
  byId("home-status").textContent="Crafted "+recipe.name+". "+(saved?"Expedition saved.":"Save failed.");
};

byId("creative-travel").onclick=()=>{
  if (!preferences.creativeMode) return;
  const stage=Number(creativeStage.value);
  const key=stageKeys[stage-1];
  if (key) state[key] ||= stageBuilders[stage-1](state.seed);
  state.stage=stage;
  state.shaft=null;
  state.inVillage=false;
  state.inSurface=false;
  const arena=activeLevel().bossArena;
  const arrival=arena
    ? {x:Math.floor((arena.left+arena.right)/2)+.5,y:Math.floor((arena.top+arena.bottom)/2)+.5}
    : {x:47.5,y:49.5};
  Object.assign(state.player,arrival,{fx:0,fy:-1});
  enterGame(state);
};

const cutsceneList=byId("cutscene-list");
for (let index=0;index<stageKeys.length;index++) {
  const stage=index+1;
  const item=document.createElement("li");
  const button=document.createElement("button");
  const thumbnail=document.createElement("span");
  const text=document.createElement("span");
  const number=document.createElement("small");
  const title=document.createElement("strong");
  button.type="button";
  thumbnail.className="cutscene-thumb";
  thumbnail.style.backgroundPosition=(index%2*100)+"% "+(Math.floor(index/2)*25)+"%";
  number.textContent="Stage "+stage;
  title.textContent=chapterTitle(stage);
  text.append(number,title);
  button.append(thumbnail,text);
  button.onclick=()=>playStageStory(stage,()=>button.focus({preventScroll:true}));
  item.append(button);
  cutsceneList.append(item);
}
home.addEventListener("cancel",event=>event.preventDefault());
byId("open-home").onclick=()=>{
  if (doorTravel) return;
  if (saveGame()) openHome();
  else note("Save failed. Your expedition is still open.");
};
byId("play").onclick=()=>{
  if (loadGame()) {
    byId("confirm").returnValue="";
    byId("confirm").showModal();
  } else enterGame(newGame());
};
byId("resume").onclick=()=>{
  const world=loadGame();
  if (world) enterGame(world);
  else {
    byId("resume").disabled=true;
    byId("home-status").textContent="No saved expedition is available.";
  }
};
byId("confirm").addEventListener("close",()=>{
  if (byId("confirm").returnValue==="reset") enterGame(newGame());
  byId("confirm").returnValue="";
});
for (const [index,key] of ["salve","stone","fiber","copper","gel","shard","gemSalve"].entries()) {
  drawItemIcon(byId("item-icon-"+(index+4)),key);
}
for (const key of materialKeys) drawItemIcon(byId("material-icon-"+key),key);
updateExplorerSprites();
openHome();
let frameInterval=1000/preferences.frameRate;
let previous=performance.now(), frameDeadline=previous+frameInterval, panelClock=0, sceneTime=0;
function frame(now) {
  requestAnimationFrame(frame);
  const interval=1000/preferences.frameRate;
  if (interval!==frameInterval) {
    frameInterval=interval;
    frameDeadline=now;
  }
  const lateness=now-frameDeadline+.1;
  if (lateness<0) return;
  // Keep the cap on its own clock so it works on high-refresh displays.
  const intervals=Math.floor(lateness/frameInterval)+1;
  frameDeadline+=intervals*frameInterval;
  const elapsed=Math.min((now-previous)/1000,.1);
  previous=now;
  if (stageStory.active()) {
    stageStory.update(elapsed);
    return;
  }
  if (home.open || gamePaused) return;
  if (!byId("confirm").open && !villageDialog.open && !instructionsDialog.open) {
    const steps=Math.ceil(elapsed/.025);
    for (let step=0;step<steps;step++) {
      const dt=elapsed/steps;
      sceneTime+=dt;
      if (doorTravel) {
        dashCooldown=Math.max(0,dashCooldown-dt);
        advanceDoorTravel(dt);
      } else update(dt);
      if (stageStory.active()) return;
    }
  }
  render(sceneTime);
  panelClock+=elapsed;
  if (panelClock>.25) {updatePanel();panelClock=0;}
}
updatePanel();
requestAnimationFrame(frame);
