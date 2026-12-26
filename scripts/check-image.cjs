const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

async function check() {
  const {documentPhoto, ocrImage} = await import("./document-image.mjs");
  const magick = (...args) => execFileSync("magick", args, { timeout: 15000 });
  for (const codec of ["JPEG", "PNG", "WEBP"]) {
    const input = magick("-size","720x640","gradient:white-blue",codec+":-");
    const photo = await documentPhoto(input,600);
    assert.ok(photo && photo[0]===255 && photo[1]===216, codec + " failed to convert");
    const png = await ocrImage(photo);
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.equal(png.readUInt32BE(16),720);
    assert.equal(png.readUInt32BE(20),640);
    if (codec==="PNG" && process.argv.includes("--ocr")) {
      for (const angle of [0,90,180,270]) {
        const rotated = await ocrImage(photo,0,angle);
        const width = angle%180 ? 640 : 720;
        assert.equal(rotated.readUInt32BE(16),width);
        assert.equal(rotated.readUInt32BE(20),1360-width);
        const restored = execFileSync("magick",["png:-","-rotate",String(-angle),"-depth","8","gray:-"],{input:rotated});
        assert.ok(restored.equals(execFileSync("magick",["png:-","-depth","8","gray:-"],{input:png})));
      }
      const tsv = execFileSync("tesseract",["stdin","stdout","--tessdata-dir",".tessdata","-l","fas","--psm","6","-c","tessedit_create_tsv=1","-c","tessedit_create_txt=0"],
        { input:png, timeout:18000, env:{PATH:process.env.PATH,OMP_THREAD_LIMIT:"1"} });
      assert.match(tsv.toString(),/^level\tpage_num/);
    }
    assert.equal(await documentPhoto(input,800),null);
  }
  assert.equal(await documentPhoto(Buffer.from("not a photo"),600),null);
  assert.equal(await documentPhoto(Buffer.from([255,216,255,1,1]),600),null);
  console.log("Soul image check OK", process.argv.includes("--ocr") ? "with Persian OCR" : "JPEG PNG WebP");
}
check().catch(err=>{console.error(err);process.exitCode=1;});
