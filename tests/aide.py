"""Le « ? » de Confrontation et le guide (82-aide.js, beta/guide) : la bonne aide pour ce qui est à l'écran, un seul « retour », la fiche en cours intacte, hors ligne ;
puis le guide lui-même : mots de l'appli toujours vrais, liens, captures encore ressemblantes (sinon : python3 outils/guide-images.py)."""
from base import *
import base,re,shutil,subprocess,html,glob
from PIL import Image,ImageChops,ImageStat
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f'  -> {str(x)[:600]}'))
c=lire('confrontation.py'); bloc=lambda n:re.search(rf'^{n}="""(.*?)"""',c,re.S|re.M)[1]; FILL,DR=bloc('FILL'),bloc('DR'); G=os.path.join(DEPOT,'beta','guide')
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
def tap(p,s,w=350): p.locator(s).first.tap(); p.wait_for_timeout(w)
titre=lambda p:p.locator('.gds .nx-h b').first.inner_text() if vis(p,'.gds .nx-h b') else ''
def aide(p,s='[data-gd=ici]'): # ouvre, lit, ferme par « retour »
    tap(p,s); t=titre(p); r=p.evaluate("()=>{const x=document.querySelector('.gds .nx-p');if(!x)return 0;const r=x.getBoundingClientRect();return x.scrollWidth<=x.clientWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&x.scrollHeight<=x.clientHeight+1}"); p.go_back(); p.wait_for_timeout(300); return t if r else t+' (déborde)'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(360,740),(320,640),(720,1081),(1280,800)):
        t=f'{w} px : '; ctx,p,e=opened(b,'calme',w,h); p.evaluate(DR); p.evaluate(FILL); p.wait_for_timeout(1500); p.evaluate('scrollTo(0,0)')
        q=p.locator('.gd-r .gd-q').bounding_box(); T(t+'le « ? » est visible, assez grand, rien ne déborde',q and min(q['width'],q['height'])>=40 and q['x']+q['width']<=w and p.evaluate('document.documentElement.scrollWidth')<=w,q)
        a=aide(p); T(t+'traits lus : aide « C’est bien ça »',a=='Le graphique' and p.evaluate('gdHere()')=='lu',a)
        tap(p,'[data-cf-fix]',500); T(t+'questions : l’aide change avec l’écran',p.evaluate('gdHere()')=='fx' and aide(p)=='Le graphique')
        n0=p.evaluate("()=>{window.__moi=1;return [$('tFx').value,curPage,pTab,trades.length].join('|')}")
        p.evaluate("scrollTo(0,0)"); tap(p,'[data-gd=ici]'); p.screenshot(path=f'aide-{w}.png'); tap(p,'[data-gd-full]',900); f=next((x for x in p.frames if '/guide/' in x.url),None)
        T(t+'la fiche complète s’ouvre par-dessus, au bon endroit',f and abs(f.evaluate("document.getElementById('graphique').getBoundingClientRect().top")-64)<30 and f.evaluate('document.documentElement.scrollWidth')<=w,f and f.evaluate("document.getElementById('graphique').getBoundingClientRect().top"))
        if f:
            f.evaluate("document.querySelector('.toc a[href=\"#miroir\"]').click()"); p.wait_for_timeout(1800); T(t+'un raccourci du guide défile',abs(f.evaluate("document.getElementById('miroir').getBoundingClientRect().top")-64)<30); p.screenshot(path=f'guide-{w}.png')
        p.go_back(); p.wait_for_timeout(400); T(t+'un seul « retour » rend la fiche, telle quelle, sans recharger',not vis(p,'.gds') and p.evaluate("()=>window.__moi+'~'+[$('tFx').value,curPage,pTab,trades.length].join('|')")=='1~'+n0)
        p.evaluate("()=>{fxWrite('t',{v:2,el:['sr'],d:{sr:{ut:'D1',n:'1'}},tr:'with',play:'court'});fxRender('t');CF.open='';updatePrepareStatus();cfEnd()}"); p.wait_for_timeout(1000); T(t+'dans le verdict : le « ? » sur la couleur',vis(p,'.gd-v>.gd-w') and aide(p,'.gd-v>.gd-w')=='Ce que dit le verdict')
        p.evaluate("()=>{fxWrite('t',{v:2,el:['sr'],d:{sr:{ut:'D1',n:'1'}},tr:'against',to:'far',play:'court'});fxRender('t');updatePrepareStatus()}"); p.wait_for_timeout(700); T(t+'… en orange aussi',vis(p,'#cfExc>.gd-w') and not vis(p,'.gd-v>.gd-w') and p.evaluate("()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#cfExcT'));return r.getBoundingClientRect().right<=document.querySelector('#cfExc>.gd-w').getBoundingClientRect().left+7}")); p.screenshot(path=f'exc-{w}.png'); T(t+'aucune erreur',not e,e[:3]); ctx.close()
    # moment à risque : chaque carte a son aide, et l'aide ne souffle pas la réponse
    ctx,p,e=opened(b,'perte',448,923); p.evaluate(FILL); p.wait_for_timeout(1000); D={}
    for k in ('head','loss','life'): p.evaluate("k=>{CF.open=k;cfSync();scrollTo(0,0)}",k); p.wait_for_timeout(200); D[k]=aide(p)
    T('une aide par carte',D=={'head':'Ta tête','loss':'Si ça tourne mal','life':'Ton temps de vie'},D); x=p.evaluate("GD.head()[1]+GD.loss()[1]+GD.mir()[1]"); T('l’aide ne souffle aucune réponse',not re.search(r'revanche|ennui|impatien|peur|je suis mon plan|c’est franc|répond[a-z]* (oui|non)',x,re.I),x)
    p.evaluate("CF.open='fx';cfSync();scrollTo(0,0)"); p.route('**/guide/**',lambda r:r.abort()); tap(p,'[data-gd=ici]'); tap(p,'[data-gd-full]',600); T('pas de réseau, fiche jamais ouverte : dit, et l’aide reste',vis(p,'.gds .nx-p') and 'pas encore' in p.inner_text('body')); T('… le bouton revient',p.locator('[data-gd-full]').is_enabled()); ctx.close()
    # la version publiée, hors ligne : lire le guide ne prend pas la place de l'appli
    P='/tmp/pub-aide'; shutil.rmtree(P,ignore_errors=True); shutil.copytree(DEPOT,P,ignore=shutil.ignore_patterns('.git')); subprocess.check_output([sys.executable,'outils/publier-beta.py'],cwd=P); r=subprocess.run([sys.executable,'-c',"import re,os;s=open('sw.js').read();L=re.findall(r\"'(\\./guide/[^']+)'\",s);print(len(L),all(os.path.exists(x) for x in L))"],cwd=P,capture_output=True,text=True).stdout.split(); T('publiée : le guide entier est gardé pour le hors-ligne',r==[str(sum(len(F) for _,_,F in os.walk(G))),'True'],r)
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k): super().__init__(*a,directory=P,**k)
        def log_message(s,*a): pass
    s2=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=s2.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{s2.server_port}/'
    ctx=b.new_context(viewport={'width':448,'height':923}); p=ctx.new_page(); p.goto(U); p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); p.wait_for_timeout(2500); p.reload(); p.wait_for_timeout(1200); p.goto(U+'guide/confrontation.html'); p.wait_for_timeout(700); s2.shutdown(); s2.server_close(); ctx.set_offline(True)
    p.goto(U+'guide/confrontation.html'); T('hors ligne : le guide s’ouvre',p.locator('#verdict').count()==1); p.goto(U); p.wait_for_timeout(900); T('hors ligne : l’appli s’ouvre encore après avoir lu le guide',p.locator('#prepare').count()==1 and p.locator('#verdict').count()==0,p.title()); ctx.close(); b.close()
# le guide dit-il encore vrai ?
norm=lambda s:re.sub(r'\s+',' ',s.replace('\u00a0',' ').replace("'",'’')).strip()
code=norm(html.unescape(re.sub(r'</?(?:b|small)[^>]*>','',''.join(open(f,encoding='utf-8').read() for f in glob.glob(os.path.join(DEPOT,'beta/js/*.js')) if '82-aide' not in f)+open(os.path.join(DEPOT,'beta/index.html'),encoding='utf-8').read())))
for f in sorted(glob.glob(G+'/*.html')):
    s=open(f,encoding='utf-8').read(); n=os.path.basename(f); Q=[norm(html.unescape(x)) for x in re.findall(r'<b class="q">(.*?)</b>',s)]; T(f'{n} : les {len(Q)} mots de l’appli cités existent toujours',not [x for x in Q if x not in code],[x for x in Q if x not in code])
    ids=set(re.findall(r'id="([^"]+)"',s)); L=re.findall(r'(?:href|src)="([^"]+)"',s); T(f'{n} : tous les liens mènent quelque part',not [x for x in L if (x[1:] not in ids if x[0]=='#' else not os.path.exists(os.path.join(G,x)))],L)
s=open(G+'/confrontation.html',encoding='utf-8').read(); j=open(os.path.join(DEPOT,'beta/js/82-aide.js'),encoding='utf-8').read(); A=re.findall(r"'([a-z]+)'\],?\n",j); T('chaque « ? » mène à un endroit qui existe',len(A)==7 and all(f'id="{a}"' in s for a in A),A)
N='/tmp/essais/guide-neuf'; shutil.rmtree(N,ignore_errors=True); r=subprocess.run([sys.executable,os.path.join(DEPOT,'outils/guide-images.py')],env={**os.environ,'GUIDE_IMG':N},capture_output=True,text=True); T('les captures se refont toutes',r.returncode==0,r.stderr[-500:]+r.stdout[-300:])
for f in sorted(glob.glob(G+'/img/*.png')):
    n=os.path.basename(f); k=os.path.join(N,n)
    if not os.path.exists(k): T(f'{n} : capture sans recette',0); continue
    a,z=Image.open(f).convert('L'),Image.open(k).convert('L'); d=abs(a.height-z.height)/a.height; S=(56,max(1,round(56*a.height/a.width))); e=ImageStat.Stat(ImageChops.difference(a.resize(S,Image.BOX),z.resize(S,Image.BOX))).mean[0]
    T(f'{n} : ressemble encore à l’écran',d<=.02 and e<3,f'hauteur {a.height} → {z.height}, écart {e:.1f} : relancer outils/guide-images.py')
print(f'\n{sum(R)}/{len(R)}'); sys.exit(0 if all(R) else 1)
