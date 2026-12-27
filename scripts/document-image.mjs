import { execFile } from "node:child_process";

// No uploaded filenames or other user-controlled strings are passed to the CLI.
function decoder(data) {
  if (data.subarray(0, 3).equals(Buffer.from([255,216,255]))) return "JPEG:-";
  if (data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "PNG:-";
  if (data.toString("latin1",0,4)==="RIFF" && data.toString("latin1",8,12)==="WEBP") return "WEBP:-";
  if (/^ftyp(heic|heix|heim|heis|mif1|avif)$/.test(data.toString("latin1",4,12))) return "HEIC:-";
  return null;
}
const limits = ["-limit","thread","1","-limit","memory","640MiB","-limit","map","0",
  "-limit","disk","0","-limit","list-length","4","-limit","width","36000","-limit","height","36000"];

function magick(input, args) {
  return new Promise((resolve,reject) => {
    const child = execFile("magick", args, {
      env: { PATH: process.env.PATH, OMP_NUM_THREADS:"1" },
      encoding:"buffer", timeout:18000, killSignal:"SIGKILL", maxBuffer:12*1024*1024,
    }, (err, output) => {
      if (err) {
        if (typeof err.code==="string" || err.killed) reject(new Error("IMAGE_UNAVAILABLE"));
        else resolve(null);
      } else resolve(output.length ? output : null);
    });
    child.stdin.on("error", () => {}); // The decoder may close stdin on invalid data.
    child.stdin.end(input);
  });
}

/** @param {Buffer} data @param {number} minimum @returns {Promise<Buffer|null>} */
export async function documentPhoto(data, minimum, rotation = 0) {
  const format = decoder(data);
  if (!format) return null;
  const meta = await magick(data, ["identify","-quiet","-ping",...limits,"-format","%w %h %n",format]);
  if (!meta || !/^\d+ \d+ 1$/.test(meta.toString())) return null;
  const [w,h] = meta.toString().split(" ").map(Number);
  if (Math.min(w,h)<minimum || w*h>36000000) return null;
  const shrink = format === "JPEG:-" && Math.max(w,h)>2400 ? ["-define","jpeg:size=1850x1850"] : [];
  return magick(data, [...limits,"-regard-warnings",...shrink,format,
    "-auto-orient",...([90,180,270].includes(rotation)?["-rotate",String(rotation)]:[]),"-resize","1850x1850>","-background","white","-alpha","remove","-alpha","off",
    "-colorspace","sRGB","-strip","-quality","93","JPEG:-"]);
}

/** @param {Buffer} photo @returns {Promise<Buffer>} */
export async function ocrImage(photo, pass = 0, rotation = 0) {
  const result = await magick(photo, [...limits,"JPEG:-","-colorspace","Gray",...([90,180,270].includes(rotation)?["-rotate",String(rotation)]:[]),...(pass===0?["-normalize"]:[]),
    ...(pass === 1 ? ["-resize","80%"] :
        pass === 2 ? ["-resize","50%"] : []),
    "-strip","PNG:-"]);
  if (!result) throw new Error("IMAGE_UNAVAILABLE");
  return result;
}

// Operate on a server-normalized, upright image. Never pass user geometry to magick.
export async function cardRegion(png, row=26, mode="digits"){
  if(!Number.isInteger(row)||row<10||row>50)throw Error("Invalid row");
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  const title=mode==="title";
  const height=Math.round(h*(title ? 0.195 : 0.12));
  const rect=title?w+"x"+height+"+0+0":
    Math.round(w*.44)+"x"+height+"+"+Math.round(w*.36)+"+"+Math.round(h*(row-6)/100);
  const options=title?["-colorspace","gray","-threshold","60%","-trim","+repage","-bordercolor","white","-border","18","PNG:-"]:
    mode==="raw"?["-resize","900x","-depth","8","gray:-"]:
    ["-resize","950x160","-contrast-stretch","1%x1%","-bordercolor","white","-border","18","PNG:-"];
  const data=await magick(png,[...limits,"PNG:-","-crop",rect,"+repage",...options]);
  if(!data)throw Error("IMAGE_UNAVAILABLE");
  return data;
}

// Bounded sample for layout measurements. No barcode contents are decoded.
export async function layoutPixels(photo, rotation=0){
  if(![0,90,180,270].includes(rotation))throw Error("Invalid rotation");
  return magick(photo,[...limits,"JPEG:-","-rotate",String(rotation),"-resize","640x400!","-depth","8","rgb:-"]);
}

// An open Iranian booklet has an explanatory page over the identity page.
// The two crops overlap slightly so that an off-centre fold does not split words.
export async function bookletRegion(png,upper=false,contrast=false){
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  const rect=w+"x"+Math.ceil(h*.56)+"+0+"+(upper?0:Math.floor(h*.44));
  const result=await magick(png,[...limits,"PNG:-","-crop",rect,"+repage",
    "-resize","1750x1450","-colorspace","Gray","-contrast-stretch","2%x2%",
    ...(contrast?["-threshold","52%"]:["-unsharp","0x1"]),"-strip","PNG:-"]);
  if(!result)throw Error("IMAGE_UNAVAILABLE");
  return result;
}
