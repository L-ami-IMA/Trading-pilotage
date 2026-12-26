"""Ton compte FTMO (67-ftmo.js) : solde et jours lus chez cTrader à part, jamais pendant la synchro (elle retarderait la ligne d'arrêt), limite, objectif, marge, étape par compte. Rien n'est envoyé."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else str(x)[:500])
nb=lambda s:' '.join(s.replace('\u00a0',' ').replace('\u202f',' ').split())
# compte ouvert il y a 70 jours ; 3 positions anciennes (avant les 30 jours de la première synchro), 2 récentes dont une ouverte le même jour qu'une autre ; soldes laissés par les clôtures
D="""()=>{const D=864e5,n=Date.now(),S=__FK;S.reg=n-70*D;S.bal=99400;S.pos={};S.ord={};let k=9000;const o=(j,h,bal)=>{const id=++k,t=n-j*D+h*36e5;S.deals.push({dealId:id*10,orderId:id,positionId:id,symbolId:101,tradeSide:1,volume:100,filledVolume:100,executionPrice:24000,executionTimestamp:t,dealStatus:2,commission:0,moneyDigits:2});
 S.deals.push({dealId:id*10+1,orderId:id+500,positionId:id,symbolId:101,tradeSide:2,volume:100,filledVolume:100,executionPrice:24010,executionTimestamp:t+18e5,dealStatus:2,moneyDigits:2,closePositionDetail:{entryPrice:24000,grossProfit:1000,swap:0,commission:0,moneyDigits:2,balance:Math.round(bal*100)}})};
 S.deals=[];o(65,0,101000);o(50,0,104000);o(45,0,103000);o(5,0,99800);o(2,-1,99600);o(2,0,99400);
 /* un ordre retiré ou refusé n'est pas une position */ S.deals.push({dealId:1,orderId:1,positionId:77,symbolId:101,tradeSide:1,volume:100,executionTimestamp:n-20*D,dealStatus:4});__FK.log.length=0}"""
def neuf(b,sc='calme',w=412,h=915):
    ctx,p,e=opened(b,sc,w,h); p.wait_for_function("!ctBusy",timeout=30000); p.wait_for_timeout(300); p.wait_for_function("!ctBusy",timeout=30000) # la synchro de l'ouverture d'abord
    p.evaluate("async()=>{await ctSave({ftmo:undefined,ftStep:undefined})}"); p.evaluate(D); return ctx,p,e
def voir(p): p.evaluate("()=>{go('evolution');setETab('stats');$('evAcct').dataset.h='';ftRender()}"); p.wait_for_timeout(300); return nb(p.inner_text('#evAcct'))
pose="async([bal,step,x])=>{const n=Date.now(),op={};for(let i=0;i<(x.j??6);i++)op['x'+i]=n-(i+1)*864e5;await ctSave({ftStep:step,ftmo:{bal,at:x.at?n-x.at:n,cov:n,reg:n-9e9,full:x.full??true,op,eb:x.eb||{}}});FT.try=n+9e9}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    LU="()=>!FT.busy&&CT.ftmo&&CT.ftmo.full"; N="__FK.log.filter(x=>x[0]===2133).length"
    # 1. la vraie lecture, quand l'écran s'ouvre
    ctx,p,e=neuf(b); T('écran fermé : rien n’est lu',p.evaluate("!CT.ftmo&&!FT.busy")); p.evaluate("ctSync(true)"); p.wait_for_function("!ctBusy",timeout=20000); T('la synchro ne lit pas le compte : elle reste courte',p.evaluate("!CT.ftmo&&!__FK.log.some(x=>x[0]===2121)"))
    p.evaluate("()=>{go('evolution');setETab('stats')}"); s=nb(p.inner_text('#evAcct')); T('lecture dite',"Lecture de ton compte" in s,s); T('la synchro reste libre pendant ce temps',p.evaluate("FT.busy&&!ctBusy")); p.wait_for_function(LU,timeout=30000); p.wait_for_timeout(300); s=nb(p.inner_text('#evAcct')); F=p.evaluate("CT.ftmo"); T('solde de cTrader',F['bal']==99400,F['bal'])
    T('tout l’historique, ordres refusés exclus',len(F['op'])==6,F['op']); T('5 jours pour 6 positions',p.evaluate("new Set(Object.values(CT.ftmo.op).map(ftDay)).size")==5)
    T('l’étape n’est pas devinée','Où en est ce compte ?' in s and p.locator('[data-ft]').count()==4 and 'limite' not in s,s); p.screenshot(path='ftmo-choix.png')
    p.locator('[data-ft="1"]').tap(); p.wait_for_timeout(400); s=nb(p.inner_text('#evAcct')); T('étape 1 : −0,6 %, limite −10 %, objectif +10 %, 5 jours sur 4',all(x in s for x in ('−0,6 %','−10 %','+10 %','9,4 %','5 jours, minimum 4 : fait','Loin de la limite')),s)
    T('aucun ordre envoyé',p.evaluate("!__FK.log.some(x=>[2106,2107,2108,2109,2110,2111].includes(x[0]))")); n=p.evaluate(N); p.evaluate("()=>{go('home');go('evolution')}"); p.wait_for_timeout(600); T('revenir tout de suite : rien n’est relu',p.evaluate(N)==n)
    p.evaluate("()=>{__FK.bal=98900;ftLook(true)}"); p.wait_for_function("()=>!FT.busy&&CT.ftmo.bal===98900",timeout=20000); T('ensuite : une seule demande, l’historique est gardé',p.evaluate(N)-n==1 and p.evaluate("ftCalc().days")==5,p.evaluate(N)-n)
    p.locator('[data-ft-step]').tap(); p.wait_for_timeout(200); T('l’étape se change au même endroit',p.locator('.ft-p button.on').get_attribute('data-ft')=='1'); p.locator('[data-ft="2"]').tap(); p.wait_for_timeout(300); s=nb(p.inner_text('#evAcct')); T('étape 2 : objectif 5 %','+5 %' in s and p.locator('.ft-p').count()==0,s)
    p.evaluate("go('home')"); p.wait_for_timeout(300); T('rien sur l’Accueil','FTMO' not in p.inner_text('#home')); T('aucune erreur',not e,e); ctx.close()
    # 2. pannes
    ctx,p,e=neuf(b); p.evaluate("__FK.noTrader=true"); p.evaluate("()=>{go('evolution');setETab('stats')}"); p.wait_for_function("!FT.busy",timeout=30000); s=nb(p.inner_text('#evAcct')); T('solde refusé : dit, avec « Lire maintenant »',p.locator('[data-ft-sync]').is_visible() and 'pas encore lu' in s,s)
    p.evaluate("()=>{__FK.noTrader=false;window.__s=ctClient;let k=0;ctClient=(...a)=>{const c=__s(...a),f=c.send.bind(c);c.send=(t,q,...r)=>t===2133&&++k>4?Promise.reject(new Error('coupé')):f(t,q,...r);return c};ctSave({ftStep:'1'})}"); p.tap('[data-ft-sync]'); p.wait_for_function("()=>!FT.busy&&CT.ftmo",timeout=30000); p.wait_for_timeout(200); q=p.evaluate("[CT.ftmo.bal,!!CT.ftmo.full]"); s=nb(p.inner_text('#evAcct')); T('coupé au milieu : le solde est là, les jours ne sont pas inventés',q==[99400,False] and 'pas encore lus' in s,(q,s))
    p.evaluate("()=>{ctClient=__s;ftLook(true)}"); p.wait_for_function(LU,timeout=30000); T('repris la fois suivante',p.evaluate("ftCalc().days")==5,p.evaluate("ftCalc()"))
    r=p.evaluate("async()=>{const a=CT.acc;await ctSave({...ctSwitch('9999'),acc:'9999'});const v=[CT.ftmo,CT.ftStep];await ctSave({...ctSwitch(a),acc:a});return [v,CT.ftmo.bal,CT.ftStep]}"); T('autre compte : rien n’est repris, tout revient avec le premier',r==[[None,None],99400,'1'],r); T('aucune erreur',not e,e); ctx.close()
    # 3. les règles
    ctx,p,e=opened(b,'calme'); C=lambda:p.evaluate("ftCalc()"); H=lambda:p.evaluate("ftSay(ftCalc())"); L=p.evaluate("arBaseLine()")
    def cas(bal,step,ty='2step',**x): p.evaluate("t=>{settings.acctType=t}",ty); p.evaluate(pose,[bal,step,x]); return C(),H()
    c,h=cas(110000,'1'); T('objectif atteint',h[1]=='Objectif atteint' and h[0]=='ok',h); c,h=cas(109990,'1'); T('à 10 € près : pas encore',h[0]!='ok',h); c,h=cas(110000,'1',j=2); T('atteint, mais 2 jours manquent','Il manque 2 jours' in h[2],h)
    c,h=cas(90000+3.5*L,'1'); T('moins de 4 journées de marge : attention',h[0]=='warn' and c['j']==3,(h,c)); c,h=cas(90000+.9*L,'1'); T('moins d’une journée : rouge',h[0]=='bad' and 'mauvaise journée' in h[1],h); c,h=cas(90000,'1'); T('limite touchée',h[1]=='La limite de perte totale est touchée',h)
    c,h=cas(103000,'f'); T('compte FTMO : ni objectif ni jours',c['tgt']==0 and c['min']==0,c); c,h=cas(99000,'t'); T('essai gratuit : 5 %, 2 jours',c['tgt']==5 and c['min']==2 and 'date' not in h[2],(c,h))
    k=p.evaluate("[-3,-1,0].map(d=>ftDay(Date.now()+d*864e5))"); eb={k[0]:[1,104000],k[1]:[2,102000],k[2]:[3,106000]}
    c,h=cas(102000,'1','1step',eb=eb); T('1 étape : la limite suit le plus haut solde de fin de journée (pas celui d’aujourd’hui)',abs(c['lo']+6)<1e-6 and abs(c['marge']-8)<1e-6,c); c,h=cas(102000,'1','2step',eb=eb); T('2 étapes : elle ne bouge pas',abs(c['lo']+10)<1e-6,c); c,h=cas(97000,'2','1step'); T('étape qui n’existe pas en 1 étape : redemandée',c['S'] is None if 'S' in c else True,c); p.evaluate("settings.acctType='2step'")
    T('jour FTMO = heure de Prague, été comme hiver',p.evaluate("['2026-07-01T21:59:00Z','2026-07-01T22:01:00Z','2026-12-01T22:59:00Z','2026-12-01T23:01:00Z'].map(x=>ftDay(Date.parse(x)))")==['2026-07-01','2026-07-02','2026-12-01','2026-12-02'])
    p.evaluate(pose,[48000,'1',{}]); s=voir(p); T('solde sans rapport avec le capital de départ : dit, pas calculé','à vérifier' in s and 'limite' not in s,s); p.locator('[data-ft-set]').tap(); p.wait_for_timeout(600); T('… et ça mène au bon réglage',p.locator('#sAcctBase').is_visible())
    p.evaluate(pose,[99400,'1',{'at':3*864e5}]); s=voir(p); T('solde vieux de 3 jours : la date est dite','lu le' in s,s); T('aucune erreur',not e,e); ctx.close()
    # 4. position ouverte : le pire compte
    ctx,p,e=opened(b,'plein'); p.evaluate(pose,[99400,'1',{}]); s=voir(p); x=p.evaluate("[exNow().eur,ftCalc().worst,ftCalc().marge]"); T('position ouverte : la marge est comptée stops touchés',x[0]>0 and abs(x[1]-(-.6-x[0]/1000))<1e-6 and 'Si tous tes stops sautent' in s,(x,s)); p.locator('#evAcct').screenshot(path='ftmo-position.png'); c=p.evaluate("ftSay({...ftCalc(),pct:11})"); T('objectif avec une position ouverte : pas encore validé','une fois tout fermé' in c[1],c); ctx.close()
    # 5. partout
    for w,h in ((360,740),(320,640),(844,390)):
        ctx,p,e=opened(b,'plein',w,h); ok=[]
        for bal,st in ((99400,''),(90100,'1'),(111000,'1'),(103000,'f')):
            p.evaluate(pose,[bal,st,{}]); voir(p); ok.append(p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#evAcct *')].filter(x=>x.offsetParent&&x.tagName!=='U').every(x=>{const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&(x.scrollWidth-x.clientWidth<=1||getComputedStyle(x).display==='inline'||x.matches('.ft-t,.ft-r'))})&&[...document.querySelectorAll('#evAcct button:not(.ev-lk)')].every(x=>x.offsetHeight>=44)"))
        T(f'{w} px : rien ne déborde, touches assez grandes',all(ok) and not e,(ok,e)); ctx.close()
    ctx,p,e=opened(b,'sansct'); s=voir(p); T('sans cTrader : rien d’affiché',s=='' and not e,(s,e)); ctx.close()
    b.close(); print(f'{sum(R)}/{len(R)}')
