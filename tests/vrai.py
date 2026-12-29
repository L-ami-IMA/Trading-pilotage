"""Ce que le vrai cTrader envoie et que le faux n'envoyait pas (audit du 29/12) : stop suiveur avancé (2107), session coupée (2164), ordre rempli en partie (11), refusé au moment d'entrer (7) ;
et les gestes touchés au mauvais moment. Règles : un stop ne recule jamais tout seul, jamais deux ordres pour une entrée, l'écran dit le vrai.
python3 tests/vrai.py [numéros] ; RACINE= python3 tests/vrai.py : la version en service."""
import os,sys
from base import *
MI=open(DEPOT+'/robot/miroir-test.js').read(); ROOT=os.environ.get('RACINE','beta/'); only=sys.argv[1:]; R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK     ' if c else 'ECHEC  ')+n,'' if c else x,flush=True)
toasts=lambda p:p.evaluate("[...document.querySelectorAll('.toast span')].map(x=>x.textContent).join(' | ')")
APP="Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment)).map(o=>[o.orderId,o.limitPrice,o.tradeData.volume])"
CALME="__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;"
# une position achetée à 24 300, prix à 24 360, relue par l'appli
POS="""o=>{const n=Date.now();__FK.still=true;__FK.px=24360;__FK.path=()=>24360;__FK.wig=.5;__FK.pos['701']={positionId:701,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-36e5,comment:'TP-app zz1'},price:24300,stopLoss:24270,takeProfit:24500,positionStatus:1,...o};ordDisconnect();ordOpen({tab:'pos'})}"""
# cTrader fait avancer le stop suiveur : annoncé par 2107, pas par 2126
AVANCE="sl=>{__FK.pos['701']={...__FK.pos['701'],stopLoss:sl};__FK.socks.forEach(s=>s.out(2107,{ctidTraderAccountId:1,positionId:701,orderId:9,stopPrice:sl,utcLastUpdateTimestamp:Date.now()}))}"
COUPE="()=>__FK.socks.forEach(s=>{clearInterval(s.iv);s.iv=1;s.out(2164,{ctidTraderAccountId:Number(CT.acc)});s.dead2=true})"
LN="""async o=>{const at=new Date(Date.now()-3*36e5).toISOString();await ctSave({orLines:{z1:{sid:'z1',inst:'DAX',side:1,lot:1,kind:'touch',ut:'H1',minN:0,state:'wait',at,armT:Date.now()-3*36e5,exp:Date.now()+72e5,symId:101,geo:{type:'h',id:'h1',ut:'H1',a:{p:24300,t:Date.now()-4*36e5},tol:5},did:'h1',slD:30,slD0:30,tpD:60,exit:{m:'tp'},orderId:'',cid:'',...o}}});}"""
FICHE="""o=>{const n=new Date(Date.now()-50*6e4).toISOString(),{ct,exe,...x}=o,f={tInstrument:'DAX',tDirection:'Achat',tMode:'Day trading',tEntryPlan:'24300',tStop:'24270',tTarget:'24360',tLotPlan:'1',tExitMode:'tp',...x};const t={...f,id:'maf',source:'prep',tDate:n,tSelf:[],tSelfG:[],images:[],links:[],exitm:{},close:{},events:[],created:n,updated:n,snapshot:{preExec:true,takenAt:n,fields:{...f}},...(ct?{tEntryActual:'24300',tLotActual:'1',tExecAt:n,ct:{posId:'701',symId:101,acc:String(CT.acc),lots:1,nDeals:1,openTs:Date.now()-36e5,closedLots:0}}:{})};return dbPut('trades',t).then(()=>{upsert(trades,t);renderAll()})}"""
REMPLIT="""()=>{const S=__FK,o=Object.values(S.ord).find(o=>/^TP-app/.test(o.tradeData.comment));delete S.ord[o.orderId];const pid=++S.nid;S.pos[pid]={positionId:pid,tradeData:{...o.tradeData,openTimestamp:Date.now()},price:o.limitPrice,stopLoss:o.stopLoss,takeProfit:o.takeProfit,positionStatus:1};S.deals.push({dealId:++S.nid,orderId:o.orderId,positionId:pid,executionPrice:o.limitPrice,volume:100,filledVolume:100,tradeSide:1,symbolId:101,executionTimestamp:Date.now(),dealStatus:2})}"""
stop=lambda p:p.evaluate("__FK.pos['701'].stopLoss"); suit=lambda p:p.evaluate("!!__FK.pos['701'].trailingStopLoss")
C={}
def cas(n):
    def d(f): C[n]=f; return f
    return d
def page(b,sc='calme',extra=''): return opened(b,sc,extra=extra,root=ROOT)[1]
def suiveur(b):
    p=page(b); p.evaluate(POS,{'trailingStopLoss':True}); p.wait_for_timeout(3500); p.evaluate(AVANCE,24330); p.wait_for_timeout(500); return p

@cas('1')
def _(b):
    p=suiveur(b); p.evaluate("ordPosAct('troff','701')"); p.wait_for_timeout(1500); T('1a « Arrêter le suiveur, le stop reste là » : le stop ne recule pas',stop(p)>=24330,(stop(p),toasts(p))); p.context.close()
    p=suiveur(b); p.evaluate("ordPosAct('be','701')"); p.wait_for_timeout(1500); T('1b « Break even » : le stop ne recule pas',stop(p)>=24330,(stop(p),toasts(p))); p.context.close()
    p=suiveur(b); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.fill('[data-or-ed=tp]','24600'); p.evaluate("ordEditCalc()"); p.evaluate("ordEditApply()"); p.wait_for_timeout(1500); T('1c changer seulement l’objectif : le stop ne recule pas',stop(p)>=24330,(stop(p),toasts(p))); p.context.close()
    p=suiveur(b); p.evaluate("ordPosAct('trail','701')"); p.wait_for_timeout(300); p.evaluate("trSet(50)"); p.evaluate("trApply()"); p.wait_for_timeout(1500); T('1d changer la distance du suiveur : le stop ne recule pas',stop(p)>=24330,(stop(p),toasts(p))); p.context.close()
    p=page(b); p.evaluate("""async()=>{const n=Date.now(),H=36e5;await cvDrLoad();CV.drAll={...(CV.drAll||{}),DAX:[{id:'ob',type:'seg',ut:'H1',ext:1,at:new Date(n-9e8).toISOString(),a:{t:n-20*H,p:24400},b:{t:n-10*H,p:24450}}]};cvDrSave();await ctSave({orSent:{zz1:{at:new Date(n-H).toISOString(),fid:'',inst:'DAX',d:1,lot:1,sl:24270,tp:24450,exit:{m:'tp'},kind:'mkt',fol:{tp:{did:'ob',geo:{type:'seg'}},D0:30}}}})}""")
    p.evaluate(POS,{'trailingStopLoss':True,'takeProfit':24440}); p.wait_for_timeout(1800); p.evaluate(AVANCE,24330); p.evaluate("folTick()"); p.wait_for_timeout(3000); T('1e objectif qui suit une oblique, sans rien toucher : le stop ne recule pas tout seul',stop(p)>=24330,stop(p)); p.context.close()
@cas('1b')
def _(b):
    # ce qui doit toujours marcher
    p=page(b); p.evaluate(FICHE,{'ct':1}); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("ordPosAct('be','701')"); p.wait_for_timeout(1500); T('break even normal : posé, objectif gardé',p.evaluate("[__FK.pos['701'].stopLoss,__FK.pos['701'].takeProfit]")==[24300,24500],stop(p)); T('… la fiche le sait',p.evaluate("Number(trades.find(t=>t.id==='maf').tStop)")==24300,p.evaluate("trades.find(t=>t.id==='maf').tStop"))
    p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); p.fill('[data-or-ed=sl]','24280'); p.wait_for_timeout(200); T('éloigner le stop : 2 s, comme avant',p.locator('#orEdBtn .or-hold').get_attribute('data-ms')=='2000'); x=p.locator('#orEdBtn .or-hold').bounding_box(); p.mouse.move(x['x']+60,x['y']+20); p.mouse.down(); p.wait_for_timeout(2300); p.mouse.up(); p.wait_for_timeout(1200); T('… et ça marche, puisqu’il l’a voulu',stop(p)==24280,(stop(p),toasts(p))); p.context.close()
    # le suiveur avance pendant qu'il écrit : un prix qui n'éloignait pas éloigne maintenant
    p=suiveur(b); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(300); T('la case du stop montre le vrai stop',p.input_value('[data-or-ed=sl]')=='24330',p.input_value('[data-or-ed=sl]')); p.evaluate(AVANCE,24340); p.wait_for_timeout(300); T('… et le suit tant qu’il n’y touche pas',p.input_value('[data-or-ed=sl]')=='24340',p.input_value('[data-or-ed=sl]'))
    p.fill('[data-or-ed=sl]','24345'); p.wait_for_timeout(200); x=p.locator('#orEdBtn .or-hold').bounding_box(); p.mouse.move(x['x']+60,x['y']+20); p.mouse.down(); p.wait_for_timeout(150); p.evaluate(AVANCE,24352); p.wait_for_timeout(900); p.mouse.up(); p.wait_for_timeout(900); T('stop avancé pendant l’appui court : rien ne part, il redemande',stop(p)==24352 and 'entre-temps' in toasts(p),(stop(p),toasts(p))); p.context.close()
    p=page(b); p.evaluate(FICHE,{'ct':1}); p.evaluate(POS,{'trailingStopLoss':True}); p.wait_for_timeout(3500); p.evaluate(AVANCE,24330); p.wait_for_timeout(1200); T('stop avancé : la fiche suit',p.evaluate("Number(trades.find(t=>t.id==='maf').tStop)")==24330,p.evaluate("trades.find(t=>t.id==='maf').tStop")); p.context.close()

@cas('2')
def _(b):
    p=page(b); p.evaluate(POS,{}); p.wait_for_timeout(3500); p.evaluate("()=>{ordDisconnect();__FK.pos['701']={...__FK.pos['701'],stopLoss:24330,trailingStopLoss:true};__FK.delay=400;setTimeout(()=>ordPosAct('be','701'),300)}"); p.wait_for_timeout(8000)
    T('2a « Break even » touché au retour, pendant la reconnexion : le stop du robot ne recule pas, son suiveur reste',stop(p)>=24330 and suit(p),(stop(p),suit(p))); p.context.close()
    p=page(b); p.evaluate(FICHE,{'ct':1}); p.evaluate(POS.replace("ordOpen({tab:'pos'})","ordEnsure()"),{'stopLoss':24330}); p.wait_for_timeout(5000); p.evaluate("()=>{const b=document.querySelector('.page.active [data-lv-act=be]');b&&b.click()}"); p.wait_for_timeout(2500)
    T('2b « Break even » depuis la carte, stop déjà plus haut dans cTrader : il ne recule pas',stop(p)>=24330,(stop(p),toasts(p))); p.context.close()
@cas('3')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(3000); p.evaluate(COUPE); p.wait_for_timeout(8000); T('3a session coupée par cTrader : l’appli se reconnecte seule',p.evaluate("!!OR.c&&OR.rec===OR.gen&&__FK.socks.length>0&&!__FK.socks.some(s=>s.dead2)&&Date.now()-OR.px[101].ts<3000"),p.evaluate("({connectee:!!OR.c,erreur:OR.err,prixVieuxDe:Math.round((Date.now()-OR.px[101].ts)/1000)+' s'})")); p.context.close()
    p=page(b,'live'); p.evaluate("__FK.still=true"); p.wait_for_timeout(2500); p.evaluate(COUPE.replace('Number(CT.acc)','1')) # message perdu : l'appli l'apprend par un refus
    for i in range(2): p.wait_for_timeout(4000); p.evaluate("ordClosePos('5001',false)"); p.wait_for_timeout(2500)
    T('3b … et « Clôturer tout » marche au 2ᵉ essai au plus, même si le message s’est perdu',not p.evaluate("!!__FK.pos['5001']"),toasts(p)); p.context.close()
@cas('4')
def _(b):
    p=page(b,extra=MI); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("()=>{__FK.lose=true;ordC().then(()=>lnTick()).catch(()=>{});setTimeout(()=>__RB.start(),900)}"); p.wait_for_timeout(8000); p.evaluate("()=>{for(let i=0;i<20;i++)__RB.tick()}"); p.wait_for_timeout(800)
    o=p.evaluate(APP); T('4 réponse perdue, robot relancé avant la relecture : un seul ordre pour l’entrée',len(o)==1,o); p.context.close()
@cas('5')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(3000)
    p.evaluate("""()=>{const S=__FK,o=Object.values(S.ord).find(o=>/^TP-app/.test(o.tradeData.comment)),pid=++S.nid,q={positionId:pid,tradeData:{...o.tradeData,volume:40,openTimestamp:Date.now()},price:24300,stopLoss:24270,takeProfit:24360,positionStatus:1},d={dealId:++S.nid,orderId:o.orderId,positionId:pid,executionPrice:24300,volume:100,filledVolume:40,tradeSide:1,symbolId:101,executionTimestamp:Date.now(),dealStatus:3};S.pos[pid]=q;S.deals.push(d);S.socks.forEach(s=>s.out(2126,{executionType:11,order:{...o,executedVolume:40},position:q,deal:d}));setTimeout(()=>{delete S.ord[o.orderId];S.socks.forEach(s=>s.out(2126,{executionType:5,order:{...o,orderStatus:5,executedVolume:40}}))},300)}"""); p.wait_for_timeout(6000)
    o=p.evaluate(APP); T('5 entrée remplie à 40 %, le reste annulé par cTrader : pas de nouvel ordre entier',len(o)==0,o); T('… et elle est notée déclenchée',p.evaluate("CT.orLines.z1.state")=='filled',p.evaluate("CT.orLines.z1.state")); p.context.close()
    p=page(b); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(3000); p.evaluate("""()=>{const S=__FK,o=Object.values(S.ord).find(o=>/^TP-app/.test(o.tradeData.comment)),pid=++S.nid,q={positionId:pid,tradeData:{...o.tradeData,volume:40,openTimestamp:Date.now()},price:24300,stopLoss:24270,takeProfit:24360,positionStatus:1};S.pos[pid]=q;S.socks.forEach(s=>s.out(2126,{executionType:11,order:{...o,executedVolume:40},position:q}))}"""); p.wait_for_timeout(500); p.evaluate("lnDisarm('z1').catch(()=>{})"); p.wait_for_timeout(1500); o=p.evaluate(APP); T('… désarmée pendant ce temps : le reste est retiré, rien ne reste seul',len(o)==0,o); p.context.close()
@cas('6')
def _(b):
    p=page(b); p.evaluate(CALME+"__FK.ord['77']={orderId:77,orderType:2,orderStatus:1,limitPrice:12150,stopLoss:11900,expirationTimestamp:Date.now()+5*6e4,tradeData:{symbolId:101,volume:1,tradeSide:1,comment:'TP-robot coeur v8',label:'TP-robot'}};ordDisconnect();ordOpen({tab:'pos'})"); p.wait_for_timeout(3000)
    T('6 battement pas renouvelé depuis 25 min (prévu toutes les 10) : robot dit arrêté',not p.evaluate("ordRobotAlive()"),p.evaluate("(document.querySelector('.or-robot')||{}).innerText")); p.context.close()
@cas('7')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("ctSave({live:true,ordLive:false}).then(()=>ordC()).then(()=>lnTick())"); p.wait_for_timeout(5000); o=p.evaluate(APP); T('7 compte réel, case décochée après l’armement : rien ne part',len(o)==0,o); T('… et la carte dit pourquoi','ordres désactivés' in p.evaluate("CT.orLines.z1.msg"),p.evaluate("CT.orLines.z1.msg")); p.evaluate("ctSave({ordLive:true}).then(()=>lnTick())"); p.wait_for_timeout(1500); T('… recochée : elle reprend, un seul ordre',len(p.evaluate(APP))==1,p.evaluate(APP)); p.context.close()
@cas('8')
def _(b):
    p=page(b,extra=MI); p.evaluate("__FK.pos={}"); p.evaluate(POS.replace("24360","24335"),{'stopLoss':24300,'takeProfit':None,'tradeData':{'symbolId':101,'volume':100,'tradeSide':1,'openTimestamp':0,'comment':'TP-app zz1 x=b,1,2,1,30'}}); p.evaluate("__RB.start()"); p.wait_for_timeout(3500); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(200); p.fill('[data-or-ed=sl]','24285'); p.evaluate("ordEditCalc()"); av=p.inner_text('#orEdBtn'); p.evaluate("ordEditApply()"); p.wait_for_timeout(700); s=toasts(p); p.evaluate("()=>{for(let i=0;i<3;i++)__RB.tick()}"); p.wait_for_timeout(800)
    T('8 stop changé à la main après +1 R : l’appli dit que le robot va le remettre',stop(p)==24300 and 'va le remettre à 24' in s,(stop(p),s)); T('… et le disait avant d’appuyer','le robot remettra le stop' in av,av)
    p.evaluate("ordPosAct('unpilot','701')"); p.wait_for_timeout(900); p.evaluate("ordPosAct('edit','701')"); p.wait_for_timeout(200); p.fill('[data-or-ed=sl]','24285'); p.evaluate("ordEditCalc()"); av=p.inner_text('#orEdBtn'); p.evaluate("ordEditApply()"); p.wait_for_timeout(700); p.evaluate("()=>{for(let i=0;i<3;i++)__RB.tick()}"); p.wait_for_timeout(500); T('… après « arrêter », son stop reste',stop(p)==24285 and 'remettra' not in av,(stop(p),av)); p.context.close()
@cas('9')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(FICHE,{'tEntryPlan':'24311','tTarget':'24400','tLotPlan':'2.4'}); p.evaluate("ordOpen({inst:'DAX',side:1,sl:'24270',tp:'24400',lot:'2.4',fid:'maf'})"); p.wait_for_timeout(2300)
    p.evaluate("()=>{document.querySelector('#orSendBox [data-hold=send]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}));__FK.px=24314;__FK.socks.forEach(s=>s.out(2131,{symbolId:101,bid:2431400000,ask:2431500000}))}"); p.wait_for_timeout(2000)
    T('9 le risque passe le maximum pendant l’appui de 0,8 s : rien ne part sans les 2 s',not p.evaluate("__FK.log.some(l=>l[0]===2106&&l[1].orderType===1)"),p.evaluate("(X=>[X.risk,X.cap])(ordState(OT))")); T('… et il dit pourquoi','Rien n’est parti' in toasts(p),toasts(p)); T('… le bouton demande 2 s maintenant',p.locator('#orSendBox [data-hold=send]').get_attribute('data-ms')=='2000')
    p.evaluate("()=>document.querySelector('#orSendBox [data-hold=send]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:6}))"); p.wait_for_timeout(2900); T('… tenu 2 s : il part',p.evaluate("__FK.log.filter(l=>l[0]===2106&&l[1].orderType===1).length")==1,toasts(p)); p.context.close()
@cas('10')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(FICHE,{}); p.evaluate("ordOpen({inst:'DAX',side:1,type:'px',price:'24300',sl:'24270',tp:'24360',lot:'1',fid:'maf'})"); p.wait_for_timeout(2000); p.evaluate("__FK.lose=true;ordSend();setTimeout(%s,120)"%REMPLIT); p.wait_for_timeout(9000)
    for i in range(3): p.evaluate("ctSyncNow(false)"); p.wait_for_timeout(2500)
    T('10 ordre d’une fiche rempli pendant une réponse perdue : la fiche est reliée seule',p.evaluate("!!(trades.find(x=>x.id==='maf').ct||{}).posId"),p.evaluate("trades.find(x=>x.id==='maf').ctOrd")); p.context.close()
@cas('11')
def _(b):
    p=page(b); p.evaluate(CALME); p.evaluate(FICHE,{}); p.evaluate("ordOpen({inst:'DAX',side:1,type:'px',price:'24300',sl:'24270',tp:'24360',lot:'1',fid:'maf'})"); p.wait_for_timeout(2000); p.evaluate("ordSend()"); p.wait_for_timeout(1800); p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    p.evaluate("()=>{const S=__FK,o=Object.values(S.ord).find(o=>/^TP-app/.test(o.tradeData.comment));delete S.ord[o.orderId];S.socks.forEach(s=>s.out(2126,{executionType:7,errorCode:'NOT_ENOUGH_MONEY',order:{...o,orderStatus:3}}))}"); p.wait_for_timeout(2500); T('11 ordre refusé par cTrader au moment d’entrer (marge) : c’est dit',toasts(p)!='',p.evaluate("trades.find(t=>t.id==='maf').ctOrd.status")); T('… la fiche est libre',p.evaluate("!ordPendOf(trades.find(t=>t.id==='maf'))")); p.context.close()
    p=page(b); p.evaluate(CALME); p.evaluate(LN,{}); p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(3000); p.evaluate("()=>{const S=__FK,o=Object.values(S.ord).find(o=>/^TP-app/.test(o.tradeData.comment));delete S.ord[o.orderId];S.socks.forEach(s=>s.out(2126,{executionType:7,errorCode:'NOT_ENOUGH_MONEY',order:{...o,orderStatus:3}}))}"); p.wait_for_timeout(1500); p.evaluate("lnTick()"); p.wait_for_timeout(1200); T('… sur une ligne : dit, et pas reposé en boucle',len(p.evaluate(APP))==0 and 'marge' in p.evaluate("CT.orLines.z1.msg"),(p.evaluate(APP),p.evaluate("CT.orLines.z1.msg"))); p.context.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,f in C.items():
        if only and n not in only: continue
        try: f(b)
        except Exception as x: T(n+' essai interrompu',False,str(x)[:300])
    b.close(); print(sum(R),'/',len(R))
