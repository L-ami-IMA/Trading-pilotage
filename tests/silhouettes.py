"""La silhouette de chaque UT dans Préparer (87-silhouettes.js) : vraies bougies, sa couleur, rien à attendre, jamais une vieille forme qui a l'air vraie, rangée avec l'idée."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
def lire(p,L):
    for k,t in L: p.locator(f'[data-put={k}] [data-trend={t}]').first.tap()
D="[...document.querySelectorAll('#pUtAlign .sl')].map(x=>x.getAttribute('d').replace(/M[\\d.]+/,'').split('L').map(q=>q.split(' ')[1]).join())"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=opened(b,'calme'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(300); p.evaluate("__FK.log.length=0"); p.tap('#instChips [data-v=BTC]'); p.wait_for_timeout(2500)
    T('six vraies formes, grises tant que rien n’est lu',p.locator('#pUtAlign g.none:not(.fk)').count()==6,p.inner_html('#pUtAlign')[:300]); T('les six sont différentes',len(set(p.evaluate(D)))==6)
    T('au plus une demande de bougies par UT',p.evaluate("(q=>q.length===new Set(q).size)(__FK.log.filter(x=>x[0]===2137&&x[1].symbolId===103).map(x=>x[1].period+'|'+x[1].count))"),p.evaluate("__FK.log.filter(x=>x[0]===2137).map(x=>[x[1].period,x[1].count])"))
    d0=p.evaluate(D); p.locator('[data-put=W1] [data-trend=down]').first.tap(); p.wait_for_timeout(120); T('touchée : sa couleur, tracée une fois',p.locator('#pUtAlign g.down.nu').count()==1); T('la forme ne dépend pas de sa réponse',p.evaluate(D)[0]==d0[0])
    lire(p,(('D1','up'),('H3','range'),('H1','up'),('M15','range'),('M5','up'))); p.wait_for_timeout(600); T('couleurs = sa lecture',p.evaluate("[...document.querySelectorAll('#pUtAlign g')].map(g=>g.classList[0]).join()")=='down,up,range,up,range,up')
    m=p.evaluate("()=>{const t=performance.now();for(let i=0;i<100;i++)renderUtStrip('p');return (performance.now()-t)/100}"); T('dessinée en moins de 5 ms',m<5,m); p.locator('#pUtAlign').screenshot(path='sil-1.png')
    # autre marché, puis retour : déjà là
    p.tap('#instChips [data-v=DAX]'); p.wait_for_timeout(2500); T('autre marché : d’autres formes',p.evaluate(D)!=d0); p.tap('#instChips [data-v=BTC]'); p.wait_for_timeout(150); T('retour : tout de suite, sans attendre',p.locator('#pUtAlign g:not(.fk)').count()==6)
    # gardée avec l'idée
    p.wait_for_timeout(900); p.tap('#ppKeep'); p.wait_for_timeout(900); q=p.evaluate("(a=>[UTS.every(([k])=>a.uts[k].sh&&a.uts[k].sh.p.length>=4),JSON.stringify(a.uts).length])(analyses.find(a=>a.aInstrument==='BTC'&&a.uts.W1.trend==='down'&&a.uts.H3.trend==='range'))"); T('rangée avec l’idée, légère',q[0] and q[1]<3000,q)
    T('relue : la même forme',p.evaluate("(a=>{const x=document.createElement('div');x.innerHTML=silHtml(a.uts,['W1','D1']);return x.querySelectorAll('g:not(.fk)').length})(analyses.find(a=>a.aInstrument==='BTC'&&a.uts.W1.trend==='down'&&a.uts.H3.trend==='range'))")==2)
    # appli rouverte sans cTrader : les dernières formes, mais pas les périmées
    p.reload(); p.wait_for_timeout(1500); T('rouverte : la mémoire est là avant cTrader',p.evaluate("UTS.filter(([k])=>silGet('BTC',k)).length")==6)
    q=p.evaluate("()=>{const M=silMem();UTS.forEach(([k])=>{M['BTC|'+k].at=Date.now()-10*36e5;delete RD.C['BTC|'+k];delete SIL.B['BTC|'+k]});return UTS.filter(([k])=>silGet('BTC',k)).map(x=>x[0]).join()}"); T('après une nuit : W1 et D1 seulement',q=='W1,D1',q)
    q=p.evaluate("()=>{const u={W1:{trend:'up'},H1:{trend:'up'},M5:{trend:'down'},D1:{trend:'unsure'}},x=document.createElement('div');x.innerHTML=silHtml(u,['W1','D1','H1','M5'],{inst:'ZZZ'});const d=[...x.querySelectorAll('.sl')].map(q=>q.getAttribute('d').split('L').length);return [x.querySelectorAll('g.fk').length,x.querySelectorAll('circle').length,d[0]<d[2]&&d[2]<d[3],/NaN|undefined/.test(x.innerHTML)]}"); T('sans bougies : pointillés, sans prix, différents selon l’UT',q==[4,0,True,False],q)
    q=p.evaluate("()=>[silPts([]),silPts(Array.from({length:30},(_,i)=>({t:i,o:5,h:5,l:5,c:5})))]"); T('bougies absentes ou plates : rien d’inventé',q==[None,None],q)
    T('aucun ordre envoyé',p.evaluate("!__FK.log.some(x=>[2106,2107,2108,2109,2110,2111].includes(x[0]))")); T('aucune erreur',not e,e); ctx.close()
    # petit téléphone, tablette
    for w,h in ((360,640),(720,1081)):
        ctx,p,e=opened(b,'calme',w,h); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(300); p.tap('#instChips [data-v=DAX]'); p.wait_for_timeout(1500); lire(p,(('W1','up'),('M15','range'))); p.wait_for_timeout(500); T(f'{w} px : rien ne déborde',p.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#pUtAlign .us b')].every(x=>x.scrollWidth<=x.clientWidth+1)")); p.screenshot(path=f'sil-{w}.png'); T('aucune erreur',not e,e); ctx.close()
print(f'{sum(R)}/{len(R)}')
