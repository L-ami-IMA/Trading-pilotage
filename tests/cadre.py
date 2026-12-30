"""Le cadre (26/12, ses captures) : l'écran garde la taille du téléphone après un onglet ou une UT qui glisse, donc rien n'est mangé en bas ni à droite du graphique, photo comprise.
« Échelle auto », l'appareil photo et « Second regard » ne se touchent jamais."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
FEN="[Math.max(...__m),innerHeight]"
SUIVI="()=>{window.__m=[innerWidth];const f=()=>{__m.push(innerWidth,document.documentElement.scrollWidth);requestAnimationFrame(f)};f()}" # image par image : un onglet qui glisse ne dure que 0,2 s
LARGE="()=>{const d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:300px;width:457px;height:4px';document.body.append(d)}"
BAS="""()=>{const r=q=>{const e=document.querySelector(q);if(!e||!e.offsetParent)return null;const b=e.getBoundingClientRect();return b.width?[b.left,b.top,b.right,b.bottom].map(Math.round):null};return {cv:r('#cv')||[0,0,CV.el.offsetWidth,CV.el.offsetHeight],dock:r('#cvDock'),uts:r('#cvUts'),keep:r('#cvKeep'),auto:r('#cvAuto'),cam:r('#cvCam'),sr:r('#srBtn')}}"""
seul=lambda a,b:not a or not b or a[2]<=b[0] or b[2]<=a[0] or a[3]<=b[1] or b[3]<=a[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(412,915),(360,640),(320,568)):
        ctx,p,e=opened(b,'plein',w,h); k=f'{w}×{h}'
        p.evaluate("go('prepare')"); p.wait_for_timeout(500); p.evaluate(SUIVI); mal=[]
        for t in p.evaluate("[...document.querySelectorAll('#pTabs [data-ptab]')].map(x=>x.dataset.ptab)")*2:
            p.evaluate("t=>document.querySelector(`#pTabs [data-ptab=\"${t}\"]`).click()",t); p.wait_for_timeout(320); f=p.evaluate(FEN)
            if f!=[w,h]: mal.append([t,f])
        T(f'{k} : changer d’onglet n’élargit pas la page',not mal,mal[:3])
        p.evaluate("()=>{document.querySelector('#pTabs [data-ptab=uts]').click()}"); p.wait_for_timeout(300); mal=[]
        for i in range(p.locator('#prepare .utv-n button, #prepare [data-utv]').count()):
            p.evaluate("i=>document.querySelectorAll('#prepare .utv-n button, #prepare [data-utv]')[i].click()",i); p.wait_for_timeout(260); f=p.evaluate(FEN)
            if f!=[w,h]: mal.append([i,f])
        T(f'{k} : changer d’UT non plus',not mal,mal[:3])
        p.evaluate("()=>{localStorage.cvTips=9;chartOpen()}"); p.wait_for_timeout(1300); mal=[]
        for u in ('W1','D1','4H','H3','H1','M15','M10','M5','M2'):
            p.evaluate("u=>cvSet('DAX',u)",u); p.wait_for_timeout(450); p.evaluate("()=>{CV.ym={mid:CV.last||24300,span:900};document.querySelectorAll('.toast').forEach(x=>x.remove());cvDraw()}"); q=p.evaluate(BAS)
            if q['cv'][2]!=w or q['cv'][3]!=h or q['dock'][3]>h or q['dock'][2]>w or q['uts'][2]>w-4: mal.append([u,q])
            if not(seul(q['auto'],q['cam']) and seul(q['auto'],q['sr']) and seul(q['cam'],q['sr'])) or not q['auto'] or not q['cam']: mal.append([u,q])
        T(f'{k} : graphique entier sur les neuf UT, boutons séparés',not mal,mal[:2]); p.screenshot(path=f'ca-{w}.png')
        if w>=412: T(f'{k} : « Échelle auto » et l’appareil photo sur la même ligne',abs((q['auto'][1]+q['auto'][3])-(q['cam'][1]+q['cam'][3]))<=2,q)
        p.evaluate("()=>{PHO.mode={to:{sc:'p',ut:'W1'},inst:CV.inst,lv:[],free:false};phBar();cvDraw()}"); p.wait_for_timeout(300); mal=[]
        for u in ('W1','D1','H3','H1','M15','M5'):
            p.evaluate("u=>cvSet('DAX',u)",u); p.wait_for_timeout(450); p.evaluate("()=>{CV.ym={mid:CV.last||24300,span:900};cvDraw()}"); q=p.evaluate(BAS)
            if not q['keep'] or q['keep'][3]>h-4 or q['keep'][2]>w-4 or q['auto'][2]>w-54: mal.append([u,q])
        T(f'{k} : photo cadrée à la main, « Garder » entier sur chaque UT',not mal,mal[:2]); p.screenshot(path=f'ca-{w}-photo.png'); T(f'{k} : aucune erreur',not e,e[:2]); ctx.close()
    # la page agrandie avec deux doigts (30/12, sa capture en sortant du grand écran) : rien ne l'agrandit tant que le graphique est ouvert, et il la remet à sa taille en s'ouvrant
    ECH="()=>+visualViewport.scale.toFixed(2)"
    def ecarte(c,p,a,z,k=60):
        t=lambda n,P:c.send('Input.dispatchTouchEvent',{'type':'touch'+n,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]}); t('Start',[a]); t('Start',[a,z])
        for i in range(1,11): d=k*i/10; t('Move',[(a[0]-d,a[1]-d),(z[0]+d,z[1]+d)]); p.wait_for_timeout(12)
        t('End',[]); p.wait_for_timeout(300)
    ctx,p,e=opened(b,'plein',448,923); c=ctx.new_cdp_session(p); ecarte(c,p,(200,400),(240,440)); T('une page se laisse agrandir pour lire',p.evaluate(ECH)>1.2,p.evaluate(ECH))
    p.evaluate("()=>{localStorage.cvTips=9;chartOpen()}"); p.wait_for_timeout(1300); T('… le graphique s’ouvre à la bonne taille quand même',p.evaluate(ECH)==1,p.evaluate(ECH))
    for nom,a,z in (('la barre du bas',(210,890),(235,898)),('les UT',(200,840),(240,848)),('le graphique',(200,400),(240,440)),('un doigt en bas, un sur le graphique',(150,500),(224,890))): ecarte(c,p,a,z); T(f'… deux doigts sur {nom} : la page ne grandit pas',p.evaluate(ECH)==1,p.evaluate(ECH))
    p.evaluate("()=>{CV.off=0;CV.ym=CV.cross=null;CV.vel=0;cvFull(false);cvDirty()}"); p.wait_for_timeout(500); p.touchscreen.tap(120,300); p.wait_for_timeout(500); T('… en grand',p.evaluate("CV.full")); ecarte(c,p,(200,500),(240,840)); p.wait_for_timeout(300); p.touchscreen.tap(120,300); p.wait_for_timeout(500); q=p.evaluate(BAS); T('… puis sorti : entier, à la bonne taille',p.evaluate(ECH)==1 and not p.evaluate("CV.full") and q['dock'] and q['dock'][3]<=923 and q['dock'][2]<=448,(p.evaluate(ECH),q)); T('… aucune erreur',not e,e[:2]); ctx.close()
    # fluidité (30/12) : une oblique qui sort de l'écran n'est tracée que là où on la voit ; les pages derrière ne suivent pas le prix ; les bougies s'affichent dès qu'elles arrivent ; pas de trou après une longue absence
    ctx,p,e=opened(b,'plein',448,923); p.evaluate("()=>{localStorage.cvTips=9;chartOpen()}"); p.wait_for_timeout(1300)
    r=p.evaluate("""()=>{const L=[],f={beginPath(){},moveTo(a,b){this.m=[a,b]},lineTo(a,b){L.push([...this.m,a,b])},stroke(){}};cvStroke(f,[-90000,-30000],[90000,30600],10);cvStroke(f,[-500,-500],[-50,900]);cvStroke(f,[10,20],[60,70],6);cvStroke(f,[-9000,100.5],[9000,100.5]);return L}""")
    T('traits coupés au bord : la partie visible, à sa place',len(r)==3 and all(-60<v<1000 for l in r for v in l) and abs((r[0][1]-300)-r[0][0]*30300/90000)<.5 and r[1]==[10,20,60,70] and r[2][1]==r[2][3]==100.5,r)
    T('mêmes nombres qu’avant',p.evaluate("()=>[[24293.456,0],[24293.456,2],[-1234567.5,1],[.00012,5],[0,2]].every(([v,d])=>cvFmt(v,d)===v.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d}))&&cvFmt(NaN,2)==='—'"))
    T('derrière le graphique, rien ne se redessine',p.evaluate("()=>{const x=document.querySelector('#home [data-lvr],#home [data-mlb]');if(!x)return false;const a=opHid(x);CV.on=false;const b=opHid(x);CV.on=true;return a&&!b}"))
    q=p.evaluate("""async()=>{const P=cvPer(CV.ut),n=CV.bars.length;CV.bars=Object.assign(CV.bars.map(b=>({...b,t:b.t-P*3000})),{inst:CV.inst,ut:CV.ut});await cvLoad();const B=CV.bars;let g=0;for(let i=1;i<B.length;i++)g=Math.max(g,(B[i].t-B[i-1].t)/P);return [n,B.length,g]}"""); T('longue absence : pas de vieilles bougies collées aux neuves',q[2]<400,q)
    T('… aucune erreur (fluidité)',not e,e[:2]); ctx.close()
    # la petite vue ouverte : on glisse, le fond ne se refait pas, le cadre suit à chaque image ; l'Accueil caché attend la fermeture
    ctx,p,e=opened(b,'plein',448,923); p.evaluate("()=>{localStorage.cvTips=9;chartOpen();miPut({on:true})}"); p.wait_for_timeout(2500)
    q=p.evaluate("""async()=>{CV.off=0;cvDraw();await new Promise(r=>setTimeout(r,300));MI.at=Date.now();let f=0;const o=miBase;miBase=(...a)=>{f++;o(...a)};const K=new Set();for(let i=0;i<20;i++){CV.off+=3;cvDraw();K.add(MI.fk)}const g=f;CV.sel='x'+Date.now();cvDraw();CV.sel=null;const h=f;miBase=o;return [g,K.size,h,MI.cv.width>0&&MI.fr.width===MI.cv.width]}"""); T('petite vue : le fond ne se refait pas quand on glisse, le cadre suit chaque image',q[0]==0 and q[1]>=15 and q[2]==1 and q[3],q)
    q=p.evaluate("""async()=>{let n=0;const h=document.querySelector('#hDial'),v=h._h;renderHome();renderHome();const a=hmDirty,k=h._h===v,an=getComputedStyle(document.querySelector('#home .hr-s')||document.querySelector('#home *')).animationPlayState;const o=hmHead;hmHead=()=>{n++;return o()};chartClose();await new Promise(r=>setTimeout(r,300));hmHead=o;return [a,k,an,n,hmDirty]}"""); T('Accueil caché : il ne se refait pas, son anneau s’arrête ; à la fermeture il est à jour',q[0] and q[1] and q[2]=='paused' and q[3]>=1 and not q[4],q); T('… aucune erreur (petite vue)',not e,e[:2]); ctx.close()
    # connexion des ordres déjà ouverte : les bougies arrivent par elle, avant celle du graphique, et rien n'est en double ensuite
    ctx,p,e=opened(b,'plein',448,923); p.wait_for_timeout(800); q=p.evaluate("""async()=>{localStorage.cvTips=9;chartOpen();await new Promise(r=>setTimeout(r,1500));chartClose();await new Promise(r=>setTimeout(r,500));CV.bars=[];CV.sym=null;const vrai=cvConnect;let n=0;cvConnect=()=>{n++};chartOpen();await new Promise(r=>setTimeout(r,900));const a=CV.bars.length,seul=!CV.c;cvConnect=vrai;cvConnect();await new Promise(r=>setTimeout(r,1500));const B=CV.bars;return [!!OR.c,n,seul,a,B.length,B.every((x,i)=>!i||x.t>B[i-1].t),CV.live]}"""); T('bougies par la connexion des ordres, puis la sienne, sans doublon',q[0] and q[1]==1 and q[2] and q[3]>300 and q[4]>=q[3]-5 and q[5] and q[6],q); T('… aucune erreur (ouverture)',not e,e[:2]); ctx.close()
    # ses idées (28/12, sa capture) : un nom ou une attente trop longs ne poussent plus la carte hors de l'écran (la page, elle, ne s'élargit pas : il faut mesurer la carte)
    for w,h in ((448,923),(320,568)):
        ctx,p,e=opened(b,'plein',w,h); p.evaluate("go('prepare')"); p.wait_for_timeout(500)
        q=p.evaluate("""()=>{const n='Cassure du biseau et du canal haussier par le bas Alternative : rebond sur le support';analyses.forEach((a,i)=>{a.aName=i%2?n.replace(/ /g,'_'):n;a.aNextKind='wait';a.watch=null;a.aWaitUntil=n});bridgeKey='';bridgeAll=true;renderBridge();
          return [...document.querySelectorAll('#anaBridge .pa-c')].map(c=>[c,c.querySelector('small'),c.querySelector(':scope>.hm-ic')].map(x=>Math.round(x.getBoundingClientRect().right)))}""")
        T(f'{w}×{h} : cartes d’idées entières, date et flèche visibles',len(q)>1 and all(max(x)<=w-8 for x in q),q[:3]); p.screenshot(path=f'ca-{w}-idees.png'); T(f'{w}×{h} : idées, aucune erreur',not e,e[:2]); ctx.close()
    # une page trop large, quelle que soit la cause (le cas de son téléphone : 457 au lieu de 448)
    for nom,sans in (('',False),(' (même si le téléphone ignore la consigne de largeur)',True)):
        ctx,p,e=opened(b,'calme',448,923)
        if sans: p.route('**/beta/',lambda r:r.fulfill(content_type='text/html',body=open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'beta','index.html'),encoding='utf-8').read().replace('minimum-scale=1,',''))); p.reload(); p.wait_for_timeout(1500)
        p.evaluate(LARGE); p.wait_for_timeout(300); f=p.evaluate("[innerWidth,innerHeight]"); p.evaluate("chartOpen()"); p.wait_for_timeout(900); q=p.evaluate("[CV.el.offsetWidth,CV.el.offsetHeight,CV.w,Math.round($('cvDock').getBoundingClientRect().bottom)]"); T('page trop large derrière : le graphique garde la taille de l’écran'+nom,q==[448,923,448,923] and (f==[457,942])==sans,[f,q]); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
