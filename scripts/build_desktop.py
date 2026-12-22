"""Build the public offline page and Java launcher with Python 3.9+ and JDK 17+."""
from pathlib import Path
import base64, hashlib, re, shutil, subprocess, sys, tempfile, zipfile

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root / 'dist'
out.mkdir(parents=True, exist_ok=True)
page = out / 'Step3-Trainer.html'
app = out / 'Step3-Trainer.jar'
bundle = out / 'Step3-Offline.zip'
html = (root/'index.html').read_text(encoding='utf8')
# The release link is only useful on the hosted page.
html = re.sub(r'      <a class="study-return" href="https://github.com/Kays3/step3-trainer-public/releases/[^"]+">[^<]+</a>\n', '', html)
# Allow only the public edition's static dependencies.
for asset in ('visual-lab.css','study-pages.css','practice-bank.js','visual-lessons.js','visual-model.js','visual-lab.js'):
    style = asset.endswith('.css')
    tag = 'style' if style else 'script'
    body = (root/'assets'/asset).read_text(encoding='utf8')
    if '</'+tag in body.lower():
        raise ValueError('Cannot safely inline '+asset)
    pattern = (r'<link rel="stylesheet" href="' if style else r'<script src="') + 'assets/' + re.escape(asset) + r'(?:\?v=\d+)?"' + ('>' if style else '></script>')
    html, count = re.subn(pattern,lambda _: f'<{tag}>{body}</{tag}>',html)
    if count != 1:
        raise ValueError('Check reference to '+asset)
html = html.replace('assets/reef-study.webp','data:image/webp;base64,'+base64.b64encode((root/'assets/reef-study.webp').read_bytes()).decode())
for name, mime in [('astra-sea.gif','image/gif'), ('astra-still.jpg','image/jpeg')]:
    html = html.replace('"assets/'+name,'"data:'+mime+';base64,'+base64.b64encode((root/'assets'/name).read_bytes()).decode())
for name in re.findall(r'src="(assets/gallery/[a-z]+[.]jpg)"',html):
    html = html.replace(name,'data:image/jpeg;base64,'+base64.b64encode((root/name).read_bytes()).decode())
if re.search(r"""["'(]assets/""",html) or 'step3_public_progress_v1' not in html or '/api/trainer-sync' in html:
    raise ValueError('Expected a self-contained public trainer')
page.write_bytes(html.encode())
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    shutil.copyfile(page, work/'trainer.html')
    shutil.copyfile(root/'LICENSE', work/'LICENSE')
    subprocess.run(['javac','--release','17','-d',tmp,str(root/'scripts/desktop/Step3Trainer.java')],check=True)
    subprocess.run(['jar','--create','--file',str(app),'--main-class','Step3Trainer','-C',tmp,'.'],check=True)
    for _ in range(2):
        subprocess.run(['java','-Duser.home='+str(work/'test profile'),'-jar',str(app),'--extract-only'],check=True)
    if (work/'test profile/.step3-trainer-public/index.html').read_bytes()!=page.read_bytes():
        raise ValueError('Extracted page differs from offline build')
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
    for path in (page,app,root/'LICENSE',root/'PHOTOS.md',root/'scripts/desktop/START.txt'):
        z.write(path,path.name)
    if z.testzip(): raise ValueError('Archive integrity check failed')
(out/'SHA256SUMS').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n' for p in (page,app,bundle)))
