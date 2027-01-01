#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /root/files2
echo "952dea9bcf86fef551a42d8ea6317ee50862b4df03598c85277b143b655e2bea  Soul-ATS-09.zip" | sha256sum --check -
release=$(mktemp -d /root/files2/soul-release.XXXXXX)
unzip -q Soul-ATS-09.zip -d "$release"
echo "Release $release"
bash "$release/soul/deploy/update.sh" --check
# Keep the verified release Dockerfile unchanged. Use a separate build recipe for this run.
python3 - "$release/soul" <<'PYTHON'
import pathlib, sys
root=pathlib.Path(sys.argv[1])
(root/"fetch09.py").write_text(r"""# Verify the ATS 09 npm cache and repair individual missing tarballs.
import base64, concurrent.futures, hashlib, json, os, pathlib, shutil, tempfile, time
from urllib.request import urlopen, Request
from urllib.parse import urlparse
P = pathlib.Path
cache = P(os.environ["npm_config_cache"]) / "_cacache/content-v2/sha512"
seed = P(__file__).parent / "ats09-supply"
hosts = ("registry.npmjs.org", "registry.yarnpkg.com", "registry.npmmirror.com")
deps = json.loads(P("package-lock.json").read_text())["packages"]
wanted = {}
for path, v in deps.items():
    if not path or "linux" not in v.get("os",["linux"]) or "x64" not in v.get("cpu",["x64"]):
        continue
    name = path.split("node_modules/")[-1]
    if v.get("optional") and (name.startswith("@emnapi/") or name in {"@img/sharp-wasm32","@napi-rs/wasm-runtime","@tybys/wasm-util"}):
        continue
    if not v["integrity"].startswith("sha512-") or not v["resolved"].startswith("https://registry.npmjs.org/"):
        raise SystemExit("Unexpected lock entry "+path)
    digest = base64.b64decode(v["integrity"][7:], validate=True).hex()
    if len(digest)!=128: raise SystemExit("Invalid SHA512 "+path)
    wanted[digest] = (name+"@"+v["version"],urlparse(v["resolved"]).path,cache/digest[:2]/digest[2:4]/digest[4:])
def check(path,key):
    if not path.is_file(): return False
    h=hashlib.sha512()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(262144),b""): h.update(chunk)
    return h.hexdigest()==key
missing = [k for k,(_,_,dest) in wanted.items() if not check(dest,k)]
print("ATS09 cache: %d verified, %d missing"%(len(wanted)-len(missing),len(missing)),flush=True)
def fetch(key):
    name,path,dest=wanted[key]
    dest.parent.mkdir(parents=True,exist_ok=True)
    supplied=seed/path.rsplit("/",1)[-1]
    if check(supplied,key):
        with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as temp:
            with supplied.open("rb") as src: shutil.copyfileobj(src,temp)
        os.replace(temp.name,dest)
        return True
    for host in hosts*2:
        print("GET",name,host,flush=True)
        tmp=None
        try:
            t=time.monotonic()
            req=Request("https://"+host+path,headers={"User-Agent":"npm/10.9.9","Accept-Encoding":"identity"})
            with urlopen(req,timeout=22) as r, tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as out:
                tmp=P(out.name)
                if r.status!=200 or not r.url.startswith("https://"): raise ValueError("unexpected response")
                while True:
                    data=r.read1(262144)
                    if not data: break
                    out.write(data)
                    if out.tell()>200*1024**2 or time.monotonic()-t>240: raise TimeoutError("transfer limit")
            if not check(tmp,key): raise ValueError("checksum mismatch")
            os.replace(tmp,dest)
            print("Verified",name,flush=True)
            return True
        except Exception as e:
            print("Retry",name,host,str(e)[:120],flush=True)
        finally:
            if tmp: tmp.unlink(missing_ok=True)
    return False
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    failed=[k for k,ok in zip(missing,pool.map(fetch,missing)) if not ok]
for key in failed:
    print("MISSING https://registry.npmjs.org"+wanted[key][1],flush=True)
if failed: raise SystemExit("ATS09 package download incomplete. Verified downloads retained.")
print("ATS09 verified npm cache ready",flush=True)
""")
recipe=(root/'Dockerfile').read_text()
ai="""FROM node:22-alpine AS ai
WORKDIR /app
COPY scripts/ai-service.mjs ./scripts/ai-service.mjs
COPY src/server/ai/jd.ts src/server/ai/resume.ts ./src/server/ai/
RUN chmod 755 /app /app/scripts /app/src /app/src/server /app/src/server/ai && chmod 644 /app/scripts/ai-service.mjs /app/src/server/ai/jd.ts /app/src/server/ai/resume.ts
USER node
RUN node --experimental-strip-types --input-type=module -e "import {generateJD} from './src/server/ai/jd.ts'; import {analyzeResume} from './src/server/ai/resume.ts'; if(typeof generateJD!=='function'||typeof analyzeResume!=='function') process.exit(1)"
CMD ["node","--experimental-strip-types","/app/scripts/ai-service.mjs"]

"""
recipe=ai+recipe[recipe.index("FROM node:22-alpine AS migrator"):]
# Only prune tsx and its private esbuild tree from disposable web build inputs.
prune='const fs=require("node:fs"); for (const f of ["package.json","package-lock.json"]) {const p=JSON.parse(fs.readFileSync(f,"utf8")); const root=p.packages?p.packages[""]:p; if(!root.devDependencies.tsx) throw Error("Unexpected ATS 09 dependencies"); delete root.devDependencies.tsx; if(p.packages) for(const k of Object.keys(p.packages)) if(k==="node_modules/tsx"||k==="node_modules/esbuild"||k.startsWith("node_modules/@esbuild/"))delete p.packages[k]; fs.writeFileSync(f,JSON.stringify(p));}'
for stage in ('runner',):
    start=recipe.index('RUN --mount=',recipe.index(' AS '+stage+'\n'))
    end=recipe.index('\n',recipe.index('npm ci ',start))
    chunk=recipe[start:end]
    line=chunk[chunk.rindex('\n')+1:]
    opts=line.split('npm ci ',1)[1].split(';',1)[0].replace('--cache=/build/cache','')
    assert line.endswith('; '+chr(92))
    steps=[
        "node -e '"+prune+"';",
        'export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt npm_config_cache=/npm-cache;',
        'python3 -u /repo/fetch09.py;',
        'npm ci '+opts+' --offline --foreground-scripts --no-update-notifier;',
    ]
    sep=' '+chr(92)+'\n    '
    chunk=chunk.replace('RUN --mount=', 'RUN --mount=type=cache,id=soul-ats09-'+stage+',target=/npm-cache,sharing=locked'+sep+'--mount=type=cache,id=soul-ats09-prisma,target=/root/.cache/prisma,sharing=locked'+sep+'--mount=',1)
    recipe=recipe[:start]+chunk[:-len(line)]+'    '+sep.join(steps)+' '+chr(92)+recipe[end:]
(root.parent/'Dockerfile.native09').write_text(recipe)
up=root/'deploy/update.sh'
s=up.read_text()
needle='docker buildx build --builder soul-builder'
assert s.count(needle)==2
up.write_text(s.replace(needle,needle+' --file "$release/../Dockerfile.native09"'))
PYTHON
bash -n "$release/soul/deploy/update.sh"
echo "ATS09 cache repair + offline npm install"
if [[ -d /root/files2/ats09-supply ]]; then
    mkdir -p "$release/soul/ats09-supply"
    find /root/files2/ats09-supply -maxdepth 1 -type f -name '*.tgz' -exec cp -- {} "$release/soul/ats09-supply/" \;
fi
cd /root/files2/soul
backup=$(mktemp /root/files2/soul-before-ats09.XXXXXX)
docker compose exec -T db sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup"
docker compose exec -T db pg_restore -l < "$backup" >/dev/null
ls -lh "$backup"
bash "$release/soul/deploy/update.sh" --apply
docker compose ps
