"""Le graphique se range quand le ticket attend un toucher (29/12) : ni barre de trait, ni réticule, ni liste, ni question par-dessus ; chaque toucher pose le niveau visé.
Entrée, stop et objectif sur des traits EN BROUILLON (horizontale et obliques), par de vrais touchers. `RACINE= python3 tests/ranger.py` = la version en service."""
from base import *
import random
ROOT=os.environ.get('RACINE','beta/'); R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x,flush=True)
PATH="()=>{__FK.still=true;__FK.px=24300;__FK.wig=9;__FK.path=(m,i)=>i===101?(24300+Math.round(60*Math.sin((m-Date.now()/6e4)/60/9))):i===103?98100:47210;localStorage.cvTips=9}"
DR="""async()=>{const n=Date.now(),H=36e5,at=new Date(n-9e8).toISOString(),s=(id,p,q,ext,b=0)=>({id,type:'seg',ut:'H1',at,ext,st:'b',a:{t:n-60*H,p:q},b:{t:n-b*H,p}});await cvDrLoad();CV.drAll.DAX=[s('ent',24260,24230,0,20),{id:'sl',type:'h',ut:'H1',at,st:'b',a:{t:n-90*H,p:24200}},s('tp',24400,24430,1),{id:'d1',type:'h',ut:'D1',at,a:{t:n-90*H,p:24370}}];cvDrSave();cvDrChrome();cvDirty()}"""
# ce qui couvre la partie du graphique où l'on touche (outils et « Échelle auto » exceptés) ; les messages laissent passer le doigt
OCC="""()=>{const r=CV.cv.getBoundingClientRect(),o={};let n=0;for(let y=4;y<cvPH();y+=8)for(let x=4;x<cvPW();x+=8){n++;const e=document.elementFromPoint(r.left+x,r.top+y);if(!e||e===CV.cv||e.closest('#cvTools,#cvDock,#cvAuto,#orSheet'))continue;const k=(e.closest('[id]')||e).id;o[k]=(o[k]||0)+1}return Object.entries(o).filter(([k,v])=>v/n>.01).map(([k])=>k)}"""
PT="([i,fx])=>{const l=cvEdges(cvDrList().find(d=>d.id===i))[0],r=CV.cv.getBoundingClientRect(),x=cvPW()*fx;if(l.type==='h')return [r.left+x,r.top+cvYp(l.a.p)];const g=cvSegPx(l),a=Math.min(g.s0[0],g.s1[0])+6,b=Math.max(g.s0[0],g.s1[0])-6,q=Math.max(a,Math.min(x,b));return [r.left+q,r.top+g.s0[1]+(g.s1[1]-g.s0[1])*(q-g.s0[0])/(g.s1[0]-g.s0[0])]}"
st=lambda p:p.evaluate("()=>({sel:CV.sel,pick:OT&&OT.pick||'',tool:CV.tool,ln:OT&&OT.ln&&OT.ln.did,sl:OT&&ordNum(OT.sl),tp:OT&&ordNum(OT.tp),lk:OT&&Object.fromEntries(Object.entries(OT.lk||{}).map(([a,v])=>[a,v.did])),n:cvDrList().length,cross:!!CV.cross})")
def ligne(p,i,fx=.5): x,y=p.evaluate(PT,[i,fx]); p.touchscreen.tap(x,y); p.wait_for_timeout(600)
def t(p,s,ms=600):
    q=p.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return t&&e.contains(t)?[x,y]:null}",s)
    if not q: raise Exception('pas touchable : '+s)
    p.touchscreen.tap(*q); p.wait_for_timeout(ms)
def appui(p,i,ms,fx=.5):
    x,y=p.evaluate(PT,[i,fx]); c=p.context.new_cdp_session(p); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); p.wait_for_timeout(ms); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(500)
def go(b,w=448,h=923):
    ctx,p,e=opened(b,'calme',w,h,root=ROOT); p.evaluate(PATH); p.evaluate("chartOpen()"); p.wait_for_timeout(900); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(1100); p.evaluate(DR); p.wait_for_timeout(300); return ctx,p,e
def viser(p,k): # la case du ticket, puis la cible si elle n'attend pas déjà
    t(p,f'[data-or-foc={k}]'); p.evaluate("OT.pick")==k or t(p,f'[data-or-pick={k}]',800)
def achat(p): t(p,'[data-cvord]',700); t(p,'[data-or-side="1"]',700)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    def cas(nom,f,w=448,h=923):
        ctx,p,e=go(b,w,h)
        try: f(p,nom)
        except Exception as x: T(nom,False,str(x)[:200])
        T(nom+' : aucune erreur, aucun ordre parti',not e and p.evaluate("(__FK.log||[]).filter(m=>m[0]===2106).length")==0,e[:2]); ctx.close()

    # 1. trait en brouillon → « Entrer sur cette ligne » → stop et objectif sur deux autres brouillons
    def entrer(p,nom):
        ligne(p,'ent',.4); t(p,'[data-cvact=lnent]',900); s=st(p); T(nom+' : elle est l’entrée, sa barre s’en va',s['ln']=='ent' and s['sel'] is None and not p.locator('#cvSelBar').is_visible() and p.evaluate(OCC)==[],[s,p.evaluate(OCC)])
        viser(p,'sl'); T(nom+' : le stop s’attend sur un graphique libre',st(p)['pick']=='sl' and p.evaluate(OCC)==[],p.evaluate(OCC)); T(nom+' : le message vert ne cache plus rien',p.locator('#toastBox .toast:not(.err):not(.out)').count()==0); ligne(p,'sl'); s=st(p); T(nom+' : stop sur l’horizontale en brouillon, rien de copié ni d’effacé',s['lk'].get('sl')=='sl' and s['n']==4,s)
        viser(p,'tp'); ligne(p,'tp'); s=st(p); T(nom+' : objectif sur l’oblique en brouillon',s['lk']=={'sl':'sl','tp':'tp'} and s['ln']=='ent',s); p.screenshot(path=f'rg-{p.viewport_size["width"]}.png')
        trois(p); p.evaluate("()=>{if(!(ordNum(OT.lot)>0))OT.lot='1'}"); T(nom+' : armée',p.evaluate("lnArm(OT,ordState(OT)).then(()=>'ok',e=>String(e))")=='ok'); p.wait_for_timeout(3000); T(nom+' : les trois traits passent « Au propre »',p.evaluate("cvDrList().every(d=>!d.st)"),p.evaluate("cvDrList().map(d=>[d.id,d.st])"))
    for w,h in ((448,923),(360,640),(720,1081)):
        ctx,p,e=go(b,w,h)
        try: entrer(p,f'entrer {w}')
        except Exception as x: T(f'entrer {w}',False,str(x)[:200])
        T(f'entrer {w} : aucune erreur',not e,e[:2]); ctx.close()

    # 2. trait touché pendant que le ticket est ouvert, puis « Stop »
    def pendant(p,nom):
        achat(p); t(p,'[data-or-foc=sl]'); ligne(p,'ent',.3); T(nom+' : un trait touché se règle toujours',st(p)['sel']=='ent'); t(p,'[data-or-foc=sl]',900); s=st(p); T(nom+' : « Stop » range sa barre',s['pick']=='sl' and s['sel'] is None and p.evaluate(OCC)==[],[s,p.evaluate(OCC)]); ligne(p,'ent'); T(nom+' : ce même trait peut être le stop',st(p)['lk'].get('sl')=='ent',st(p))
    cas('trait touché ticket ouvert',pendant)

    # 3. ce qui traînait sur le graphique avant le ticket
    for nom,js in (('réticule',"()=>{CV.cross={x:cvPW()/2,y:cvPH()/2};cvDirty()}"),('liste des marchés',"()=>{CV.instOpen=true;cvChrome()}"),('question sur une ligne armée',"()=>{MV.q={inst:'DAX',id:'ent',next:cvDrList()[0],who:{e:1,p:0},at:Date.now()};mvShow()}")):
        def avant(p,nom,js=js): p.evaluate(js); p.wait_for_timeout(300); achat(p); T(nom+' : rangé',p.evaluate(OCC)==[] and not st(p)['cross'],p.evaluate(OCC)); ligne(p,'sl'); T(nom+' : le premier toucher pose le stop',st(p)['lk'].get('sl')=='sl',st(p))
        cas(nom,avant)

    # 4. depuis une fiche, avec un trait, un outil ou le réticule laissés la dernière fois
    for nom,js in (('trait laissé choisi',"()=>{CV.sel='tp';cvDrChrome()}"),('outil laissé en main',"()=>cvToolSet('seg')"),('réticule laissé',"()=>{CV.cross={x:99,y:99}}"),('liste laissée ouverte',"()=>{CV.instOpen=true;cvChrome()}")):
        def fiche(p,nom,js=js):
            p.evaluate(js); p.evaluate("()=>{chartClose();go('prepare');$('tInstrument').value='DAX'}"); p.wait_for_timeout(500); p.evaluate("ordPlanOpen('t')"); p.wait_for_timeout(1300); T(nom+' : graphique libre',p.evaluate(OCC)==[],p.evaluate(OCC))
            for i in ('ent','sl','tp'): ligne(p,i,.4)
            T(nom+' : trois touchers, trois niveaux',st(p)['lk']=={'price':'ent','sl':'sl','tp':'tp'},st(p)); p.evaluate("ordClose()"); p.wait_for_timeout(600)
            p.evaluate("()=>{chartOpen()}"); p.wait_for_timeout(900); p.evaluate(js); p.evaluate("()=>{chartClose();go('prepare')}"); p.wait_for_timeout(500); p.evaluate("wtStart()"); p.wait_for_timeout(1200); ligne(p,'d1',.4); T(nom+' : « J’attends », le premier toucher compte',p.evaluate("WT.on&&WT.on.did")=='d1',p.evaluate("WT.on")); p.evaluate("()=>{wtStop();chartClose()}"); p.wait_for_timeout(500)
            p.evaluate("chartOpen()"); p.wait_for_timeout(700); p.evaluate(js); p.evaluate("chartClose()"); p.wait_for_timeout(500); p.evaluate("chartOpen()"); p.wait_for_timeout(700); s=st(p); T(nom+' : rouvert plus tard, plus rien',not s['sel'] and not s['tool'] and not s['cross'] and not p.evaluate("CV.instOpen"),s)
        cas(nom,fiche)

    # 5. outils : une note ou une flèche ne prend pas la place du stop ; tracer la ligne du stop marche toujours
    def outils(p,nom):
        achat(p)
        for o in ('arr','txt'): t(p,'[data-cvpen]') if not p.evaluate("CV.toolsOpen") else 0; t(p,f'[data-cvtool={o}]'); t(p,'[data-or-foc=sl]'); t(p,'[data-or-foc=sl]'); T(f'{nom} : {o} en main, « Stop » la repose',st(p)['pick']=='sl' and not st(p)['tool'],st(p))
        if not p.evaluate("CV.toolsOpen"): t(p,'[data-cvpen]')
        t(p,'[data-cvtool=h]'); x,y=p.evaluate("()=>{const r=CV.cv.getBoundingClientRect();return [r.left+cvPW()*.6,r.top+cvYp(24222)]}"); p.touchscreen.tap(x,y); p.wait_for_timeout(700); s=st(p); T(nom+' : horizontale tracée = le stop',s['n']==5 and s['lk'].get('sl') and s['pick']=='tp',s)
    cas('outils',outils)

    # 6. un doigt posé trop longtemps en visant
    def lent(p,nom):
        achat(p); appui(p,'sl',600); T(nom+' : le réticule s’ouvre, comme d’habitude',st(p)['cross'] and st(p)['pick']=='sl',st(p)); ligne(p,'sl'); s=st(p); T(nom+' : le toucher suivant pose le stop',s['lk'].get('sl')=='sl' and not s['cross'],s)
        p.evaluate("ordClose()"); p.wait_for_timeout(500); appui(p,'d1',600); p.touchscreen.tap(200,300); p.wait_for_timeout(500); T(nom+' : sans ticket, un toucher ferme seulement le réticule',not st(p)['cross'] and not st(p)['sel'],st(p))
    cas('toucher lent',lent)

    # 7. échelle réglée à la main : de la place pour toucher, sinon elle redevient automatique ; assez de place = la sienne est gardée
    def echelle(p,nom):
        p.evaluate("()=>{CV.ym={mid:24420,span:300};cvDirty()}"); achat(p); T(nom+' : plus de place sous l’entrée, elle redevient automatique',p.evaluate("!CV.ym&&cvPH()-cvYp(24301)>.25*cvPH()"),p.evaluate("[CV.ym,cvYp(24301),cvPH()]")); p.evaluate("()=>{ordClose()}"); p.wait_for_timeout(400); p.evaluate("()=>{OT=null;CV.ym={mid:24300,span:300};cvDirty()}"); achat(p); T(nom+' : assez de place, la sienne reste',p.evaluate("CV.ym&&CV.ym.span")==300)
    cas('échelle à la main',echelle)

    # 8. refusé puis corrigé : le message rouge s'en va
    def refus(p,nom):
        achat(p); ligne(p,'sl'); ligne(p,'sl',.3); T(nom+' : dit',p.locator('#toastBox .toast.err').count()==1); ligne(p,'tp'); T(nom+' : corrigé, le message part',st(p)['lk'].get('tp')=='tp' and p.locator('#toastBox .toast.err').count()==0,st(p))
    cas('mauvais côté',refus)
    b.close()
print(f'{sum(R)}/{len(R)}')
