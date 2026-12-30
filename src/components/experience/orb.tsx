"use client";

import { useEffect, useRef } from "react";

const tau = 2 * Math.PI;
const extent = 360;
const cycle = 9;
const random = () => Math.random() - .5;

function ease(t:number) {
  const k = Math.max(0,Math.min(1,t));
  return k*k*(3-2*k);
}

// Soft foreground bokeh and in-focus pinpoints share the same palette.
function sprite(blur:boolean) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 48;
  const ctx = tile.getContext("2d")!;
  const light = ctx.createRadialGradient(24,24,0,24,24,24);
  light.addColorStop(0,blur?"#adffea90":"#eaffff");
  light.addColorStop(.16,blur?"#74ffdb62":"#adffe0dd");
  light.addColorStop(.36,"#56ffce48");
  light.addColorStop(1,"#0fdba100");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,48,48);
  return tile;
}

function particles() {
  const mask = document.createElement("canvas");
  mask.width=560;
  mask.height=180;
  const ctx=mask.getContext("2d")!;
  ctx.font="bold 208px Arial, sans-serif";
  ctx.textAlign="center";
  ctx.fillText("SOUL",280,164,540);
  const pixels=ctx.getImageData(0,0,560,180).data;
  const ink:number[]=[];
  for(let i=0;i<pixels.length/4;i++) if(pixels[i*4+3]>128) ink.push(i);

  return Array.from({length:7200},(_,i)=>{
    const glyph=i>=5200;
    const index=ink[Math.floor(Math.random()*ink.length)];
    const v=random()*2;
    const radius=208+random()*14;
    return {
      glyph,
      x:glyph?(index%560-280)*.52:0,
      y:glyph?(Math.floor(index/560)-90)*.63:0,
      latitude:v*radius, ring:radius*Math.sqrt(1-v*v),
      azimuth:tau*random(), phase:tau*random(), delay:Math.random(),
      speed:.17+random()*.038, brightness:.38+.62*Math.random(),
      depth:Math.random(), size:3.6+Math.random()*5.2
    };
  });
}

export function SoulOrb(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!;
    const ctx=canvas.getContext("2d");
    if(!ctx) return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const points=particles(), dot=sprite(false), haze=sprite(true);
    const bloom=ctx.createRadialGradient(0,0,0,0,0,210);
    bloom.addColorStop(0,"#2dffc72e");
    bloom.addColorStop(.5,"#12deb514");
    bloom.addColorStop(1,"#00ad8a00");

    const stage=canvas.parentElement!;
    let mx=0, my=0, hover=0, target=0, pulse=-10;
    function point(event:PointerEvent) {
      const rect=canvas!.getBoundingClientRect();
      mx=((event.clientX-rect.left)/rect.width-.5)*extent*2;
      my=((event.clientY-rect.top)/rect.height-.5)*extent*2;
      target=1;
    }
    function release(){ target=0; }
    function tap(event:PointerEvent){ point(event); pulse=time; }
    stage.addEventListener("pointermove",point);
    stage.addEventListener("pointerdown",tap);
    stage.addEventListener("pointerleave",release);
    stage.addEventListener("pointercancel",release);
    stage.addEventListener("pointerup",eventEnd);
    function eventEnd(event:PointerEvent){ if(event.pointerType!=="mouse") release(); }
    function paint(c:CanvasRenderingContext2D, t:number) {
      const beat=t%cycle;
      const wave=t-pulse;
      const energy=reduced.matches?0:Math.max(hover,1-ease(wave/1.25));
      const tilt=.21*Math.sin(t*.68)+energy*my*.0018, ct=Math.cos(tilt), st=Math.sin(tilt);
      const hold=ease((beat-1.55)/2.1)*(1-ease((beat-6.3)/1.65));
      c.clearRect(-extent,-extent,extent*2,extent*2);
      c.globalAlpha=.15+.85*Math.max(energy,hold);
      c.fillStyle=bloom;
      c.fillRect(-210,-210,420,420);
      for(const p of points) {
        // Start inside the cloud. Different depths arrive at the shell in waves.
        const gather=ease((beat-.65*p.delay)/2.45);
        const leave=ease((beat-6.95-.56*p.delay)/1.47);
        const loose=(1-gather+leave)*(1-energy);
        const focus=1-loose;
        const lock=p.glyph?Math.max(energy,ease((beat-1.63-.88*p.delay)/1.57)*
          (1-ease((beat-6.07-.6*p.delay)/1.27))):0;
        const a=p.azimuth+p.speed*t+mx*.0025*energy+loose*(p.depth-.5)*1.9;
        const z=p.ring*Math.sin(a);
        const depth=(z*ct+p.latitude*st)/215;
        const scale=1+loose*loose*(1.6+p.depth*4.7);
        const x=p.ring*Math.cos(a)*scale;
        const y=(p.latitude*ct-z*st)*scale;
        const ripple=Math.sin(p.phase+t*1.9);
        const jitter=2.6+2.4*(1-p.brightness);
        let px=x*(1-lock)+(p.x+Math.cos(p.phase+t*2.2)*jitter)*lock;
        let py=y*(1-lock)+(p.y+ripple*jitter)*lock;
        let flare=0;
        if(energy>0 || (!reduced.matches && wave<1.25)){
          const dx=px-mx,dy=py-my;
          const distance=Math.sqrt(dx*dx+dy*dy);
          const near=energy*(1-ease(distance/86));
          const ring=reduced.matches?0:(1-ease(wave/1.25))*(1-ease(Math.abs(distance-wave*390)/43));
          const push=(near*22+ring*19)/(distance+6);
          px+=dx*push-dy*near*.21;
          py+=dy*push+dx*near*.21;
          flare=near+ring;
        }
        const edge=Math.sqrt(px*px+py*py);
        if(edge>=extent) continue;
        const light=(.44+.21*depth+.15*ripple)*(1-lock)+(.92+.08*ripple)*lock;
        const alpha=light*p.brightness*(.35+.65*focus)*ease((extent-edge)/85);
        const diameter=p.size*(1+.21*depth+.24*lock+loose*loose*p.depth*3);
        c.globalAlpha=Math.min(1,alpha*(1+flare*2+energy*.24));
        c.drawImage(loose>.32 || (depth<-.65 && lock<.5)?haze:dot,
          px-diameter/2,py-diameter/2,diameter,diameter);
      }
    }
    let frame=0, last=0, time=0, visible=false;
    function tick(now:number) {
      if(now-last>=1000/60-1){
        if(last) {
          const delta=(now-last)/1000;
          time+=delta;
          hover+=(target-hover)*(1-Math.exp(-delta*(target?8:4)));
          if(hover<.001 && !target) hover=0;
        }
        last=now;
        paint(ctx!,time);
      }
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      last=0;
      if(!visible || document.hidden) return;
      paint(ctx!,reduced.matches?5:time);
      if(!reduced.matches) frame=requestAnimationFrame(tick);
    }
    const size=new ResizeObserver(()=>{
      const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));
      canvas.width=canvas.height=w;
      const ratio=w/(extent*2);
      ctx.setTransform(ratio,0,0,ratio,w/2,w/2);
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
      stage.removeEventListener("pointermove",point);
      stage.removeEventListener("pointerdown",tap);
      stage.removeEventListener("pointerleave",release);
      stage.removeEventListener("pointercancel",release);
      stage.removeEventListener("pointerup",eventEnd);
      size.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange",refresh);
      reduced.removeEventListener("change",refresh);
    };
  },[]);
  return <div className="orb-stage"><canvas ref={ref} className="soul-orb" role="img" aria-label="Soul" width="720" height="720">SOUL</canvas></div>;
}
