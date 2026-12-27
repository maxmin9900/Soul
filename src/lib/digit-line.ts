import model from "./digit-weights.json";
import {isValidNationalId} from "./validation";

// Logistic regression over ink density, aspect and height of printed digits.
// Trained on synthetic DejaVu/Noto glyphs only. No submitted photos used.
type Box={x:number;y:number;w:number;h:number};
function digit(p:Uint8Array,b:Box,lineHeight:number){
  const f=new Float64Array(146);
  for(let y=0;y<b.h;y++) for(let x=0;x<b.w;x++){
    if(p[(b.y+y)*900+b.x+x]){
      const bin=Math.floor(12*y/b.h)*12+Math.floor(12*x/b.w);
      f[bin]=Math.min(1,f[bin]+144/(b.w*b.h));
    }
  }
  f[144]=Math.min(2,b.w/b.h);
  f[145]=Math.min(1,b.h/(lineHeight*1.35));
  const scores=model.weights.map((w,i)=>w.reduce((s,v,j)=>s+v*f[j],model.bias[i]));
  const best=Math.max(...scores);
  if(scores.reduce((sum,s)=>sum+Math.exp(s-best),0)>1.35)return "?";
  return String(scores.indexOf(best));
}

// Never pad, permute or search for substitute digits to satisfy the checksum.
export function digitLine(gray:Uint8Array){
  const h=gray.length/900;
  if(!Number.isInteger(h)||h<8||h>700)return;
  const histogram=new Uint32Array(256);
  for(const p of gray)histogram[p]++;
  function percentile(q:number){
    let n=0;
    for(let k=0;k<256;k++)if((n+=histogram[k])>=q*gray.length)return k;
    return 255;
  }
  const dark=percentile(.015),light=percentile(.65);
  if(light-dark<20)return;
  const seen=new Map<string,number>();
  for(const ratio of [.32,.45,.56,.65]){
    const mask=new Uint8Array(gray.length);
    const columns=new Uint16Array(900);
    for(let i=0;i<gray.length;i++)if(gray[i]<dark+(light-dark)*ratio){
      mask[i]=1;
    }
    // Discard isolated specks and strokes from neighbouring lines.
    const density=new Uint16Array(h);
    for(let i=0;i<mask.length;i++)if(mask[i])density[Math.floor(i/900)]++;
    let peak=0;
    for(let y=0;y<h;y++)if(density[y]>density[peak])peak=y;
    let start=peak,end=peak;
    while(start>0 && density[start-1]>=4)start--;
    while(end<h-1 && density[end+1]>=4)end++;
    if(end-start<12 || start<=0 || end>=h-1)continue;
    mask.fill(0,0,start*900);
    mask.fill(0,(end+1)*900);
    for(let i=start*900;i<(end+1)*900;i++){
      if(mask[i] && (mask[i-1]||mask[i+1]) && (mask[i-900]||mask[i+900]))columns[i%900]++;
      else mask[i]=0;
    }
    const boxes:Box[]=[];
    for(let x=0;x<900;){
      if(columns[x]<2){x++;continue;}
      const left=x;
      while(x<900&&columns[x]>=2)x++;
      if(x-left<3)continue;
      let top=h,bottom=-1;
      for(let y=0;y<h;y++)for(let j=left;j<x;j++)if(mask[y*900+j]){
        top=Math.min(top,y);bottom=y;break;
      }
      if(bottom-top>=3)boxes.push({x:left,y:top,w:x-left,h:bottom+1-top});
    }
    const center=(b:Box)=>b.x+b.w/2;
    for(let i=0;i+10<=boxes.length;i++){
      const row=boxes.slice(i,i+10);
      const step=(center(row[9])-center(row[0]))/9;
      if(step<18||step>84)continue;
      if(i&&center(row[0])-center(boxes[i-1])<1.45*step)continue;
      if(boxes[i+10]&&center(boxes[i+10])-center(row[9])<1.45*step)continue;
      const height=Math.max(...row.map(b=>b.h));
      if(height<step*.6||height>step*2.6||row.some((b,j)=>
        Math.abs(center(b)-center(row[0])-step*j)>step*.48||b.w>step*1.3))continue;
      const value=row.map(b=>digit(mask,b,height)).join("");
      if(!value.includes("?"))seen.set(value,(seen.get(value)??0)+1);
    }
  }
  if(seen.size===1)for(const [id,count] of seen)if(count>=2 && isValidNationalId(id))return id;
}
