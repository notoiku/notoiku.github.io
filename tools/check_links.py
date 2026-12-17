from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import re
root=Path(__file__).resolve().parent.parent
errors=[]
def check(ref,base):
    u=urlsplit(ref)
    if u.scheme or u.netloc or not u.path:return
    p=(base.parent/unquote(u.path)).resolve()
    if not p.is_file():errors.append(str(base.relative_to(root))+': '+ref)
class Parser(HTMLParser):
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if d.get('rel')=='canonical':return
        for key in ('src','href','poster','action','data-src'):
            if d.get(key):check(d[key],self.file)
        for item in d.get('srcset','').split(','):
            if item.strip():check(item.strip().split()[0],self.file)
p=Parser()
for f in root.glob('*.html'):p.file=f;p.feed(f.read_text(encoding='utf-8'))
for f in (root/'assets').rglob('*.css'):
    for ref in re.findall(r'url\(\s*[\'"]?([^\)\'"\s]+)',f.read_text(encoding='utf-8')):check(ref,f)
if errors:raise SystemExit('\n'.join(errors))
print('OK: all local HTML/CSS references exist')
