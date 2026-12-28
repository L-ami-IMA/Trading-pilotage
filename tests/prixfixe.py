"""Entrées qui partaient ailleurs que prévu (28/12) : prix fixes gardés, « Cassure » jamais choisie d'office, limite de distance (appli et robot v8), ligne armée bougée au doigt = question. Achat et vente."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x,flush=True)
MI=lire('../robot/miroir-test.js'); ARM=lire('multi.py').split('ARM="""')[1].split('"""')[0]
POS="()=>Object.values(__FK.pos).filter(p=>/^TP-app/.test(p.tradeData.comment)).map(p=>[p.price,p.stopLoss])"
ORD="()=>Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment||'')).map(o=>[o.limitPrice||o.stopPrice,o.stopLoss])"
ST="()=>Object.values(CT.orLines).map(s=>[s.kind,s.state,!!s.robot,s.msg])"
nb=lambda s:s.replace('\u202f',' ').replace('\xa0',' ')
def go(b,extra='',w=412,h=915): 
    ctx,p,e=opened(b,'calme',w,h,extra=extra); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}"); return ctx,p,e
def tick(p,n=1):
    for _ in range(n): p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(700)
def robot(p,n=16): p.evaluate("n=>{for(let i=0;i<n;i++)__RB.tick()}",n); p.wait_for_timeout(700)
FORM="""o=>{const s=(k,v)=>{$(k).value=v};s('tInstrument','DAX');s('tDirection',o.d>0?'Achat':'Vente');s('tEntryPlan',String(o.e));s('tStop',String(o.s));s('tTarget',String(o.t));s('tLotPlan','1');s('tExitMode','tp');s('tEntryType','Confirmation');s('tLnE',o.ln?JSON.stringify({did:o.ln.id,geo:o.ln,inst:'DAX',v:$('tEntryPlan').value}):'');s('tLnS','');s('tLnT','');delete (CT.orDraft||{}).prep}"""
TK="()=>{const X=ordState(OT);return {ln:!!OT.ln,kind:OT.ln&&OT.ln.kind,px:!!(OT.ln&&OT.ln.geo.px),ref:X.ref,sl:X.sl,tp:X.tp,miss:X.miss,w:X.warn.map(w=>w.t).join(' | '),btn:($('orSendBox')||{}).innerText,type:OT.type,price:OT.price}}"
# clôture passée : on avance l'horloge jusqu'après la fin de la bougie M15 en cours
CLOT="()=>{const D=Date.now.bind(Date),P=9e5,sh=Math.ceil(D()/P)*P+4e4-D();Date.now=()=>D()+sh}"
DEBUT="()=>{const D=Date.now.bind(Date),P=9e5,sh=Math.floor(D()/P)*P+4.5*6e4-D();Date.now=()=>D()+sh}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. fiche « après un signal », entrée et stop écrits à un prix : achat et vente, prix déjà loin de l'autre côté
    for d,en,sl,tp in ((-1,24900,25000,24600),(1,23700,23600,24000)):
        nom='vente' if d<0 else 'achat'
        ctx,p,e=go(b); p.evaluate(DEBUT); p.evaluate(FORM,{'d':d,'e':en,'s':sl,'t':tp}); p.evaluate("ordFromPrep({lot:'1',wait:true})"); p.wait_for_timeout(1500); p.evaluate("()=>{OT.ln.ut='M15';ordRender()}"); x=p.evaluate(TK)
        T(f'{nom} : jamais « Cassure » d’office, ton prix et ton stop exacts',x['kind']=='retest' and x['px'] and [x['ref'],x['sl'],x['tp']]==[en,sl,tp] and not x['miss'],x); T('… le ticket dit ce que l’ordre fera','Attend une clôture M15' in x['w'] and 'Pas de retour' in x['w'] and 'ton prix' in x['btn'],x)
        if d<0: p.screenshot(path='pf-fiche.png'); 
        p.evaluate("()=>{const s=lnRec(OT,ordState(OT));s.sid='a';s.armT=Date.now();return ctSave({orLines:{a:s}})}"); p.evaluate("ordClose()"); tick(p,2); T('… avant la clôture : rien chez cTrader',p.evaluate(ORD)==[] and p.evaluate(POS)==[],p.evaluate(ORD))
        p.evaluate(CLOT); tick(p,3); T('… après la clôture, prix à 600 points : un ordre à TON prix, aucune position',p.evaluate(ORD)==[[en,sl]] and p.evaluate(POS)==[],(p.evaluate(ORD),p.evaluate(POS),p.evaluate(ST))); T('… aucune erreur',not e,e); ctx.close()
    # 2. entrée accrochée à une oblique, stop écrit à un prix : le stop ne bouge pas avec elle
    OBL="()=>{const n=Date.now();return {type:'seg',id:'gob',ut:'H1',a:{t:n-6*36e5,p:24400},b:{t:n,p:24340},ext:1,kb:3,tol:5}}"
    ctx,p,e=go(b); L=p.evaluate(OBL); p.evaluate(FORM,{'d':-1,'e':24340,'s':24400,'t':24200,'ln':L}); p.evaluate("ordFromPrep({lot:'1',wait:true})"); p.wait_for_timeout(1500); x=p.evaluate(TK); T('entrée sur oblique : « Retour », stop et objectif de la fiche au point près',x['kind']=='retest' and not x['px'] and abs(x['sl']-24400)<.06 and abs(x['tp']-24200)<.06,x)
    q=p.evaluate("()=>{const s=lnRec(OT,ordState(OT)),n=Date.now(),L=lnAt(s.geo,n+2*36e5,'DAX'),k=lnLkDist({...s,geo:s.geo},L,n+2*36e5);return [s.slD0,k.slD,L]}"); T('… la ligne s’éloigne du stop : jamais plus que le risque accepté',q[1] is not None and abs(q[1]-q[0])<.2 and q[2]<24330,q)
    L2="()=>{const s=lnRec(OT,ordState(OT)),L=lnAt(s.geo,Date.now(),'DAX')+20;return [L,lnLkDist(s,L).slD]}"; q=p.evaluate(L2); T('… elle s’en rapproche : le stop reste à 24 400',abs(q[0]+q[1]-24400)<.2,q)
    p.locator('[data-or-foc=sl]').click(); p.wait_for_timeout(300); T('… et la case le dit','fixe, le prix de ta fiche' in p.inner_text('#orMain') and 'Respiration' not in p.inner_text('#orMain'),p.inner_text('#orMain')); p.evaluate("()=>{OT.foc='price';ordRender()}"); p.wait_for_timeout(200)
    p.locator('.ln-kind .bk').click(); p.wait_for_timeout(300); x=p.evaluate(TK); T('‹ : retour à ton prix, pas au marché',x['type']=='px' and x['ref']==24340 and x['sl']==24400,x); T('aucune erreur',not e,e); ctx.close()
    # 3. ancienne cassure d'office gardée en brouillon
    ctx,p,e=go(b); p.evaluate(FORM,{'d':-1,'e':24340,'s':24400,'t':24200,'ln':p.evaluate(OBL)}); p.evaluate("ordFromPrep({lot:'1',wait:true})"); p.wait_for_timeout(900)
    for me,att in ((0,'retest'),(1,'break')):
        p.evaluate("me=>{OT.ln.kind='break';if(me)OT.ln.me=1;else delete OT.ln.me;const k=ordDraftOf(OT);return ctSave({orDraft:{prep:{...k,at:new Date().toISOString()}}})}",me); p.evaluate("ordFromPrep({lot:'1',wait:true})"); p.wait_for_timeout(500); T('brouillon : cassure '+('choisie par toi, gardée' if me else 'd’office, remise en « Retour »'),p.evaluate("OT.ln.kind")==att and p.evaluate("!!OT.restored"),p.evaluate("[OT.ln.kind,OT.restored]"))
    ctx.close()
    # 4. « Cassure » choisie : prix trop loin = dit avant, et rien ne part ; appli seule, achat et vente
    ctx,p,e=go(b); p.evaluate("()=>{ordOpen({inst:'DAX',fresh:true});OT.side=-1;lnMake(OT,{type:'h',id:'zz',ut:'H1',a:{t:Date.now()-36e5,p:24900},tol:5});OT.ln.slD='100';OT.ln.tpD='200';OT.sf={pl:'sr',re:'rej',me:'chart'};ordRender()}"); p.wait_for_timeout(1000); p.evaluate("()=>{OT.foc='price';ordRender()}"); p.locator('[data-ln=kind][data-v=break]').click(); p.wait_for_timeout(400); x=p.evaluate(TK); T('Cassure à 590 points : dit avant d’armer','rien ne partira' in x['w'],x['w']); p.screenshot(path='pf-loin.png')
    p.locator('[data-or=lnret]').click(); p.wait_for_timeout(300); T('… « Retour » d’un toucher',p.evaluate("OT.ln.kind")=='retest'); p.locator('[data-ln=kind][data-v=break]').click(); p.evaluate("()=>{OT.ln.geo.a.p=24360;ordCalc()}"); p.wait_for_timeout(300); x=p.evaluate(TK); T('Cassure proche : « au marché, pas à ton prix »','Entre au marché' in x['w'] and 'pas à ton prix' in x['w'],x); p.screenshot(path='pf-cassure.png'); ctx.close()
    ARME="()=>{const A={...CT.orLines};for(const k in A)A[k]={...A[k],ut:'M5',armT:Math.floor(Date.now()/3e5)*3e5-6e4};return ctSave({orLines:A})}"
    for d,loin,pres in ((-1,24500,24400),(1,24120,24220)):
        ctx,p,e=go(b); p.evaluate(ARM,[['a',loin,100,200,1,'break',d,{}],['b',pres,100,200,1,'break',d,{}]]); p.evaluate(ARME); tick(p,3); p.wait_for_timeout(900); s=p.evaluate("()=>[CT.orLines.a.state,CT.orLines.a.msg,CT.orLines.b.state]"); q=p.evaluate(POS); T(f"{'vente' if d<0 else 'achat'} : à 190 points rien ne part (stop 100), à 90 points elle part",s[0]=='expired' and 'trop loin' in s[1] and s[2]=='filled' and len(q)==1,(s,q)); T('… aucune erreur',not e,e); ctx.close()
    # 5. robot v8 : la même limite, appli fermée ; robot v6 : ne reçoit plus de cassure, et rend celle qu'il a
    for d,loin,pres in ((-1,24500,24400),(1,24120,24220)):
        ctx,p,e=go(b,'\n'+MI); p.evaluate(DEBUT); p.evaluate("__RB.start()"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(1000); p.evaluate(ARM,[['a',loin,100,200,1,'break',d,{'ut':'M15'}],['b',pres,100,200,1,'break',d,{'ut':'M15'}]]); p.evaluate("()=>{const A={...CT.orLines};for(const k in A)A[k]={...A[k],armT:Date.now()};return ctSave({orLines:A})}"); tick(p,3); T(f"robot v8, {'vente' if d<0 else 'achat'} : les deux lui sont confiées",[x[2] for x in p.evaluate(ST)]==[True,True],p.evaluate(ST))
        robot(p); T('… avant la clôture : rien',p.evaluate(POS)==[]); p.evaluate(CLOT); robot(p,32); q=p.evaluate(POS); T('… à la clôture : seule la proche entre, la lointaine est retirée',len(q)==1 and p.evaluate("__RB.log.some(l=>/trop loin/.test(l))") and p.evaluate(ORD)==[],(q,p.evaluate(ORD),p.evaluate("__RB.log.slice(-5)"))); tick(p,3); s=p.evaluate("()=>[CT.orLines.a.state,CT.orLines.b.state]"); T('… l’appli rouverte le sait, et n’envoie rien',s==['expired','filled'] and 'trop loin de ta ligne' in p.evaluate("CT.orLines.a.msg") and len(p.evaluate(POS))==1,(s,p.evaluate(ST))); T('… aucune erreur',not e,e); ctx.close()
    ctx,p,e=go(b,'\nwindow.__RB_V6=1;\n'+MI); p.evaluate(DEBUT); p.evaluate("__RB.start()"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(1000); p.evaluate(ARM,[['a',24500,100,200,1,'break',-1,{'ut':'M15'}],['b',24500,100,200,1,'retest',-1,{'ut':'M15','phase':'break'}]]); p.evaluate("()=>{const A={...CT.orLines};for(const k in A)A[k]={...A[k],armT:Date.now()};return ctSave({orLines:A})}"); tick(p,3); T('robot v6 : la cassure reste à l’appli, le retour lui est confié',[x[2] for x in p.evaluate(ST)]==[False,True],p.evaluate(ST))
    p.evaluate("async()=>{const s=CT.orLines.a;await lnRobotPlace(s)}"); p.wait_for_timeout(500); T('… une cassure déjà chez lui (avant la mise à jour)',p.evaluate("CT.orLines.a.robot")); tick(p,2); T('… est reprise par l’appli, une seule fois',not p.evaluate("CT.orLines.a.robot") and p.evaluate("Object.values(__FK.ord).filter(o=>/^TP-app \\S+ Lb/.test(o.tradeData.comment||'')).length")==0,(p.evaluate(ST))); p.evaluate(CLOT); robot(p,32); tick(p,3); T('… et rien ne part à 190 points',p.evaluate(POS)==[],(p.evaluate(POS),p.evaluate(ST))); T('… le robot demande sa mise à jour','version 8' in p.evaluate("ordRobotHtml()")); T('aucune erreur',not e,e); ctx.close()
    # 6. ligne armée tirée au doigt, sur sa taille d'écran
    def glisse(p,ctx,y0,y1,lever=True):
        g=p.evaluate("([a,b])=>{const r=CV.cv.getBoundingClientRect();return [r.left+cvPW()*.35,r.top+cvYp(a),r.top+cvYp(b)]}",[y0,y1]); c=ctx.new_cdp_session(p); tt=lambda t,y:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':g[0],'y':y}]})
        tt('touchStart',g[1])
        for i in range(1,13): tt('touchMove',g[1]+(g[2]-g[1])*i/12); p.wait_for_timeout(16)
        if lever: tt('touchEnd',0); p.wait_for_timeout(500)
        return lambda:(tt('touchEnd',0),p.wait_for_timeout(500))
    def graph(b):
        ctx,p,e=opened(b,'calme',448,923); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=60;__FK.px=24310}"); p.evaluate("()=>{chartOpen();cvSet('DAX','H1')}"); p.wait_for_timeout(2500)
        p.evaluate("()=>{const n=Date.now(),h=(id,p)=>({type:'h',id,ut:'H1',at:new Date(n).toISOString(),a:{p,t:n-2*36e5},tol:5});cvDrSet([...cvDrList(),h('ga',24360),h('li',24270)]);cvDirty()}"); p.wait_for_timeout(500); p.evaluate(ARM,[['a',24360,30,60,1,'touch',-1,{}]]); tick(p,2); return ctx,p,e
    P0="()=>[cvDrList().find(d=>d.id==='ga').a.p,CT.orLines.a.ordPx,...Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment||'')).map(o=>o.limitPrice)]"
    def tape(p,y): g=p.evaluate("y=>{const r=CV.cv.getBoundingClientRect();return [r.left+cvPW()*.35,r.top+cvYp(y)]}",y); p.touchscreen.tap(*g); p.wait_for_timeout(400)
    ctx,p,e=graph(b); T('ligne armée : ordre posé dessus',p.evaluate(P0)==[24360]*3,p.evaluate(P0)); tape(p,24360); fin=glisse(p,ctx,24360,24320,False); tick(p,2); T('doigt encore dessus, surveillance qui passe : l’ordre ne suit pas',p.evaluate(P0)[1:]==[24360,24360] and p.evaluate(POS)==[],p.evaluate(P0)); fin()
    T('doigt levé : la question, la ligne revenue',p.locator('#mvAsk').is_visible() and p.evaluate(P0)==[24360]*3,(p.locator('#mvAsk').count(),p.evaluate(P0))); p.screenshot(path='pf-question.png'); tick(p,2); T('… sans réponse : l’ordre reste où il est',p.evaluate(P0)==[24360]*3,p.evaluate(P0)); T('… boutons assez grands',all(x['height']>=44 for x in [q.bounding_box() for q in p.locator('#mvAsk button').all()]))
    p.locator('[data-mv=no]').tap(); p.wait_for_timeout(400); tick(p,2); T('« Laisser en place » : rien n’a bougé',p.evaluate(P0)==[24360]*3 and p.locator('#mvAsk').count()==0,p.evaluate(P0))
    glisse(p,ctx,24360,24330); n=p.evaluate("MV.q&&MV.q.next.a.p"); p.locator('[data-mv=go]').tap(); p.wait_for_timeout(600); tick(p,2); q=p.evaluate(P0); T('« Déplacer l’ordre » : la ligne et l’ordre, un seul ordre',n and len(q)==3 and abs(q[0]-n)<.01 and abs(q[2]-round(n,2))<.06 and q[0]!=24360,(n,q))
    p.evaluate("CV.sel=null;cvDrChrome()"); tape(p,24270); glisse(p,ctx,24270,24250); T('une ligne sans ordre se déplace comme avant, sans question',p.locator('#mvAsk').count()==0 and p.evaluate("cvDrList().find(d=>d.id==='li').a.p")!=24270); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=graph(b); tape(p,24360); glisse(p,ctx,24360,24320); T('question ouverte',p.locator('#mvAsk').is_visible()); p.evaluate("chartClose()"); p.wait_for_timeout(600); tick(p,2); T('graphique fermé sans répondre : rien n’a bougé',p.evaluate("(CV.drAll.DAX||[]).find(d=>d.id==='ga').a.p")==24360 and p.evaluate(P0)[1:]==[24360,24360] if p.evaluate("CV.inst") else True); p.reload(); p.wait_for_timeout(2500); p.evaluate("cvDrLoad()"); p.wait_for_timeout(400); T('… et c’est bien l’ancienne place qui est enregistrée',p.evaluate("(CV.drAll.DAX||[]).find(d=>d.id==='ga').a.p")==24360,p.evaluate("(CV.drAll.DAX||[])")); T('aucune erreur',not e,e); ctx.close()
    # 7. une oblique qui avance avec sa pente : suivie seule, sans question
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}"); p.evaluate("()=>{const n=Date.now(),s={sid:'a',inst:'DAX',side:-1,lot:1,kind:'touch',ut:'M5',minN:0,state:'wait',at:new Date(n).toISOString(),armT:n,exp:n+72e5,symId:101,did:'gz',geo:{type:'seg',id:'gz',ut:'H1',a:{t:n-36e5,p:24420},b:{t:n,p:24400},ext:1,kb:9,tol:5},slD:30,slD0:30,tpD:60,exit:{m:'tp'},orderId:'',cid:''};return ctSave({orLines:{a:s}})}"); tick(p,2); a=p.evaluate(ORD); p.evaluate("()=>{const D=Date.now.bind(Date);Date.now=()=>D()+9e5*2}"); tick(p,3); c=p.evaluate(ORD); T('oblique : l’ordre la suit seul, personne n’a rien à confirmer',len(a)==1 and len(c)==1 and c[0][0]<a[0][0]-5 and p.locator('#mvAsk').count()==0,(a,c)); T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
