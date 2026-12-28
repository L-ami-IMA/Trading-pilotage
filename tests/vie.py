"""« Ton temps de vie », dessiné : quatre questions au même endroit, on peut revenir, et après la dernière la page est en bas (version courte), ou sur la carte suivante (version complète)."""
from base import *
import re,os
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
FILL=re.search(r'FILL="""(.*?)"""',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'confrontation.py'),encoding='utf-8').read(),re.S)[1]
FX="()=>{fxWrite('t',{...fxGet('t'),v:2,el:['sr','canal'],d:{sr:{ut:'D1',n:'3'},canal:{ut:'H1',b:'bas'}},tr:'with',play:'grand'});fxRender('t');updatePrepareStatus()}"
S="([k,v])=>{$(k).value=v;$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))}"
Q=(('q','good'),('t','calm'),('s','ok'),('r','frust'))
BAS="()=>Math.abs(scrollY+innerHeight-document.documentElement.scrollHeight)<=2"
TIENT="()=>[...document.querySelectorAll('[data-cq=life] .lqs>*,[data-cq=life] .lqt')].every(x=>{const r=x.getBoundingClientRect(),b=x.querySelector('b');return r.left>=0&&r.right<=innerWidth&&r.height>=40&&(!b||b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().bottom<=r.bottom)})&&document.documentElement.scrollWidth<=innerWidth"
def deb(b,w,h,fx=1,sens=1,signal=0,sc='calme'):
    ctx,p,e=opened(b,sc,w,h); p.evaluate(FILL); p.wait_for_timeout(600)
    if not sens: [p.evaluate(S,[k,'']) for k in ('tDirection','tEntryPlan','tStop','tTarget','tMode')]
    if signal: p.evaluate(S,['tEntryType','Confirmation']); p.evaluate(S,['tConfirm','Clôture M5 au-dessus de la mèche'])
    if fx: p.evaluate(FX)
    p.wait_for_timeout(400); p.evaluate("cfGo('life')"); p.wait_for_timeout(700); return ctx,p,e
def rep(p,k,v,w=420): p.locator(f'[data-cq=life] [data-fxk={k}][data-fxv={v}]').tap(); p.wait_for_timeout(w)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H in ((412,780),(360,640),(320,568)):
        ctx,p,e=deb(b,W,H,signal=1); t=f'{W} : '; Y=[]
        for i,(k,v) in enumerate(Q):
            n=p.locator('[data-cq=life] .lqt').count(); T(t+f'question {i+1} : chaque réponse a son dessin, tout tient',n==p.locator('[data-cq=life] .lqt svg').count()==(3 if k in ('q','t','r') else 2) and p.evaluate(TIENT)); x=p.locator('[data-cq=life] .lqt').first.bounding_box(); Y.append((round(x['y']),round(x['height']))); p.screenshot(path=f'vi-{W}-{i+1}.png')
            if i==0: T(t+'les boutons se détachent de la carte',p.evaluate("getComputedStyle(document.querySelector('.lqt')).backgroundColor!==getComputedStyle(document.querySelector('.cq.open')).backgroundColor"))
            rep(p,k,v)
        T(t+'les réponses restent à la même place d’une question à l’autre',max(y for y,_ in Y)-min(y for y,_ in Y)<=2,Y); p.wait_for_timeout(800)
        T(t+'dernière réponse : carte repliée, page tout en bas, verdict et signal au-dessus de la barre',p.evaluate(BAS) and p.evaluate("CF.open===''&&$('workTest').getBoundingClientRect().bottom<$('prepareStickyBar').getBoundingClientRect().top"),p.evaluate("[scrollY,document.documentElement.scrollHeight-innerHeight,CF.open]")); p.screenshot(path=f'vi-{W}-fin.png'); T(t+'« Passer l’ordre » sur une ligne, en entier',p.evaluate("()=>{const b=$('btnExecuted'),r=b.getBoundingClientRect();return r.height<=60&&b.scrollWidth<=b.clientWidth+1&&r.right<=innerWidth}"),p.evaluate("[$('btnExecuted').offsetHeight,$('btnExecuted').scrollWidth,$('btnExecuted').clientWidth]")); T(t+'aucune erreur',not e,e); ctx.close()
    # il change d'avis : toucher sa réponse, en haut
    ctx,p,e=deb(b,412,780); rep(p,'q','good'); rep(p,'t','watch'); T('réponses rangées en haut, vert et rouge',p.locator('.lqs .ok').count()==1 and p.locator('.lqs .bad').count()==1); p.locator('.lqs [data-fxk=q]').tap(); p.wait_for_timeout(400); T('toucher la première : elle se repose, l’autre reste','Ce trade' in p.inner_text('[data-cq=life] .lq') and p.evaluate("fxGet('t').t")=='watch'); rep(p,'q','pol'); T('on reprend là où on en était','soirée' in p.inner_text('[data-cq=life] .lq h5')); x=p.locator('[data-fxk=s][data-fxv=ok]').bounding_box(); X,Y=x['x']+20,x['y']+40; p.touchscreen.tap(X,Y); p.touchscreen.tap(X,Y); p.wait_for_timeout(500); T('double toucher : une seule réponse',p.evaluate("[fxGet('t').s,fxGet('t').r||''].join()")=='ok,'); rep(p,'r','relief',1200); T('trois signaux : dits dans la carte repliée','3 signaux' in p.inner_text('[data-cq-t=life]') and p.evaluate(BAS)); p.locator('[data-cq-t=life]').tap(); p.wait_for_timeout(700); T('rouverte : ses quatre dessins, la phrase et « Je ne la prends pas »',p.locator('.lqs svg').count()==4 and p.locator('[data-cq=life] [data-fx-skip]').is_visible()); p.screenshot(path='vi-pol.png'); T('aucune erreur',not e,e); ctx.close()
    # sa propre situation : graphique pas encore fait, pas de sens (plus de « Passer » depuis le 28/12 : la carte est facultative, rangée en dernier)
    for nom,kw in (('graphique pas fait, sans sens (son écran)',dict(fx=0,sens=0,signal=1)),):
        ctx,p,e=deb(b,412,780,**kw); [rep(p,k,v) for k,v in Q]
        p.wait_for_timeout(1000); T(nom+' : en bas, rien ne se rouvre plus haut',p.evaluate(BAS) and p.evaluate("CF.open===''"),p.evaluate("[scrollY,CF.open]"))
        if kw.get('fx')==0: T(nom+' : le bouton du bas dit ce qui reste','Le graphique' in p.inner_text('#ppNext')); p.tap('#ppNext'); p.wait_for_timeout(800); T('… et y mène, carte juste sous les étapes',p.evaluate("CF.open")=='fx' and abs(p.evaluate("document.querySelector('[data-cq=fx]').getBoundingClientRect().top-$('pTabs').getBoundingClientRect().bottom")-6)<=3,p.evaluate("[CF.open,document.querySelector('[data-cq=fx]').getBoundingClientRect().top,$('pTabs').getBoundingClientRect().bottom]"))
        T('aucune erreur',not e,e); ctx.close()
    # version complète : elle est après les cartes qui comptent, et n'en rouvre aucune
    ctx,p,e=deb(b,412,780); p.locator('[data-fxforce]').first.evaluate('x=>x.click()'); p.wait_for_timeout(400); p.evaluate("cfGo('life')"); p.wait_for_timeout(600); T('version complète : rangée sous « Ta tête » et « Si ça tourne mal »',p.evaluate("['head','loss'].every(k=>document.querySelector(`[data-cq=${k}]`).getBoundingClientRect().top<document.querySelector('[data-cq=life]').getBoundingClientRect().top)")); [rep(p,k,v) for k,v in Q]; p.wait_for_timeout(800); T('… finie : elle se replie, le bouton du bas mène à « Ta tête »',p.evaluate("CF.open===''") and 'Ta tête' in p.inner_text('#ppNext'),(p.evaluate('CF.open'),p.inner_text('#ppNext'))); p.screenshot(path='vi-tete.png'); ctx.close()
    # dans le Journal : trois questions, mêmes dessins
    ctx,p,e=opened(b,'calme',360,700); p.evaluate("()=>{const d=document.createElement('div');d.className='fx-new';d.id='zz';d.innerHTML=fxLife('c',{q:'good'},true).h;$('home').prepend(d)}"); p.wait_for_timeout(300); T('fiche du Journal : trois cases, dessins compris',p.evaluate("document.querySelectorAll('#zz .lqs>*').length===3&&document.querySelectorAll('#zz .lqt svg').length===3")); p.screenshot(path='vi-journal.png'); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
