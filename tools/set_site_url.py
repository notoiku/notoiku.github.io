from pathlib import Path
from urllib.parse import urlsplit
import sys,re,html
root=Path(__file__).resolve().parent.parent
new=sys.argv[1].rstrip('/')+'/'
if urlsplit(new).scheme!='https' or not urlsplit(new).netloc:raise SystemExit('HTTPSの公開URLを指定してください')
for f in root.glob('*.html'):
    text=f.read_text(encoding='utf-8')
    old=re.search(r'<link rel="canonical" href="([^"]+)"',text)
    if not old:continue
    canonical=old[1]
    oldbase=canonical if f.name=='index.html' else canonical.rsplit('/',1)[0]+'/'
    text=text.replace(oldbase,new)
    # Old Sites uses extensionless canonical URLs; the export uses .html files.
    for name in sorted([p.name for p in root.glob('*.html')],key=len,reverse=True):
        oldurl=new+('' if name=='index.html' else name.removesuffix('.html'))
        target=new+('' if name=='index.html' else name)
        text=re.sub(re.escape(oldurl)+r'(?=["\s<])',lambda m:target,text)
    text=text.replace(oldbase+'assets/',new+'assets/').replace(oldbase+'media/',new+'media/')
    f.write_text(text,encoding='utf-8')
urls=[new+('' if f.name=='index.html' else f.name) for f in sorted(root.glob('*.html'))]
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+html.escape(u)+'</loc></url>' for u in urls)+'</urlset>\n',encoding='utf-8')
(root/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+new+'sitemap.xml\n',encoding='utf-8')
print('Updated site URLs:',new)
