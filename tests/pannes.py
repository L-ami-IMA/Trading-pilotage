"""Pannes provoquées (24/12, « tests complets de bug ») : tunnel, réseau coupé au mauvais moment, deux fenêtres, base fermée, mémoire pleine, autre compte, fiche ouverte pendant que cTrader la change, fiche abîmée, minuit.
Usage : python3 tests/pannes.py [numéros]   (environ 5 min en entier)"""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,x if not c else ''); sys.stdout.flush()
want=lambda k:not sys.argv[1:] or k in sys.argv[1:]
MI='\n'+open(DEPOT+'/robot/miroir-test.js',encoding='utf-8').read()
new=lambda p:p.evaluate("__FK.log.filter(l=>l[0]===2106&&!/^TP-(robot|suit|stop|ligne|coupe)/.test(l[1].comment||'')).length")
toasts=lambda p:p.evaluate("[...document.querySelectorAll('.toast span')].map(x=>x.textContent).join(' | ')")
LN="""async o=>{const at=new Date(Date.now()-3*36e5).toISOString();await ctSave({orLines:{z1:{sid:'z1',inst:'DAX',side:1,lot:1,kind:'touch',ut:'H1',minN:0,state:'wait',at,armT:Date.now()-3*36e5,exp:Date.now()+72e5,symId:101,geo:{type:'h',id:'h1',ut:'H1',a:{p:24300,t:Date.now()-4*36e5},tol:5},did:'h1',slD:30,slD0:30,tpD:60,exit:{m:'tp'},orderId:'',cid:'',...o}}});}"""
def ligne(b,avant,o,ms=5000):
    ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;"+avant); p.evaluate(LN,o); p.evaluate("(async()=>{await ordC();await ordReconcile();await lnTick();})()"); p.wait_for_timeout(600); p.evaluate("lnTick()"); p.wait_for_timeout(ms-600); return ctx,p,e
HB="Object.assign(__FK.ord,{900:{orderId:900,orderType:2,orderStatus:1,limitPrice:12000,expirationTimestamp:Date.now()+15e5,tradeData:{symbolId:101,volume:1,tradeSide:1,comment:'TP-robot coeur v5'}}});"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    if want('1'):
        ctx,p,e=opened(b,'live'); p.evaluate("ordDisconnect();"); p.wait_for_timeout(500); p.evaluate("__FK.cutAcc=1;ordConnect()"); p.wait_for_timeout(9000); T('réseau coupé pendant l’ouverture du compte : l’appli réessaie seule',p.evaluate("!!OR.c&&OR.rec===OR.gen"),p.evaluate("[OR.err,OR.retry]")); ctx.close()
    if want('2'):
        ctx,p,e=opened(b,'calme'); p.evaluate(HB+"__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;"); p.evaluate(LN,{}); p.evaluate("(async()=>{await ordC();await ordReconcile();await lnTick();await lnTick()})()"); p.wait_for_timeout(1500)
        a=p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.orderId,Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment)).length]")
        p.evaluate("(async()=>{__FK.cancelRej=true;await lnReplan(CT.orLines.z1,{lkAt:Date.now()}).catch(e=>window.__x=e.message)})()"); p.wait_for_timeout(1200)
        q=p.evaluate("Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment)).length"); T('nouveau plan alors que cTrader refuse de retirer l’ancien : jamais deux',a[0] and q==1,(a,q)); ctx.close()
    if want('3'):
        ctx,p,e=opened(b,'calme'); p.evaluate(HB+"__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;"); p.evaluate(LN,{}); p.evaluate("(async()=>{await ordC();await ordReconcile();await lnTick();await lnTick()})()"); p.wait_for_timeout(1500)
        p.evaluate("(async()=>{__FK.reject=true;await lnReplan(CT.orLines.z1,{lkAt:Date.now()}).catch(e=>window.__x=e.message);__FK.reject=false;await lnTick();await lnTick()})()"); p.wait_for_timeout(2500)
        T('nouveau plan refusé une fois : l’entrée reste armée',p.evaluate("CT.orLines.z1.state") in('wait','placed'),p.evaluate("[CT.orLines.z1.state,CT.orLines.z1.msg,CT.orLines.z1.robot]")); ctx.close()
    if want('4'):
        ctx,p,e=ligne(b,'',{'exit':{'m':'trail','d':1,'be':1,'at':2},'tpD':0},1500); a=p.evaluate("Object.values(__FK.ord)[0].trailingStopLoss"); p.evaluate("CT.orLines.z1.geo.a.p=24302;lnTick()"); p.wait_for_timeout(1000)
        q=p.evaluate("[Object.values(__FK.ord)[0].trailingStopLoss,Object.values(__FK.ord)[0].limitPrice]"); T('ordre recalé avec un suiveur dès l’entrée : le suiveur reste',a and q==[True,24302],(a,q)); ctx.close()
    if want('5'):
        CACHE="v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
        ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;__FK.path=()=>24310"); p.evaluate(LN,{}); p.evaluate(CACHE,True); p2=ctx.new_page(); p2.goto(p.url); p2.wait_for_timeout(1500)
        a=p2.evaluate("CT.orLines.z1.state"); p2.evaluate("lnSave(CT.orLines.z1,{state:'filled',end:new Date().toISOString()})"); p2.wait_for_timeout(400); p2.evaluate(CACHE,True)
        p.evaluate("v=>{setTimeout(()=>{"+CACHE.split('=>',1)[1][1:-1]+"},50)}",False); p.wait_for_timeout(5000) # décalé : la page se recharge
        T('deux fenêtres : celle qui revient relit ce que l’autre a fait',a=='wait' and p.evaluate("CT.orLines.z1.state")=='filled' and new(p)==0,(a,p.evaluate("[CT.orLines.z1.state,WIN.off]"),new(p))); ctx.close()
    if want('6'):
        ctx,p,e=opened(b,'plein'); p.evaluate("""async()=>{const t=trades.find(x=>isClosed(x)&&x.close.plan==='');window.__t=t.id;await dbPut('trades',{...t,ct:{posId:'777',symId:101,sym:'GER40.cash',nDeals:2,lots:2,openTs:toTs(t.tExecAt),closeTs:toTs(t.tExitAt)}});await refresh();__FK.barMs=1500;ctSync(false)}"""); p.wait_for_timeout(1200)
        p.evaluate("jPlanSave(__t,'yes')"); p.wait_for_timeout(12000); p.wait_for_function("!ctBusy",timeout=60000); T('réponse au bilan pendant une synchro : gardée',p.evaluate("trades.find(x=>x.id===__t).close.plan")=='yes',p.evaluate("trades.find(x=>x.id===__t).close")); ctx.close()
    if want('7'):
        ctx,p,e=opened(b,'calme'); q=p.evaluate("""async()=>{db.close();try{await dbPut('meta',{id:'essai',v:1});return (await dbGet('meta','essai')).v}catch(e){return e.name+' '+e.message}}"""); T('base fermée par le téléphone : l’écriture passe quand même',q==1,q); ctx.close()
    if want('8'):
        ctx,p,e=opened(b,'live'); p.wait_for_timeout(1000); p.evaluate("go('journal');showT('live1',false,'edit')"); p.wait_for_timeout(700)
        p.evaluate("""async()=>{const q=__FK.pos['5001'];delete __FK.pos['5001'];__FK.deals.push({dealId:62,orderId:502,positionId:5001,executionPrice:24360,volume:200,filledVolume:200,tradeSide:2,symbolId:101,executionTimestamp:Date.now()-5e3,dealStatus:2,closePositionDetail:{grossProfit:16000,swap:0,commission:0,moneyDigits:2}});delete OR.pos['5001'];await ctSync(false)}"""); p.wait_for_timeout(1500)
        a=p.evaluate("[isClosed(trades.find(x=>x.id==='live1')),trades.find(x=>x.id==='live1').close.pnl,$('cPnl')&&$('cPnl').value]"); p.evaluate("$('cLesson').value='x';$('bilanStickySave').click()"); p.wait_for_timeout(900)
        q=p.evaluate("[isClosed(trades.find(x=>x.id==='live1')),trades.find(x=>x.id==='live1').close.pnl,trades.find(x=>x.id==='live1').tExitActual]"); T('fiche ouverte pendant la clôture : enregistrer ne la rouvre pas',a[0] and q[0],(a,q)); ctx.close()
    if want('9'):
        ctx,p,e=opened(b,'live'); p.evaluate("__FK.still=true;ordOpen({inst:'DAX',side:1,sl:'24270',tp:'24370',lot:'1'})"); p.wait_for_timeout(1500); trois(p); p.evaluate("__FK.tunnel()"); p.wait_for_timeout(9000); n0=len(p.evaluate("Object.keys(__FK.pos)")); p.evaluate("ordSend()"); p.wait_for_timeout(26000); a=p.evaluate("[OT.state,OT.errMsg]"); p.evaluate("__FK.px=24500;__FK.retour()"); p.wait_for_timeout(8000)
        T('réseau mort sans prévenir : aucun ordre ne part en retard',len(p.evaluate("Object.keys(__FK.pos)"))==n0,(a,p.evaluate("Object.values(__FK.pos).map(x=>x.price)"))); ctx.close()
    if want('10'):
        ctx,p,e=opened(b,'live'); p.wait_for_timeout(1500); p.evaluate("__FK.tunnel()"); p.wait_for_timeout(1000); p.evaluate("__FK.fail=false"); p.wait_for_timeout(50000); a=p.evaluate("OR.px[101]&&Date.now()-OR.px[101].ts"); T('réseau mort puis revenu : le prix repart tout seul',a is not None and a<3000,(a,p.evaluate("[!!OR.c,OR.err]"))); ctx.close()
    if want('11'): # fiche préparée ouverte en modification pendant que son ordre se remplit
        ctx,p,e=opened(b,'plein'); p.evaluate("editT(trades.find(x=>x.id==='prep1'))"); p.wait_for_timeout(900)
        p.evaluate("""async()=>{const t=trades.find(x=>x.id==='prep1'),u=ctApplyPatch(t,{id:'888',symId:102,symName:'US30.cash',instr:'DJ',digits:2,dir:'Vente',openTs:Date.now()-6e4,entry:47300,lots:2,adds:0,closed:false,nDeals:1,closedLots:0,net:0,gross:0,comm:0,swap:0},[],true);await dbPut('trades',u);upsert(trades,u)}"""); a=p.evaluate("isExec(trades.find(x=>x.id==='prep1'))")
        p.evaluate("$('tNotes').value='note ajoutée';saveTrade()"); p.wait_for_timeout(1200); q=p.evaluate("[isExec(trades.find(x=>x.id==='prep1')),trades.find(x=>x.id==='prep1').tNotes,trades.find(x=>x.id==='prep1').tEntryActual]"); T('fiche en modification pendant que son ordre se remplit : l’exécution reste',a and q[0] and q[1]=='note ajoutée',(a,q,p.evaluate("[...document.querySelectorAll('.toast span')].map(x=>x.textContent)"))); ctx.close()
    if want('12'): # changement de compte
        ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;__FK.path=()=>24310"); p.evaluate(LN,{}); p.evaluate("(async()=>{await ordC();await lnTick();go('backup');setGo('ct')})()"); p.wait_for_timeout(2500); a=p.evaluate("Object.keys(__FK.ord).length")
        p.evaluate("__FK.ord={};$('ctBox').dataset.edit='1';ctRender()"); p.wait_for_timeout(300); p.evaluate("$('ctAcc').value='9999';document.querySelector('[data-ct-save]').click()"); p.wait_for_timeout(6000); p.evaluate("(async()=>{await ordC().catch(()=>{});await lnTick()})()"); p.wait_for_timeout(3000)
        T('changer de compte : les entrées armées ne passent pas sur le nouveau',p.evaluate("__FK.log.filter(l=>l[0]===2106&&l[1].ctidTraderAccountId===9999).length")==0 and p.evaluate("lnList().length")==0,(a,p.evaluate("[__FK.log.filter(l=>l[0]===2106).map(l=>[l[1].ctidTraderAccountId,l[1].comment]),lnList().length]")))
        T('… et les numéros d’instruments de l’ancien compte sont oubliés',p.evaluate("!Object.keys(CT.orSpec||{}).length||OR.gen>0&&__FK.log.filter(l=>l[0]===2114&&l[1].ctidTraderAccountId===9999).length>0"),p.evaluate("[CT.orSpec,CT.cvSyms]")); ctx.close()
    if want('13'): # taper puis fermer l'appli dans la foulée
        ctx,p,e=opened(b,'calme'); p.evaluate("newTrade()"); p.wait_for_timeout(500); p.evaluate("$('tInstrument').value='DAX';$('tReason').value='raison tapée au dernier moment';$('tReason').dispatchEvent(new Event('input',{bubbles:true}));Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('pagehide'))"); p.wait_for_timeout(120); p.reload(); p.wait_for_timeout(1500)
        T('dernière phrase tapée avant de quitter : gardée',p.evaluate("$('tReason').value")=='raison tapée au dernier moment',p.evaluate("$('tReason').value")); ctx.close()
    if want('14'): # confier au robot dès l'ouverture, prix pas encore là
        ctx,p,e=opened(b,'calme'); p.evaluate(HB+"__FK.still=true;__FK.spotMs=1500;__FK.path=()=>24310;__FK.wig=.5;ordDisconnect()"); p.evaluate(LN,{}); p.evaluate("(async()=>{await ordC();await lnTick();})()"); p.wait_for_timeout(6000)
        T('robot en marche, prix qui tarde : l’entrée lui est quand même confiée',p.evaluate("!!CT.orLines.z1.robot"),p.evaluate("[CT.orLines.z1.robot,CT.orLines.z1.robotErr,CT.orLines.z1.msg,ordRobotAlive()]")); ctx.close()
    if want('15'): # position sans stop dans cTrader, pilote BE
        ctx,p,e=opened(b,'calme'); p.evaluate("""async()=>{const n=Date.now();__FK.still=true;__FK.path=()=>24325;__FK.px=24325;__FK.pos['701']={positionId:701,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-6e5,comment:'TP-app zz'},price:24280,positionStatus:1};await ctSave({orPil:{701:{m:'betrail',d:1,be:1,at:2,dir:1,e:24280,sl0:24240,fid:'',sym:101,step:0,alert:'',tries:0}}});ordDisconnect();ordConnect()}"""); p.wait_for_timeout(5000)
        T('stop retiré dans cTrader : le break even prévu est posé quand même',p.evaluate("__FK.pos['701'].stopLoss")==24280,p.evaluate("[__FK.pos['701'].stopLoss,CT.orPil]")); ctx.close()
    if want('12b'):
        ctx,p,e=opened(b,'calme'); p.evaluate(LN,{}); p.evaluate("(async()=>{await ctSave({filet:900});const s=ctSwitch('9999');await ctSave({...s,acc:'9999'})})()"); p.wait_for_timeout(300); a=p.evaluate("[lnList().length,flAmt(),Object.keys(CT.deals||{}).length]"); p.evaluate("(async()=>{const s=ctSwitch('7634451');await ctSave({...s,acc:'7634451'})})()"); p.wait_for_timeout(300)
        T('revenir au premier compte : tout est retrouvé',a==[0,0,0] and p.evaluate("[lnList().length,flAmt()]")==[1,900],(a,p.evaluate("[lnList().length,flAmt()]"))); ctx.close()
    if want('16'): # réponse donnée pendant que la synchro cherche l'après-coup
        ctx,p,e=opened(b,'plein'); q=p.evaluate("""async()=>{const t=trades.find(x=>isClosed(x)&&x.exitm.how==='tp');const u={...t,ct:{posId:'777',symId:101,sym:'GER40.cash',nDeals:2,lots:2,openTs:Date.now()-3*36e5,closeTs:Date.now()-2*36e5},tExitAt:new Date(Date.now()-2*36e5).toISOString(),exitm:{how:'tp'}};await dbPut('trades',u);upsert(trades,u);const o=ctAfterOne;let hit=0;ctAfterOne=async(c,x)=>{const r=await o(c,x);if(x.id===t.id&&!hit){hit=1;const n=trades.find(y=>y.id===t.id),v={...n,close:{...n.close,lesson:'écrite pendant la synchro'}};await dbPut('trades',v);upsert(trades,v)}return r};await ctSync(false);const z=trades.find(y=>y.id===t.id);return [hit,z.close.lesson,z.exitm.watch&&1]}"""); T('leçon écrite pendant la synchro : gardée',q[0]==1 and q[1]=='écrite pendant la synchro',q); ctx.close()
    if want('17'): # mémoire pleine
        ctx,p,e=opened(b,'calme'); q=p.evaluate("""async()=>{const o=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('x','QuotaExceededError')};let m='';try{await dbPut('meta',{id:'a'})}catch(e){m=e.message}IDBObjectStore.prototype.put=o;return [m,[...document.querySelectorAll('.toast span')].map(x=>x.textContent).join()]}"""); T('mémoire du téléphone pleine : dit en français',q[0]=='mémoire du téléphone pleine' and 'Mémoire du téléphone pleine' in q[1],q); ctx.close()
    if want('18'): # deux fenêtres côte à côte
        ctx,p,e=opened(b,'calme'); p2=ctx.new_page(); p2.goto(p.url); p2.wait_for_timeout(1200); p.wait_for_timeout(500); p.screenshot(path='pa-fenetre.png'); q=p.evaluate("[WIN.off,!!document.getElementById('winOff'),ordOn()]"); r=p.evaluate("dbPut('meta',{id:'zz'}).then(()=>'ok',e=>e.message)"); T('deux fenêtres côte à côte : la première s’arrête et le dit',q==[True,True,False] and r!='ok',(q,r)); T('… la dernière ouverte travaille',p2.evaluate("!WIN.off&&ordOn()")); p.click('#winOff button'); p.wait_for_timeout(1500); T('… « Continuer ici » reprend la main',p.evaluate("!WIN.off&&ordOn()") and p2.evaluate("WIN.off")); ctx.close()
    if want('19'): # suiveur arrêté à la main alors que le robot a un plan écrit
        ctx,p,e=opened(b,'calme',extra=MI); p.evaluate("()=>{const n=Date.now();__FK.still=true;__FK.path=()=>24380;__FK.wig=.5;__FK.px=24380;__FK.pos['801']={positionId:801,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-6e5,comment:'TP-app abc x=b,1,2,1,40'},price:24280,stopLoss:24240,positionStatus:1};__RB.start()}"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(900)
        p.evaluate("()=>{for(let i=0;i<3;i++)__RB.tick()}"); p.wait_for_timeout(300); p.evaluate("ordReconcile()"); p.wait_for_timeout(400); a=p.evaluate("__FK.pos['801'].trailingStopLoss"); p.evaluate("ordOpen({tab:'pos'})"); p.wait_for_timeout(400); p.evaluate("trOff('801')"); p.wait_for_timeout(900); b1=p.evaluate("__FK.pos['801'].trailingStopLoss")
        p.evaluate("()=>{__FK.px=24400;for(let i=0;i<5;i++)__RB.tick()}"); p.wait_for_timeout(500); T('suiveur arrêté à la main : le robot ne le relance pas',a is True and b1 is False and not p.evaluate("__FK.pos['801'].trailingStopLoss"),(a,b1,p.evaluate("[__FK.pos['801'].trailingStopLoss,__FK.pos['801'].stopLoss]"))); ctx.close()
    if want('20'): # fiches abîmées : l'appli s'ouvre quand même, le reste est là
        L=["{id:'x1'}","{id:'x2',close:null,images:null,events:null}","{id:'x3',tInstrument:null,tDirection:3,tDate:'n/a',tEntryActual:24300,tStop:24200,close:{pnl:'12'},exitm:null,snapshot:null}","{id:'x4',tEntryActual:'24300',tLotActual:'1',tExecAt:'pas une date',images:[null],events:[null],links:null,uts:null}","{id:'x5',tInstrument:'DAX',tDirection:'Achat',tEntryActual:'24300',tLotActual:'1',tExecAt:new Date().toISOString(),stopLog:null,addsLog:null,ct:null,close:{pnl:'-5'},closedAt:'',snapshot:{}}","{id:'x6',skip:{}}"]
        for i,x in enumerate(L):
            ctx,p,e=opened(b,'calme'); n=p.evaluate("trades.length"); p.evaluate("async()=>{await dbPut('trades',%s)}"%x); e.clear(); p.reload(); p.wait_for_timeout(1500)
            for g in ['home','prepare','journal','evolution','home']: p.evaluate("g=>go(g)",g); p.wait_for_timeout(150)
            p.evaluate("id=>{go('journal');if(trades.find(t=>t.id===id))showT(id)}",f'x{i+1}'); p.wait_for_timeout(300)
            T(f'fiche abîmée {i+1} : l’appli s’ouvre et tout s’affiche',p.evaluate("dataLoaded&&trades.length")>=n and not e and 'indisponible' not in toasts(p),(e[:2],toasts(p)[:200])); ctx.close()
    if want('22'): # l'appli reste ouverte à minuit
        ctx=b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True,service_workers='block',locale='fr-FR',timezone_id='Europe/Paris'); p=ctx.new_page(); e=[]; p.on('pageerror',lambda x:e.append(str(x))); p.clock.install(time='2026-12-22T22:57:00Z')
        p.add_init_script("try{window.__SC=JSON.parse(sessionStorage.__sc||'{}')}catch(e){}\n"+FK); p.goto(f'http://127.0.0.1:{PORT}/beta/'); p.clock.run_for(1500); p.wait_for_timeout(500); p.evaluate(SEED); p.evaluate("async sc=>{const s=mkSeed(sc);sessionStorage.__sc=JSON.stringify({fk:s.fk});for(const t of s.T)await dbPut('trades',t);await dbPut('meta',s.set);if(s.ct)await dbPut('meta',s.ct)}",'stop'); p.reload(); p.wait_for_timeout(500); p.clock.run_for(3000); p.wait_for_timeout(600)
        g="[todayKey(),document.querySelector('#home').innerText.replace(/\\s+/g,' ').slice(0,260)]"; a=p.evaluate(g); p.clock.run_for(6*60000); p.wait_for_timeout(800); q=p.evaluate(g); print('  avant',a,'\n  après',q); T('minuit appli ouverte : l’Accueil passe au jour suivant',a[0]!=q[0] and a[1]!=q[1] and '23' in q[1],q); ctx.close()
    b.close(); print(sum(R),'/',len(R))
