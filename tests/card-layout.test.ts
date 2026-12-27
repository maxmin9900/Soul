import test from "node:test";
import assert from "node:assert/strict";
import {smartCardBack} from "../src/lib/card-layout";
import {digitLine} from "../src/lib/digit-line";

// Abstract colour/edge patterns, without any personal data or real barcode.
function regions(skip=""){
  const data=Buffer.alloc(640*400*3,172);
  const rect=(x:number,y:number,w:number,h:number,c:number[])=>{
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set(c,3*(j*640+i));
  };
  if(skip!=="print")for(let x=246;x<404;x+=7)rect(x,24,3,8,[38,48,58]);
  if(skip!=="blue")rect(118,42,14,16,[35,80,125]);
  if(skip!=="contact"){
    rect(52,120,96,83,[157,105,40]);
    if(skip!=="seams"){
      for(const x of [80,120])rect(x,120,3,83,[55,52,35]);
      for(const y of [138,161,184])rect(52,y,96,3,[55,52,35]);
    }
  }
  if(skip!=="lines")for(let x=235;x<400;x+=5)rect(x,346,2,38,[40,40,40]);
  if(skip!=="ink")for(let x=185;x<451;x+=7)rect(x,258,3,5,[143,55,47]);
  return data;
}
test("back layout needs all three regions and internal contact lines",()=>{
 assert.equal(smartCardBack(regions()),true);
 for(const absent of ["print","blue","ink","contact","lines","seams"])assert.equal(smartCardBack(regions(absent)),false);
 assert.equal(smartCardBack(Buffer.alloc(0)),false);
 assert.equal(smartCardBack(Buffer.alloc(640*400*3,160)),false);
});
test("empty, incomplete and low-contrast strips cannot supply an ID",()=>{
 for(const length of [0,900*16,900*120,900*900])assert.equal(digitLine(Buffer.alloc(length,135)),undefined);
});
