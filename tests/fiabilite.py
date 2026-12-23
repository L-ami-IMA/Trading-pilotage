"""Pannes réelles : appli fermée pendant un remplissage, réponse perdue, clôture refusée, connexion ratée. Règle : jamais deux ordres pour une entrée, jamais « fait » sans l'être."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,x if not c else '')
new=lambda p:p.evaluate("__FK.log.filter(l=>l[0]===2106&&!/^TP-(robot|suit|stop)/.test(l[1].comment||'')).length")
toasts=lambda p:p.evaluate("[...document.querySelectorAll('.toast span')].map(x=>x.textContent).join(' | ')")
LN="""async o=>{const at=new Date(Date.now()-3*36e5).toISOString();await ctSave({orLines:{z1:{sid:'z1',inst:'DAX',side:1,lot:1,kind:'touch',ut:'H1',minN:0,state:'wait',at,armT:Date.now()-3*36e5,exp:Date.now()+72e5,symId:101,geo:{type:'h',id:'h1',ut:'H1',a:{p:24300,t:Date.now()-4*36e5},tol:5},did:'h1',slD:30,slD0:30,tpD:60,exit:{m:'tp'},orderId:'',cid:'',...o}}});}"""
POS="__FK.pos['601']={positionId:601,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:Date.now()-36e5,comment:'TP-app abc1'},price:24300,stopLoss:24270,takeProfit:24360,positionStatus:1};"
DEAL="__FK.deals.push({dealId:61,orderId:500,positionId:601,executionPrice:24300,volume:100,filledVolume:100,tradeSide:1,symbolId:101,executionTimestamp:Date.now()-36e5,dealStatus:2});"
FIN="__FK.deals.push({dealId:62,orderId:502,positionId:601,executionPrice:24270,volume:100,filledVolume:100,tradeSide:2,symbolId:101,executionTimestamp:Date.now()-18e5,dealStatus:2,closePositionDetail:{grossProfit:-3000,swap:0,commission:0,moneyDigits:2}});"
def ligne(b,avant,o,ms=5000):
    ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;"+avant); p.evaluate(LN,o); p.evaluate("(async()=>{await ordC();await ordReconcile();await lnTick();})()"); p.wait_for_timeout(600); p.evaluate("lnTick()"); p.wait_for_timeout(ms-600); return ctx,p,e
etat=lambda p:p.evaluate("CT.orLines.z1.state")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=ligne(b,POS+DEAL,{'state':'placed','orderId':'500','cid':'abc1','ordPx':24300}); T('ligne remplie appli fermée : pas de 2e ordre',new(p)==0,new(p)); T('… et l’entrée est notée déclenchée',etat(p)=='filled',etat(p)); T('… sans erreur',not e,e); ctx.close()
    ctx,p,e=ligne(b,DEAL+FIN,{'state':'placed','orderId':'500','cid':'abc1','ordPx':24300}); T('remplie PUIS fermée pendant l’absence : pas de 2e ordre',new(p)==0,new(p)); T('… notée déclenchée',etat(p)=='filled',etat(p)); ctx.close()
    ctx,p,e=ligne(b,'',{'state':'placed','orderId':'500','cid':'abc1','ordPx':24300}); T('ordre expiré sans remplissage : reposé une fois',new(p)==1,new(p)); ctx.close()
    ctx,p,e=ligne(b,'__FK.lose=true;',{},9000); T('limite posée, réponse perdue : un seul ordre',new(p)==1 and p.evaluate("Object.keys(__FK.ord).length")==1,new(p)); T('… retrouvé par l’appli',p.evaluate("!!CT.orLines.z1.orderId")); ctx.close()
    ctx,p,e=ligne(b,'__FK.path=()=>24303;__FK.px=24299;__FK.lose=true;',{},9000); T('contact immédiat, réponse perdue : une seule position',p.evaluate("Object.keys(__FK.pos).length")==1 and new(p)==1,new(p)); T('… notée déclenchée',etat(p)=='filled',etat(p)); ctx.close()
    # robot arrêté pendant l'absence : l'appli reprend, sauf si le robot est déjà entré
    ctx,p,e=ligne(b,DEAL+FIN,{'state':'wait','robot':True,'orderId':'499','cid':'rab12','rcid':'rab12'}); T('robot entré puis arrêté, position déjà fermée : pas de 2e entrée',new(p)==0 and etat(p)=='filled',(new(p),etat(p))); ctx.close()
    ctx,p,e=ligne(b,'',{'state':'wait','robot':True,'orderId':'499','cid':'rab12','rcid':'rab12'}); T('robot arrêté sans être entré : l’appli reprend, un seul ordre',new(p)==1 and etat(p)=='placed',(new(p),etat(p))); ctx.close()
    # désarmer alors que cTrader refuse l'annulation
    ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;__FK.ord['500']={orderId:500,orderType:2,orderStatus:1,limitPrice:24300,stopLoss:24270,takeProfit:24360,tradeData:{symbolId:101,volume:100,tradeSide:1,comment:'TP-app abc1'}};__FK.noCancel=true"); p.evaluate(LN,{'state':'placed','orderId':'500','cid':'abc1','ordPx':24300}); p.evaluate("ordC().then(()=>lnDisarm('z1')).catch(()=>{})"); p.wait_for_timeout(1500); T('désarmer refusé : reste affichée armée',etat(p)=='placed',etat(p)); ctx.close()
    # ticket : réponse perdue
    ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;ordOpen({inst:'DAX',side:1,sl:'24270',tp:'24370',lot:'1'})"); p.wait_for_timeout(1500); trois(p); p.evaluate("__FK.lose=true;ordSend()"); p.wait_for_timeout(9000); T('ticket, réponse perdue : position retrouvée',p.evaluate("OT&&OT.state")=='done' and new(p)==1,p.evaluate("OT&&[OT.state,OT.errMsg]")); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate("__FK.still=true;ordOpen({inst:'DAX',side:1,type:'px',price:'24200',sl:'24170',tp:'24270',lot:'1'})"); p.wait_for_timeout(1500); trois(p); p.evaluate("__FK.lose=true;ordSend()"); p.wait_for_timeout(9000); T('ordre à un prix, réponse perdue : retrouvé',p.evaluate("OT&&OT.state")=='done' and new(p)==1,p.evaluate("OT&&[OT.state,OT.errMsg]")); ctx.close()
    # clôture refusée après coup
    ctx,p,e=opened(b,'live'); p.wait_for_timeout(1200); p.evaluate("__FK.noClose=true;ordClosePos('5001',false)"); p.wait_for_timeout(1500); x=toasts(p); T('clôture refusée : jamais annoncée faite','Position clôturée' not in x and p.evaluate("!!OR.pos['5001']"),x); T('… et le refus est dit','fermé' in x,x); T('… rien ne reste bloqué',p.evaluate("!OR.busy['5001']")); ctx.close()
    # connexion : relecture ratée une fois, puis serveur en maintenance
    ctx,p,e=opened(b,'live'); p.evaluate("ordDisconnect();__FK.badRec=1;setTimeout(()=>ordConnect(),400)"); p.wait_for_timeout(8000); T('relecture ratée : l’appli réessaie seule',p.evaluate("!!OR.c&&OR.rec===OR.gen")); ctx.close()
    ctx,p,e=opened(b,'live'); p.evaluate("ordDisconnect();"); p.wait_for_timeout(600); n0=p.evaluate("__FK.socks.length"); p.evaluate("__FK.badAuth=3;ordConnect()"); p.wait_for_timeout(1200); T('connexion refusée : aucune prise laissée ouverte',p.evaluate("__FK.socks.length")<=n0,(n0,p.evaluate("__FK.socks.length"))); ctx.close()
    # position fermée ailleurs pendant qu'on touche ses boutons
    ctx,p,e=opened(b,'live'); p.wait_for_timeout(900); p.evaluate("delete OR.pos['5001'];['edit','chart','pilot','be'].forEach(a=>ordPosAct(a,'5001').catch(x=>window.__bad=String(x)))"); p.wait_for_timeout(500); T('bouton d’une position déjà fermée : pas de plantage',not p.evaluate("window.__bad||''"),p.evaluate("window.__bad||''")); ctx.close()
    b.close(); print(sum(R),'/',len(R))
