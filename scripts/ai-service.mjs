import { createServer } from "node:http";
import { generateJD } from "../src/server/ai/jd.ts";
import { analyzeResume } from "../src/server/ai/resume.ts";

// Internal network only. No generic prompt endpoint and no request-body logging.
createServer(async (req, res) => {
  function send(status, value) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(value));
  }
  if (req.method === "GET" && req.url === "/health")
    return send(200, { ok: true, mode: process.env.SOUL_AI_BRIDGE?"avalai-gateway":"local" });
  if (req.method !== "POST" || !["/resume", "/jd"].includes(req.url)) return send(404, {});
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 256000) return send(413, {});
      chunks.push(chunk);
    }
    const input = JSON.parse(Buffer.concat(chunks).toString());
    const secret=process.env.SOUL_AI_BRIDGE;
    if(secret && secret.length>=32){
      const body=req.url==="/jd"?{action:"jd",jd:input}:{action:"resume",jd:input.jd,resumeText:input.resumeText};
      try{
        const response=await fetch("http://web:3000/api/ai/internal",{
          method:"POST",redirect:"error",signal:AbortSignal.timeout(30000),
          headers:{"content-type":"application/json","authorization":"Bearer "+secret},body:JSON.stringify(body)
        });
        if(response.ok) return send(200,await response.json());
      }catch{ /* Keep the existing local service available during web restarts. */ }
    }
    if (req.url === "/jd" && typeof input.jobTitle === "string")
      return send(200, await generateJD(input));
    if (req.url === "/resume" && typeof input.resumeText === "string" && typeof input.jd?.jobTitle === "string")
      return send(200, await analyzeResume(input.resumeText, input.jd));
    send(400, {});
  } catch { send(400, { error: "Cannot process request" }); }
}).listen(6003, "0.0.0.0");
