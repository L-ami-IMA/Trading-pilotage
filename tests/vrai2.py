"""Suite de `vrai.py` : ce que la 2ᵉ relecture des ordres a trouvé (29/12). Chaque cas a été reproduit AVANT d'être corrigé.
Le faux serveur annonce maintenant l'entrée comme le vrai cTrader : la position d'abord, SANS stop ni objectif, puis un second message avec les deux (`__FK.sltpMs`, `faux-ctrader.js`).
Règles : jamais deux ordres pour une entrée, jamais un stop enlevé ou reculé tout seul, jamais « fait » sans l'avoir relu.
python3 tests/vrai2.py [numéros] ; RACINE= python3 tests/vrai2.py : la version en service."""
import os,sys
from base import *
MI=open(DEPOT+'/robot/miroir-test.js',encoding='utf-8').read(); ROOT=os.environ.get('RACINE','beta/'); only=sys.argv[1:]; R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK     ' if c else 'ECHEC  ')+n,'' if c else str(x)[:900],flush=True)
APP="Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment)).map(o=>[o.orderId,o.limitPrice||o.stopPrice,o.tradeData.volume])"
PAR="Object.values(__FK.ord).filter(o=>/^TP-app \\S+ L/.test(o.tradeData.comment)).length" # plans chez le robot
OUV="Object.values(__FK.pos).map(q=>[q.price,q.stopLoss||0,q.takeProfit||0,!!q.trailingStopLoss])"
CALME="__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;"
DIT="()=>{window.__T=[];const t=toast;toast=(m,...a)=>{__T.push(m);return t(m,...a)}}" # tout ce que l'appli a annoncé
LN="""async o=>{const at=new Date(Date.now()-3*36e5).toISOString();await ctSave({orLines:{z1:{sid:'z1',inst:'DAX',side:1,lot:1,kind:'touch',ut:'H1',minN:0,state:'wait',at,armT:Date.now()-3*36e5,exp:Date.now()+72e5,symId:101,geo:{type:'h',id:'h1',ut:'H1',a:{p:24300,t:Date.now()-4*36e5},tol:5},did:'h1',slD:30,slD0:30,tpD:60,exit:{m:'tp'},orderId:'',cid:'',...o}}})}"""
POS="""o=>{const n=Date.now();__FK.still=true;__FK.px=24360;__FK.path=()=>24360;__FK.wig=.5;__FK.pos['701']={positionId:701,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-36e5,comment:'TP-app zz1'},price:24300,stopLoss:24270,takeProfit:24500,positionStatus:1,...o};ordDisconnect();ordOpen({tab:'pos'})}"""
FICHE="""o=>{const n=new Date(Date.now()-50*6e4).toISOString(),{ct,...x}=o,f={tInstrument:'DAX',tDirection:'Achat',tMode:'Day trading',tEntryPlan:'24300',tStop:'24270',tTarget:'24360',tLotPlan:'1',tExitMode:'tp',...x};const t={...f,id:'maf',source:'prep',tDate:n,tSelf:[],tSelfG:[],images:[],links:[],exitm:{},close:{},events:[],created:n,updated:n,snapshot:{preExec:true,takenAt:n,fields:{...f}},...(ct?{tEntryActual:'24300',tLotActual:'1',tExecAt:n,ct:{posId:'701',symId:101,acc:String(CT.acc),lots:1,nDeals:1,openTs:Date.now()-36e5,closedLots:0}}:{})};return dbPut('trades',t).then(()=>{upsert(trades,t);renderAll()})}"""
# la 1re demande de ce type se perd dans une prise qui se ferme ; `__retard()` la livre enfin, comme un paquet en retard
PERD="""pt=>{const W=WebSocket.prototype,o=W.send;window.__garde=null;W.send=function(d){const m=JSON.parse(d);if(m.payloadType===pt&&!window.__garde&&!/^TP-(robot|suit|stop|ligne|coupe|duo|heure|regle|place)/.test(m.payload.comment||'')){window.__garde=d;setTimeout(()=>this.close(),150);return}return o.call(this,d)};window.__retard=()=>{const s=__FK.socks[0],k=s.out;s.out=()=>{};o.call(s,window.__garde);s.out=k;const v=Object.values(__FK.ord).at(-1);v&&__FK.socks.forEach(x=>x.out(2126,{executionType:2,order:v}))}}"""
CACHE="""()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}""" # téléphone verrouillé, ou autre appli devant
AVANCE="s=>{const D=Date.now.bind(Date);Date.now=()=>D()+s*1e3}" # l'horloge saute de s secondes
C={}
def cas(n):
    def d(f): C[n]=f; return f
    return d
def page(b,sc='calme',extra=''):
    p=opened(b,sc,extra=extra,root=ROOT)[1]; p.evaluate(DIT); return p
def ligne(p,**o): p.evaluate(LN,o); p.evaluate("ordC().then(()=>ordReconcile()).then(()=>lnTick())")
def ticket(p,typ,extra=''):
    p.evaluate("ordOpen(%s)"%("{inst:'DAX',side:1,type:'px',price:'24300',sl:'24270',tp:'24360',lot:'1'%s}"%extra if typ=='px' else "{inst:'DAX',side:1,type:'mkt',sl:'24280',tp:'24400',lot:'1'%s}"%extra)); p.wait_for_timeout(1700); trois(p); p.wait_for_timeout(200)
def saute(p,pts): p.evaluate("n=>{const W=WebSocket.prototype,o=W.send;W.send=function(d){if(JSON.parse(d).payloadType===2106)__FK.px+=n;return o.call(this,d)}}",pts) # le prix glisse pendant l'envoi

@cas('12')
def _(b):
    # entrée sur ligne prise au marché par l'appli : au contact, puis sur cassure avec les prix de la fiche
    fix=lambda v:{'did':'fixe','fix':1,'geo':{'type':'h','id':'fixe','ut':'M15','a':{'t':1,'p':v}}}
    for ms in (0,15,150,None):
        p=page(b); p.evaluate("ms=>{__FK.still=true;__FK.path=()=>24297;__FK.px=24297;__FK.wig=.5;__FK.sltpMs=ms}",ms); ligne(p); p.wait_for_timeout(3800); q=p.evaluate(OUV)
        T(f'12a contact au marché, stop annoncé {"jamais" if ms is None else str(ms)+" ms après"} : la position garde son stop et son objectif',len(q)==1 and q[0][1]==24270 and q[0][2]==24360,(q,p.evaluate("__FK.log.filter(l=>l[0]===2110).map(l=>[l[1].stopLoss,l[1].takeProfit])"))); p.context.close()
    p=page(b); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24308;__FK.px=24308;__FK.wig=.2;__FK.sltpMs=60}"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(1200); a=p.evaluate("Math.floor(Date.now()/3e5)*3e5-6e4"); ligne(p,kind='break',ut='M5',armT=a,geo={'type':'h','id':'h1','ut':'M5','a':{'p':24300,'t':a-36e5},'tol':3},lk={'sl':fix(24270),'tp':fix(24360)}); p.wait_for_timeout(3800); q=p.evaluate(OUV)
    T('12b cassure, stop et objectif de la fiche : ils y sont, au prix exact',len(q)==1 and q[0][1]==24270 and q[0][2]==24360,(q,p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]"))); p.context.close()
@cas('13')
def _(b):
    for ms in (15,None):
        p=page(b); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("ms=>{__FK.sltpMs=ms;return ordClosePos('701',true)}",ms); p.evaluate("ordPosAct('be','701')"); p.wait_for_timeout(2600); q=p.evaluate(OUV)
        T(f'13 « ½ » puis « Break even » aussitôt ({"second message perdu" if ms is None else "normal"}) : l’objectif reste',q==[[24300,24300,24500,False]],q); T('… et la carte ne dit pas « sans stop »','Sans stop' not in p.inner_text('#orMain')); p.context.close()
@cas('14')
def _(b):
    real="[OT.res&&OT.res.sl,(Object.values(__FK.pos)[0]||{}).stopLoss||0,OT.res&&OT.res.note,__T.find(x=>/^✅/.test(x))]"
    p=page(b); p.evaluate(CALME); ticket(p,'mkt'); saute(p,3); p.evaluate("ordSend()"); p.wait_for_timeout(2500); s=p.evaluate(real); T('14a au marché, le prix glisse de 3 points : le stop est remis au prix choisi, et c’est le vrai qui est dit',s[0]==s[1]==24280,s); p.context.close()
    p=page(b); p.evaluate(CALME); ticket(p,'mkt'); saute(p,3); p.evaluate("()=>{const W=WebSocket.prototype,o=W.send;W.send=function(d){const m=JSON.parse(d);if(m.payloadType===2110){setTimeout(()=>this.dire(2142,{errorCode:'TRADING_BAD_STOPS',description:'Bad stops'},m.clientMsgId),20);return}return o.call(this,d)};return ordSend()}"); p.wait_for_timeout(2500); s=p.evaluate(real); T('14b cTrader refuse la remise au prix exact : le ticket dit où est VRAIMENT le stop',s[0]==s[1]==24283 and 'laissé là où cTrader' in s[2],s); p.context.close()
    p=page(b); p.evaluate(CALME); ticket(p,'mkt'); p.evaluate("()=>{const W=WebSocket.prototype,o=W.send;W.send=function(d){const m=JSON.parse(d);if(m.payloadType===2110)return;if(m.payloadType===2106)delete m.payload.relativeStopLoss;return o.call(this,JSON.stringify(m))};ordSend()}"); p.wait_for_timeout(20500); T('14c cTrader n’a pas gardé le stop : c’est dit, jamais « stop 24 280 »',not any('stop 24' in x for x in p.evaluate("__T")) and any('n’a pas de stop' in x for x in p.evaluate("__T.concat(OT.res?[OT.res.note]:[])")),p.evaluate("[__T,OT.res,OT.errMsg]")); p.context.close()
    p=page(b); p.evaluate(CALME); ticket(p,'mkt'); p.evaluate("()=>{OT.exit={...OT.exit,m:'trail',d:1};ordRenderNew()}"); trois(p); saute(p,3); p.evaluate("ordSend()"); p.wait_for_timeout(2500); q=p.evaluate(OUV); T('14d suiveur dès l’entrée : il reste allumé, son stop n’est pas touché',len(q)==1 and q[0][3] and p.evaluate("!__FK.log.some(l=>l[0]===2110)"),q); p.context.close()
@cas('15')
def _(b):
    # l'ordre part, la réponse n'arrive pas, l'appli est fermée (ou rechargée par Android), rouverte
    for typ in ('px','mkt'):
        p=page(b); p.evaluate(CALME); ticket(p,typ); p.evaluate("()=>{WebSocket.prototype.dire=function(pt,pl,id){if([2126,2132].includes(pt)||this.zombie)return;this.onmessage&&this.onmessage({data:JSON.stringify({payloadType:pt,payload:pl,clientMsgId:id})})};ordSend()}"); p.wait_for_timeout(1500)
        e=p.evaluate("()=>JSON.stringify({pos:__FK.pos,ord:__FK.ord,deals:__FK.deals,nid:__FK.nid})"); T('15 l’envoi est noté avant la réponse',p.evaluate("!!CT.orLost"),''); p.evaluate("e=>{sessionStorage.__sc=JSON.stringify({fk:{...JSON.parse(e),still:true,px:24310}})}",e); p.reload(); p.wait_for_timeout(400); p.evaluate(DIT); p.evaluate("ordOpen({inst:'DAX',fresh:true})"); p.wait_for_timeout(6000)
        n=lambda:p.evaluate("Object.keys(__FK.pos).length")+len(p.evaluate(APP)); T(f'… {"à un prix" if typ=="px" else "au marché"}, appli rouverte : retrouvé seul, dit, et le ticket n’est plus à renvoyer',n()==1 and any('bien passé' in x for x in p.evaluate("__T")) and p.evaluate("!CT.orLost&&(!OT.side||OT.state==='done')"),(n(),p.evaluate("[__T,OT.side,OT.state]")))
        p.evaluate("ordSend()"); p.wait_for_timeout(1500); T('… appuyer encore n’envoie rien',n()==1,n()); p.context.close()
@cas('16')
def _(b):
    # réponse perdue, ordre rempli puis refermé par son stop ; cTrader rend le commentaire de l'ordre
    p=page(b); p.evaluate(CALME); ticket(p,'mkt'); p.evaluate("()=>{__FK.lose=true;ordSend()}"); p.wait_for_timeout(1200)
    p.evaluate("()=>{const S=__FK,q=Object.values(S.pos)[0],d=S.deals.at(-1);delete S.pos[q.positionId];S.orders={[q.positionId]:[{orderId:d.orderId,orderType:1,orderStatus:2,tradeData:{...q.tradeData}}]};S.deals.push({...d,dealId:++S.nid,orderId:++S.nid,tradeSide:2,executionTimestamp:Date.now(),executionPrice:q.stopLoss,closePositionDetail:{grossProfit:-3000,swap:0,commission:0,moneyDigits:2}})}"); p.wait_for_timeout(9000)
    if p.evaluate("OT.state")!='sending': p.evaluate("ordSend()"); p.wait_for_timeout(4000)
    T('16 réponse perdue, position déjà refermée : rien n’est renvoyé, et c’est dit',p.evaluate("__FK.log.filter(l=>l[0]===2106&&l[1].orderType===1).length")==1 and 'déjà fermé' in p.evaluate("(OT.errMsg||'')+__T.join()"),p.evaluate("[OT.state,OT.errMsg,__T]")); p.context.close()
@cas('17')
def _(b):
    # l'envoi se perd, l'appli relit, ne voit rien… et il arrive quand même quelques secondes plus tard
    p=page(b); p.evaluate(CALME); p.evaluate(PERD,2106); ligne(p); p.wait_for_timeout(9000); a=p.evaluate(APP); T('17a entrée sur ligne sans réponse : rien n’est renvoyé tout de suite',a==[],a); p.evaluate("__retard()"); p.wait_for_timeout(1500); p.evaluate("lnTick()"); p.wait_for_timeout(2500); a=p.evaluate(APP); T('… l’envoi en retard arrive : un seul ordre, adopté',len(a)==1 and p.evaluate("CT.orLines.z1.state")=='placed',(a,p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]"))); p.context.close()
    p=page(b); p.evaluate(CALME); p.evaluate(PERD,2106); ligne(p); p.wait_for_timeout(5000); p.evaluate(AVANCE,46); p.wait_for_timeout(300); p.evaluate("lnTick()"); p.wait_for_timeout(3500); a=p.evaluate(APP); T('17b jamais arrivé, 45 s plus tard : reposé une fois',len(a)==1,(a,p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]"))); p.context.close()
    p=page(b); p.evaluate(CALME); p.evaluate(PERD,2106); ticket(p,'px'); p.evaluate("ordSend()"); p.wait_for_timeout(7000); p.evaluate("()=>{ordSend();ordSend()}"); p.wait_for_timeout(2500); a=p.evaluate(APP); T('17c ticket sans réponse, il appuie encore : rien ne part, il sait pourquoi',a==[] and 'peut encore arriver' in p.evaluate("OT.errMsg"),(a,p.evaluate("OT.errMsg"))); p.evaluate("__retard()"); p.wait_for_timeout(5000); a=p.evaluate(APP); T('… il arrive en retard : le ticket le dit seul',len(a)==1 and p.evaluate("OT.state")=='done',(a,p.evaluate("[OT.state,OT.errMsg,__T]"))); p.context.close()
    p=page(b); p.evaluate(CALME); p.evaluate(PERD,2106); ticket(p,'px'); p.evaluate("ordSend()"); p.wait_for_timeout(6000); p.evaluate(AVANCE,46); p.wait_for_timeout(5000); T('17d jamais arrivé : dit seul, il peut renvoyer','Tu peux le renvoyer' in p.evaluate("OT.errMsg||''") and p.evaluate("!CT.orLost"),p.evaluate("[OT.errMsg,CT.orLost]")); p.evaluate("()=>{ordSend();ordSend()}"); p.wait_for_timeout(2500); a=p.evaluate(APP); T('… deux appuis d’affilée : un seul part',len(a)==1,a); p.context.close()
    # désarmée pendant qu'un envoi peut encore arriver
    p=page(b); p.evaluate(CALME); p.evaluate(PERD,2106); ligne(p); p.wait_for_timeout(6000); r=p.evaluate("lnDisarm('z1').then(()=>'fait',e=>e.message)"); p.evaluate("__retard()"); p.wait_for_timeout(800); p.evaluate(AVANCE,46); p.evaluate("lnTick()"); p.wait_for_timeout(3000); T('17e désarmée pendant un envoi sans réponse : l’ordre en retard est retiré, rien ne repart',p.evaluate(APP)==[] and p.evaluate("CT.orLines.z1.state")=='expired',(r,p.evaluate(APP),p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]"))); p.context.close()
    # plan confié au robot, réponse perdue
    p=page(b,extra=MI); p.evaluate(CALME); p.evaluate("()=>{__RB.start()}"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(1200); p.evaluate(PERD,2106); ligne(p); p.wait_for_timeout(8000); p.evaluate("lnTick()"); p.wait_for_timeout(1500); a=p.evaluate(PAR); p.evaluate("__retard()"); p.wait_for_timeout(1500); p.evaluate("lnTick()"); p.wait_for_timeout(2500); n=p.evaluate(PAR); T('17f plan du robot sans réponse, livré en retard : un seul plan',a==0 and n==1 and p.evaluate("CT.orLines.z1.robot"),(a,n)); p.context.close()
@cas('18')
def _(b):
    VIEUX="m=>{const o=Object.values(__FK.ord).find(o=>/^TP-robot/.test(o.tradeData.comment));o.expirationTimestamp=Date.now()+(30-m)*6e4;return ordReconcile()}"
    ENTRE="""()=>{ /* le robot venait d'envoyer son entrée : elle est servie 0,2 s après qu'on lui retire son plan */ const cid=CT.orLines.z1.cid,W=WebSocket.prototype,o=W.send;W.send=function(d){const m=JSON.parse(d),r=o.call(this,d);if(m.payloadType===2108&&!window.__rb){window.__rb=1;setTimeout(()=>{const S=__FK,pid=++S.nid,oid=++S.nid,n=Date.now(),q={positionId:pid,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n,comment:'TP-app '+cid+' D=30'},price:24300,stopLoss:24270,takeProfit:24360,positionStatus:1},x={dealId:++S.nid,orderId:oid,positionId:pid,executionPrice:24300,volume:100,filledVolume:100,tradeSide:1,symbolId:101,executionTimestamp:n,dealStatus:2};S.pos[pid]=q;S.deals.push(x);S.socks.forEach(s=>s.out(2126,{executionType:3,position:q,order:{orderId:oid,orderType:1,orderStatus:2,tradeData:q.tradeData},deal:x}))},200)}return r}}"""
    def chez(px=24310):
        p=page(b,extra=MI); p.evaluate("v=>{__FK.still=true;__FK.px=v;__FK.path=()=>v;__FK.wig=.5}",px); p.evaluate("()=>{__RB.start()}"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(1200); ligne(p); p.wait_for_timeout(2500); return p
    n=lambda p:p.evaluate("Object.keys(__FK.pos).length")+len(p.evaluate(APP))
    p=chez(); T('18a l’entrée est chez le robot',p.evaluate("CT.orLines.z1.robot"),p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.msg]")); p.evaluate("()=>ordOpen({tab:'pos'})"); p.evaluate(VIEUX,14); p.evaluate("lnTick()"); p.wait_for_timeout(3500); p.evaluate("ordRenderPos()"); s=p.inner_text('.or-robot'); T('… un battement manqué (14 min) : elle lui reste, et c’est dit',p.evaluate("CT.orLines.z1.robot") and p.evaluate(PAR)==1 and 'Robot en retard' in s,(p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.state]"),s))
    p.evaluate(VIEUX,24); p.evaluate("lnTick()"); p.wait_for_timeout(4500); p.evaluate("ordRenderPos()"); T('… deux manqués (24 min) : l’appli la reprend, un seul ordre',not p.evaluate("CT.orLines.z1.robot") and n(p)==1 and 'Robot muet' in p.inner_text('.or-robot'),(p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.state]"),p.evaluate(APP))); p.context.close()
    p=chez(); p.evaluate("()=>{__FK.px=24299;__FK.path=()=>24299}"); p.wait_for_timeout(900); p.evaluate(VIEUX,24); p.evaluate(ENTRE); p.evaluate("lnTick()"); p.wait_for_timeout(7000); T('18b l’appli reprend une entrée au moment même où le robot entre : une seule position',n(p)==1 and p.evaluate("CT.orLines.z1.state")=='filled',(p.evaluate(OUV),p.evaluate(APP),p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]"))); p.context.close()
    p=chez(); p.evaluate(ENTRE); p.evaluate("()=>{const s=CT.orLines.z1;return lnReplan(s,{geo:{...s.geo,a:{...s.geo.a,p:24295}}})}"); p.wait_for_timeout(5500); p.evaluate("lnTick()"); p.wait_for_timeout(1500); p.evaluate("()=>{for(let i=0;i<6;i++)__RB.tick()}"); p.wait_for_timeout(800); T('18c ligne déplacée au moment même où le robot entre : une seule entrée, pas de 2ᵉ plan',n(p)==1 and p.evaluate(PAR)==0,(p.evaluate(OUV),p.evaluate(APP))); p.context.close()
    p=chez(); p.evaluate(ENTRE); r=p.evaluate("lnDisarm('z1').then(()=>'fait',e=>e.message)"); T('18d désarmée au moment même où le robot entre : dite déclenchée, pas « désarmée »','déclencher' in r and p.evaluate("CT.orLines.z1.state")=='filled',(r,p.evaluate("CT.orLines.z1.state"))); p.context.close()
    p=chez(); p.evaluate("()=>{const s=CT.orLines.z1;return lnReplan(s,{geo:{...s.geo,a:{...s.geo.a,p:24295}}})}"); p.wait_for_timeout(5500); T('18e ligne déplacée, sans rien d’autre : le robot reçoit le nouveau plan, un seul',p.evaluate(PAR)==1 and p.evaluate("CT.orLines.z1.robot&&!CT.orLines.z1.tb"),(p.evaluate(PAR),p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.msg]"))); p.context.close()
    # personne d'autre ne tient l'entrée pendant qu'elle change de main : l'appli finit, même téléphone verrouillé à cet instant
    for ms in (120,1500):
        p=chez(); p.evaluate("()=>{const s=CT.orLines.z1;lnReplan(s,{geo:{...s.geo,a:{...s.geo.a,p:24295}}})}"); p.wait_for_timeout(ms); p.evaluate("ordRenderSoft()"); s=p.evaluate("lnStateTxt(CT.orLines.z1)"); p.evaluate(CACHE); p.wait_for_timeout(6500); T(f'18f ligne déplacée, téléphone verrouillé {ms} ms après : le robot a son nouveau plan, puis l’appli se coupe',p.evaluate(PAR)==1 and p.evaluate("!OR.c") and 'reçoit ton nouveau plan' in s,(p.evaluate(PAR),p.evaluate("[!!OR.c,CT.orLines.z1.tb,CT.orLines.z1.robot]"),s)); p.context.close()
@cas('19')
def _(b):
    def regle(p,sl): p.fill('[data-or-ed=sl]',sl); p.evaluate("ordEditCalc()"); p.evaluate("ordEditApply()"); p.wait_for_timeout(1300)
    BOUGE="v=>{const q=__FK.pos['701']={...__FK.pos['701'],takeProfit:v};__FK.socks.forEach(s=>s.out(2126,{executionType:4,position:q}))}"
    for av,ap,nom in ((24500,24600,'changé'),(None,24600,'ajouté')):
        p=page(b); p.evaluate(POS,{'takeProfit':av}); p.wait_for_timeout(3500); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.evaluate(BOUGE,ap); p.wait_for_timeout(300); regle(p,'24290'); q=p.evaluate(OUV); T(f'19a objectif {nom} dans cTrader pendant le réglage du stop : il reste',q[0][1:3]==[24290,24600],q); p.context.close()
    p=page(b); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.evaluate("()=>{ordPosAct('edrm','701')}"); p.wait_for_timeout(200); p.evaluate("ordEditApply()"); p.wait_for_timeout(1300); q=p.evaluate(OUV); T('19b « retirer l’objectif » : il part, le stop reste',q[0][1:3]==[24270,0],q); p.context.close()
    p=page(b); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.fill('[data-or-ed=tp]','24480'); p.evaluate("ordEditCalc()"); p.evaluate("ordEditApply()"); p.wait_for_timeout(1300); q=p.evaluate(OUV); T('19c objectif changé par lui : c’est le sien',q[0][1:3]==[24270,24480],q); p.context.close()
    # le robot monte le stop pendant l'envoi : la fiche et le message disent le vrai
    p=page(b); p.evaluate(FICHE,{'ct':1}); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.fill('[data-or-ed=sl]','24290'); p.wait_for_timeout(200)
    p.evaluate("""()=>{const f=ordFresh;let n=0;ordFresh=async i=>{if(!n++){const q=__FK.pos['701']={...__FK.pos['701'],stopLoss:24300};__FK.socks.forEach(x=>x.out(2126,{executionType:4,position:q}))}return f(i)};return ordEditApply()}"""); p.wait_for_timeout(1300); s=p.evaluate("[__FK.pos['701'].stopLoss,Number(trades.find(t=>t.id==='maf').tStop),__T.at(-1)]"); T('19d stop monté par le robot pendant l’envoi : la fiche et le message disent le vrai',s[0]==s[1]==24300 and 'déjà mieux placé' in s[2],s); p.context.close()
@cas('20')
def _(b):
    p=page(b); p.evaluate(FICHE,{'ct':1}); p.evaluate(POS,{'trailingStopLoss':True}); p.wait_for_timeout(3500); p.evaluate(PERD,2110); p.evaluate("ordPosAct('trail','701')"); p.wait_for_timeout(300); p.evaluate("trSet(50)"); p.evaluate("()=>{trApply()}"); p.wait_for_timeout(7000); s=p.evaluate("[__FK.pos['701'].stopLoss,(CT.orTrl||{})['701']||null,trades.find(t=>t.id==='maf').trailMan||null,__T]"); T('20 distance du suiveur, demande perdue : ni notée, ni annoncée',not s[1] and not s[2] and not any('en marche' in x for x in s[3]),s)
    p.evaluate("ordPosAct('trail','701')"); p.wait_for_timeout(300); p.evaluate("trSet(50)"); p.evaluate("trApply()"); p.wait_for_timeout(1500); s=p.evaluate("[__FK.pos['701'].stopLoss,(CT.orTrl||{})['701'].D]"); T('… refaite : appliquée et notée',s==[24310,50],s); p.context.close()
@cas('21')
def _(b):
    NEW="__FK.log.filter(l=>l[0]===2106&&/^TP-app/.test(l[1].comment||'')).length"
    p=page(b); p.evaluate(CALME+"__FK.reject=true"); ligne(p); p.wait_for_timeout(1500)
    for _ in range(4): p.evaluate("lnTick()"); p.wait_for_timeout(700)
    T('21a entrée refusée (marge) : un seul envoi, et c’est dit',p.evaluate(NEW)==1 and any('refuse l’entrée' in x for x in p.evaluate("__T")) and 'Nouvel essai à' in p.evaluate("CT.orLines.z1.msg"),(p.evaluate(NEW),p.evaluate("[CT.orLines.z1.msg,__T]"))); p.evaluate("__FK.reject=false"); p.evaluate(AVANCE,125); p.evaluate("lnTick()"); p.wait_for_timeout(3000); T('… 2 min plus tard : elle repart, un seul ordre',len(p.evaluate(APP))==1 and not p.evaluate("CT.orLines.z1.koT"),p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg]")); p.context.close()
    # l'écart maximum ne s'abandonne que si cTrader refuse ce TYPE d'ordre
    p=page(b); r=p.evaluate("C=>C.filter(c=>{const e=new Error(c);e.code=c;return ordNoSlim(e)})",['TRADING_BAD_STOPS','NOT_ENOUGH_MONEY','MARKET_CLOSED','CH_CLIENT_NOT_AUTHENTICATED','CH_SERVER_NOT_REACHABLE','MAX_EXPOSURE_REACHED','PROTECTION_IS_TOO_CLOSE_TO_MARKET','TRADING_BAD_EXPIRATION_DATE','PENDING_EXECUTION','TRADING_NOT_ALLOWED','NO_QUOTES','SYMBOL_NOT_FOUND','POSITION_LOCKED','UNABLE_TO_AMEND_ORDER','CONNECTIONS_LIMIT_EXCEEDED','CHANNEL_IS_BLOCKED','UNSUPPORTED_ORDER_TYPE']); T('21b un refus sans rapport ne fait pas perdre l’écart maximum',r==['UNSUPPORTED_ORDER_TYPE'],r)
    r=p.evaluate("C=>C.map(c=>{const e=new Error(c);e.code=c;return ordHuman(e)}).filter(t=>/[A-Z]{3,}_/.test(t))",['MAX_EXPOSURE_REACHED','TOO_MANY_POSITIONS','PROTECTION_IS_TOO_CLOSE_TO_MARKET','PENDING_EXECUTION','POSITION_LOCKED','TRADING_NOT_ALLOWED','NO_QUOTES','SYMBOL_NOT_FOUND','TRADING_BAD_EXPIRATION_DATE','REQUEST_FREQUENCY_EXCEEDED','UNABLE_TO_CANCEL_ORDER','CH_SERVER_NOT_REACHABLE','SHORT_SELLING_NOT_ALLOWED']); T('21c refus dits en français',r==[],r); p.context.close()
@cas('22')
def _(b):
    p=page(b,extra=MI); p.evaluate("""async()=>{const n=Date.now(),H=36e5;await cvDrLoad();CV.drAll={...(CV.drAll||{}),DAX:[{id:'ob',type:'seg',ut:'H1',ext:1,at:new Date(n-9e8).toISOString(),a:{t:n-20*H,p:24180},b:{t:n-10*H,p:24230}}]};cvDrSave();await ctSave({orSent:{zz1:{at:new Date(n-H).toISOString(),fid:'',inst:'DAX',d:1,lot:1,sl:24270,tp:24500,exit:{m:'tp'},kind:'mkt',fol:{sl:{did:'ob',geo:{type:'seg'}},D0:30}}}});__RB.start()}""")
    MK="Object.values(__FK.ord).filter(o=>/^TP-suit/.test(o.tradeData.comment)).length"; p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("folTick()"); p.wait_for_timeout(2500); a=p.evaluate(MK); p.evaluate("()=>{__FK.noCancel=true;return ordPosAct('unfol','701')}"); p.wait_for_timeout(600); T('22 « arrêter » le suivi, retrait refusé : jamais dit arrêté',a==1 and p.evaluate(MK)==1 and not any('ne suivent plus' in x for x in p.evaluate("__T")),(a,p.evaluate("__T"))); p.evaluate("()=>{__FK.noCancel=false;return ordPosAct('unfol','701')}"); p.wait_for_timeout(600); T('… retiré pour de bon : dit',p.evaluate(MK)==0 and 'ne suivent plus' in p.evaluate("__T.at(-1)"),(p.evaluate(MK),p.evaluate("__T"))); p.context.close()
@cas('23')
def _(b):
    # remplie à la seconde où sa durée finit : cTrader répond « introuvable » au retrait
    p=page(b); p.evaluate(CALME); ligne(p); p.wait_for_timeout(1800)
    p.evaluate("""()=>{const S=__FK,W=WebSocket.prototype,f=W.send;CT.orLines={z1:{...CT.orLines.z1,exp:Date.now()-500}};W.send=function(d){const m=JSON.parse(d),o=m.payloadType===2108&&S.ord[m.payload.orderId];if(!o)return f.call(this,d);const pid=++S.nid;delete S.ord[o.orderId];S.pos[pid]={positionId:pid,tradeData:{...o.tradeData,openTimestamp:Date.now()},price:o.limitPrice,stopLoss:o.stopLoss,takeProfit:o.takeProfit,positionStatus:1};S.deals.push({dealId:++S.nid,orderId:o.orderId,positionId:pid,executionPrice:o.limitPrice,volume:100,filledVolume:100,tradeSide:1,symbolId:101,executionTimestamp:Date.now(),dealStatus:2});setTimeout(()=>this.dire(2132,{errorCode:'ORDER_NOT_FOUND',description:'Order not found'},m.clientMsgId),20)};return lnTick()}"""); p.wait_for_timeout(2500)
    T('23 remplie à la seconde où sa durée finit : dite déclenchée, pas « expirée »',p.evaluate("CT.orLines.z1.state")=='filled' and not any('durée' in x.lower() for x in p.evaluate("__T")),p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg,__T]")); p.context.close()
@cas('24')
def _(b):
    # la réserve : bloquée par un vieil envoi perdu, ou réarmée trop tôt après une réponse perdue
    d=os.path.dirname(os.path.abspath(__file__)); L=lambda f:open(d+'/'+f+'.py',encoding='utf-8').read(); n,m,s=L('plusieurs'),L('exposition'),L('reserve'); G={**globals(),'T':T}
    for x in (n[n.index('R=[]'):n.index('\nwith sync_playwright')],m[m.index('SET='):m.index('\nEX=')],s[s.index('P3=['):s.index('MI=open(')]): exec(x,G)
    mk,put,maj,att,st,say,app,tk=(G[k] for k in ('mk','put','maj','att','st','say','app','tk')); BE,PRIS=G['BE'],G['PRIS']; bas=lambda p:[x for x in app(p) if x[0]<24250]
    ctx,p,e=mk(b); i=put(p,24230,24130,24430,1); p.evaluate("()=>{__FK.pos[901].tradeData.comment='TP-app tpabc';return ctSave({orLost:{c:'TP-app tpabc',at:Date.now()-36e5,symId:101,inst:'DAX',d:1,lot:2,fid:''}})}"); maj(p,BE); T('24a un ordre resté sans réponse il y a 1 h, sa position est là : la réserve s’arme quand même',att(p,lambda:st(p)==['armed'],20000) and p.evaluate("!CT.orLost"),(st(p),say(p,i))); ctx.close()
    ctx,p,e=mk(b); i=put(p,24230,24130,24430,1); p.evaluate(PERD,2106); maj(p,BE); att(p,lambda:p.evaluate("!!window.__garde"),15000); att(p,lambda:False,6000); a=bas(p); T('24b armée sans réponse : pas réarmée tout de suite',a==[],(a,st(p))); p.evaluate("__retard()"); p.wait_for_timeout(1200); att(p,lambda:st(p)==['armed'],8000); a=bas(p); T('… l’envoi en retard arrive : un seul ordre, adopté',len(a)==1 and st(p)==['armed'],(a,st(p))); ctx.close()
    ctx,p,e=mk(b); i=put(p,24230,24130,24430,1); p.evaluate(PERD,2106); maj(p,BE); att(p,lambda:p.evaluate("!!window.__garde"),15000); att(p,lambda:False,2500); p.evaluate(AVANCE,46); att(p,lambda:st(p)==['armed'],15000); a=bas(p); T('24c jamais arrivé, 45 s plus tard : armée, un seul ordre',len(a)==1 and st(p)==['armed'],(a,st(p),say(p,i))); ctx.close()
    # un ticket sans réponse, puis « Mettre en réserve » : son ordre pourrait encore arriver
    ctx,p,e=mk(b); p.evaluate(PERD,2106); tk(p,24230,24170,24350,1); p.evaluate("ordSend()"); p.wait_for_timeout(6000); maj(p,PRIS); p.evaluate("rsPut()"); p.wait_for_timeout(2500); T('24d ticket sans réponse, puis « Mettre en réserve » : pas tant que l’envoi peut arriver',st(p)==[] and 'peut encore arriver' in p.evaluate("OT.errMsg||''"),(st(p),p.evaluate("[OT.state,OT.errMsg]"))); p.evaluate("__retard()"); p.wait_for_timeout(5000); T('… il arrive : le ticket le dit, rien en réserve',len(bas(p))==1 and st(p)==[] and p.evaluate("OT.state")=='done',(app(p),st(p),p.evaluate("[OT.state,OT.errMsg]"))); ctx.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,f in C.items():
        if only and n not in only: continue
        try: f(b)
        except Exception as x: T(n+' essai interrompu',False,str(x)[:400])
    b.close(); print(sum(R),'/',len(R))
