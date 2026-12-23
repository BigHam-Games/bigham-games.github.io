"use strict";

const knightLightCanvas=document.createElement("canvas");
const knightLightBrush=knightLightCanvas.getContext("2d");

function knightLighting() {
  let total=0,x=0,y=0,red=0,green=0,blue=0;
  return {
    add(dx,dy,radius,color,power) {
      if (Math.abs(dx)>=radius || Math.abs(dy)>=radius) return;
      const distance=Math.hypot(dx,dy);
      const near=Math.max(0,1-distance/radius);
      const weight=near*near*(3-2*near)*power;
      if (!weight) return;
      const rgb=Number.parseInt(color.slice(1),16);
      total+=weight;
      x+=weight*dx/Math.max(distance,10);
      y+=weight*dy/Math.max(distance,10);
      red+=weight*(rgb>>16);
      green+=weight*((rgb>>8)&255);
      blue+=weight*(rgb&255);
    },
    paint(sprite,flipped=false) {
      if (total<.002) return sprite;
      const {width,height}=sprite;
      if (knightLightCanvas.width!==width || knightLightCanvas.height!==height) {
        knightLightCanvas.width=width;
        knightLightCanvas.height=height;
      }
      const pixels=knightLightBrush;
      pixels.clearRect(0,0,width,height);
      pixels.drawImage(sprite,0,0);
      const dx=(flipped?-x:x)/total,dy=y/total;
      const direction=Math.hypot(dx,dy);
      const strength=Math.min(.53,total);
      const color=Math.round(red/total)+","+Math.round(green/total)+","+Math.round(blue/total);
      pixels.globalCompositeOperation="source-atop";
      if (direction>.001) {
        const reach=Math.abs(dx)*width/2+Math.abs(dy)*height/2;
        const offsetX=dx*reach/(direction*direction),offsetY=dy*reach/(direction*direction);
        const gradient=pixels.createLinearGradient(width/2-offsetX,height/2-offsetY,width/2+offsetX,height/2+offsetY);
        gradient.addColorStop(0,"rgba("+color+","+(strength*(1-direction)*.65)+")");
        gradient.addColorStop(1,"rgba("+color+","+strength+")");
        pixels.fillStyle=gradient;
      } else {
        pixels.fillStyle="rgba("+color+","+(strength*.825)+")";
      }
      pixels.fillRect(0,0,width,height);
      pixels.globalCompositeOperation="source-over";
      return knightLightCanvas;
    }
  };
}
