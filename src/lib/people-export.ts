export type Table=(string|number|null)[][];
const encode=(s:string)=>new TextEncoder().encode(s);
const safe=(s:string)=>/^[\s\u0000-\u001f]*[=+@-]/.test(s)?"'"+s:s;
export function csv(rows:Table){
  return "\ufeff"+rows.map(row=>row.map(c=>typeof c==="number"?String(c):'"'+safe(c??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
}
// Small uncompressed ZIP container. Worksheet strings are inline text, never formulas.
function zip(files:Record<string,string>){
  const parts:Uint8Array<ArrayBuffer>[]=[],directory:Uint8Array<ArrayBuffer>[]=[];
  const word=(...values:number[])=>new Uint8Array(values.flatMap(v=>[v&255,(v>>>8)&255]));
  let offset=0;
  for(const [name,text] of Object.entries(files)){
    const filename=encode(name),bytes=encode(text);
    let crc=-1;
    for(const b of bytes){
      crc^=b;
      for(let k=0;k<8;k++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    crc=~crc;
    const n=bytes.length;
    const header=word(20,0,0,0,33,crc,crc>>>16,n,n>>>16,n,n>>>16,filename.length,0);
    parts.push(word(0x4b50,0x0403),header,filename,bytes);
    directory.push(word(0x4b50,0x0201,20),header,word(0,0,0,0,0,offset,offset>>>16),filename);
    offset+=30+filename.length+n;
  }
  const count=Object.keys(files).length,size=directory.reduce((n,v)=>n+v.length,0);
  return new Blob([...parts,...directory,word(0x4b50,0x0605,0,0,count,count,size,size>>>16,offset,offset>>>16,0)],
    {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
export function excel(rows:Table,rtl:boolean){
  const ns="http://schemas.openxmlformats.org/";
  const rel=ns+"officeDocument/2006/relationships";
  const sheet=ns+"spreadsheetml/2006/main";
  const relation=(type:string,target:string)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`;
  const xml=(s:string)=>s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const cells=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((c,j)=>{
    const ref=String.fromCharCode(65+j)+(i+1);
    return typeof c==="number"?`<c r="${ref}"><v>${c}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t>${xml(c??"")}</t></is></c>`;
  }).join("")+"</row>").join("");
  return zip({
    "[Content_Types].xml":`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    "_rels/.rels":relation("officeDocument","xl/workbook.xml"),
    "xl/workbook.xml":`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Soul" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels":relation("worksheet","worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml":`<worksheet xmlns="${sheet}"><sheetViews><sheetView workbookViewId="0" rightToLeft="${rtl?1:0}"/></sheetViews><cols><col min="1" max="7" width="36" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`
  });
}
// Render shaped Persian and English with the app's loaded font. Each page is a JPEG-backed PDF page.
export async function pdf(rows:Table,rtl:boolean){
  await document.fonts.ready;
  const canvas=document.createElement("canvas");canvas.width=1400;canvas.height=1980;
  const ctx=canvas.getContext("2d")!;
  const pages=Math.max(1,Math.ceil((rows.length-3)/28));
  const chunks:BlobPart[]=[],offsets:number[]=[0];let length=0;
  function write(value:string|Uint8Array<ArrayBuffer>){
    const b=typeof value==="string"?encode(value):value;
    chunks.push(b);length+=b.length;
  }
  function object(id:number,s:string){offsets[id]=length;write(id+" 0 obj\n"+s+"\nendobj\n");}
  write("%PDF-1.4\n");
  object(1,"<< /Type /Catalog /Pages 2 0 R >>");
  object(2,`<< /Type /Pages /Count ${pages} /Kids [${Array.from({length:pages},(_,i)=>(3+i*3)+" 0 R").join(" ")}] >>`);
  for(let p=0;p<pages;p++){
    ctx.fillStyle="#fff";ctx.fillRect(0,0,1400,1980);
    const font=getComputedStyle(document.body).fontFamily;
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction=rtl?"rtl":"ltr";
    const draw=(value:string,x:number,y:number,w:number,size:number,color:string)=>{
      ctx.fillStyle=color;ctx.font="600 "+size+"px "+font;ctx.fillText(value,x,y,w);
    };
    draw("Soul   /   People Analytics                                   "+(p+1)+" / "+pages,700,64,1260,30,"#5a4379");
    draw(rows[0].join("   ·   "),700,130,1280,37,"#211339");
    draw(rows[1].join("   |   "),700,188,1280,24,"#554a69");
    [rows[2],...rows.slice(3+28*p,31+28*p)].forEach((row,i)=>{
      const y=240+i*57;
      ctx.fillStyle=i===0?"#432563":i%2?"#f1eff8":"#faf9fc";ctx.fillRect(60,y,1280,55);
      const widths=[455,220,220,195,190];let x=60;
      row.forEach((value,j)=>{
        const w=widths[j];
        draw(String(value??"—"),rtl?1400-x-w/2:x+w/2,y+27,w-18,22,i?"#291b38":"#fff");x+=w;
      });
    });
    const jpg=Uint8Array.from(atob(canvas.toDataURL("image/jpeg",0.95).split(",")[1]),c=>c.charCodeAt(0));
    const id=3+p*3,cmd="q 595 0 0 842 0 0 cm /Im Do Q";
    object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>`);
    object(id+1,`<< /Length ${cmd.length} >>\nstream\n${cmd}\nendstream`);
    offsets[id+2]=length;write(`${id+2} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1400 /Height 1980 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
    write(jpg);write("\nendstream\nendobj\n");
  }
  const start=length;
  write("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(const pos of offsets.slice(1))write(String(pos).padStart(10,"0")+" 00000 n \n");
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(chunks,{type:"application/pdf"});
}
