"""Second regard : zones S/R proposées après tes propres traits. Voir 42-second-regard.js (calcul seul : node tests/zones.js)."""
import subprocess,os
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
nb=lambda s:s.replace('\u00a0',' ').replace('\u202f',' ')
q=subprocess.run(['node',os.path.join(ICI,'zones.js')],capture_output=True,text=True); T('calcul et mesure : '+q.stdout.strip().split('\n')[-1],q.returncode==0,q.stdout[-600:])
# prix qui va et vient entre des niveaux : 24 240 / 24 300 / 24 360, avec du bruit
PATH="""()=>{const h=n=>{let x=Math.imul(n^(n>>>15),2246822519);x^=x>>>13;x=Math.imul(x,3266489917);return((x^(x>>>16))>>>0)/4294967296};const T0=Math.floor(Date.now()/6e4);__FK.wig=9;__FK.still=true;
 __FK.path=(t,s)=>{if(t>=(window.__drop||1e15))return 24120;const k=(T0-t)/60,a=60*Math.asin(Math.sin(k/7.3))/1.5708,b=k>150?60:k>70?-20:0;return 24300+a+b+(h(Math.floor(t/15))-.5)*16};__FK.px=__FK.path(T0,101);localStorage.cvTips=9}"""
def go(b,w=412,h=915,sc='calme'):
    ctx,p,e=opened(b,sc,w,h); p.evaluate(PATH); p.evaluate("()=>{CV.drAll=null;return dbPut('meta',{id:'cvDraws',byInst:{}})}"); p.evaluate("chartOpen()"); p.wait_for_timeout(1300); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(1300); return ctx,p,e
MINE="""(at)=>{const B=CV.bars;cvDrSet([...cvDrList(),{id:'m1',type:'h',ut:'H1',at:new Date(Date.now()-(at||0)).toISOString(),a:{t:B[B.length-60].t,p:24120}}]);cvDrChrome();cvDirty()}"""
Z="(srShown().map(z=>({p:z.p,lo:z.lo,hi:z.hi,n:z.n,brk:!!z.brk})))"
def tapz(p,i=0):
    p.evaluate("()=>{CV.ym={mid:24310,span:420};cvDirty()}"); p.wait_for_timeout(200)
    y=p.evaluate(f"(z=>(cvYp(z.hi)+cvYp(z.lo))/2)(srShown()[{i}])"); bx=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(bx['x']+bx['width']*.55,bx['y']+y); p.wait_for_timeout(350)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=go(b)
    # 1. tu traces d'abord
    p.tap('#srBtn'); p.wait_for_timeout(300); T('sans trait à toi : rien n’est montré, et c’est dit','Trace d’abord ta lecture en H1' in p.inner_text('#cvHint') and p.evaluate(Z)==[],p.inner_text('#cvHint')); p.screenshot(path='rg-dabord.png')
    p.evaluate(MINE,400*36e5); p.tap('#srBtn'); p.wait_for_timeout(200); T('un vieux trait ne suffit pas',p.evaluate(Z)==[]); p.evaluate("()=>cvDrSet([])"); p.evaluate(MINE); p.wait_for_timeout(200)
    T('un trait récent : le bouton s’allume','wait' not in p.get_attribute('#srBtn','class')); p.screenshot(path='rg-avant.png'); p.tap('#srBtn'); p.wait_for_timeout(500); z=p.evaluate(Z); T('1 à 3 zones, 3 touches au moins',1<=len(z)<=3 and all(q['n']>=3 for q in z),z); T('elles tombent sur les vrais niveaux',any(min(abs(q['p']-v) for v in (24240,24300,24360,24340,24280,24220,24420))<14 for q in z),z); p.screenshot(path='rg-zones.png')
    T('ne touche pas à tes tracés',p.evaluate("cvDrList().map(d=>d.id)")==['m1']); T('invisible pour tes éléments et tes ordres',p.evaluate("rdDraws('DAX').length")==1)
    # 2. figées
    p.evaluate("()=>{CV.off=120;cvDirty()}"); p.wait_for_timeout(900); T('défiler ou charger plus ne les change pas',[q['p'] for q in p.evaluate(Z)]==[q['p'] for q in z]); p.evaluate("()=>{CV.off=0;cvDirty()}"); p.wait_for_timeout(200)
    # hors de l'écran : un repère, à toucher
    p.evaluate("(z)=>{CV.ym={mid:z.p-140,span:120};cvDirty()}",z[0]); p.wait_for_timeout(250); q=p.evaluate("CV.srE"); T('zone hors de l’écran : un repère au bord',any(x['up'] for x in q),q); p.screenshot(path='rg-bord.png'); bx=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(bx['x']+q[0]['x']+30,bx['y']+q[0]['y']+13); p.wait_for_timeout(350); T('touché : elle entre à l’écran et se présente',p.evaluate("cvYp(srShown().find(z=>z.id===SV.sel).hi)")>0 and p.locator('#cvSrBar').is_visible()); p.touchscreen.tap(bx['x']+60,bx['y']+bx['height']-60) if False else p.evaluate("()=>{SV.sel=null;CV.ym=null;srChrome();cvDirty()}"); p.wait_for_timeout(200)
    # 3. toucher, garder, cacher
    tapz(p); s=nb(p.inner_text('#cvSrBar')); T('toucher : ce que c’est, deux gestes','touches' in s and 'Garder comme mon trait' in s and 'Cacher' in s,s); T('boutons à portée (48 px)',all(p.locator(f'[data-sr={k}]').bounding_box()['height']>=48 for k in('no','keep'))); p.screenshot(path='rg-choix.png'); n=len(z); p.tap('[data-sr=keep]'); p.wait_for_timeout(400); d=p.evaluate("cvDrList().slice(-1)[0]"); T('garder : une vraie ligne à toi, large comme la zone',d['type']=='h' and d['src']=='sr' and abs(d['a']['p']-z[0]['p'])<.02 and p.evaluate("lnTol(cvDrList().slice(-1)[0])")>0 and len(p.evaluate(Z))==n-1,d); T('garder ne pousse pas à entrer',not p.locator('#cvLnBar').is_visible()); p.evaluate("()=>{CV.sel=cvDrList().slice(-1)[0].id;cvDrChrome();cvDirty()}"); p.wait_for_timeout(200); T('elle s’édite comme les autres',p.locator('#cvSelBar').is_visible()); p.screenshot(path='rg-garde.png')
    p.evaluate("()=>{CV.sel=null;cvDrSet(cvDrList().filter(d=>d.id==='m1'));cvDrChrome();cvDirty()}"); p.wait_for_timeout(200); p.tap('#srBtn'); p.wait_for_timeout(200); T('masquer : tout part',p.evaluate(Z)==[]); p.tap('#srBtn'); p.wait_for_timeout(300); z=p.evaluate(Z); tapz(p); p.tap('[data-sr=no]'); p.wait_for_timeout(400); T('cacher : partie',len(p.evaluate(Z))==len(z)-1); p.tap('#srBtn'); p.wait_for_timeout(150); p.tap('#srBtn'); p.wait_for_timeout(300); T('et pas reproposée',not any(abs(q['p']-z[0]['p'])<3 for q in p.evaluate(Z)),(z,p.evaluate(Z)))
    # 4. ton trait passe avant
    z=p.evaluate(Z)
    if z: p.evaluate("v=>{const B=CV.bars;cvDrSet([...cvDrList(),{id:'m2',type:'h',ut:'H1',at:new Date().toISOString(),a:{t:B[B.length-9].t,p:v}}]);cvDirty()}",z[0]['p']); p.wait_for_timeout(200); T('tu traces dessus : la sienne s’efface',len(p.evaluate(Z))==len(z)-1); p.evaluate("()=>cvDrSet(cvDrList().filter(d=>d.id!=='m2'))")
    # 5. ticket ouvert : absente
    p.evaluate("ordOpen({inst:'DAX',from:'chart'})"); p.wait_for_timeout(700); T('ticket ouvert : ni bouton ni zones',not p.locator('#srBtn').is_visible() and p.evaluate(Z)==[]); p.evaluate("ordClose()"); p.wait_for_timeout(500); T('ticket fermé : elles reviennent',p.locator('#srBtn').is_visible() and len(p.evaluate(Z))==len(z))
    # 6. cassée : dit, pas déplacée
    p.evaluate("()=>{const B=CV.bars,L=B[B.length-1],P=36e5;(SV.R[srKey()]||[]).forEach(z=>{z.side=1;z.at=L.t-3*P});B[B.length-2].c=B[B.length-2].l=23900;cvDirty()}"); p.wait_for_timeout(200); T('clôture nette derrière : marquée cassée',p.evaluate(Z) and all(q['brk'] for q in p.evaluate(Z)),p.evaluate(Z)); p.screenshot(path='rg-cassee.png')
    p.evaluate("cvSet('DAX','M15')"); p.wait_for_timeout(1200); T('autre UT : à toi de tracer d’abord',p.evaluate(Z)==[] and 'wait' in p.get_attribute('#srBtn','class'))
    p.evaluate("chartClose()"); p.wait_for_timeout(300); p.evaluate("chartOpen();cvSet('DAX','H1')"); p.wait_for_timeout(1200); T('rouvert : tu regardes d’abord seul',p.evaluate("!srOn()")); T('aucune erreur',not e,e); ctx.close()
    # 7. sur le passé
    ctx,p,e=go(b); p.evaluate("()=>{delete __FK.path}"); p.evaluate(MINE); p.tap('#srBtn'); p.wait_for_timeout(300); p.evaluate("()=>srSheet()"); p.wait_for_timeout(200); p.screenshot(path='rg-passe0.png'); p.evaluate("__FK.log.length=0"); p.tap('[data-sr-go]'); p.wait_for_timeout(1500); T('avancement visible',p.locator('.sr-p').is_visible()); p.screenshot(path='rg-passe1.png'); p.wait_for_selector('#srSh h3',timeout=120000); s=nb(p.inner_text('#srSh')); v=p.evaluate("CT.srCk.v"); T('verdict et nombre de cas','contacts rejoués' in s and v['n']>0,(s,v)); print('     ',v); p.screenshot(path='rg-passe2.png')
    T('aucun ordre envoyé',p.evaluate("!__FK.log.some(x=>[2106,2107,2108,2109,2110,2111].includes(x[0]))")); p.tap('[data-sr-x]'); p.wait_for_timeout(200); T('se ferme',not p.locator('#srSh').is_visible())
    p.evaluate("()=>{srSheet();srCheck()}"); p.wait_for_timeout(700); p.evaluate("CV.c.close()"); p.wait_for_timeout(6000); T('coupure pendant la mesure : dit ou reprend, jamais bloqué',p.evaluate("!SV.ck||SV.ck.n>0")); p.tap('[data-sr-x]'); p.wait_for_timeout(300); T('fermer arrête la mesure',p.evaluate("SV.ck===null")); T('aucune erreur',not e,e); ctx.close()
    # 8. petit téléphone
    ctx,p,e=go(b,360,640); p.evaluate(MINE); p.tap('#srBtn'); p.wait_for_timeout(300); a=p.locator('#srBtn').bounding_box(); T('360 px : bouton entier, sans gêner l’échelle',a['x']>=0 and a['x']+a['width']<=360-66 and a['height']>=40,a); tapz(p); w=p.evaluate("document.documentElement.scrollWidth"); T('360 px : rien ne déborde',w<=360,w); p.screenshot(path='rg-360.png'); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
