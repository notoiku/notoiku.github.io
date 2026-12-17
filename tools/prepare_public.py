from pathlib import Path
import shutil
root=Path(__file__).resolve().parent.parent
out=root/'_site'
if out.exists():shutil.rmtree(out)
out.mkdir()
for f in root.glob('*.html'):shutil.copy2(f,out/f.name)
for name in ('assets','media'):
    shutil.copytree(root/name,out/name)
for name in ('robots.txt','sitemap.xml','CNAME'):
    if (root/name).exists():shutil.copy2(root/name,out/name)
(out/'.nojekyll').touch()
print('Public directory:',out)
