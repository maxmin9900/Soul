import {test} from "node:test";
import assert from "node:assert/strict";
import {scanIdentityPhoto} from "../src/components/ess/profile-client";
import {slots} from "../src/lib/document-scan";

test("quick uploads are serialized, private by default and recover after failure",async()=>{
 const original=global.fetch;
 let running=0,peak=0;
 const order:string[]=[];
 try{
  global.fetch=async (_,init)=>{
    const body=init?.body as FormData;
    assert.equal(body.get("cloud"),"false");
    order.push(String(body.get("slot")));
    peak=Math.max(peak,++running);
    await new Promise(resolve=>setTimeout(resolve,5));
    running--;
    if(order.length===1) throw Error("offline");
    return order.length===2?new Response("",{status:413}):Response.json({kind:"uncertain"});
  };
  const results=await Promise.allSettled(slots.map(slot=>scanIdentityPhoto({file:new File(["test"],"test.jpg"),cloud:false,slot})));
  assert.deepEqual(order,[...slots]);
  assert.equal(peak,1);
  assert.equal(results[0].status,"rejected");
  assert.deepEqual(results[1],{status:"fulfilled",value:{kind:"oversize"}});
  assert.deepEqual(results[2],{status:"fulfilled",value:{kind:"uncertain"}});
 }finally{global.fetch=original;}
});

test("manual rotation is passed to the server without enabling cloud",async()=>{
 const original=global.fetch;
 try{
  global.fetch=async (_,init)=>{
    const body=init?.body as FormData;
    assert.equal(body.get("rotation"),"270");
    assert.equal(body.get("cloud"),"false");
    return Response.json({kind:"readable",rotation:270,receipt:"sample"});
  };
  const result=await scanIdentityPhoto({file:new File(["test"],"test.jpg"),slot:"cardFront",cloud:false,rotation:270});
  assert.equal(result.kind,"readable");
 }finally{global.fetch=original;}
});

test("certificate remains upload-only even when cloud was checked for cards",async()=>{
 const original=global.fetch;
 try{
  global.fetch=async (_,init)=>{
    const body=init?.body as FormData;
    assert.equal(body.get("slot"),"birthCertificate");
    assert.equal(body.get("cloud"),"false");
    return Response.json({kind:"uploaded",receipt:"sample"});
  };
  const result=await scanIdentityPhoto({file:new File(["test"],"test.jpg"),slot:"birthCertificate",cloud:true});
  assert.equal(result.kind,"uploaded");
 }finally{global.fetch=original;}
});
