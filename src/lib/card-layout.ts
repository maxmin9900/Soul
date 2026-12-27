// Iranian smart card reverse, aligned to a 640 by 400 canvas.
// Layout is a document-type hint only. It cannot establish authenticity.
export function smartCardBack(rgb:Uint8Array){
  if(rgb.length!==640*400*3)return false;
  const lum=(x:number,y:number)=>{
    const i=3*(640*y+x);
    return (rgb[i]*3+rgb[i+1]*6+rgb[i+2])/10;
  };
  // Local contrast across successive scan lines in the lower barcode.
  let streak=0,barcode=false;
  for(let y=302;y<398;y+=2){
    let edges=0,first=-1,last=0;
    for(let x=169;x<474;x++){
      const diff=lum(x,y)-lum(x-2,y);
      if(Math.abs(diff)<28 || diff*(lum(x,y-4)-lum(x-2,y-4))<320)continue;
      if(first<0)first=x;
      last=x; edges++;
    }
    streak=edges>=29 && last-first>=83 && last-first<260?streak+1:0;
    if(streak>=6){barcode=true;break;}
  }
  if(!barcode)return false;

  // Gold contact area left of centre. Require internal divisions, not a flat patch.
  let chip=false;
  for(let cy=124;cy<=212&&!chip;cy+=8)for(let cx=65;cx<=171;cx+=8){
    let gold=0,horizontal=0,vertical=0;
    for(let y=cy-26;y<cy+26;y+=2)for(let x=cx-34;x<cx+34;x+=2){
      const i=3*(640*y+x),r=rgb[i],g=rgb[i+1],b=rgb[i+2];
      if(r<60||r<g+5||g<b+14||r<b+34)continue;
      gold++;
      const l=lum(x,y);
      if(l-lum(x-3,y)>18)vertical++;
      if(l-lum(x,y-3)>18)horizontal++;
    }
    if(gold>=520&&vertical>=12&&horizontal>=12){chip=true;break;}
  }
  if(!chip)return false;

  // A plain background with three unrelated patches is insufficient.
  // Look for small blue printed details above or below the contact
  // and a separate line of print in the upper central region.
  let blue=0,headerRows=0;
  for(let y=12;y<336;y++)for(let x=55;x<195;x++){
    if(y>103&&y<216)continue;
    const i=3*(640*y+x);
    if(rgb[i+2]>rgb[i]+24 && rgb[i+1]>rgb[i]+8)blue++;
  }
  for(let y=5;y<80;y++){
    let edges=0;
    for(let x=210;x<447;x++)if(Math.abs(lum(x,y)-lum(x-2,y))>20)edges++;
    if(edges>=14)headerRows++;
  }
  if(blue<60 || headerRows<3)return false;
  // Distributed small red print between contacts and barcode.
  for(let y=225;y<=310;y+=3){
    let ink=0;const blocks=new Set<number>();
    for(let j=y;j<y+16;j++)for(let x=174;x<463;x++){
      const i=3*(640*j+x);
      if(rgb[i]>rgb[i+1]+20&&rgb[i]>rgb[i+2]+12){
        ink++;blocks.add(Math.floor(x/24));
      }
    }
    if(ink>=65&&ink<1850&&blocks.size>=6)return true;
  }
  return false;
}
