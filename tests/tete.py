"""« Ta tête » dessinée, « ni chaud, ni froid », et la fenêtre avant l'ordre : absente quand la fiche est au vert et préparée avant (28/12)."""
from base import *
import re,json
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
FILL=re.search(r'FILL="""(.*?)"""',open(os.path.join(ICI,'confrontation.py'),encoding='utf-8').read(),re.S)[1]
CALME="async()=>{await dbPut('meta',{id:'acts',items:[{id:'x1',date:new Date().toISOString(),level:3,urge:1,triggers:[],note:''}]});await refresh();updatePrepareStatus()}"
SIT="k=>{const f=sitsNow;window.__s=k;sitsNow=o=>[...__s,...f(o).filter(x=>x==='rush')]}" # la situation est imposée ; « dans la foulée » reste calculée pour de vrai
VERT={'v':2,'el':['sr'],'d':{'sr':{'ut':'D1','n':'1'}},'tr':'with','play':'court'}
def deb(b,k,w=448,h=867,min=40,F=VERT):
    ctx,p,e=opened(b,'calme',w,h); p.evaluate(CALME); p.evaluate(SIT,k); 'gains' in k and p.evaluate("tIx().C.slice(-2).forEach(x=>{x.t.source='retro'})"); p.evaluate(FILL); p.evaluate("m=>{window.__prepOpenedAt=Date.now()-m*6e4}",min); p.wait_for_timeout(900); p.evaluate("F=>{CF.man=true;fxWrite('t',F);fxRender('t');updatePrepareStatus();setPTab('test')}",F); p.wait_for_timeout(500); return ctx,p,e
def t(p,s,w=350): p.locator(s).first.tap(); p.wait_for_timeout(w)
def tete(p): p.evaluate("cfGo('head')"); p.wait_for_timeout(450); t(p,'.seg[data-for=tAnsMiss] [data-v=yes]'); t(p,'#tSelfP [data-self=plan]',500)
pret=lambda p:p.evaluate("$('btnExecuted').offsetParent!==null&&!$('btnExecuted').classList.contains('off')")
def passer(p): p.evaluate("$('btnExecuted').click()"); p.wait_for_timeout(900)
fen=lambda p:p.locator('.sitg').count()==1; ticket=lambda p:p.locator('.or-sheet.on').count()==1
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---------- Ta tête : dix dessins, tout à l'écran, un toucher se voit
    for w,h in ((448,867),(412,820),(360,640),(320,568)):
        ctx,p,e=deb(b,['nth'],w,h); n=f'{w} : '; p.evaluate("cfGo('head')"); p.wait_for_timeout(500); T(n+'« oui » et « non » dessinés',p.locator('.seg[data-for=tAnsMiss] svg').count()==2); t(p,'.seg[data-for=tAnsMiss] [data-v=yes]',500)
        q=p.evaluate("""()=>{const L=[...document.querySelectorAll('#tSelfP .sf-t')],z=x=>x.getBoundingClientRect(),bas=$('prepareStickyBar').getBoundingClientRect().top,haut=$('pTabs').getBoundingClientRect().bottom;return {n:L.length,des:new Set(L.map(x=>x.querySelector('svg').innerHTML)).size,mots:L.every(x=>x.querySelector('b').scrollWidth<=x.querySelector('b').clientWidth+1||getComputedStyle(x.querySelector('b')).display==='inline'),cote:L.every(x=>z(x).left>=0&&z(x).right<=innerWidth),h:L.every(x=>z(x).height>=44),vus:L.filter(x=>z(x).bottom<=bas+1&&z(x).top>=haut-1).length,page:document.documentElement.scrollWidth<=innerWidth}}""")
        T(n+'dix moteurs, dix dessins différents, rien de coupé',q['n']==10 and q['des']==10 and q['mots'] and q['cote'] and q['h'] and q['page'],q)
        if w==448: T(n+'tous à l’écran sans défiler',q['vus']==10,q)
        p.screenshot(path=f'te-{w}.png'); t(p,'#tSelfP [data-self=revenge]'); T(n+'revanche : refusée, son nom est dit','Revanche' in p.inner_text('#cfChSelf') and not pret(p),p.inner_text('#cfChSelf')); t(p,'#tSelfP [data-self=revenge]'); t(p,'#tSelfP [data-self=plan]'); t(p,'#tSelfP [data-self=patient]',500); T(n+'plusieurs possibles, redits en entier en tête de carte','Je suis mon plan' in p.locator('[data-cq-t=head] small').text_content() and 'Patient' in p.locator('[data-cq-t=head] small').text_content(),p.locator('[data-cq-t=head] small').text_content()); T(n+'le miroir le redit','ton plan' in p.text_content('#cfMirror'),p.text_content('#cfMirror')); T(n+'aucune erreur',not e,e); ctx.close()
    # la fiche garde les mêmes réponses qu'avant
    ctx,p,e=deb(b,['nth']); tete(p); T('même réponse dans la fiche',p.evaluate("[...$('tSelfP').querySelectorAll('.on')].map(b=>b.dataset.self).join()")=='plan'); T('le bilan, après coup, garde ses mots au passé',p.evaluate("(()=>{const d=document.createElement('div');d.innerHTML=selfChips(['plan']);return d.textContent})()").count('Je suivais mon plan')==1); ctx.close()
    # ---------- ni chaud, ni froid
    for w in (448,320):
        ctx,p,e=deb(b,[],w,800); p.evaluate("cfGo('life')"); p.wait_for_timeout(500); [t(p,f'[data-cq=life] [data-fxk={k}][data-fxv={v}]',420) for k,v in (('q','good'),('t','calm'),('s','ok'))]
        T(f'{w} : trois visages, le neutre au milieu',p.locator('[data-cq=life] .lqt').count()==3 and 'Ni chaud, ni froid' in p.locator('[data-cq=life] .lqt').nth(1).inner_text() and p.evaluate("[...document.querySelectorAll('[data-cq=life] .lqt')].every(x=>{const r=x.getBoundingClientRect(),b=x.querySelector('b');return r.right<=innerWidth&&r.left>=0&&b.scrollWidth<=b.clientWidth+1})")); p.screenshot(path=f'te-vie-{w}.png'); t(p,'[data-cq=life] [data-fxv=flat]',600); T(f'{w} : gardé, ni pollution ni alerte',p.evaluate("fxGet('t').r")=='flat' and p.evaluate("fxPolN(fxGet('t'))")==0 and 'Bon pour ta tête' in p.inner_text('[data-cq=life] small') and pret(p),p.inner_text('[data-cq=life]')); T('aucune erreur',not e,e); ctx.close()
    # ---------- la fenêtre avant l'ordre
    for k in (['nth'],['late'],['gains'],['loss'],['big'],['loss','nth']):
        ctx,p,e=deb(b,k); tete(p); p.evaluate("""()=>{$('tAccept').value='yes';$('tAcceptAmt').value=String(Math.round(expectedLosses()[0]));$('tPremortem').value='Entré avant la clôture';$('tHonest').value='yes';$('tPlan').checked=$('tQuality').checked=true;updatePrepareStatus()}"""); p.wait_for_timeout(300); a=pret(p); passer(p); T(f'{k}, au vert et préparée avant : pas de fenêtre, le ticket s’ouvre',a and not fen(p) and ticket(p),(a,p.evaluate('[prepMissing,cfRes.rd,cfRes.or]'),fen(p))); T(f'{k} : la situation reste notée pour ses chiffres',p.evaluate("(__sitG||{}).keys")==k and p.evaluate("sitPatch(__sitG,'x').ev[0].label").endswith('fiche préparée avant')); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=deb(b,['nth'],min=1); tete(p); passer(p); T('fiche remplie en 1 min : la fenêtre reste, avec son attente',fen(p) and p.locator('[data-sg=go]').is_disabled() and ' s' in p.inner_text('[data-cd]')); T('deux boutons de même poids',p.evaluate("(()=>{const [a,c]=[...document.querySelectorAll('.sg-b button')].map(x=>[x.offsetWidth,x.offsetHeight,getComputedStyle(x).backgroundColor].join());return a===c})()")); p.screenshot(path='te-foulee.png'); t(p,'[data-sg=cancel]'); T('revenir à ma fiche : rien n’est parti',not fen(p) and not ticket(p)); T('aucune erreur',not e,e); ctx.close()
    FO={**VERT,'d':{'sr':{'ut':'M15','n':'1'}},'why':'Le prix a réagi trois fois ici'}
    ctx,p,e=deb(b,['nth'],F=FO); tete(p); p.evaluate("cfGo('fx')"); p.wait_for_timeout(300); p.locator('#cfExcGo').evaluate('x=>x.click()'); p.wait_for_timeout(600); a=pret(p); passer(p); T('passée en exception : la fenêtre reste',a and fen(p),(a,p.evaluate('[prepMissing,cfRes.or]'))); ctx.close()
    for k,att in ((['offplan'],False),(['overright'],True),(['gage'],True)):
        ctx,p,e=deb(b,k); tete(p); p.evaluate("""()=>{$('tAccept').value='yes';$('tAcceptAmt').value=String(Math.round(expectedLosses()[0]));$('tPremortem').value='Entré avant la clôture';$('tHonest').value='yes';$('tPlan').checked=$('tQuality').checked=true;updatePrepareStatus()}"""); p.wait_for_timeout(300); passer(p); T(f'{k} : son propre engagement, la fenêtre reste',fen(p)); t(p,'[data-sq=yes]'); T(f'{k} : '+('attente gardée' if att else 'une réponse suffit, aucune attente'),p.locator('[data-sg=go]').is_disabled()==att); w448=p.screenshot(path=f'te-{k[0]}.png')
        if not att: t(p,'[data-sg=go]',900); T('… et le ticket s’ouvre',ticket(p))
        T('aucune erreur',not e,e); ctx.close()
    # ---------- au feu vert : ce plan existait-il avant la perte ?
    L="m=>{const t=trades.filter(isClosed).sort((a,b)=>closedTs(b)-closedTs(a))[0];const at=new Date(Date.now()-m*6e4).toISOString();t.closedAt=t.tExitAt=at;t.close={...t.close,pnl:'-50'};t.tExitActual=String(num(t.tEntryActual)+(t.tDirection==='Achat'?-1:1)*30);t.updated=at;dataRev++}"
    ctx,p,e=deb(b,[],min=50); p.evaluate(L,20); p.evaluate("updatePrepareStatus()"); s=p.evaluate("cfBefore()"); T('plan écrit avant la perte : dit','avant ta dernière perte' in s and 'Plan écrit à' in s,s); p.evaluate("window.__prepOpenedAt=Date.now()-10*6e4"); s=p.evaluate("cfBefore()"); T('écrit après la perte : l’heure seulement, rien d’inventé','Plan écrit à' in s and 'avant' not in s,s); p.evaluate("window.__prepOpenedAt=Date.now()-6e4"); T('dans la foulée : rien',p.evaluate("cfBefore()")==''); p.evaluate("window.__prepOpenedAt=0"); T('heure inconnue : rien',p.evaluate("cfBefore()")==''); ctx.close()
    ctx,p,e=deb(b,['nth'],min=95); tete(p); p.evaluate('cfEnd()'); p.wait_for_timeout(700); T('au feu vert, l’heure du plan se lit',re.search(r'Plan écrit à 1[23] h \d\d',p.inner_text('#workTest')),p.inner_text('#workTest')); p.screenshot(path='te-vert.png'); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
