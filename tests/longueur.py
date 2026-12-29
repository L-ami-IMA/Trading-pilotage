"""Raccourcir un biseau ou un triangle (29/12, « raccourcir le biseau… paramétrable ») : le dessin s'arrête où il veut, les prix ne bougent pas.
Au doigt : « Raccourcir », tirer un carré, revenir à la pointe, « Entier », roue du plein écran ; ordre, robot, ancien, autres UT, copie, déplacement, fichier de tracés."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x,flush=True)
PATH="()=>{__FK.still=true;__FK.px=24300;__FK.wig=9;__FK.path=(m,i)=>i===101?(24300+(m-Date.now()/6e4)/60*4+Math.round(12*Math.sin((m-Date.now()/6e4)/60/5))):i===103?98100:47210;localStorage.cvTips=9}"
# bi : son biseau montant presque vertical (pointe loin à droite, au-dessus de l'écran) ; de : descendant ; tr : triangle
DR="""async()=>{const n=Date.now(),H=36e5,at=new Date(n-9e8).toISOString(),F=(id,ut,a,b,c,d)=>({id,type:'tri',ut,at,ok:1,a:{t:n-a[0]*H,p:a[1]},b:{t:n-b[0]*H,p:b[1]},c:{t:n-c[0]*H,p:c[1]},d:{t:n-d[0]*H,p:d[1]}});await cvDrLoad();CV.drAll.DAX=[
 F('bi','H1',[52,24060],[22,24225],[46,23990],[14,24190]),F('de','H1',[52,24560],[22,24440],[46,24470],[18,24386]),F('tr','D1',[52,24290],[15,24260],[52,24150],[15,24190])];cvDrSave();cvDrChrome();cvDirty()}"""
d_=lambda p,i='bi':p.evaluate("i=>JSON.parse(JSON.stringify(cvDrList().find(d=>d.id===i)||null))",i)
prix=lambda p,i='bi':p.evaluate("i=>{const E=cvEdges(cvDrList().find(d=>d.id===i)),n=window.__t0=window.__t0||Date.now();return JSON.stringify([-40,-10,0,20,40].map(h=>E.map(e=>lnAt(e,n+h*36e5,'DAX'))).concat(E.map(e=>[e.a,e.b,e.ka,e.kb,e.ext,e.nm])))}",i)
bout=lambda p,i='bi':p.evaluate("i=>{const r=CV.cv.getBoundingClientRect();return cvEdges(cvDrList().find(d=>d.id===i)).map(l=>{const g=cvSegPx(l).s1;return [r.left+g[0],r.top+g[1]]})}",i)
def t(p,s,ms=450):
    q=p.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return t&&e.contains(t)?[x,y]:null}",s)
    if not q: raise Exception('pas touchable : '+s)
    p.touchscreen.tap(*q); p.wait_for_timeout(ms)
def tire(p,a,b,n=12):
    c=p.context.new_cdp_session(p); ev=lambda k,*P:c.send('Input.dispatchTouchEvent',{'type':'touch'+k,'touchPoints':[{'x':x,'y':y} for x,y in P]}); ev('Start',a)
    for i in range(1,n+1): ev('Move',[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]); p.wait_for_timeout(12)
    ev('End'); p.wait_for_timeout(350)
def touche(p,i='bi',h=-35): # sur le bord, à une heure donnée
    x,y=p.evaluate("([i,h])=>{const l=cvEdges(cvDrList().find(d=>d.id===i))[0],t=Date.now()+h*36e5,r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(t)),r.top+cvYp(lnAt(l,t,'DAX'))]}",[i,h]); p.touchscreen.tap(x,y); p.wait_for_timeout(500)
def go(b,w=448,h=923):
    ctx,p,e=opened(b,'calme',w,h); p.evaluate(PATH); p.evaluate("chartOpen()"); p.wait_for_timeout(900); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(1100); p.evaluate(DR); p.evaluate("()=>{CV.off=-22;CV.bw=(cvPW()/100);CV.ym={mid:24330,span:760};cvDirty()}"); p.wait_for_timeout(400); return ctx,p,e
H0=36e5
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(360,640),(720,1081)):
        ctx,p,e=go(b,w,h); N=f'{w} : '
        try:
            P0=prix(p); avant=bout(p); now=p.evaluate("Date.now()"); p.screenshot(path=f'lg-{w}-0.png'); touche(p); T(N+'biseau choisi, « Raccourcir » est là',p.evaluate("CV.sel")=='bi' and p.inner_text('[data-cvact=len] small')=='Raccourcir' and not p.locator('[data-cvact=inf]').is_visible(),p.inner_text('#cvSelBar')); p.screenshot(path=f'lg-{w}-1.png')
            t(p,'[data-cvact=len]'); d=d_(p); B=bout(p); T(N+'un toucher : coupé juste après les bougies, à l’écran',d.get('t1') and now<d['t1']<now+60*H0 and all(0<x<w and 0<y<h for x,y in B) and B[0][0]<avant[0][0]-10,[d.get('t1',0)-now,B,avant]); T(N+'les deux bords s’arrêtent au même instant',abs(B[0][0]-B[1][0])<1.5,B); p.screenshot(path=f'lg-{w}-2.png')
            T(N+'les prix des bords n’ont pas bougé',prix(p)==P0); T(N+'rien ne déborde dans la barre',p.evaluate("[...document.querySelectorAll('#cvSelBar button')].filter(b=>b.offsetParent).every(b=>b.getBoundingClientRect().right<=innerWidth+1&&b.getBoundingClientRect().left>=-1&&b.scrollWidth<=b.clientWidth+2)"))
            a=B[0]; c=p.evaluate("()=>{const l=cvEdges(cvDrList()[0])[0],t=Date.now()-12*36e5,r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(t)),r.top+cvYp(lnAt(l,t,'DAX'))]}"); tire(p,a,c); d=d_(p); B=bout(p); T(N+'tiré vers le bas : il s’arrête sous le doigt, avant le prix d’aujourd’hui',abs(B[0][0]-c[0])<6 and abs(B[0][1]-c[1])<10 and d['t1']<now,[B,c]); T(N+'l’angle et les prix n’ont pas bougé',prix(p)==P0 and p.evaluate("CV.lenMode")); p.screenshot(path=f'lg-{w}-3.png')
            a=bout(p)[1]; tire(p,a,[a[0]+14,a[1]-60]); T(N+'l’autre carré allonge',d_(p)['t1']>d['t1'] and prix(p)==P0,[d_(p)['t1']-d['t1']])
            t(p,'[data-cvact=inf]'); T(N+'« Entier » : comme au départ',not d_(p).get('t1') and prix(p)==P0 and max(abs(u-v) for x,y in zip(bout(p),avant) for u,v in zip(x,y))<1,[bout(p),avant])
        except Exception as x: T(N+'parcours',False,str(x)[:300])
        T(N+'aucune erreur',not e,e[:3]); ctx.close()

    def cas(nom,f):
        ctx,p,e=go(b)
        try: f(p,nom+' : ')
        except Exception as x: T(nom,False,str(x)[:300])
        T(nom+' : aucune erreur',not e,e[:3]); ctx.close()
    def coupe(p,i='bi'): touche(p,i) if i!='tr' else touche(p,i,-40); t(p,'[data-cvact=len]')
    def pointe(p,N): # tirer jusqu'au bout = la pointe ; triangle et biseau descendant
        for i in ('de','tr'):
            P0=prix(p,i); coupe(p,i); T(N+i+' raccourci',d_(p,i).get('t1') and prix(p,i)==P0,d_(p,i)); p.screenshot(path=f'lg-{i}.png'); a=bout(p,i)[0]; q=p.evaluate("i=>{const d=cvDrList().find(d=>d.id===i),l=cvEdges(d)[0],r=CV.cv.getBoundingClientRect(),k=l.kb,ax=cvX(cvIdxT(l.a.t)),bx=cvX(cvIdxT(l.b.t)),ay=cvYp(l.a.p),by=cvYp(l.b.p);return [r.left+ax+(bx-ax)*k,r.top+ay+(by-ay)*k]}",i)
            q=[min(q[0],p.evaluate("cvPW()")-2),q[1]]; tire(p,a,q); T(N+i+' tiré jusqu’à la pointe : de nouveau entier',(not d_(p,i).get('t1')) or q[0]>p.evaluate("cvPW()")-4,[d_(p,i),q])
            d=d_(p,i); p.evaluate("i=>{const d=cvDrList().find(d=>d.id===i);delete d.t1;CV.sel=null;cvDrSet(cvDrList());cvDrChrome()}",i)
    cas('triangle et descendant',pointe)
    def mini(p,N): coupe(p); a=bout(p)[0]; r=p.evaluate("(()=>{const r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(cvDrList()[0].a.t))-40,r.top+cvPH()-5]})()"); tire(p,a,[max(3,r[0]),r[1]]); d=d_(p); T(N+'tiré trop loin à gauche : il en reste un bout',d['t1']>max(d['a']['t'],d['c']['t']),d)
    cas('trop court',mini)
    def ordre(p,N):
        P0=prix(p); coupe(p); a=bout(p)[0]; c=p.evaluate("()=>{const l=cvEdges(cvDrList()[0])[0],t=Date.now()-12*36e5,r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(t)),r.top+cvYp(lnAt(l,t,'DAX'))]}"); tire(p,a,c); court=bout(p)
        p.evaluate("""async()=>{const n=Date.now(),d=lnFind('bi#0',CV.drAll.DAX,'DAX');await ctSave({orLines:{q:{sid:'q',inst:'DAX',symId:101,did:'bi#0',geo:lnCopy(d),kind:'touch',ut:'H1',minN:0,exp:n+20*36e5,side:-1,lot:1,slD:30,tpD:60,exit:{m:'tp',d:1,be:1,at:2},fid:'',slD0:30,state:'wait',phase:'',at:new Date(n).toISOString(),armT:n}}});cvDrChrome();cvDirty()}"""); p.wait_for_timeout(500)
        T(N+'un ordre s’en sert : montré en entier, même prix',bout(p)[0][1]<court[0][1]-20 and prix(p)==P0,[bout(p),court]); T(N+'l’ordre garde sa ligne, son prix de maintenant existe',p.evaluate("Number.isFinite(lnAt(lnGeo(CT.orLines.q),Date.now(),'DAX'))&&lnActive(CT.orLines.q)")); t1=d_(p)['t1']; p.evaluate("()=>{CV.lenMode=false;CV.sel='bi';cvDrChrome()}"); t(p,'[data-cvact=len]'); T(N+'« Longueur » : refusé et dit',not p.evaluate("CV.lenMode") and 'reste entier' in p.inner_text('#toastBox') and d_(p)['t1']==t1,p.inner_text('#toastBox'))
        T(N+'le plan du robot est le même, raccourci ou non',p.evaluate("()=>{const d=cvDrList()[0],k=d.t1,f=()=>lnGeoTok(lnFind('bi#0',cvDrList(),'DAX'),'DAX',Math.floor(Date.now()/36e5)*36e5,1).join();const a=f();delete d.t1;const b=f();d.t1=k;return a===b}")); p.evaluate("ctSave({orLines:{}})"); p.wait_for_timeout(500); T(N+'ordre fini : il redevient court tout seul',max(abs(u-v) for x,y in zip(bout(p),court) for u,v in zip(x,y))<2,[bout(p),court])
    cas('ordre',ordre)
    def ticket(p,N): # raccourci avant le prix d'aujourd'hui, choisi comme entrée : tout marche comme avant
        coupe(p); p.evaluate("()=>{const d=cvDrList()[0];d.t1=Date.now()-10*36e5;cvDrSet(cvDrList());cvDirty()}"); p.wait_for_timeout(300); t(p,'[data-cvact=lnent]',900); T(N+'bord raccourci choisi comme entrée : accepté, montré en entier',p.evaluate("OT&&OT.ln&&OT.ln.did||''").startswith('bi#') and p.evaluate("Number.isFinite(ordState(OT).ref)") and p.evaluate("cvCut(cvEdges(cvDrList()[0])[0])")==0,p.evaluate("OT&&OT.ln")); p.evaluate("()=>{OT=null;ordClose()}"); p.wait_for_timeout(400); T(N+'ticket fermé : de nouveau court',p.evaluate("cvCut(cvEdges(cvDrList()[0])[0])")>0)
    cas('ticket',ticket)
    def reste(p,N):
        coupe(p); t1=d_(p)['t1']; P0=prix(p)
        for u in ('M15','H1'): p.evaluate("u=>cvSet('DAX',u)",u); p.wait_for_timeout(1100)
        T(N+'autre UT et retour : même coupe',d_(p)['t1']==t1); p.evaluate("()=>{CV.off=-22;CV.bw=cvPW()/100;CV.ym={mid:24330,span:760};cvDirty()}"); p.wait_for_timeout(300)
        p.evaluate("vtSet('bi','a')"); p.wait_for_timeout(300); T(N+'en « Ancien » : entier, il se réveille au bon prix',p.evaluate("cvCut(cvEdges(cvDrList()[0])[0])")==0 and p.evaluate("vtAt(cvDrList()[0]).every(Number.isFinite)")); p.evaluate("vtSet('bi','')"); p.wait_for_timeout(300); T(N+'remis au propre : court',p.evaluate("cvCut(cvEdges(cvDrList()[0])[0])")==t1)
        touche(p); t(p,'[data-cvact=dup]'); c=p.evaluate("cvDrList().slice(-1)[0]"); T(N+'copie : même longueur',c['id']!='bi' and c['t1']==t1,c); t(p,'[data-cvact=del]')
        touche(p); a=p.evaluate("()=>{const l=cvEdges(cvDrList()[0])[0],t=Date.now()-45*36e5,r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(t)),r.top+cvYp(lnAt(l,t,'DAX'))]}"); x0=bout(p); tire(p,a,[a[0]+30,a[1]-20]); x1=bout(p); T(N+'glissé en entier : sa longueur suit',abs(x1[0][0]-x0[0][0]-30)<8 and abs(x1[0][1]-x0[0][1]+20)<12,[x0,x1])
        p.evaluate("()=>{const d=cvDrList()[0];d.lock=true;cvDrSet(cvDrList());cvDrChrome()}"); T(N+'verrouillé : plus de réglage',not p.locator('[data-cvact=len]').is_visible() and not p.locator('[data-cvact=inf]').is_visible()); p.evaluate("()=>{const d=cvDrList()[0];delete d.lock;cvDrSet(cvDrList());cvDrChrome()}")
        T(N+'fichier de tracés : la longueur passe',p.evaluate("xtTrait(JSON.parse(JSON.stringify(cvDrList()[0]))).t1===cvDrList()[0].t1")); d=d_(p); p.reload(); p.wait_for_timeout(1800); p.evaluate(PATH); p.evaluate("chartOpen()"); p.wait_for_timeout(1300); T(N+'gardé après fermeture',d_(p)==d,[d_(p),d])
    cas('ce qui suit',reste)
    def grand(p,N):
        p.evaluate("cvFull(true)"); p.wait_for_timeout(400); touche(p); T(N+'la roue propose « Raccourcir »',p.locator('[data-ro=len]').is_visible() and 'Raccourcir' in p.inner_text('#cvRo')); t(p,'[data-ro=len]'); T(N+'coupé sans quitter le grand écran',d_(p).get('t1') and p.evaluate("CV.full&&CV.lenMode&&!RO.on")); p.screenshot(path='lg-grand.png'); a=bout(p)[0]; t0=d_(p)['t1']; tire(p,a,[a[0]-12,a[1]+50]); T(N+'le carré se tire',d_(p)['t1']<t0,[d_(p)['t1']-t0])
    cas('plein écran',grand)
    def passe(p,N): coupe(p); p.evaluate("()=>{const d=cvDrList()[0];d.pass=true;d.t1=Date.now()-25*36e5;cvDrSet(cvDrList());cvDirty()}"); p.wait_for_timeout(500); n=p.evaluate("()=>{let n=0;const f=CV.ctx.arc,t=cvX(cvIdxT(cvDrList()[0].t1))+cvX(1)-cvX(0);CV.ctx.arc=function(x,y,r){if(r===8.5&&x>t)n++;return f.apply(this,arguments)};cvDraw();CV.ctx.arc=f;return n}"); T(N+'aucun passage numéroté dans le vide',n==0,n);
    cas('passages',passe)
    b.close()
print(f'{sum(R)}/{len(R)}')
