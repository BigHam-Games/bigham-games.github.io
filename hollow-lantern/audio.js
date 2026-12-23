"use strict";

const caveAudio=(()=>{
  // A Dorian reel in six-eight, with a low open fifth under each phrase.
  const score=[
    {bass:50,strings:[57,62,65],tune:[74,null,77,79,81,null]},
    {bass:50,strings:[57,62,65],tune:[81,79,77,76,null,74]},
    {bass:48,strings:[55,60,64],tune:[72,76,79,76,74,72]},
    {bass:43,strings:[55,59,62],tune:[71,null,74,79,null,77]},
    {bass:50,strings:[57,62,65],tune:[77,79,81,84,81,79]},
    {bass:45,strings:[57,60,64],tune:[76,77,76,72,null,69]},
    {bass:43,strings:[55,59,62],tune:[71,74,79,83,null,79]},
    {bass:50,strings:[57,62,65],tune:[77,76,74,null,null,69]},
    {bass:53,strings:[57,60,65],tune:[72,77,81,84,81,77]},
    {bass:48,strings:[55,60,64],tune:[79,76,72,74,76,null]},
    {bass:43,strings:[55,59,62],tune:[79,null,83,81,79,77]},
    {bass:50,strings:[57,62,65],tune:[76,74,72,74,null,69]},
    {bass:43,strings:[55,59,62],tune:[71,74,77,79,77,74]},
    {bass:48,strings:[55,60,64],tune:[72,76,79,81,79,76]},
    {bass:45,strings:[57,60,64],tune:[72,69,72,76,74,72]},
    {bass:50,strings:[57,62,65],tune:[74,null,69,74,null,null]}
  ];
  const themes={
    reel:{beat:.33,score,lead:"flute",drum:.9,drone:.048},
    mosswood:{beat:.44,lead:"flute",drum:.24,drone:.031,score:[
      {bass:45,strings:[57,60,64],tune:[69,null,72,76,null,74]},
      {bass:41,strings:[57,60,65],tune:[72,null,69,65,null,69]},
      {bass:48,strings:[55,60,64],tune:[67,72,76,null,79,76]},
      {bass:43,strings:[55,59,62],tune:[74,null,71,74,null,76]},
      {bass:45,strings:[57,60,64],tune:[81,null,79,76,null,72]},
      {bass:38,strings:[57,62,65],tune:[74,77,81,null,77,null]},
      {bass:41,strings:[57,60,65],tune:[84,81,77,null,76,72]},
      {bass:45,strings:[57,60,64],tune:[69,null,72,69,null,null]}
    ]},
    pilgrim:{beat:.27,lead:"reed",drum:1.4,drone:.055,score:[
      {bass:43,strings:[55,59,62],tune:[67,71,74,79,74,71]},
      {bass:48,strings:[55,60,64],tune:[72,76,79,81,79,76]},
      {bass:45,strings:[57,60,64],tune:[76,72,69,72,76,79]},
      {bass:50,strings:[57,62,66],tune:[78,76,74,69,null,74]},
      {bass:43,strings:[55,59,62],tune:[79,83,86,83,79,76]},
      {bass:48,strings:[55,60,64],tune:[84,81,79,76,79,76]},
      {bass:50,strings:[57,62,66],tune:[74,78,81,78,76,74]},
      {bass:43,strings:[55,59,62],tune:[71,74,79,67,null,null]}
    ]},
    moonlit:{beat:.39,lead:"bell",drum:.42,drone:.065,score:[
      {bass:40,strings:[52,55,59],tune:[76,null,79,83,null,79]},
      {bass:36,strings:[55,60,64],tune:[84,null,79,76,72,null]},
      {bass:38,strings:[57,62,65],tune:[74,77,81,null,77,74]},
      {bass:40,strings:[52,55,59],tune:[76,null,71,67,null,71]},
      {bass:45,strings:[57,60,64],tune:[81,null,84,88,null,84]},
      {bass:36,strings:[55,60,64],tune:[79,76,72,null,76,79]},
      {bass:47,strings:[54,59,62],tune:[78,null,74,71,null,74]},
      {bass:40,strings:[52,55,59],tune:[76,null,79,76,null,null]}
    ]}
  };
  let context,music,musicTrack,musicDuck,effects,deathMusic,deathEffects,noiseBuffer,timer;
  const fadingTracks=new Set();
  let theme=themes.reel;
  let nextBeat=0,beat=0;
  let musicPaused=false,beatDelay=.04;
  let musicVolume=.35,effectsVolume=.55;
  let starting=false;

  function frequency(note) {
    return 440*2**((note-69)/12);
  }

  function tone(output,time,pitch,length,volume,shape="sine",endPitch=pitch,attack=.008,sustain=0) {
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.type=shape;
    oscillator.frequency.setValueAtTime(pitch,time);
    if (endPitch!==pitch) oscillator.frequency.exponentialRampToValueAtTime(endPitch,time+length);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.linearRampToValueAtTime(volume,time+attack);
    if (sustain) envelope.gain.exponentialRampToValueAtTime(volume*.62,time+length*sustain);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    oscillator.connect(envelope).connect(output);
    oscillator.start(time);
    oscillator.stop(time+length+.02);
  }

  function noise(time,length,volume,filterPitch,output=effects) {
    const burst=context.createBufferSource();
    const filter=context.createBiquadFilter();
    const envelope=context.createGain();
    burst.buffer=noiseBuffer;
    filter.type="bandpass";
    filter.frequency.value=filterPitch;
    envelope.gain.setValueAtTime(volume,time);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    burst.connect(filter).connect(envelope).connect(output);
    burst.start(time);
    burst.stop(time+length);
  }

  function lute(note,time,volume) {
    const pitch=frequency(note);
    tone(musicTrack,time,pitch,.54,volume,"triangle");
    tone(musicTrack,time,pitch*2,.19,volume*.32);
    tone(musicTrack,time,pitch*3,.10,volume*.13);
  }

  function flute(note,time,length) {
    const pitch=frequency(note);
    tone(musicTrack,time,pitch,length,.086,"sine",pitch*1.003,.041,.73);
    tone(musicTrack,time+.009,pitch*2,length*.8,.019,"sine",pitch*2,.025,.59);
  }

  function playBeat(time,step) {
    const bar=theme.score[Math.floor(step/6)];
    const pulse=step%6;
    if (pulse===0) {
      for (const note of [bar.bass,bar.bass+7]) {
        const pitch=frequency(note);
        tone(musicTrack,time,pitch,theme.beat*5.6,theme.drone,"triangle",pitch,.13,.78);
      }
    }
    if (pulse===0 || pulse===3) {
      tone(musicTrack,time,92,.15,(pulse===0?.067:.038)*theme.drum,"sine",53);
      noise(time,.055,.033*theme.drum,710,musicTrack);
    }
    const pattern=[0,1,2,0,2,1];
    lute(bar.strings[pattern[pulse]],time,pulse===0 || pulse===3?.115:.078);
    if (pulse===2 || pulse===5) lute(bar.strings[0]+12,time+.14,.033);

    const note=bar.tune[pulse];
    if (note!==null) {
      const hold=bar.tune[pulse+1]===null && pulse<5;
      if (theme.lead==="flute") {
        flute(note,time+.035,theme.beat*(hold?1.65:.82));
      } else {
        const pitch=frequency(note);
        const bell=theme.lead==="bell";
        tone(musicTrack,time+.025,pitch,bell?.72:.23,.095,bell?"sine":"triangle");
        tone(musicTrack,time+.028,pitch*(bell?2.011:2),bell?.41:.17,.032);
      }
    }
  }

  function schedule() {
    if (musicPaused || context.state!=="running") return;
    if (nextBeat<context.currentTime) nextBeat=context.currentTime+.04;
    while (nextBeat<context.currentTime+.15) {
      if (musicVolume) playBeat(nextBeat,beat);
      beat=(beat+1)%(theme.score.length*6);
      nextBeat+=theme.beat;
    }
  }

  function switchMusicTrack() {
    const previous=musicTrack;
    const now=context.currentTime;
    musicTrack=context.createGain();
    musicTrack.gain.value=previous?0:1;
    musicTrack.connect(music);
    if (!previous) return;
    previous.gain.setTargetAtTime(0,now,.055);
    musicTrack.gain.setTargetAtTime(1,now,.055);
    fadingTracks.add(previous);
    setTimeout(()=>{
      if (fadingTracks.delete(previous)) previous.disconnect();
    },320);
  }

  function hasTheme(key) {
    return Object.hasOwn(themes,key);
  }

  function setTheme(key) {
    if (!hasTheme(key) || theme===themes[key]) return;
    theme=themes[key];
    beat=0;
    beatDelay=.04;
    if (musicTrack) {
      nextBeat=context.currentTime+.04;
      switchMusicTrack();
    }
  }

  function setMusicPaused(paused) {
    if (paused===musicPaused) return;
    musicPaused=paused;
    if (!context) return;
    deathMusic.gain.setTargetAtTime(paused?0:musicVolume,context.currentTime,.012);
    deathEffects.gain.setTargetAtTime(paused?0:effectsVolume,context.currentTime,.012);
    if (paused) {
      clearInterval(timer);
      timer=undefined;
      const now=context.currentTime;
      const queuedBeat=nextBeat-theme.beat;
      if (queuedBeat>=now) {
        const length=theme.score.length*6;
        beat=(beat+length-1)%length;
        nextBeat=queuedBeat;
      }
      beatDelay=Math.max(.01,nextBeat-now);
      musicTrack?.disconnect();
      musicTrack=null;
      for (const track of fadingTracks) track.disconnect();
      fadingTracks.clear();
    } else {
      nextBeat=context.currentTime+beatDelay;
      switchMusicTrack();
      start();
    }
  }

  async function start() {
    if (starting || document.hidden ||
        (context?.state==="running" && (timer || musicPaused))) return;
    const Audio=window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    starting=true;
    try {
      if (!context) {
        context=new Audio();
        music=context.createGain();
        effects=context.createGain();
        music.gain.value=musicVolume;
        effects.gain.value=effectsVolume;
        musicDuck=context.createGain();
        music.connect(musicDuck).connect(context.destination);
        effects.connect(context.destination);
        const deathCompressor=context.createDynamicsCompressor();
        deathCompressor.threshold.value=-13;
        deathCompressor.knee.value=9;
        deathCompressor.ratio.value=12;
        deathCompressor.attack.value=.003;
        deathCompressor.release.value=.23;
        deathMusic=context.createGain();
        deathEffects=context.createGain();
        deathMusic.gain.value=musicPaused?0:musicVolume;
        deathEffects.gain.value=musicPaused?0:effectsVolume;
        deathMusic.connect(deathCompressor);
        deathEffects.connect(deathCompressor);
        deathCompressor.connect(context.destination);
        if (!musicPaused) switchMusicTrack();
        noiseBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*.24),context.sampleRate);
        const samples=noiseBuffer.getChannelData(0);
        for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      }
      if (context.state!=="running") await context.resume();
      if (!musicPaused && !timer && context.state==="running") {
        schedule();
        timer=setInterval(schedule,45);
      }
    } catch {
      // Audio can be blocked by browser settings. The game remains playable.
    } finally {
      starting=false;
    }
  }

  function setVolumes(musicPercent,effectsPercent) {
    musicVolume=musicPercent/100;
    effectsVolume=effectsPercent/100;
    if (!music || !effects) return;
    music.gain.setTargetAtTime(musicVolume,context.currentTime,.03);
    effects.gain.setTargetAtTime(effectsVolume,context.currentTime,.03);
    deathMusic.gain.setTargetAtTime(musicPaused?0:musicVolume,context.currentTime,.03);
    deathEffects.gain.setTargetAtTime(musicPaused?0:effectsVolume,context.currentTime,.03);
  }

  function deathCue(now) {
    musicDuck.gain.cancelScheduledValues(now);
    musicDuck.gain.setValueAtTime(musicDuck.gain.value,now);
    musicDuck.gain.linearRampToValueAtTime(.035,now+.28);
    musicDuck.gain.setValueAtTime(.035,now+5.15);
    musicDuck.gain.linearRampToValueAtTime(1,now+6.35);

    // The fall starts with a sharp impact, followed by an accelerating drum roll.
    for (const [offset,level,filter] of [[0,.44,1350],[.64,.18,410],[1.06,.46,720],
        [1.48,.26,470],[1.77,.34,540],[2.01,.42,620],[2.19,.55,790],[2.43,.79,1550]]) {
      noise(now+offset,.23,level*.72,filter,deathEffects);
      tone(deathEffects,now+offset,offset===2.43?115:82,.5,level,"triangle",offset===2.43?33:41,.009,.18);
      if (level>.4) tone(deathEffects,now+offset,60,.64,level*.66,"sine",35,.012,.26);
    }
    // A rising string dissonance gives way to a low brass chord at the title.
    for (const [note,offset] of [[38,.42],[45,.65],[53,.88],[56,1.14],[61,1.4]]) {
      const pitch=frequency(note);
      tone(deathMusic,now+offset,pitch,2.49-offset,.19,"triangle",pitch*1.009,.45,.82);
      tone(deathMusic,now+offset,pitch*2,2.43-offset,.065,"sine",pitch*2.02,.38,.78);
    }
    for (const [offset,length,notes,level] of [
      [2.43,2.4,[26,38,45,53,57,62],.31],
      [3.53,1.65,[34,46,53,58,62],.22],
      [4.59,1.76,[26,38,45,50,53],.22]
    ]) {
      for (const note of notes) {
        const pitch=frequency(note);
        tone(deathMusic,now+offset,pitch,length,level,"triangle",pitch,.045,.69);
        tone(deathMusic,now+offset,pitch*2,length*.8,level*.31,"sine",pitch*2,.07,.63);
      }
    }
    for (const [note,offset] of [[74,2.44],[73,2.94],[69,3.39],[65,4.08],[62,4.72]]) {
      const pitch=frequency(note);
      tone(deathMusic,now+offset,pitch,1.56,.26,"triangle",pitch,.024,.29);
      tone(deathMusic,now+offset,pitch*2.015,.87,.092,"sine");
    }
  }

  function effect(cue) {
    if (!context || context.state==="closed" || !noiseBuffer || document.hidden) return;
    const now=context.currentTime+.009;
    if (cue==="death") {
      if (musicVolume || effectsVolume) deathCue(now);
      return;
    }
    if (!effectsVolume) return;
    const pitch=(hz,time=0,length=.12,volume=.14,shape="triangle",end=hz)=>
      tone(effects,now+time,hz,length,volume,shape,end);
    const notes=(melody,spacing=.08)=>melody.forEach((note,i)=>pitch(frequency(note),i*spacing,.23,.12,"sine"));
    switch (cue) {
      case "select": pitch(500,0,.07,.07,"sine",680);break;
      case "mine": noise(now,.075,.2,1800);pitch(820,0,.095,.1,"triangle",330);break;
      case "break": noise(now,.16,.22,1000);pitch(210,0,.14,.14,"triangle",90);break;
      case "strike": noise(now,.10,.16,1500);pitch(340,0,.11,.16,"triangle",130);break;
      case "hurt": noise(now,.12,.15,520);pitch(175,0,.2,.17,"triangle",65);break;
      case "dash": noise(now,.18,.23,850);pitch(550,0,.17,.08,"sine",950);break;
      case "heal": notes([72,76,79,84],.065);break;
      case "loot": notes([76,79,84]);break;
      case "upgrade": notes([72,76,79,84,88]);break;
      case "rune": notes([67,74],.06);break;
      case "wrong": pitch(290,0,.2,.12,"triangle",145);break;
      case "boss": pitch(130,0,.35,.17,"triangle",88);pitch(185,.12,.32,.11,"sine",130);break;
      case "arena-rise": noise(now,.2,.18,490);pitch(58,0,.53,.19,"triangle",83);pitch(115,.36,.29,.12,"sine",76);break;
      case "arena-crumble": noise(now,.22,.31,880);noise(now+.26,.21,.22,510);pitch(91,0,.6,.27,"triangle",35);break;
      case "portal": notes([69,72,76,81],.12);break;
      case "portal-land": noise(now,.19,.11,460);pitch(78,0,.23,.14,"triangle",42);break;
    }
  }

  document.addEventListener("visibilitychange",()=>{
    if (!context) return;
    if (document.hidden) {
      if (context.state==="running") context.suspend().catch(()=>{});
    } else start();
  });
  return {start,setVolumes,effect,hasTheme,setTheme,setMusicPaused};
})();
