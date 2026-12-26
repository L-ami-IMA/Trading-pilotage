# Propositions de nom et de logo du 26/12 (Cran, Sang-froid, À froid) : dessine la planche /tmp/noms-et-logos.png. Rien de choisi : à lui de décider.
import math
from playwright.sync_api import sync_playwright
def arc(cx,cy,r,a,b):
    p=lambda t:(cx+r*math.cos(math.radians(t)),cy+r*math.sin(math.radians(t))); x,y=p(a); X,Y=p(b); return f'M{x:.2f} {y:.2f}A{r} {r} 0 {1 if (b-a)%360>180 else 0} 1 {X:.2f} {Y:.2f}'
G='<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3356"/><stop offset="1" stop-color="#0a1322"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7df0c0"/><stop offset="1" stop-color="#2fb37e"/></linearGradient><linearGradient id="ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f2ff"/><stop offset="1" stop-color="#5aa9f5"/></linearGradient></defs><rect width="512" height="512" fill="url(#bg)"/>'
# CRAN : l'anneau de l'Accueil ouvert en C, trois crans, une bougie posée dans l'ouverture
r=138; segs=[(52,125),(143.5,216.5),(235,308)]
cran=G+"<g transform=\"translate(21 0)\">"+''.join(f'<path d="{arc(238,256,r,a,b)}" fill="none" stroke="url(#gr)" stroke-width="54" stroke-linecap="butt"/>' for a,b in segs)+'<path d="M366 146V366" stroke="#fff" stroke-width="15" stroke-linecap="round"/><rect x="336" y="192" width="60" height="128" rx="13" fill="#fff"/></g>'
# SANG-FROID : une goutte froide, une bougie dedans
sang=G+'<path d="M256 84C320 170 378 232 378 302a122 122 0 0 1-244 0C134 232 192 170 256 84Z" fill="url(#ic)"/><path d="M256 214V386" stroke="#0d1c33" stroke-width="15" stroke-linecap="round"/><rect x="226" y="252" width="60" height="98" rx="13" fill="#0d1c33"/>'
# À FROID : un flocon fait de bougies
fl=''.join(f'<g transform="rotate({k*60} 256 256)"><path d="M256 238V86" stroke="#a9d6ff" stroke-width="15" stroke-linecap="round"/><rect x="230" y="{118 if k%2==0 else 136}" width="52" height="{80 if k%2==0 else 58}" rx="12" fill="{"#fff" if k%2==0 else "#6db7f7"}"/></g>' for k in range(6))
froid=G+fl+'<circle cx="256" cy="256" r="21" fill="#fff"/>'
L=[('cran',cran,'Cran','Avoir du cran. Monter d’un cran. Le cran de sûreté.'),('sang',sang,'Sang-froid','La qualité que l’appli travaille, dite telle quelle.'),('froid',froid,'À froid','Décider à froid, exécuter ensuite.')]
svg=lambda c,s,k,rr=.225:f'<svg viewBox="0 0 512 512" width="{s}" height="{s}" style="border-radius:{s*rr}px;display:block;flex:none">{c.replace("url(#","url(#"+k).replace("id=\"","id=\""+k)}</svg>'
import base64; old=base64.b64encode(open('/home/claude/trading-pilotage/icon-512.png','rb').read()).decode()
rows=''.join(f'<section><div class="top">{svg(c,196,k+str(i))}<div><em>{i+1}</em><h1>{n}</h1><p>{t}</p></div></div></section>' for i,(k,c,n,t) in enumerate(L))
home=f'<div class="ph"><figure><img src="data:image/png;base64,{old}"><figcaption>Trading</figcaption><i>aujourd’hui</i></figure>'+''.join(f'<figure>{svg(c,108,"h"+k,.5)}<figcaption>{n}</figcaption><i>&nbsp;</i></figure>' for k,c,n,t in L)+'</div>'
html=f'<style>*{{box-sizing:border-box}}body{{margin:0;width:900px;padding:44px 44px 50px;background:#0b1320;color:#fff;font-family:Inter,sans-serif}}section{{padding:26px 28px;margin-bottom:20px;border-radius:34px;background:#16243a}}.top{{display:flex;gap:36px;align-items:center}}.top div{{position:relative;flex:1}}em{{position:absolute;right:0;top:0;font-style:normal;font-size:26px;font-weight:700;color:#8ea2bb}}h1{{margin:0;font-size:74px;font-weight:800;letter-spacing:-.035em}}p{{margin:10px 0 0;font-size:27px;line-height:1.35;color:#c3d1e3}}.ph{{display:flex;justify-content:space-between;padding:34px 34px 22px;border-radius:34px;background:linear-gradient(135deg,#56657d,#2c3a52)}}figure{{margin:0;width:170px;display:grid;justify-items:center;gap:12px}}figure img{{width:108px;height:108px;border-radius:50%}}figcaption{{font-size:24px;font-weight:600}}figure i{{font-style:normal;font-size:19px;color:#c3d1e3;margin-top:-8px}}</style>{rows}{home}'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); p=b.new_page(viewport={'width':900,'height':1100},device_scale_factor=1.4); p.set_content(html); p.wait_for_timeout(300); p.screenshot(path='/tmp/noms-et-logos.png',full_page=True); b.close()
