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
    return send(200, { ok: true, mode: process.env.ANTHROPIC_API_KEY ? "anthropic" : "local" });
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
    if (req.url === "/jd" && typeof input.jobTitle === "string")
      return send(200, await generateJD(input));
    if (req.url === "/resume" && typeof input.resumeText === "string" && typeof input.jd?.jobTitle === "string")
      return send(200, await analyzeResume(input.resumeText, input.jd, input.name));
    send(400, {});
  } catch { send(400, { error: "Cannot process request" }); }
}).listen(6003, "0.0.0.0");
