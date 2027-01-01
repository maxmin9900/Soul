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
import base64, hashlib, json, pathlib, subprocess, sys
root=pathlib.Path(sys.argv[1])
locks=[]
for path in ('docker/ai/package-lock.json','package-lock.json'):
    deps=json.loads((root/path).read_bytes())['packages']
    if not all(v.get('integrity','').startswith('sha512-') and v.get('resolved','').startswith('https://registry.npmjs.org/') for k,v in deps.items() if k):
        sys.exit('Unexpected lockfile sources. No changes applied.')
    locks.append(deps)
pkg=locks[0]['node_modules/esbuild']
hosts=['registry.yarnpkg.com','registry.npmjs.org','registry.npmmirror.com']
good=[]
for host in hosts:
    url=pkg['resolved'].replace('registry.npmjs.org',host)
    run=subprocess.run(['curl','-4','--proto','=https','--proto-redir','=https','-fsSL','--connect-timeout','5','--max-time','15','--max-filesize','2000000',url],stdout=subprocess.PIPE)
    if run.returncode==0 and 'sha512-'+base64.b64encode(hashlib.sha512(run.stdout).digest()).decode()==pkg['integrity']:
        print('Verified npm tarball:',host,flush=True)
        good.append(host)
    else:
        print('Host probe failed:',host,flush=True)
if not good:
    sys.exit('No verified npm download on host. Stopped before applying upgrade.')
hosts=good+[h for h in hosts if h not in good]
recipe=(root/'Dockerfile').read_text()
for stage in ('ai','runner'):
    start=recipe.index('RUN --mount=',recipe.index(' AS '+stage+'\n'))
    end=recipe.index('\n',recipe.index('npm ci ',start))
    chunk=recipe[start:end]
    line=chunk[chunk.rindex('\n')+1:]
    opts=line.split('npm ci ',1)[1].split(';',1)[0].replace('--cache=/build/cache','')
    assert line.endswith('; '+chr(92))
    steps=[
        'export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt npm_config_cache=/npm-cache;',
        'installed=no;',
        'for host in '+' '.join(hosts)+'; do',
        'echo "Installing locked dependencies via $host";',
        'if npm ci '+opts+' --registry="https://$host/" --replace-registry-host=npmjs --strict-ssl=true --prefer-offline --fetch-timeout=60000 --fetch-retries=1 --fetch-retry-mintimeout=2000 --loglevel=http; then installed=yes; break; fi;',
        'done;',
        'test "$installed" = yes;'
    ]
    sep=' '+chr(92)+'\n    '
    chunk=chunk.replace('RUN --mount=', 'RUN --mount=type=cache,id=soul-ats09-'+stage+',target=/npm-cache,sharing=locked'+sep+'--mount=',1)
    recipe=recipe[:start]+chunk[:-len(line)]+'    '+sep.join(steps)+' '+chr(92)+recipe[end:]
(root.parent/'Dockerfile.retry').write_text(recipe)
up=root/'deploy/update.sh'
s=up.read_text()
needle='docker buildx build --builder soul-builder'
assert s.count(needle)==2
up.write_text(s.replace(needle,needle+' --file "$release/../Dockerfile.retry"'))
PYTHON
bash -n "$release/soul/deploy/update.sh"
cd /root/files2/soul
backup=$(mktemp /root/files2/soul-before-ats09.XXXXXX)
docker compose exec -T db sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup"
docker compose exec -T db pg_restore -l < "$backup" >/dev/null
ls -lh "$backup"
bash "$release/soul/deploy/update.sh" --apply
docker compose ps
