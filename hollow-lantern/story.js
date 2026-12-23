"use strict";

const stageStory=(()=>{
  const chapters=[
    ["I was the last lantern keeper. When the light went out, I left three echoes in the stone.", "Find the Echo Wardens and bring their shards to camp. If the flame remembers me, it will open a door.", 6.01, 12.31, "#e8b58f"],
    ["The Ember Vault once fed every lantern below. Now its fire answers to a crown of cinders.", "Set the runes in order and face the Cinder King. We need that flame to go deeper.", 6.31, 11.57, "#ffd48a"],
    ["These crystals remember every word spoken in their light. Listen closely. The last voice you hear may be mine.", "The Prism Regent keeps the way sealed. Break its hold, and the lantern will show us what the crystals remember.", 7.08, 14.30, "#a4ecd2"],
    ["The records say we sealed the first light on purpose. Then the water rose and swallowed the reason.", "The Drowned Curator still guards the archive. There is a name in its ledgers that leads to Starfall Keep.", 5.94, 12.58, "#ace0d6"],
    ["The Astral Sovereign shut the gates when the lower lanterns died. Underkeep has been waiting for a way home.", "Bring down the Sovereign. Look south of camp for the village portal. You do not have to finish this journey alone.", 6.96, 13.61, "#eed0df"],
    ["The roots drank from the first light. When it failed, they coiled around the lantern roads.", "Untangle the camp runes and face the Moonroot Ancient. Beyond its roots, something is still burning beneath the ice.", 6.05, 13.46, "#c7e396"],
    ["The light you see under the ice is a warning. The keepers trapped a spark here before the frost took them.", "Frostmantle guards the frozen halls. Free the path, and carry that spark to the furnaces below.", 6.02, 12.50, "#cdeeff"],
    ["The Brassworks built the cages that held our flames. These engines have been turning without a keeper for years.", "Stop the Forgekeeper. The road beyond leads to the ones who wrote down how to light the Dawnvault.", 6.85, 13.15, "#ffd08d"],
    ["Here is the last page. We buried the first light because one keeper tried to hold it for himself.", "Face the Ink Sage and read the rest. The Dawnvault opens for a flame carried through every dark place.", 6.38, 13.15, "#d9abf3"],
    ["There it is. The first lantern. All this way, you have been carrying the light it lost.", "Set the last runes. Face the Dawn Warden. Then light the lantern, so the caves have a dawn again.", 5.87, 12.29, "#fff1b5"],
  ];
  const dialog=document.getElementById("stage-story");
  const illustration=document.getElementById("story-picture");
  const caption=document.getElementById("story-caption");
  const chapterNumber=document.getElementById("story-stage");
  const chapterTitle=document.getElementById("story-title");
  const skip=document.getElementById("story-skip");
  const voice=document.getElementById("story-voice");
  const brush=illustration.getContext("2d");
  const backgrounds=new Image();
  backgrounds.src="story/cinematic-wide.png";
  const closeups=new Image();
  closeups.src="story/cinematic-closeups.png";
  const ledgeHeights=[
    [.866,.89],[.865,.893],[.854,.904],[.893,.904],[.847,.902],
    [.826,.893],[.852,.877],[.884,.861],[.853,.906],[.886,.854]
  ];
  // Positions of the light-emitting landmarks within each illustration.
  const wideLights=[
    [.76,.52],[.74,.66],[.77,.60],[.60,.62],[.79,.48],
    [.80,.72],[.77,.55],[.58,.70],[.74,.61],[.70,.42]
  ];
  const detailLights=[
    [.72,.32],[.92,.38],[.48,.49],[.74,.33],[.59,.35],
    [.53,.37],[.54,.43],[.73,.38],[.78,.58],[.49,.45]
  ];
  const revision=3;
  let current=null;

  function lightActor(source,theme,foreground=false) {
    const layer=()=>{
      const canvas=document.createElement("canvas");
      canvas.width=source.width;
      canvas.height=source.height;
      return canvas;
    };
    const armor=layer(),shadow=layer(),rim=layer();
    const pixels=armor.getContext("2d");
    pixels.filter=foreground?"brightness(.52) saturate(.66)":"brightness(.76) saturate(.76)";
    pixels.drawImage(source,0,0);
    pixels.filter="none";
    pixels.globalCompositeOperation="source-atop";
    const lighting=pixels.createLinearGradient(0,source.height*.8,source.width,source.height*.2);
    lighting.addColorStop(0,"#18162570");
    lighting.addColorStop(.45,"#21172c22");
    lighting.addColorStop(1,theme+(foreground?"8f":"70"));
    pixels.fillStyle=lighting;
    pixels.fillRect(0,0,source.width,source.height);

    const edges=rim.getContext("2d");
    edges.drawImage(source,0,0);
    edges.globalCompositeOperation="destination-out";
    edges.drawImage(source,-1,1);
    edges.globalCompositeOperation="source-in";
    edges.fillStyle=theme+"a1";
    edges.fillRect(0,0,source.width,source.height);
    pixels.globalCompositeOperation="source-over";
    pixels.drawImage(rim,0,0);

    const silhouette=shadow.getContext("2d");
    silhouette.drawImage(source,0,0);
    silhouette.globalCompositeOperation="source-in";
    silhouette.fillStyle="#140d1a";
    silhouette.fillRect(0,0,source.width,source.height);
    return {armor,shadow};
  }

  function paintKnightOnLedge(pose,x,y,groundY,theme,index,zoom) {
    const {armor,shadow}=pose;
    const halfWidth=Math.floor(armor.width/2);
    brush.save();
    brush.translate(x,y);
    brush.transform(1,0,.65,-.23,0,0);
    brush.globalAlpha=.51;
    brush.drawImage(shadow,-halfWidth,-shadow.height);
    brush.restore();

    const reflection=brush.createRadialGradient(x+13,y-16,0,x+13,y-16,27);
    reflection.addColorStop(0,theme+"2a");
    reflection.addColorStop(1,theme+"00");
    brush.fillStyle=reflection;
    brush.fillRect(x-14,y-43,54,54);
    const [sourceX,sourceY]=wideLights[index];
    const {width,height}=illustration;
    const dx=width*((sourceX-.68)*zoom+.68)-x;
    const dy=height*((sourceY-.48)*zoom+.48)-(y-armor.height/2);
    const lighting=knightLighting();
    lighting.add(dx,dy,width*.80,theme,.65);
    brush.drawImage(lighting.paint(armor),x-halfWidth,y-armor.height);

    // Let the actual foreground ledge overlap the bottom edge of the boots.
    brush.save();
    brush.beginPath();
    brush.moveTo(x-12,groundY+1);
    brush.lineTo(x-7,groundY-1);
    brush.lineTo(x-3,groundY);
    brush.lineTo(x+4,groundY-1);
    brush.lineTo(x+11,groundY+1);
    brush.lineTo(x+11,groundY+4);
    brush.lineTo(x-12,groundY+4);
    brush.closePath();
    brush.clip();
    paintBackdrop(backgrounds,index,zoom);
    brush.restore();
  }

  function paintBackdrop(atlas,index,zoom,horizontal=.68) {
    if (!atlas.complete || !atlas.naturalWidth) return;
    const {width,height}=illustration;
    const cellWidth=atlas.naturalWidth/2,cellHeight=atlas.naturalHeight/5;
    const aspect=width/height;
    const cropWidth=Math.min(cellWidth-3,(cellHeight-3)*aspect)/zoom;
    const cropHeight=cropWidth/aspect;
    brush.save();
    brush.filter="saturate(.88) contrast(1.08)";
    brush.drawImage(atlas,index%2*cellWidth+(cellWidth-cropWidth)*horizontal,
      Math.floor(index/2)*cellHeight+(cellHeight-cropHeight)*.48,cropWidth,cropHeight,0,0,width,height);
    brush.restore();
  }

  function paintHaze(scene,detail) {
    if (scene.reducedMotion) return;
    const {width,height}=illustration;
    const {index,elapsed,theme}=scene;
    for (let layer=0;layer<2;layer++) {
      const drift=(elapsed*(layer===0?5:-3)+index*17)%width;
      const x=width*(layer===0?.28:.67)+drift*.35;
      const y=height*(detail?.74:.71)+layer*20;
      brush.save();
      brush.translate(x,y);
      brush.scale(1,.21+layer*.06);
      const fog=brush.createRadialGradient(0,0,0,0,0,width*.43);
      fog.addColorStop(0,theme+(layer===0?"20":"14"));
      fog.addColorStop(.55,theme+"0b");
      fog.addColorStop(1,theme+"00");
      brush.fillStyle=fog;
      brush.fillRect(-width/2,-width/2,width,width);
      brush.restore();
    }
  }

  function paintAtmosphere(scene,detail) {
    if (scene.reducedMotion) return;
    const {width,height}=illustration;
    const {index,theme,elapsed}=scene;
    const sparks=index===1 || index===7;
    const water=index===3;
    const frost=index===6;
    const glyphs=index===4 || index===8 || index===9;
    const count=sparks?40:water?23:32;
    for (let i=0;i<count;i++) {
      const velocity=2+(i%8)*(sparks?3.2:1.1);
      const drift=elapsed*velocity;
      const x=Math.round((i*73+Math.sin(i+elapsed*(frost?1.2:.48))*14+drift*.8)%width);
      const floor=height*.66+i*13%Math.floor(height*.27);
      const y=Math.round(water?floor:
        frost?(i*17+drift)%height:
        (height*3+i*29-drift*(sparks?1.8:.61))%height);
      const lum=.5+.5*Math.sin(elapsed*(1.5+i%3)+i*1.66);
      brush.globalAlpha=(.11+lum*(detail?.49:.34))*(i%4===0?1:.68);
      brush.fillStyle=theme;
      if (water) {
        brush.fillRect(x,y,6+Math.round(lum*18),1+i%2);
      } else if (glyphs && i%6===0) {
        brush.fillRect(x-2,y,5,1);
        brush.fillRect(x,y-2,1,5);
      } else {
        brush.fillRect(x,y,1+i%3,sparks?2+i%5:1+i%2);
        if (sparks && i%5===0) brush.fillRect(x-1,y+4,1,3);
      }
    }
    brush.globalAlpha=1;
  }

  function paint(scene) {
    const {width,height}=illustration;
    const {index,elapsed,reducedMotion,theme,avatar}=scene;
    const arrival=Math.min(1,elapsed/3.4);
    const transition=Math.max(0,Math.min(1,(elapsed-scene.switchAt)/.8));
    const detail=reducedMotion?Number(elapsed>=scene.switchAt):transition*transition*(3-2*transition);
    const zoom=reducedMotion?1:1+.074*arrival;
    const detailZoom=reducedMotion?1:1+.045*Math.max(0,(elapsed-scene.switchAt)/(scene.duration-scene.switchAt));
    brush.fillStyle="#21172c";
    brush.fillRect(0,0,width,height);
    brush.imageSmoothingEnabled=false;
    if (detail<1) {
      paintBackdrop(backgrounds,index,zoom);
      paintHaze(scene,false);
      const walk=reducedMotion?1:arrival*(2-arrival);
      const phase=walk<1?Math.floor(elapsed*9)%4:0;
      const [ledgeStart,ledgeEnd]=ledgeHeights[index];
      const footX=Math.round((width*(.065+walk*.235)-(width-width/zoom)*.68)*zoom);
      const groundY=Math.round((height*(ledgeStart+(ledgeEnd-ledgeStart)*walk)-(height-height/zoom)*.48)*zoom);
      const footY=groundY-(phase%2);
      paintKnightOnLedge(avatar.walk[phase],footX,footY,groundY,theme,index,zoom);
      paintAtmosphere(scene,false);
    }
    if (detail>0) {
      brush.globalAlpha=detail;
      paintBackdrop(closeups,index,detailZoom,.55);
      const shoulder=avatar.back.armor;
      const shoulderX=11,shoulderY=height+21-shoulder.height*2;
      const [sourceX,sourceY]=detailLights[index];
      const dx=width*((sourceX-.55)*detailZoom+.55)-(shoulderX+shoulder.width);
      const dy=height*((sourceY-.48)*detailZoom+.48)-(shoulderY+shoulder.height);
      const lighting=knightLighting();
      lighting.add(dx,dy,width*.9,theme,.52);
      brush.drawImage(lighting.paint(shoulder),shoulderX,shoulderY,shoulder.width*2,shoulder.height*2);
      brush.globalAlpha=1;
      if (detail===1) {
        paintHaze(scene,true);
        const glow=brush.createRadialGradient(width*.56,height*.46,0,width*.56,height*.46,110);
        glow.addColorStop(0,theme+(reducedMotion?"18":(Math.sin(elapsed*2)>0?"20":"16")));
        glow.addColorStop(1,theme+"00");
        brush.fillStyle=glow;
        brush.fillRect(0,0,width,height);
        paintAtmosphere(scene,true);
      }
    }
    if (!reducedMotion && elapsed<.38) {
      brush.globalAlpha=.76*(1-elapsed/.38);
      brush.fillStyle="#100c18";
      brush.fillRect(0,0,width,height);
      brush.globalAlpha=1;
    }
    const line=elapsed>=scene.switchAt?scene.lines[1]:scene.lines[0];
    if (caption.textContent!==line) caption.textContent=line;
  }

  function fallback(scene) {
    if (current!==scene) return;
    scene.playback="silent";
    voice.pause();
  }

  function playVoice(scene) {
    scene.playback="starting";
    scene.wait=0;
    voice.play().then(()=>{
      if (current===scene && scene.playback==="starting") {
        if (document.hidden) voice.pause();
        scene.playback=document.hidden?"hidden":"playing";
        scene.wait=0;
      }
    }).catch(()=>fallback(scene));
  }

  function finish() {
    if (!current) return;
    const {onFinish}=current;
    current=null;
    voice.pause();
    if (dialog.open) dialog.close();
    onFinish();
  }

  function start(stage,title,poses,volume,reducedMotion,onFinish) {
    const index=stage-1;
    const [first,second,switchAt,duration,theme]=chapters[index];
    const avatar={walk:poses.walk.map(source=>lightActor(source,theme)),back:lightActor(poses.back,theme,true)};
    const scene={index,lines:[first,second],switchAt,duration,theme,avatar,volume,reducedMotion,
      elapsed:0,wait:0,playback:"silent",onFinish};
    current=scene;
    chapterNumber.textContent="Stage "+stage;
    chapterTitle.textContent=title;
    dialog.style.setProperty("--story-accent",theme);
    dialog.showModal();
    paint(scene);
    skip.focus();
    if (volume>0) {
      voice.src="story/chapter-"+String(stage).padStart(2,"0")+".mp3?v=8";
      voice.volume=volume;
      playVoice(scene);
    }
  }

  function update(dt) {
    const scene=current;
    if (!scene || document.hidden) return;
    if (scene.playback==="starting") {
      scene.wait+=dt;
      if (scene.wait>1.2) fallback(scene);
    } else if (scene.playback==="playing") {
      if (voice.ended) {finish();return;}
      scene.wait=voice.currentTime>scene.elapsed?0:scene.wait+dt;
      scene.elapsed=Math.max(scene.elapsed,voice.currentTime);
      if (scene.wait>1.2) fallback(scene);
    } else {
      scene.elapsed+=dt;
    }
    if (scene.elapsed>=scene.duration) finish();
    else paint(scene);
  }

  skip.onclick=finish;
  dialog.addEventListener("cancel",event=>{
    event.preventDefault();
    finish();
  });
  voice.addEventListener("error",()=>{
    if (current && ["starting","playing","hidden"].includes(current.playback)) fallback(current);
  });
  document.addEventListener("visibilitychange",()=>{
    if (!current) return;
    if (document.hidden && current.playback==="playing") {
      voice.pause();
      current.playback="hidden";
    } else if (!document.hidden && current.playback==="hidden") playVoice(current);
  });
  return {start,update,revision,active:()=>Boolean(current)};
})();
