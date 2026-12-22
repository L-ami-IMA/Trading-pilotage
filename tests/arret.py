from base import *
R=[]
def T(n,c): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n)
def snap(p,n): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(350); p.screenshot(path=f'st-{n}.png')
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
log=lambda p:p.evaluate("(settings.dayLog||{})[todayKey()]||null")
ORD="""()=>{__FK.ord['77']={orderId:77,orderType:2,orderStatus:1,limitPrice:24000,stopLoss:23960,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:Date.now(),comment:'TP-app zz'}};__FK.ord['78']={orderId:78,orderType:2,orderStatus:1,limitPrice:12000,expirationTimestamp:Date.now()+18e5,tradeData:{symbolId:101,volume:1,tradeSide:1,comment:'TP-robot coeur v3'}};}"""
LINE="""async()=>{await ctSave({orLines:{z1:{sid:'z1',inst:'DAX',side:1,lot:1,kind:'break',ut:'H1',state:'wait',at:Date.now(),exp:Date.now()+72e5,symId:101,geo:{type:'h',p:24400,t:Date.now()-36e5},slD:30,tpD:60,tol:5,minN:1,exit:{m:'tp'}}}});renderHome();}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. sans rien en attente
    ctx,p,e=opened(b,'calme'); T('bouton présent',vis(p,'[data-hm-stop=ask]')); snap(p,'0')
    p.locator('[data-hm-stop=ask]').tap(); p.wait_for_timeout(150); p.locator('[data-hm-stop=yes]').dispatch_event('click'); p.wait_for_timeout(100); T('double toucher ignoré',log(p) is None)
    p.wait_for_timeout(1200); snap(p,'1'); p.tap('[data-hm-stop=no]'); p.wait_for_timeout(200); T('pas encore : rien changé',log(p) is None and vis(p,'[data-hm-stop=ask]'))
    p.tap('[data-hm-stop=ask]'); p.wait_for_timeout(1300); p.tap('[data-hm-stop=yes]'); p.wait_for_timeout(1500)
    L=log(p); print(L); T('journée arrêtée',L and L['vol'] and not L.get('ordKo')); T('anneau Stop par choix',p.locator('.hd.vol .hd-c b').inner_text()=='Stop'); T('plus de Préparer ni de Graphique',not vis(p,'[data-hm-act=prep]') and not vis(p,'[data-hm-act=chart]') and not vis(p,'[data-hm-stop=ask]')); T('pas de questionnaire',not vis(p,'#hProto .proto')); snap(p,'2')
    p.reload(); p.wait_for_timeout(1800); T('tient après rechargement',vis(p,'.hd.vol'))
    T('ticket : alerte lourde',p.evaluate("opWarn({fid:''},10).some(w=>w.heavy&&/arrêté/.test(w.t))")); T('entrée ensuite = hors limites',p.evaluate("execBreaches({id:'q',tDirection:'Achat',tEntryActual:'24000',tStop:'23990',tLotActual:'1',tInstrument:'DAX'},Date.now(),true).join('|')").find('arrêtée par toi')>=0)
    # entrée malgré l'arrêt
    p.evaluate("async()=>{const at=new Date(Date.now()+1000).toISOString(),t={...trades.find(isClosed),id:'mal',tExecAt:at,tDate:at,tExitActual:'',close:{},closedAt:'',execBreach:['journée arrêtée par toi'],created:at};await dbPut('trades',t);upsert(trades,t);renderAll();}"); p.wait_for_timeout(500)
    T('entrée ensuite : écart signalé',vis(p,'#hProto .proto') and 'undefined' not in p.locator('#hProto').inner_text()); snap(p,'3')
    p.locator('#hProto [data-pr=closed]').check(); p.locator('#hProto [data-pr=what]').fill('Rouvert le DAX'); p.locator('#hProto [data-pr=trig]').fill('Juste pour voir'); p.tap('[data-pr-go=more]'); p.wait_for_timeout(600); T('reclose sans « undefined »',vis(p,'.proto.done') and 'undefined' not in p.locator('#hProto').inner_text())
    # lendemain
    p.evaluate("async()=>{const k=todayKey(),y=dayOf(Date.now()-864e5),L=settings.dayLog[k];await patchSettings({dayLog:{[y]:L}});await dbDel('trades','mal');trades=trades.filter(t=>t.id!=='mal');renderHome();}"); p.wait_for_timeout(300); x=p.locator('#hProto').inner_text(); T('reprise le lendemain si écart','Juste pour voir' in x and 'undefined' not in x)
    p.evaluate("async()=>{const y=dayOf(Date.now()-864e5);await patchSettings({dayLog:{[y]:{at:new Date(Date.now()-864e5).toISOString(),vol:true,why:[]}}});renderHome();}"); p.wait_for_timeout(300); T('arrêt tenu : aucune reprise le lendemain',not p.locator('#hProto').inner_text().strip() and vis(p,'[data-hm-act=prep]'))
    print(' erreurs',e); T('aucune erreur',not e); ctx.close()
    # 2. ordre en attente + entrée armée
    ctx,p,e=opened(b,'live'); p.evaluate(LINE); p.evaluate(ORD); p.tap('[data-hm-stop=ask]'); p.wait_for_timeout(1500); t=p.locator('.ha-q').inner_text(); print(t); T('2 entrées annoncées','2 entrées attendent' in t and 'garde son stop' in t); snap(p,'4')
    p.evaluate("__FK.ord['79']={...__FK.ord['77'],orderId:79}"); p.tap('[data-hm-stop=yes]'); p.wait_for_timeout(1200); T('nouvel ordre : redemande',log(p) is None and '3 entrées' in p.locator('.ha-q').inner_text() and p.evaluate("Object.keys(__FK.ord).length")==3)
    p.wait_for_timeout(600); p.tap('[data-hm-stop=yes]'); p.wait_for_timeout(2500); T('ordres annulés, robot intact',p.evaluate("Object.keys(__FK.ord).join()")=='78'); T('désarmée',p.evaluate('lnList().length')==0); L=log(p); T('arrêtée',L and L['vol'] and not L.get('ordKo')); T('position ouverte intacte',p.evaluate("__FK.pos['5001'].stopLoss")==24240); snap(p,'5'); print(' erreurs',e); T('aucune erreur 2',not e); ctx.close()
    # 3. cTrader refuse, puis accepte
    ctx,p,e=opened(b,'live'); p.evaluate(ORD); p.evaluate('__FK.noCancel=true'); p.tap('[data-hm-stop=ask]'); p.wait_for_timeout(1500); p.tap('[data-hm-stop=yes]'); p.wait_for_timeout(2500); L=log(p); T('refus : arrêtée mais signalée',L and L.get('ordKo') and vis(p,'[data-hm-stop=clean]')); snap(p,'6'); p.evaluate('__FK.noCancel=false'); p.tap('[data-hm-stop=clean]'); p.wait_for_timeout(2000); T('nettoyé',not log(p).get('ordKo') and not vis(p,'[data-hm-stop=clean]')); ctx.close()
    # 4. sans cTrader
    ctx,p,e=opened(b,'sansct'); p.tap('[data-hm-stop=ask]'); p.wait_for_timeout(900); p.tap('[data-hm-stop=yes]'); p.wait_for_timeout(600); T('sans cTrader',log(p) and log(p)['vol'] and not e); ctx.close()
    ctx,p,e=opened(b,'stop'); T('déjà en Stop : pas de bouton',not vis(p,'[data-hm-stop=ask]')); ctx.close()
    b.close(); print(sum(R),'/',len(R))
