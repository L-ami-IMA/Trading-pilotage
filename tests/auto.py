"""Photos automatiques : à l'entrée et à la sortie de chaque position reliée à cTrader, même appli fermée ; barre des UT en bas."""
from base import *
import base64,io
from PIL import Image
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
def img(d): return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
def go(p): p.evaluate("async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<40&&AP.busy;i++)await w(100);AP.tries={};await apRun();for(let i=0;i<40&&AP.busy;i++)await w(100)}"); p.wait_for_timeout(300)
DR="""async()=>{const n=Date.now(),D=864e5,old=new Date(n-9*D).toISOString();await cvDrLoad();CV.drAll.DAX=[{id:'h',type:'h',ut:'H1',at:old,a:{t:n-3*D,p:24330}},{id:'neuf',type:'h',ut:'H1',at:new Date(n-60e3).toISOString(),a:{t:n-3*D,p:24300}}];cvDrSave();}"""
SH="(i)=>{const t=trades.find(x=>x.id===i);return [t.images.filter(apOf).map(m=>[m.cv.auto,m.phase,m.cv.ut,m.name,m.cv.t]),t.shots||{},t.images.length]}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. position ouverte depuis 50 min, appli fermée à l'entrée : photo refaite à la réouverture
    ctx,p,e=opened(b,'live'); p.evaluate(DR); p.evaluate("""()=>{window.__d=[];const f=phShot;phShot=function(S){const r=f(S);if(S&&S.at)__d.push({at:S.at,last:S.bars[S.bars.length-1],n:S.bars.length,over:S.bars.filter(b=>b.t>S.at).length,lv:S.lv.map(l=>l.lab)});return r}}"""); p.wait_for_function("(trades.find(x=>x.id==='live1').shots||{}).in",timeout=20000); p.wait_for_timeout(400)
    s=p.evaluate(SH,'live1'); T('entrée : une photo, « pendant », dans son UT de travail',len(s[0])==1 and s[0][0][:3]==['in','during','M15'] and s[1]=={'in':1},s); T('elle dit qu’elle est refaite',s[0][0][3].endswith('refaite'),s[0][0][3])
    # la même, refaite sous contrôle : rien d'après l'entrée
    p.evaluate("async()=>{const t=trades.find(x=>x.id==='live1'),u={...t,images:[],shots:{}};upsert(trades,u);await dbPut('trades',u)}"); go(p); D=p.evaluate("__d[__d.length-1]"); T('aucune bougie d’après l’entrée, la dernière clôture = ton prix',D['over']==0 and D['last']['c']==24280 and D['last']['t']<=D['at'],D); T('entrée, stop, objectif dessinés',D['lv']==['Entrée','Stop','Objectif'],D['lv'])
    T('un trait tracé après l’entrée n’y est pas',p.evaluate("()=>{const i=CV.inst;CV.inst='DAX';CV.shotT=__d[__d.length-1].at;const n=cvDrList().map(d=>d.id).join();CV.shotT=0;CV.inst=i;return n}")=='h'); img(p.evaluate("trades.find(x=>x.id==='live1').images[0].data")).save('au-in.png')
    T('le graphique est rendu intact',p.evaluate("!CV.shot&&!CV.shotT&&!CV.shotLv&&!CV.shotDots&&!CV.on"))
    go(p); T('jamais deux fois',len(p.evaluate(SH,'live1')[0])==1)
    # effacée = ne revient pas
    p.evaluate("async()=>{const t=trades.find(x=>x.id==='live1'),u={...t,images:[]};upsert(trades,u);await dbPut('trades',u)}"); go(p); T('effacée : elle ne revient pas',p.evaluate(SH,'live1')[2]==0)
    # 2. clôture : photo de sortie, le trade entier
    p.evaluate("""async()=>{const n=Date.now(),t=trades.find(x=>x.id==='live1'),u={...t,tExitActual:'24322',tExitAt:new Date(n-3e5).toISOString(),closedAt:new Date(n-3e5).toISOString(),exitm:{how:'manual'},close:{pnl:'84'},ct:{...t.ct,closeTs:n-3e5},images:[{id:'x',date:t.created,name:'mienne',data:'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=',note:'à moi',phase:'before'}]};upsert(trades,u);await dbPut('trades',u)}"""); go(p); s=p.evaluate(SH,'live1'); D=p.evaluate("__d[__d.length-1]"); T('sortie : une photo, « après », à côté de la sienne',len(s[0])==1 and s[0][0][:2]==['out','after'] and s[2]==2 and s[1]=={'in':1,'out':1},s); T('jusqu’à la sortie, pas plus loin',D['over']==0 and D['last']['c']==24322 and 'Sortie' in D['lv'],D); img(p.evaluate("trades.find(x=>x.id==='live1').images[1].data")).save('au-out.png')
    T('l’entrée est dans l’image',p.evaluate("()=>{const S=__d[__d.length-1];return S.n>5}")); T('enregistré pour de vrai',p.evaluate("(async()=>(await dbGet('trades','live1')).images.length)()")==2)
    # fiche en lecture
    p.evaluate("async()=>{const t=trades.find(x=>x.id==='live1'),u={...t,shots:{}};u.images=u.images.filter(m=>!apOf(m));upsert(trades,u);await dbPut('trades',u)}"); go(p); p.evaluate("()=>{go('journal');showT('live1',false,'read')}"); p.wait_for_timeout(700); p.evaluate("()=>{const f=document.querySelector('.ap2');let q=f;while(q){if(q.tagName==='DETAILS')q.open=true;if(q.classList)q.classList.remove('hide');q=q.parentElement}f.scrollIntoView({block:'center'})}"); p.wait_for_timeout(300); T('fiche : les deux moments côte à côte',p.locator('.ap2 figure').count()==2 and p.inner_text('.ap2').count('À l')==2,p.locator('.ap2').count()); p.screenshot(path='au-fiche.png')
    p.locator('.ap2 figure').first.dispatch_event('click'); p.wait_for_timeout(400); T('touchée : en grand, avec « Graphique »',p.locator('[data-lbchart]').count()==1); p.evaluate("history.back()"); p.wait_for_timeout(300)
    # réglage, réseau, doigt posé
    p.evaluate("async()=>{const t=trades.find(x=>x.id==='live1'),u={...t,shots:{},images:[]};upsert(trades,u);await dbPut('trades',u);await ctSave({autoShot:false})}"); go(p); T('coupée dans les réglages : rien',p.evaluate(SH,'live1')[2]==0); p.evaluate("()=>ctSave({autoShot:true})")
    p.evaluate("()=>{OR.hold=1}"); go(p); T('un appui maintenu passe avant',p.evaluate(SH,'live1')[2]==0); p.evaluate("()=>{OR.hold=0;clearTimeout(AP.t);const f=cvFetch;window.__cf=f;cvFetch=async()=>{throw new Error('refus')}}"); go(p); T('cTrader refuse : rien de cassé, elle réessaiera',p.evaluate(SH,'live1')[1]=={} and p.evaluate("Object.values(AP.tries).every(x=>x.n===1)")); p.evaluate("()=>{cvFetch=__cf}"); go(p); T('puis elle y arrive',p.evaluate(SH,'live1')[1]=={'in':1,'out':1})
    p.evaluate("()=>{go('backup');ctRender()}"); p.wait_for_timeout(300); T('réglage visible',p.locator('[data-ord-set=autoShot]').count()==1 and p.evaluate("document.querySelector('[data-ord-set=autoShot]').checked")); T('aucune erreur',not [x for x in e if 'photo auto' not in x],e); ctx.close()
    # 3. pour de vrai : ordre au marché dans l'appli, puis clôture
    ctx,p,e=opened(b,'calme'); T('anciennes positions : pas touchées',p.evaluate("trades.filter(t=>t.images.some(apOf)).length")==0)
    p.evaluate("()=>{localStorage.cvTips=9;__FK.still=true;chartOpen();cvSet('DAX','M5')}"); p.wait_for_timeout(1500); p.evaluate("ordOpen({inst:'DAX',from:'chart'})"); p.wait_for_timeout(500); p.evaluate("()=>{OT.side=1;OT.type='mkt';OT.sl=String(Math.round(__FK.px)-30);OT.tp=String(Math.round(__FK.px)+60);OT.lot='1';ordRenderNew()}"); p.wait_for_timeout(300); trois(p)
    q=p.locator('#orSheet [data-hold=send]').first; q.scroll_into_view_if_needed(); bx=q.bounding_box(); p.mouse.move(bx['x']+60,bx['y']+20); p.mouse.down(); p.wait_for_timeout(2300); p.mouse.up(); p.wait_for_function("trades.some(t=>(t.shots||{}).in)",timeout=25000); i=p.evaluate("trades.find(t=>(t.shots||{}).in).id"); s=p.evaluate(SH,i); T('ordre parti de l’appli : photo de l’entrée, seule, pas « refaite »',len(s[0])==1 and s[0][0][2]=='M5' and 'refaite' not in s[0][0][3],s); T('le graphique ouvert n’a pas bougé',p.evaluate("[CV.on,CV.inst,CV.ut,!!OR.sheet]")==[True,'DAX','M5',True])
    p.evaluate("()=>{const p=Object.values(OR.pos)[0];return ordClosePos(String(p.positionId))}"); p.wait_for_timeout(500); p.evaluate("ctSync(false)"); 
    try: p.wait_for_function("i=>(trades.find(t=>t.id===i).shots||{}).out",arg=i,timeout=25000)
    except Exception: pass
    s=p.evaluate(SH,i); T('position fermée : photo de la sortie',[x[0] for x in s[0]]==['in','out'],s); T('aucune erreur',not e,e); ctx.close()
    # 4. la barre des UT en bas
    for w,h in ((412,915),(320,568),(915,412)):
        ctx,p,e=opened(b,'calme',w,h); p.evaluate("localStorage.cvTips=9"); p.evaluate(DR); p.evaluate("()=>{chartOpen();cvSet('DAX','H1')}"); p.wait_for_timeout(1300); B=lambda s:p.locator(s).bounding_box()
        c,u,d=B('#cvCanvas'),B('.cv-top'),B('#cvDock'); T(f'{w} px : bougies, puis UT, puis outils et ordre',c['y']==0 and c['y']+c['height']<=u['y']+1 and (u['y']+u['height']<=d['y']+1 if h>w else abs(u['y']-d['y'])<2 and u['x']+u['width']<=d['x']+1) and abs(d['y']+d['height']-h)<2,(c,u,d)); y=B('.cv-uts')['y']
        T(f'{w} px : touches d’au moins 40 px de haut',min(B(f'[data-cvut={k}]')['height'] for k in ('W1','M5'))>=40 and B('.cv-x')['height']>=40)
        p.evaluate("()=>{CV.sel='h';cvDrChrome()}"); p.wait_for_timeout(200); q=B('.cv-uts'); p.touchscreen.tap(q['x']+q['width']*5.5/9,q['y']+20); p.wait_for_timeout(700); T(f'{w} px : trait choisi, l’UT se change toujours, au même endroit',p.evaluate("CV.ut")=='M15' and q['y']==y,(p.evaluate("CV.ut"),q['y'],y))
        p.evaluate("()=>{CV.sel=null;cvDrChrome()}"); p.tap('#cvIb'); p.wait_for_timeout(200); q=B('#cvInst'); T(f'{w} px : la liste des instruments s’ouvre vers le haut',q['y']>=0 and q['y']+q['height']<=B('.cv-top')['y']+1,q); p.tap('[data-cvinst=BTC]'); p.wait_for_timeout(300); T(f'{w} px : instrument changé',p.evaluate("CV.inst")=='BTC'); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{chartOpen()}"); p.wait_for_timeout(900); n=p.evaluate("AG.ut.length"); p.tap('[data-cvut=H3]'); T('les changements d’UT sont comptés (agitation)',p.evaluate("AG.ut.length")==n+1); ctx.close()
    b.close(); print(sum(R),'/',len(R))
