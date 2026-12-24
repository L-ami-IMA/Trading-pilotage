"""Le graphique seul, en grand : un toucher dans le vide cache tout ce qu'il y a autour, un autre le ramène."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
VU="""()=>['.cv-top','.cv-dock','.cv-draw','#srBtn','.cv-ord'].map(s=>{const e=document.querySelector('#cv '+s);return !!(e&&e.offsetParent!==null&&e.getBoundingClientRect().height>0)})"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((412,915),(360,640),(915,412)):
        ctx,p,e=opened(b,'calme',w,h); p.evaluate("()=>{localStorage.cvTips=9;CV.drAll=null;return dbPut('meta',{id:'cvDraws',byInst:{}})}"); p.evaluate("()=>{__FK.still=true;chartOpen()}"); p.wait_for_timeout(1300); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(1200)
        def tap(x=.4,y=.25,n=1,ms=450):
            bx=p.locator('#cvCanvas').bounding_box()
            for _ in range(n): p.touchscreen.tap(bx['x']+bx['width']*x,bx['y']+bx['height']*y); p.wait_for_timeout(60 if n>1 else 0)
            p.wait_for_timeout(ms)
        full=lambda:p.evaluate("!!CV.full"); haut=lambda:p.evaluate("[CV.h,CV.cv.getBoundingClientRect().top]")
        h0=haut(); T(f'{w} px : au départ, tout est là',p.evaluate(VU)==[True]*5 and not full(),p.evaluate(VU)); p.screenshot(path=f'pl-{w}a.png')
        tap(); h1=haut(); T('un toucher : le graphique seul, sur tout l’écran',full() and p.evaluate(VU)==[False]*5 and abs(h1[0]-h)<=2 and h1[1]<=1,(p.evaluate(VU),h0,h1)); p.screenshot(path=f'pl-{w}b.png')
        T('image dessinée, pas d’écran noir',p.evaluate("(()=>{const d=CV.ctx.getImageData(0,0,CV.cv.width,CV.cv.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>150)n++;return n})()")>2000)
        o=p.evaluate("CV.off"); bx=p.locator('#cvCanvas').bounding_box(); p.mouse.move(bx['x']+w*.3,bx['y']+h*.5); p.mouse.down(); p.mouse.move(bx['x']+w*.55,bx['y']+h*.5,steps=6); p.wait_for_timeout(120); p.mouse.up(); p.wait_for_timeout(400); T('faire défiler ne ramène rien',full() and p.evaluate("CV.off")>o)
        tap(n=2); T('deux touchers : retour au présent, toujours en grand',full() and p.evaluate("CV.off")==0,(full(),p.evaluate("CV.off")))
        p.mouse.move(bx['x']+w*.4,bx['y']+h*.4); p.mouse.down(); p.wait_for_timeout(500); T('appui long : le détail d’une bougie marche',p.evaluate("!!CV.cross")); p.mouse.up(); p.wait_for_timeout(400); T('et le lâcher ne ramène rien',full())
        p.mouse.move(bx['x']+w*.4,bx['y']+h*.4); p.mouse.down(); p.wait_for_timeout(500); p.mouse.move(bx['x']+w*.5,bx['y']+h*.4,steps=4); p.mouse.up(); p.wait_for_timeout(300); T('réticule déplacé : il reste',p.evaluate('!!CV.cross') and full()); tap(); T('un toucher le ferme, et seulement ça',not p.evaluate('!!CV.cross') and full())
        tap(); T('un autre toucher : UT, outils et ordre reviennent, même taille qu’avant',not full() and p.evaluate(VU)==[True]*5 and haut()==h0,(p.evaluate(VU),haut(),h0))
        tap(n=2); T('deux touchers dans la vue normale : retour au présent, rien ne se cache',not full() and p.evaluate("CV.off")==0)
        # tes traits : inchangés en vue normale, jamais attrapés en grand
        p.evaluate("()=>{const B=CV.bars,m=CV.yMap;cvDrSet([{id:'m1',type:'h',ut:'H1',at:new Date().toISOString(),a:{t:B[B.length-60].t,p:(m.lo+m.hi)/2}}]);cvDrChrome();cvDirty()}"); p.wait_for_timeout(200); ln=lambda:p.evaluate("cvYp(cvDrList()[0].a.p)/CV.h")
        tap(.4,ln()); T('toucher un trait : ses réglages, comme avant',not full() and p.evaluate("CV.sel")=='m1'); tap(.4,.12); T('toucher à côté : il se désélectionne, sans plein écran',not full() and p.evaluate("CV.sel")is None); tap(.4,.12); T('puis le graphique seul',full()); d=p.evaluate("JSON.stringify(cvDrList())")
        tap(.4,ln()); T('en grand, toucher un trait : sa roue, toujours en grand, rien n’a bougé',full() and p.evaluate("RO.on") and p.evaluate("JSON.stringify(cvDrList())")==d); tap(.4,.12 if ln()>.4 else .85); T('à côté : la roue se referme, toujours en grand',full() and not p.evaluate("RO.on") and p.evaluate("CV.sel")is None); tap(.4,.12); T('puis tout revient',not full())
        # échelle des prix, outil actif, liste des instruments, élan
        bx=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(bx['x']+bx['width']-20,bx['y']+bx['height']*.4); p.wait_for_timeout(450); T('l’échelle des prix ne cache rien',not full())
        outil(p,'h'); tap(.5,.7); T('outil actif : le toucher trace',not full() and p.evaluate("cvDrList().length")==2); p.evaluate("()=>{CV.sel=null;CV.tool=null;cvDrChrome();cvDirty()}")
        if p.evaluate("cvInsts().length")>1: p.tap('#cvIb'); p.wait_for_timeout(150); tap(.8,.8); T('refermer la liste des instruments : seulement ça',not full() and not p.evaluate("CV.instOpen"))
        p.evaluate("()=>{CV.off=120;CV.vel=.04;cvDirty()}"); p.wait_for_timeout(80); bx=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(bx['x']+w*.4,bx['y']+30); p.wait_for_timeout(450); T('arrêter le défilement : seulement ça',not full() and p.evaluate("CV.vel")==0); p.evaluate("()=>{CV.off=0;cvDirty()}")
        # le bouton Ordre revient sous le doigt : pas de toucher involontaire
        p.evaluate("()=>{CV.sel=null;cvDrSet([]);cvDrChrome();cvDirty()}"); p.wait_for_timeout(150)
        tap(.4,.12); T('en grand',full()); p.touchscreen.tap(w*.8,h-34); p.wait_for_timeout(290); p.touchscreen.tap(w*.8,h-34); p.wait_for_timeout(150); T('toucher juste après, là où « Ordre » revient : le ticket ne s’ouvre pas',not p.evaluate("!!OR.sheet")); p.wait_for_timeout(500)
        if full(): tap()
        # le ticket, une panne et la fermeture remettent tout
        tap(.4,.12); p.evaluate("ordOpen({inst:'DAX',from:'chart'})"); p.wait_for_timeout(500); T('ticket ouvert : vue normale',not full()); y=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(y['x']+y['width']*.5,y['y']+20); p.wait_for_timeout(450); T('ticket ouvert : un toucher ne cache rien',not full()); p.evaluate("ordClose()"); p.wait_for_timeout(400)
        if full() is False: tap(.4,.12)
        T('en grand',full()); p.evaluate("()=>{CV.live=false;CV.offAt=Date.now()-5000;cvOff()}"); p.wait_for_timeout(100); T('« Prix figé » reste visible en grand',p.locator('#cvOff').is_visible()); p.evaluate("cvMsg('x')"); T('un message à lire ramène tout',not full()); p.evaluate("()=>{cvMsg('');CV.live=true;cvOff()}"); p.wait_for_timeout(400)
        tap(.4,.12); p.evaluate("chartClose()"); p.wait_for_timeout(300); p.evaluate("chartOpen()"); p.wait_for_timeout(900); T('rouvert : vue normale',not full() and p.evaluate(VU)==[True]*5); T('aucune erreur',not e,e); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
