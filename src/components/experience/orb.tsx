"use client";

import { useEffect, useRef } from "react";

const tau = 2 * Math.PI;
const random = () => Math.random() - 0.5;

// A glowing sprite is shared by the shell and the individual letter particles.
function glow() {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext("2d")!;
  const light = ctx.createRadialGradient(16,16,0,16,16,16);
  light.addColorStop(0,"#e5fff9");
  light.addColorStop(.22,"#8affea");
  light.addColorStop(.48,"#39f6da4d");
  light.addColorStop(1,"#11d7bd00");
  ctx.fillStyle = light;
  ctx.fillRect(0,0,32,32);
  return sprite;
}

function word() {
  const mask = document.createElement("canvas");
  mask.width = 400;
  mask.height = 120;
  const ctx = mask.getContext("2d")!;
  ctx.font = "bold 136px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SOUL",200,108,386);
  const pixels = ctx.getImageData(0,0,400,120).data;
  const points = [];
  for (let i=0; i<48000; i++) {
    if(pixels[4*i+3]>128 && Math.random()<.135)
      points.push({x:(i%400-200)*.62,y:(Math.floor(i/400)-60)*.62,
        a:random()*tau, r:Math.random()*108, phase:random()*tau});
  }
  return points;
}

export function SoulOrb() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const stars = Array.from({length:4200},()=>{
      const y=2*random(), radius=184+random()*13;
      return {y:y*radius, ring:Math.sqrt(1-y*y)*radius, angle:random()*tau, size:2+Math.random()*5};
    });
    const letters=word(), sprite=glow();
    let frame=0, last=0, time=0, visible=false;
    const paint = () => {
      ctx.clearRect(-210,-210,420,420);
      for (const p of stars) {
        const a=p.angle+time*.19;
        const z=p.ring*Math.sin(a)/190;
        const d=p.size*(1+z*.23);
        ctx.globalAlpha=.38+.19*z+.14*Math.cos(p.y+time*2);
        ctx.drawImage(sprite,p.ring*Math.cos(a)-d/2,p.y-d/2,d,d);
      }
      // Hold the mark in focus, dissolve into a swirling core, then re-form it.
      const burst = Math.max(0,-Math.cos(time*tau/6.8))**3;
      for(const p of letters){
        const a=p.a+time*.44, mix=burst*(.9+.1*Math.sin(p.phase));
        const x=p.x*(1-mix)+mix*p.r*Math.cos(a)+1.4*Math.cos(time*3+p.phase);
        const y=p.y*(1-mix)+mix*p.r*Math.sin(a)+1.4*Math.sin(time*2+p.phase);
        const d=5.7+1.5*Math.sin(time*3+p.phase);
        ctx.globalAlpha=.78+.21*Math.cos(p.phase+time*1.7);
        ctx.drawImage(sprite,x-d/2,y-d/2,d,d);
      }
    };
    function tick(now:number) {
      if(now-last>=32) {
        time+=Math.min(now-last,80)/1000;
        last=now;
        paint();
      }
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(reduced.matches) time=0;
      paint();
      if(visible && !document.hidden && !reduced.matches) frame=requestAnimationFrame(tick);
    }
    const size=new ResizeObserver(()=>{
      const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));
      canvas.width=canvas.height=w;
      ctx.setTransform(w/420,0,0,w/420,w/2,w/2);
      ctx.globalCompositeOperation="lighter";
      refresh();
    });
    const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();});
    size.observe(canvas);
    view.observe(canvas);
    document.addEventListener("visibilitychange",refresh);
    reduced.addEventListener("change",refresh);
    return ()=>{
      cancelAnimationFrame(frame);
      size.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange",refresh);
      reduced.removeEventListener("change",refresh);
    };
  },[]);
  return <canvas ref={ref} className="soul-orb" role="img" aria-label="Soul" width="420" height="420">SOUL</canvas>;
}
