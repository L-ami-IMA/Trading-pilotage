"""La tablette qu'on tourne (29/12) : l'appli reste ouverte, chaque écran se remet à la bonne taille, rien ne se perd. Taille de sa tablette : 720 x 1081 debout, 1152 x 649 couchée."""
from base import *
R=[]; IM='/tmp/essais/'
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else str(x)[:700])
D,C=(720,1081),(1152,649)
TAILLE_G="()=>{const r=CV.cv.getBoundingClientRect(),d=$('cvDock').getBoundingClientRect(),o=document.querySelector('.or-panel'),q=o&&o.offsetWidth?o.getBoundingClientRect():null;return {w:r.width,l:r.left,r:r.right,b:r.bottom,db:d.bottom,cw:Math.abs(CV.cv.width/devicePixelRatio-r.width),sw:document.documentElement.scrollWidth-innerWidth,o:q&&[q.left,q.top,q.right,q.bottom]}}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'plein',*D); J=p.evaluate
    def tourne(t): p.set_viewport_size({'width':t[0],'height':t[1]}); p.wait_for_timeout(600); assert J('[innerWidth,innerHeight]')==list(t) # set_viewport_size et non CDP : une capture remettrait l'ancienne taille
    NAV="()=>{const r=$('nav').getBoundingClientRect();return r.height>innerHeight*.6&&r.left<=1?'gauche':Math.abs(r.bottom-innerHeight)<2?'bas':'?'}"
    tourne(D)
    for g in ('home','journal','evolution','backup','prepare'):
        J(f"go('{g}')"); p.wait_for_timeout(500); a=J(NAV); tourne(C); c=J(NAV); x=J("[document.documentElement.scrollWidth-innerWidth,$('%s').classList.contains('active')]"%g); tourne(D); d=J(NAV)
        T(f'{g} : la barre passe du bas à la gauche, et revient ; même écran, rien ne dépasse',(a,c,d)==('bas','gauche','bas') and x[0]<=0 and x[1],(a,c,d,x))
    # une réponse en cours d'écriture reste là
    J("()=>{newTrade();go('prepare');$('tInstrument').value='DAX';setPTab('levels',true);const x=$('tContext');x.value='Je tourne en écrivant';x.dispatchEvent(new Event('input',{bubbles:true}))}"); p.wait_for_timeout(400); tourne(C); tourne(D); T('ce que j’écris reste là',J("$('tContext').value")=='Je tourne en écrivant')
    # le graphique
    J("()=>{localStorage.cvTips=9;chartOpen();cvSet('DAX','H1')}"); p.wait_for_timeout(1600)
    def graphe(n,W,H,o=False):
        r=J(TAILLE_G); ok=r['cw']<=1.5 and r['sw']<=0 and r['l']>=-1 and r['r']<=W+1 and r['db']<=H+1 and (not o or (r['o'] and r['o'][0]>=-1 and r['o'][2]<=W+1 and r['o'][1]>=-1 and r['o'][3]<=H+1)); T(n,ok,r); return r
    L="JSON.stringify(cvDrList().map(d=>[d.id,d.a,d.b]))"; J("()=>{const B=CV.bars,n=B.length;CV.drAll=CV.drAll||{};CV.drAll.DAX=[{id:'k1',ut:'H1',at:new Date().toISOString(),type:'chan',ext:1,a:{t:B[n-60].t,p:B[n-60].l},b:{t:B[n-6].t,p:B[n-6].l},dp:60},{id:'k2',ut:'D1',at:new Date().toISOString(),type:'h',a:{t:B[n-30].t,p:B[n-30].c}}];cvDrSave();cvDirty()}"); p.wait_for_timeout(400); t0=J(L)
    graphe('graphique debout',*D); tourne(C); graphe('graphique couché',*C); p.screenshot(path=IM+'to-couche.png')
    J("()=>cvFull(true)"); p.wait_for_timeout(400); r=J("()=>{const q=CV.cv.getBoundingClientRect();return [q.left,q.right,q.top,q.bottom,innerWidth,innerHeight]}"); T('couché, graphique seul : toute la largeur, toute la hauteur',r[0]<=1 and r[1]>=r[4]-1 and r[2]<=1 and r[3]>=r[5]-1,r); p.screenshot(path=IM+'to-seul.png'); tourne(D); r=J("()=>{const q=CV.cv.getBoundingClientRect();return [q.left,q.right,q.top,q.bottom,innerWidth,innerHeight,!!CV.full]}"); T('debout, toujours seul, tout l’écran',r[6] and r[1]>=r[4]-1 and r[3]>=r[5]-1,r); J("()=>cvFull(false)"); p.wait_for_timeout(400)
    # le ticket : à droite couché, en bas debout, mêmes prix
    ORD="__FK.log.filter(l=>l[0]>=2106&&l[0]<=2111).length"; n0=J(ORD)
    J("()=>{ordOpen({fresh:true});OT.side=1;OT.sl='24285';OT.tp='24360';OT.lot='2';ordRenderNew()}"); p.wait_for_timeout(500); graphe('ticket debout, entier',*D,True); tourne(C); r=graphe('ticket couché, entier',*C,True); T('couché : le ticket est à droite, le graphique reste à gauche',r['o'] and r['o'][0]>500 and r['r']<=r['o'][0]+2,r); T('prix du ticket inchangés',J("[OT.sl,OT.tp,OT.lot]")==['24285','24360','2'],J("[OT.sl,OT.tp,OT.lot]")); p.screenshot(path=IM+'to-ticket.png'); tourne(D); T('… et de retour debout',J("[OT.sl,OT.tp,OT.lot]")==['24285','24360','2']); T('tourner n’envoie rien chez cTrader',J("__FK.log.length")>5 and J(ORD)==n0,(n0,J(ORD)))
    J("()=>{ordClose()}"); p.wait_for_timeout(300)
    # le doigt vise juste après rotation : le trait touché est bien pris
    tourne(C); q=J("()=>{const d=cvDrList().find(x=>x.id==='k2'),r=CV.cv.getBoundingClientRect();return [r.left+cvPW()*.3,r.top+cvYp(d.a.p)]}"); p.touchscreen.tap(*q); p.wait_for_timeout(500); T('couché : le trait touché est bien celui sous le doigt',J("CV.sel")=='k2',(q,J("CV.sel"))); J("()=>{CV.sel=null;try{roClose()}catch{};cvDrChrome()}"); tourne(D); T('les traits n’ont pas bougé',J(L)==t0)
    J("()=>{chartClose()}"); p.wait_for_timeout(300); T('aucune erreur',not e,e[:4]); ctx.close(); b.close()
print(sum(R),'/',len(R)); raise SystemExit(0 if all(R) else 1)
