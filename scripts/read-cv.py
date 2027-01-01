"""Isolated local extractor. Never follows document links or executes macros."""
import io, os, re, sys, tempfile, subprocess, resource, zipfile
from xml.etree import ElementTree as ET
from pathlib import Path

for kind, limit in [(resource.RLIMIT_AS, 384*1024**2), (resource.RLIMIT_CPU, 30),
                    (resource.RLIMIT_FSIZE, 16*1024**2)]:
    resource.setrlimit(kind,(limit,limit))

def run(*args, data=None):
    with tempfile.TemporaryFile() as out:
        subprocess.run(args, input=data, stdout=out, stderr=subprocess.DEVNULL,
                       check=True, timeout=32)
        out.seek(0)
        return out.read(12*1024**2)

def scan(data):
    base = Path('.tessdata').resolve()
    opt = ['--tessdata-dir', str(base)] if (base/'fas.traineddata').exists() else []
    return run('tesseract','stdin','stdout', *opt, '-l','fas+eng',data=data).decode()

def extract(ext,data):
    if ext=='txt':
        if b'\0' in data: raise ValueError()
        return data.decode('utf-8-sig')
    if ext=='docx':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            info=z.getinfo('word/document.xml')
            if info.file_size>4000000 or any(i.lower().endswith('vbaproject.bin') for i in z.namelist()):
                raise ValueError()
            xml=z.read(info).decode('utf-8-sig')
            if '<!' in xml: raise ValueError()
            root=ET.fromstring(xml)
            return '\n'.join(''.join(n.text or '' for n in p.iterfind('.//{*}t')) for p in root.iterfind('.//{*}p'))
    if ext=='pdf':
        pages=run('pdftotext','-layout','-f','1','-l','10','-','-',data=data).decode().split('\f')
        if pages and not pages[-1].strip(): pages.pop()
        for i,page in enumerate(pages[:5] or ['']):
            if len(page.strip())>=32: continue
            image=run('pdftoppm','-scale-to','1900','-gray','-singlefile','-f',str(i+1),'-',data=data)
            value=scan(image)
            if not pages: return value
            if len(value.strip())>len(page.strip()): pages[i]=value
        return '\n'.join(pages)
    if ext in ('jpg','jpeg','png'): return scan(data)
    raise ValueError()

if __name__=='__main__':
    text=extract(sys.argv[1],sys.stdin.buffer.read(5242881))
    print(re.sub(r'[\x00-\x08\x0b-\x1f\u202a-\u202e\u200e\u200f]', ' ',text)[:60000])
