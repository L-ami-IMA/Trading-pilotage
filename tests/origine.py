"""Comment une position s'est fermée : lu chez cTrader par trois chemins, jamais deviné en silence. Voir 39-origine.js."""
import re
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
nb=lambda s:s.replace('\u00a0',' ').replace('\u202f',' ')
sent=lambda p,k:p.evaluate(f"__FK.log.filter(x=>x[0]==={k}).length")
# son trade du 23/12 : vente 26 207,94, stop 26 285,94, sortie au suiveur 26 270,44. L'ordre porte le vrai niveau et « suiveur ».
SEED="""o=>{const n=Date.now(),td={symbolId:101,volume:1,tradeSide:2,openTimestamp:n-9e5,comment:'TP-app tpzz1'};__FK.deals.push({dealId:71,orderId:70,positionId:700,executionPrice:26207.94,volume:1,filledVolume:1,tradeSide:2,symbolId:101,executionTimestamp:n-9e5,dealStatus:2},{dealId:73,orderId:72,positionId:700,executionPrice:26270.44,volume:1,filledVolume:1,tradeSide:1,symbolId:101,executionTimestamp:n-3e5,dealStatus:2,closePositionDetail:{grossProfit:-63,swap:0,commission:0,moneyDigits:2}});
 __FK.orders={700:[{orderId:72,...(o.flag===false?{}:{closingOrder:true}),orderType:4,orderStatus:2,executedVolume:1,trailingStopLoss:true,tradeData:{...td,comment:''},limitPrice:26140.94,stopPrice:26270.44},{orderId:70,orderType:1,orderStatus:2,executedVolume:1,tradeData:td,relativeStopLoss:7800000,relativeTakeProfit:6700000}]};Object.assign(__FK,o.fk||{});
 return ctSave({orSent:{tpzz1:{at:new Date(n-9e5).toISOString(),fid:'',inst:'DAX',d:-1,lot:.01,sl:26285.94,tp:26140.94,exit:{m:'tp'},kind:'mkt'}},orSeen:{700:{at:n-9e5,cmt:'TP-app tpzz1',sl:26270.44,sl0:26285.94,tp:26140.94,...(o.old||{})}}})}"""
H="(t=>t&&{how:t.exitm.how,sure:!!(t.exitm.howAuto||{}).sure,why:(t.exitm.howAuto||{}).why})(trades.find(t=>t.ct&&t.ct.posId==='700'))"
def run(b,o,wait=3500):
    ctx,p,e=opened(b,'calme'); p.evaluate(SEED,o); p.evaluate("ctSync(false)"); p.wait_for_timeout(wait); return ctx,p,e
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. le chemin normal : ses ordres, sans dates
    ctx,p,e=run(b,{}); h=p.evaluate(H); T('ordres de la position : « Stop suiveur », lu chez cTrader',h['how']=='trail' and h['sure'],h); q=p.evaluate("__FK.log.find(x=>x[0]===2183)[1]"); T('demandé sans dates (plage trop longue = refus)','fromTimestamp' not in q and 'toTimestamp' not in q,q); n=sent(p,2183); p.evaluate("ctSync(false)"); p.wait_for_timeout(2500); T('demandé une seule fois',sent(p,2183)==n and sent(p,2181)==0,(n,sent(p,2183),sent(p,2181))); T('aucune erreur',not e,e); ctx.close()
    # 2. liste refusée : l'ordre de clôture par son numéro
    ctx,p,e=run(b,{'fk':{'noList':True}}); h=p.evaluate(H); T('liste refusée : lu par le numéro de l’ordre',h['how']=='trail' and h['sure'] and sent(p,2181)>=1,h); ctx.close()
    ctx,p,e=run(b,{'flag':False}); h=p.evaluate(H); T('ordre non marqué « clôture » : reconnu par la transaction',h['sure'] and h['how']=='trail',h); ctx.close()
    # 3. tout est refusé : deviné, et dit
    ctx,p,e=run(b,{'fk':{'noOrders':True}}); h=p.evaluate(H); T('tout refusé : deviné, pas présenté comme sûr',h['how']=='sl' and not h['sure'],h); p.evaluate("()=>{go('journal');showT(trades.find(t=>t.ct&&t.ct.posId==='700').id,true,'read')}"); p.wait_for_timeout(900); s=nb(p.inner_text('#tDetail')); T('la fiche dit pourquoi','Deviné d’après les prix' in s and 'ORDER_NOT_FOUND' in s,s[:500]); T('film : aucun prix coupé au bord',p.evaluate("[...document.querySelectorAll('.fm .fl text')].every(t=>{const r=t.getBoundingClientRect(),q=t.closest('svg').getBoundingClientRect();return r.right<=q.right+.5})") and p.locator('.fm .fl text').count()>=6); p.evaluate("document.querySelectorAll('.toast,#toasts>*').forEach(x=>x.remove())"); p.screenshot(path='or-devine.png')
    for _ in range(3): p.evaluate("ctSync(false)"); p.wait_for_timeout(1800)
    n=sent(p,2183); p.evaluate("ctSync(false)"); p.wait_for_timeout(1800); T('trois essais, puis une pause',n==3 and sent(p,2183)==3,(n,sent(p,2183)))
    p.evaluate("()=>{__FK.noOrders=false;CT.orSeen['700'].try-=7*36e5}"); p.evaluate("ctSync(false)"); p.wait_for_timeout(3000); h=p.evaluate(H); T('cTrader répond enfin : corrigé tout seul',h['how']=='trail' and h['sure'],h); p.evaluate("()=>showT(trades.find(t=>t.ct&&t.ct.posId==='700').id,true,'read')"); p.wait_for_timeout(500); T('et la mention part','Deviné' not in p.inner_text('#tDetail')); T('aucune erreur',not e,e); ctx.close()
    # 4. déjà abandonnée par l'ancienne version (son cas)
    ctx,p,e=run(b,{'old':{'ko':3}}); h=p.evaluate(H); T('position abandonnée avant : relue',h['how']=='trail' and h['sure'],h); ctx.close()
    # 5. ta réponse passe toujours avant ; une question sans réponse se remplit
    ctx,p,e=run(b,{'fk':{'noOrders':True}}); p.evaluate("async()=>{const t=trades.find(t=>t.ct&&t.ct.posId==='700'),u={...t,exitm:{...t.exitm,how:'manual'}};await dbPut('trades',u);upsert(trades,u);__FK.noOrders=false}"); p.evaluate("ctSync(false)"); p.wait_for_timeout(2500); T('corrigée à la main : plus jamais touchée',p.evaluate(H)['how']=='manual',p.evaluate(H))
    p.evaluate("async()=>{const t=trades.find(t=>t.ct&&t.ct.posId==='700'),u={...t,exitm:{howAsk:true}};await dbPut('trades',u);upsert(trades,u)}"); p.evaluate("ctSync(false)"); p.wait_for_timeout(2500); h=p.evaluate(H); T('restée sans réponse : remplie par cTrader',h['how']=='trail' and h['sure'],h); ctx.close()
    # 6. en direct : l'ordre de clôture arrive avec la position, même si toutes les demandes sont refusées
    ctx,p,e=opened(b,'live'); p.evaluate("__FK.still=true;__FK.noOrders=true;chartOpen()"); p.wait_for_timeout(1500); p.evaluate("ordOpen({tab:'pos'})"); p.wait_for_timeout(1200)
    p.evaluate("()=>{const q=__FK.pos['5001'];__FK.socks.forEach(s=>s.out(2126,{executionType:4,position:__FK.pos['5001']={...q,stopLoss:24290,trailingStopLoss:true}}))}"); p.wait_for_timeout(400)
    p.evaluate("""()=>{const q=__FK.pos['5001'],d={dealId:91,orderId:90,positionId:5001,executionPrice:24290,volume:q.tradeData.volume,filledVolume:q.tradeData.volume,tradeSide:2,symbolId:101,executionTimestamp:Date.now(),dealStatus:2,closePositionDetail:{grossProfit:2000,swap:0,commission:0,moneyDigits:2}};__FK.deals.push(d);delete __FK.pos['5001'];__FK.socks.forEach(s=>s.out(2126,{executionType:3,position:{...q,stopLoss:undefined,trailingStopLoss:undefined,positionStatus:2},order:{orderId:90,positionId:5001,closingOrder:true,orderType:4,orderStatus:2,executedVolume:200,stopPrice:24290,limitPrice:24360,trailingStopLoss:true,tradeData:q.tradeData},deal:d}))}"""); p.wait_for_timeout(300); m=p.evaluate("ogOf('5001')"); T('en direct : sortie connue tout de suite, suiveur compris',m['by']=='lvl' and m['tr'] and m['sl']==24290,m)
    p.wait_for_timeout(6000); h=p.evaluate("(t=>({c:isClosed(t),how:t.exitm.how,sure:!!(t.exitm.howAuto||{}).sure}))(trades.find(t=>t.id==='live1'))"); T('sans rien redemander',h['c'] and h['how']=='trail' and h['sure'] and sent(p,2183)==0,(h,sent(p,2183))); T('aucune erreur',not e,e); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
