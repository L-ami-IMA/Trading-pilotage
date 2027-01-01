#!/usr/bin/env python3
"""Refait toutes les captures du guide (beta/guide/img) d'un coup : python3 outils/guide-images.py
À relancer dès qu'un écran montré dans le guide change ; tests/aide.py dit quand une capture ne correspond plus.
Tout est inventé (faux cTrader, fausses fiches des essais) : le dépôt et la page sont publics. Jamais une vraie capture.
Les numéros sont posés sur les vrais boutons au moment de la photo : un bouton disparu arrête le script au lieu de laisser une image fausse."""
import io, os, re, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(ICI), 'tests'))
from base import *
from PIL import Image
DEST = os.environ.get('GUIDE_IMG') or os.path.join(DEPOT, 'beta', 'guide', 'img'); os.makedirs(DEST, exist_ok=True)
c = lire('confrontation.py'); bloc = lambda n: re.search(rf'^{n}="""(.*?)"""', c, re.S | re.M)[1]; FILL, DR = bloc('FILL'), bloc('DR')
NUM = """L=>{document.querySelectorAll('.gdn').forEach(x=>x.remove());return L.map(([n,s,dx,dy])=>{const e=[...document.querySelectorAll(s)].find(x=>x.checkVisibility());if(!e)return s;const r=e.getBoundingClientRect(),b=document.createElement('div');b.className='gdn';b.textContent=n;
 b.style.cssText=`position:fixed;z-index:99999;left:${r.left+(dx||0)-13}px;top:${r.top+(dy||0)-13}px;width:27px;height:27px;border-radius:50%;background:#fff;color:#0b1220;font:800 15px/27px Inter,system-ui;text-align:center;box-shadow:0 0 0 3px #0b1220`;document.body.append(b);return ''}).filter(Boolean)}"""

def photo(p, nom, de, a=None, nums=(), marge=10):
    """.fw-l : la phrase au hasard sous le verdict, retirée (sinon la capture change à chaque fois). de / a : premier et dernier élément montrés (sélecteurs) ; nums : (numéro, sélecteur, décalage x, y)"""
    p.evaluate("document.querySelectorAll('.toast,.beta-flag,.fw-l').forEach(x=>x.remove())")
    p.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(x=>x.checkVisibility());if(!e)throw Error('guide : introuvable '+s);const t=document.querySelector('#pTabs').offsetHeight+70;scrollTo(0,scrollY+e.getBoundingClientRect().top-t)}", de); p.wait_for_timeout(700)
    manque = p.evaluate(NUM, [list(x) for x in nums])
    if manque: sys.exit(f'{nom} : introuvable à l’écran : {manque}')
    h, b = [p.evaluate("s=>{const r=[...document.querySelectorAll(s)].find(x=>x.checkVisibility()).getBoundingClientRect();return [r.top,r.bottom]}", s) for s in (de, a or de)]
    H = p.viewport_size['height']; y0, y1 = max(0, h[0] - marge), min(H, b[1] + marge)
    if b[1] > H + 1: sys.exit(f'{nom} : dépasse l’écran ({b[1]:.0f} > {H})')
    im = Image.open(io.BytesIO(p.screenshot(clip={'x': 0, 'y': y0, 'width': 448, 'height': y1 - y0}))).convert('RGB').quantize(128, dither=0)
    f = os.path.join(DEST, nom + '.png'); im.save(f, optimize=True); print(f'{nom:8} {im.width}x{im.height} {os.path.getsize(f) // 1024} Ko'); p.evaluate("document.querySelectorAll('.gdn').forEach(x=>x.remove())")

def fixe(p, nom, y0=0, y1=923, nums=()):
    """un morceau d'écran tel quel (Accueil, graphique) ; .fw : la phrase du jour, au hasard, retirée"""
    p.evaluate("document.querySelectorAll('.toast,.beta-flag,.fw').forEach(x=>x.remove())"); p.wait_for_timeout(400); manque = p.evaluate(NUM, [list(x) for x in nums])
    if manque: sys.exit(f'{nom} : introuvable à l’écran : {manque}')
    im = Image.open(io.BytesIO(p.screenshot(clip={'x': 0, 'y': y0, 'width': 448, 'height': y1 - y0}))).convert('RGB').quantize(128, dither=0)
    f = os.path.join(DEST, nom + '.png'); im.save(f, optimize=True); print(f'{nom:8} {im.width}x{im.height} {os.path.getsize(f) // 1024} Ko'); p.evaluate("document.querySelectorAll('.gdn').forEach(x=>x.remove())")

def ouvre(b, sc, traits=False, h=1500, fiche=True):
    ctx = b.new_context(viewport={'width': 448, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', locale='fr-FR', timezone_id=FUSEAU)
    horloge(ctx); p = ctx.new_page(); p.add_init_script("try{window.__SC=JSON.parse(sessionStorage.__sc||'{}')}catch(e){}\n" + FK); p.goto(f'http://127.0.0.1:{PORT}/beta/'); p.wait_for_timeout(500); p.evaluate(SEED)
    p.evaluate("async sc=>{const s=mkSeed(sc);sessionStorage.__sc=JSON.stringify({fk:s.fk});for(const t of s.T)await dbPut('trades',t);for(const a of s.A)await dbPut('analyses',a);await dbPut('meta',s.set);if(s.ct)await dbPut('meta',s.ct)}", sc); p.reload(); p.wait_for_timeout(1800)
    if traits: p.evaluate(DR)
    if fiche: p.evaluate(FILL)
    p.wait_for_timeout(1600); return ctx, p
tap = lambda p, s, w=450: (p.locator(s).first.tap(), p.wait_for_timeout(w))
def lieu(p, passage='1'): [tap(p, s) for s in ('[data-fpt=sr]', '[data-fpd="sr|ut|D1"]', f'[data-fpd="sr|n|{passage}"]')]

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx, p = ouvre(b, 'calme', True, 923); photo(p, 'ecran', '#pTabs', 'nav', [(1, '#fxBanner', 6, -4), (2, '.gd-q', 4, 2), (3, '.fv', 4, 4), (4, '.fb', 4, 12), (5, '#ppNext', 6, 4)]); ctx.close()
    ctx, p = ouvre(b, 'calme'); tap(p, '[data-fpt=sr]'); photo(p, 'lieux', '[data-cq=fx] .fq', None, [(1, '[data-fpt=sr]', 6, 6), (2, '[data-fpp=sr]', 6, 6)])
    [tap(p, s) for s in ('[data-fpd="sr|ut|D1"]', '[data-fpd="sr|n|1"]')]; photo(p, 'plan', '[data-fxk=tr][data-fxv=with]', '#fpPlay', [(1, '[data-fxk=tr][data-fxv=with]', 8, 8), (2, '#rbFx', 8, 8), (3, '#fpPlay .ft', 8, 8)])
    tap(p, '[data-fxk=play][data-fxv=court]', 900); photo(p, 'vert', '#workTest')
    photo(p, 'miroir', '#cfMir'); ctx.close()
    ctx, p = ouvre(b, 'calme'); lieu(p); tap(p, '[data-fxk=tr][data-fxv=against]'); tap(p, '[data-fxk=to][data-fxv=far]'); tap(p, '[data-fxk=play][data-fxv=court]', 900); photo(p, 'orange', '#cfExc'); ctx.close()
    ctx, p = ouvre(b, 'calme'); lieu(p); tap(p, '[data-fxk=play][data-fxv=cas]', 900); photo(p, 'rouge', '#workTest'); ctx.close()
    ctx, p = ouvre(b, 'perte'); lieu(p); tap(p, '[data-fxk=play][data-fxv=court]', 700); tap(p, '.seg[data-for=tAnsMiss] [data-v=yes]'); photo(p, 'tete', '[data-cq=head]')

    tap(p, '#tSelfP [data-self=plan]'); p.evaluate("cfGo('loss')"); p.wait_for_timeout(500); p.fill('#tAcceptAmt', str(round(p.evaluate('expectedLosses()[0]')))); p.wait_for_timeout(300); photo(p, 'perte', '[data-cq=loss]'); ctx.close()
    # ---------- la fiche « Passer un ordre » : le ticket relié à une fiche, donc sans alerte
    TK = "T=>{ordOpen({inst:'DAX',side:1,type:'px',price:'24290',sl:'24250',tp:'24380',lot:'1',fresh:true,...T});ordRenderNew()}"
    LIGNE = """async k=>{const n=Date.now(),L=[{type:'h',id:'ge',ut:'H1',a:{p:24290,t:n-72e5},tol:5},{type:'h',id:'gs',ut:'H1',a:{p:24255,t:n-72e5},tol:5}];await cvDrLoad();CV.drAll={...CV.drAll,DAX:L};
      OT.ln={did:'ge',geo:L[0],kind:k,ut:'H1',minN:0,exp:24,slD:'40',tpD:'90',auto:false,me:1};OT.foc='price';ordRenderNew()}"""
    ctx, p = ouvre(b, 'calme', False, 923); p.evaluate("__FK.still=true"); FID = p.evaluate("trades.find(t=>!isExec(t))?.id||trades[0].id")
    def tk(foc='', **T): p.evaluate(TK, {'fid': FID, **T}); p.wait_for_timeout(1300); p.evaluate("f=>{OT.foc=f;OT.pick='';ordRenderNew()}", foc); p.wait_for_timeout(500)
    def pic(nom, nums=()): photo(p, nom, '#orPanel', None, nums, 0)
    tk(); pic('t-ticket', [(1, '.or-top .gd-q', 6, 8), (2, '.or-side.buy', 198, 2), (3, '#orTrade [data-lv=sl]', 14, 8), (4, '#orTrade [data-lv=lot]', 14, 8), (5, '#orSendBox .or-hold', 14, 6)])
    tk('price'); pic('t-entree'); p.evaluate(LIGNE, 'touch'); p.wait_for_timeout(700); pic('t-ligne', [(1, '[data-ln=kind][data-v=touch]', 8, 4), (2, '.ln-opts>div:nth-child(1) small', 72, 8), (3, '.ln-opts>div:nth-child(2) small', 146, 8)])
    tk('tp'); p.evaluate("()=>{OT.exit={...OT.exit,m:'betrail'};ordRenderNew()}"); p.wait_for_timeout(500); pic('t-sortie')
    tk('lot'); pic('t-lot'); tk(fid=''); trois(p); p.wait_for_timeout(300); pic('t-hors', [(1, '#orWarn .or-w', 4, 0), (2, '#orSendBox .or-hold', 14, 6)])
    tk(); p.evaluate("()=>{rsTk=()=>({miss:40,cost:80,left:40});ordCalc()}"); p.wait_for_timeout(300); pic('t-reserve'); ctx.close()
    # ---------- la fiche « En cours »
    ORD = re.search(r'^ORD="""(.*?)"""', lire('plusieurs.py'), re.S | re.M)[1]
    ctx, p = ouvre(b, 'live', False, 1500); p.evaluate("()=>{__FK.still=true;go('home');ordOpen({tab:'pos'})}"); p.wait_for_timeout(1800); photo(p, 'e-position', '#orPanel', None, [(1, '#orMain .ex', 210, 2), (2, '#orMain .or-pos-h .or-pl', -20, 14), (3, '#orMain .or-prule', -2, 10), (4, '#orMain [data-p-act=be]', 14, 10), (5, '#orMain .or-hold.out', 6, 4)], 0)
    tap(p, '[data-p-act=trail]', 700); photo(p, 'e-suiveur', '#orPanel .or-trp', None, (), 6); p.evaluate("()=>{OR.trp=null;ordRenderPos()}")
    p.evaluate('()=>{dayMaxPos=()=>6}'); p.evaluate(ORD); p.wait_for_timeout(900); p.evaluate("""async()=>{delete __FK.ord[907];await ordReconcile();
      const r={id:'rvx',at:Date.now(),day:todayKey(),st:'res',rank:1,inst:'DAX',symId:101,side:1,lot:3,kind:'px',exit:{m:'tp'},fid:'',duo:[],hx:null,lk:{},px:24260,sl:24190,tp:24400,stp:false,dg:2};await ctSave({orRes:{rvx:r}});RS.C=null;ML.s='';ordRenderPos()}"""); p.wait_for_timeout(1500); p.evaluate("()=>{ML.s='';ordRenderPos()}"); p.wait_for_timeout(500)
    photo(p, 'e-attentes', '#orPanel', None, (), 0); ctx.close()
    # ---------- les fiches « Bien démarrer », « Le droit d'exposition », « Le graphique », « Le robot »
    ctx, p = ouvre(b, 'calme', False, 923, False); p.evaluate("()=>{go('home');scrollTo(0,0)}"); p.wait_for_timeout(1200); fixe(p, 'b-accueil', nums=[(1, '.hd-ring', 10, 10), (2, '.hd-w', 120, 14), (3, '.hp', 8, 6), (4, '.ha-go', 12, 6), (5, '#gearBtn', 2, 6)]); ctx.close()
    ctx, p = ouvre(b, 'plein', False, 1500); p.evaluate("()=>go('evolution')"); p.wait_for_timeout(1200); photo(p, 'd-paliers', '#evStairs'); ctx.close()
    ctx, p = ouvre(b, 'calme', False, 923); p.evaluate("()=>{localStorage.cvTips=9;" + lire('traits.js') + "}"); p.evaluate("()=>{__FK.still=true;chartOpen()}"); p.wait_for_timeout(1300); p.evaluate("()=>{cvSet('DAX','H1')}"); p.wait_for_timeout(1000); p.evaluate("()=>{demoLines()}"); p.wait_for_timeout(9000)
    fixe(p, 'g-ecran', nums=[(1, '.mi-o', 98, 18), (2, '#srBtn', 142, 14), (3, '#cvMsB', -10, 14), (4, '[data-cvut="M5"]', 24, -4), (5, '#cvIb', 88, 2), (6, '.cv-scb', 2, 0), (7, '[data-cvord]', 16, 4)])
    p.evaluate("()=>{const d=cvDrList().find(x=>x.id==='ds');d.ext=0;d.fw=1;CV.sel='ds';cvDrChrome();cvDirty()}"); p.wait_for_timeout(700); fixe(p, 'g-trait', 510); p.evaluate("()=>{CV.sel=null;cvDrChrome();cvDirty()}"); tap(p, '[data-cvdraw]', 700); fixe(p, 'g-outils', 815); ctx.close()
    ctx, p = ouvre(b, 'live', False, 1500); p.evaluate("""async()=>{__FK.still=true;const n=Date.now();__FK.ord[900]={orderId:900,orderType:2,orderStatus:1,limitPrice:12000,expirationTimestamp:n+18e5,tradeData:{symbolId:101,volume:1,tradeSide:1,openTimestamp:n-2*864e5,comment:'TP-robot coeur v11',label:'TP-robot'}};
      go('home');ordOpen({tab:'pos'});await ordC();await ordReconcile();ordRenderPos()}"""); p.wait_for_timeout(1500); photo(p, 'r-etat', '.or-robot', '.ent-t'); ctx.close()
    # ---------- « L'Accueil » : pendant son absence, une ligne de chaque sorte ; puis l'endroit montré (83-montrer.js)
    ABS = """async()=>{const I='DAX';await cvDrLoad();rdBars(I,'M15');for(let i=0;i<80&&!rdBars(I,'M15');i++)await new Promise(r=>setTimeout(r,100));const B=rdBars(I,'M15'),P=9e5,now=Date.now(),from=now-9*36e5,at=new Date(now-9e8).toISOString(),n=B.length;
     const D=B.slice(-96),hi=Math.max(...D.map(b=>b.h)),lo=Math.min(...D.map(b=>b.l)),R=hi-lo,J=d=>cvReads(d,I).map(e=>mnJudge(B,t=>lnAt(e,t,I),lnTol(e),from,P,now,.2*R)),pt=(i,p)=>({t:B[Math.max(0,i)].t,p}),z={at};
     const ch=(mk,k)=>{for(let i=0;i<=600;i++){const d=mk(lo-R*.1+R*1.2*i/600),q=J(d)[0];if(q&&q.k===k&&(k!=='t'||!q.fx)&&(k!=='on'||!q.ev))return d}throw Error('guide : pas de ligne « '+k+' »')};
     CV.drAll={...CV.drAll,DAX:[ch(p=>({...z,id:'G',ut:'4H',type:'tri',a:pt(n-160,p+R*.5),b:pt(n-2,p),c:pt(n-160,p-R*1.6),d:pt(n-2,p-R*.9)}),'on'),ch(p=>({...z,id:'H',ut:'H3',type:'h',a:pt(n-120,p)}),'x'),ch(p=>({...z,id:'S',ut:'H1',type:'h',a:pt(n-90,p)}),'t'),ch(p=>({...z,id:'N',ut:'M15',type:'h',a:pt(n-40,p)}),'n')]};
     localStorage.setItem(MN_K,JSON.stringify({seen:now,from,at:now,ok:false}));localStorage.cvTips=9;go('home');$('hMorn')._h='';renderHome()}"""
    ctx, p = ouvre(b, 'calme', False, 923, False); p.evaluate(ABS); p.wait_for_timeout(900); photo(p, 'a-absence', '.mn'); tap(p, '.mn-r.x', 100); p.wait_for_function("()=>MF.q&&MF.q.t0&&performance.now()-MF.q.t0>1900", timeout=15000); p.evaluate("()=>{cvTips=()=>0;CV.tip='';const h=document.querySelector('#cvHint');h&&h.remove();document.getAnimations().forEach(a=>{const t=a.effect&&a.effect.target;if(t&&t.closest&&t.closest('#mfL'))a.pause()});clearTimeout(MF.q.end)}"); fixe(p, 'a-montre', 60, 440); ctx.close()
    ctx, p = ouvre(b, 'calme', False, 1500, False); p.evaluate("()=>{go('home');goAct()}"); p.wait_for_timeout(700); r = p.evaluate("[...document.querySelectorAll('#activation *')].filter(x=>x.checkVisibility()&&/Quelque chose à signaler/.test(x.textContent)&&!x.children.length)[0].getBoundingClientRect().top"); fixe(p, 'a-etat', 60, int(r) - 14); ctx.close()
    # ---------- « Le graphique » : normal et en grand côte à côte, puis la roue
    ctx, p = ouvre(b, 'calme', False, 923); p.evaluate("()=>{localStorage.cvTips=9;" + lire('traits.js') + "}"); p.evaluate("()=>{__FK.still=true;chartOpen()}"); p.wait_for_timeout(1300); p.evaluate("()=>{cvSet('DAX','H1')}"); p.wait_for_timeout(1000); p.evaluate("()=>{demoLines()}"); p.wait_for_timeout(9000)
    V = lambda: Image.open(io.BytesIO(p.screenshot())).convert('RGB').resize((440, 906), Image.LANCZOS)
    x = V(); p.evaluate("()=>{cvFull(true)}"); p.wait_for_timeout(700); y = V(); o = Image.new('RGB', (896, 906), '#0b1220'); o.paste(x, (0, 0)); o.paste(y, (456, 0)); o.quantize(128, dither=0).save(os.path.join(DEST, 'g-grand.png'), optimize=True); print('g-grand  Ko')
    q = p.evaluate("()=>{const d=cvDrList().find(d=>d.id==='ds'),r=CV.cv.getBoundingClientRect(),g=cvSegPx(d),x=(g.s0[0]+g.s1[0])/2;return [r.x+x,r.y+(g.s0[1]+(g.s1[1]-g.s0[1])*(x-g.s0[0])/(g.s1[0]-g.s0[0]))]}"); p.touchscreen.tap(*q); p.wait_for_timeout(900)
    if not p.evaluate('RO.on'): sys.exit('g-roue : la roue ne s’est pas ouverte')
    fixe(p, 'g-roue', 560, 850); ctx.close()
    # ---------- « Préparer »
    ctx, p = ouvre(b, 'calme', True, 1500); et = lambda k: (p.evaluate("k=>setPTab(k,true)", k), p.wait_for_timeout(700))
    et('uts')
    p.evaluate("()=>[...document.querySelectorAll('.ppanel.cur .utblock')].filter(x=>x.checkVisibility()).at(-1).classList.add('gd-fin')"); photo(p, 'p-marche', '.instcol', '.gd-fin', [(1, '#instChips button', 6, 4), (2, '#pUtAlign .us', 14, 14), (3, '#pUtAlign .ut-align', 6, 4), (4, '.ut-cam', 6, 4)])
    et('levels'); photo(p, 'p-trade', '#fuKindBox', '#tPxGrid', [(1, '#tPlace', 10, 6), (2, '#tLadder', 6, 6), (3, '.seg.xmode', 6, 6), (4, '#tPxGrid', 4, 6)])
    p.evaluate("()=>document.querySelector('.seg.pp-k [data-v=wait]').click()"); p.wait_for_timeout(700); photo(p, 'p-attends', '#fuKindBox', '.ppanel.cur textarea:not([hidden])'); ctx.close()
    # ---------- « Journal et Évolution » ; le film = une position inventée, sur des bougies inventées
    ctx, p = ouvre(b, 'plein', False, 1500, False); p.evaluate("()=>{go('journal');jGo('done')}"); p.wait_for_timeout(900); photo(p, 'j-finies', '#journal .jsteps', '.jq', [(1, '#jFr', 8, 4), (2, '#jLeg .jl.ok', 6, 2), (3, '.jq', 4, 2)])
    p.evaluate("()=>{go('evolution');document.querySelector('#evolution [data-etab=disc]').click()}"); p.wait_for_timeout(900); photo(p, 'j-regles', '#evRTop', '#eCal'); ctx.close()
    MK = re.search(r'^MK="""(.*?)"""', lire('film.py'), re.S | re.M)[1]
    ctx, p = ouvre(b, 'calme', False, 1500, False); p.evaluate(MK, dict(d=1, e=24300, x=24322, s=24260, tp=24380, how='manual', ago=700, dur=95, pts=[[-40, 24310], [0, 24300], [25, 24268], [60, 24335], [95, 24322], [180, 24300], [330, 24383], [700, 24350]])); p.wait_for_timeout(2500); photo(p, 'j-film', '#fmBox'); ctx.close()
    # ---------- « Le mode scalp » : la languette ouverte
    ctx, p = ouvre(b, 'calme', False, 923, False); p.evaluate("()=>{localStorage.cvTips=9;__FK.still=true;chartOpen()}"); p.wait_for_timeout(1300); p.evaluate("()=>{cvSet('DAX','M5')}"); p.wait_for_timeout(900); p.evaluate("()=>ctSave({scCfg:{...(CT.scCfg||{}),DAX:{sl:6,tp:9,min:10,lot:1}}})"); tap(p, '.cv-scb', 1700); tap(p, '.sc-tab', 700)
    y = p.evaluate("document.querySelector('#scCfg').getBoundingClientRect().top"); fixe(p, 's-regler', int(y) - 24, 923, [(1, '#scCfg', 224, 2), (2, '.sc-tab', 330, 23), (3, '#scS', 4, 4)]); ctx.close()
    # ---------- « Tes gains protégés » : la feuille, une semaine rognée dans un bon mois
    ctx, p = ouvre(b, 'calme', False, 923, False); G = re.search(r'^SEED="""(.*?)"""', lire('gains.py'), re.S | re.M)[1]
    p.evaluate(G, [[12, 10, 400], [11, 10, 350], [10, 10, 300], [9, 11, 200], [2, 9, 300], [2, 11, 300], [1, 9, 300], [1, 10, -100], [1, 11, -100], [1, 12, -100], [0, 9, 250]]); p.evaluate("go('home')"); p.wait_for_timeout(500); tap(p, '[data-pg]', 700)
    y = p.evaluate("(()=>{const r=document.querySelector('.pgs .pg').getBoundingClientRect();return [r.top-14,r.bottom+10]})()"); fixe(p, 'gains', *y); ctx.close()
    b.close()
