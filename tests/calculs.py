"""Calculs refaits à part et comparés (positions, lots, R, risque, jours), nombres tapés de toutes les façons, et vitesse avec beaucoup de fiches. (24/12, environ 1 min)"""
import random
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,x if not c else ''); sys.stdout.flush()
# version lente d'avant le 24/12 : la nouvelle doit répondre exactement pareil
LENT=r"""window.sitsOld=function(at, o = {}) {
  const out = [], ex = o.excludeId;
  const closedB = trades.filter(t => t.id !== ex && isClosed(t) && closedTs(t) <= at).sort((a, b) => closedTs(b) - closedTs(a));
  if (o.pol) out.push('pol');
  if (o.now && o.risk > 0) { try { const X = expoLadder(); if (X && o.risk > X.eur * 1.05) out.push('overright'); } catch {} }
  if (closedB.some(t => at - closedTs(t) <= 60 * 6e4 && isLossT(t))) out.push('loss');
  { const G = Object.values(settings.gageLog || {}).find(g => toTs(g.at) <= at && at < toTs(g.until)); if (G) out.push('gage'); }
  { const P = dayPlan(dayOf(at)); if (P) { const ins = String(o.instr || '').trim().toUpperCase(), n = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at && dayOf(execTsOf(t)) === dayOf(at)).length;
      if ((ins && P.instr.length && !P.instr.includes(ins)) || (o.instr !== undefined && n >= P.maxPos)) out.push('offplan'); } }
  { const L = closedB.filter(t => at - closedTs(t) <= 3 * 864e5).slice(0, 2); if (L.length === 2 && L.every(isWinT)) out.push('gains'); }
  if (o.retro) out.push('noprep');
  { const prev = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at && execTsOf(t) >= at - 30 * 864e5).map(riskAtEntry).filter(v => v > 0).sort((a, b) => a - b);
    if (o.risk > 0 && prev.length >= 8) { const m = prev.length, med = m % 2 ? prev[(m - 1) / 2] : (prev[m / 2 - 1] + prev[m / 2]) / 2; if (o.risk > med * 1.3) out.push('big'); } }
  if (trades.some(t => t.id !== ex && isExec(t) && execTsOf(t) < at && dayOf(execTsOf(t)) === dayOf(at))) out.push('nth');
  if (!o.retro && o.createdTs && at - o.createdTs >= 0 && at - o.createdTs < 3 * 6e4) out.push('rush');
  { const hs = trades.filter(t => t.id !== ex && isExec(t) && execTsOf(t) < at).map(t => { const d = new Date(execTsOf(t)); return d.getHours() + d.getMinutes() / 60; }).sort((a, b) => a - b);
    if (hs.length >= 15) { const lo = hs[Math.floor(hs.length * 0.1)], hi = hs[Math.ceil(hs.length * 0.9) - 1], d = new Date(at), h = d.getHours() + d.getMinutes() / 60; if (h < lo - 0.5 || h > hi + 0.5) out.push('late'); } }
  return SIT_ORDER.filter(k => out.includes(k));
};
window.rcOld=function(atTs, excludeId) {
  const win = (Number(settings.recMin) || 120) * 60000, out = [];
  acts.forEach(a => {
    const ts = toTs(a.date), hit = (a.triggers || []).filter(x => TRIG_RISK.includes(x));
    if (hit.length && ts <= atTs && atTs - ts <= win) out.push({ k: 'act', ts, label: hit.join(' + ').toLowerCase() });
  });
  trades.forEach(t => {
    if (t.id === excludeId || !isClosed(t)) return;
    const ts = closedTs(t);
    if (ts > atTs || atTs - ts > win) return;
    const gave = ['gave', 'lost'].includes(t.tSecure);
    if (Number(t.close.pnl) < 0 || gave) out.push({ k: 'trade', ts, label: gave ? 'profit rendu au marché' : 'perte' });
  });
  /* euphorie : au moins 2 gains d’affilée clôturés dans la fenêtre (le plus récent d’abord) */
  const recent = trades.filter(t => t.id !== excludeId && isClosed(t) && closedTs(t) <= atTs && atTs - closedTs(t) <= win).sort((a, b) => closedTs(b) - closedTs(a));
  let w = 0;
  for (const t of recent) { if (Number(t.close.pnl) > 0) w++; else break; }
  if (w >= 2) out.push({ k: 'trade', ts: closedTs(recent[0]), label: `${w} gains d’affilée (euphorie)` });
  return out.sort((a, b) => b.ts - a.ts);
}"""
FILL="""async N=>{const src=trades.filter(t=>isClosed(t)&&!/^m/.test(t.id));const tx=db.transaction('trades','readwrite'),S=tx.objectStore('trades');for(let i=0;i<N;i++){const s=src[i%src.length],k=(i+1)*6*36e5,mv=d=>d?new Date(toTs(d)-k).toISOString():d;S.put({...s,id:'m'+i,tExecAt:mv(s.tExecAt),tExitAt:mv(s.tExitAt),closedAt:mv(s.closedAt),created:mv(s.created),updated:mv(s.updated),tDate:mv(s.tDate).slice(0,16)})}await new Promise(r=>tx.oncomplete=r);await refresh();const T={};const m=(k,f)=>{const a=performance.now();f();T[k]=Math.round(performance.now()-a)};m('tout',renderAll);m('accueil',renderHome);go('journal');m('journal',renderAll);go('evolution');m('evolution',renderAll);go('prepare');m('preparer',renderAll);go('home');return T}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'calme')
    q=p.evaluate("['24 310','24 310,5','24\u202f310,50','24.310,50','24,310.50','24310.5','0,25','-3','1 000 000','0,01'].map(num)"); T('un prix se lit pareil, écrit avec espace, virgule ou point',q==[24310,24310.5,24310.5,24310.5,24310.5,24310.5,.25,-3,1000000,.01],q); T('un mot ou du vide n’est pas un nombre',p.evaluate("['abc','',null,undefined].every(v=>Number.isNaN(num(v)))"))
    bad=0
    for k in range(400):
        r=random.Random(k); sd=r.choice([1,2]); ds=[]; pid=7000+k; t=1.7e12; vol=0; cash=0; opens=[]; closes=[]; comO=0; net=0
        nO=r.randint(1,4)
        for i in range(nO):
            v=r.randint(1,300); px=round(r.uniform(24000,24500),2); c=-r.randint(0,300); t+=6e4; opens.append((v,px)); ds.append(dict(dealId=len(ds)+1,orderId=1,positionId=pid,executionPrice=px,volume=v,filledVolume=v,tradeSide=sd,symbolId=101,executionTimestamp=t,dealStatus=2,commission=c,moneyDigits=2)); vol+=v; comO+=c
        left=vol; close=r.random()<.8
        while left>0 and (close or r.random()<.4):
            v=left if r.random()<.4 else r.randint(1,left); px=round(r.uniform(24000,24500),2); t+=6e4; g=r.randint(-50000,50000); c=-r.randint(0,600); s=r.randint(-50,50); closes.append((v,px)); net+=g+c+s; left-=v
            ds.append(dict(dealId=len(ds)+1,orderId=2,positionId=pid,executionPrice=px,volume=v,filledVolume=v,tradeSide=3-sd,symbolId=101,executionTimestamp=t,dealStatus=2,closePositionDetail=dict(grossProfit=g,swap=s,commission=c,moneyDigits=2)))
        q=p.evaluate("ds=>{CT.deals=Object.fromEntries(ds.map(d=>[d.dealId,d]));ctPosC=null;return ctPositions()[0]}",ds)
        eN=sum(v*x for v,x in opens)/vol; cV=sum(v for v,_ in closes); netx=(net+comO*(1-min(cV,vol)/vol))/100
        ok=abs(q['entry']-eN)<1e-6 and abs(q['lots']-vol/100)<1e-9 and q['closed']==(left==0) and abs(q['net']-netx)<1e-6 and (not closes or abs(q['exit']-sum(v*x for v,x in closes)/cV)<1e-6)
        bad+=not ok
    T('400 positions cTrader au hasard (renforts, partiels, frais) : prix, lots et résultat justes',bad==0,bad)
    q=p.evaluate("""()=>{let bad=0,n=0;for(let i=0;i<20000;i++){const cap=5+Math.random()*2000,dist=.5+Math.random()*400,pv=[1,1,5,10,.1][i%5],S={stepVol:[1,10,100][i%3],lotSize:[100,100,10000][i%3],minVol:1};const l=ordLotFor({S,dist,pv,cap},cap),st=S.stepVol/S.lotSize;n++;if(l*dist*pv>cap+1e-6||(l+st)*dist*pv<=cap-1e-6||Math.abs(ordVol(l,S)/S.lotSize-l)>1e-9)bad++}return [bad,n]}"""); T('lot du ticket : jamais au-dessus du risque, jamais un pas de trop en dessous',q[0]==0,q)
    q=p.evaluate("""()=>{let bad=0;for(let i=0;i<20000;i++){const cap=5+Math.random()*2000,e=24000+Math.random()*500,d=.5+Math.random()*400,l=lotFor(cap,e,e-d,1);if(l*d>cap+1e-6||(l+.01)*d<=cap-1e-6)bad++}return bad}"""); T('lot de la fiche : pareil',q==0,q)
    q=p.evaluate("""()=>{let bad=0;for(let i=0;i<5000;i++){const s=i%2?1:-1,e=24000+Math.random()*500,r=5+Math.random()*100,x=e+(Math.random()*6-3)*r,f=v=>String(+v.toFixed(2)),t={id:'z',tInstrument:'DAX',tDirection:s>0?'Achat':'Vente',tEntryActual:f(e),tLotActual:'0.37',tStop:f(e-s*r),stopInit:f(e-s*r),tExitActual:f(x),close:{pnl:'1'},events:[]};const R=s*(+f(x)-+f(e))/Math.abs(+f(e)-+f(e-s*r));if(Math.abs(rReal(t)-R)>1e-6||Math.abs(riskReal(t)-Math.abs(+f(e)-+f(e-s*r))*.37)>1e-6)bad++}return bad}"""); T('R et risque d’une fiche : 5 000 au hasard',q==0,q)
    q=p.evaluate("""()=>['2026-03-28T23:30:00Z','2026-03-29T01:30:00Z','2026-10-24T22:30:00Z','2026-10-25T00:30:00Z','2026-12-31T23:10:00Z'].map(x=>dayOf(Date.parse(x)))"""); T('jours : minuit, changements d’heure, nouvel an',q==['2026-03-29','2026-03-29','2026-10-25','2026-10-25','2027-01-01'] or FUSEAU!='Europe/Paris',q); T('aucune erreur (calculs)',not e,e); ctx.close()
    ctx,p,e=opened(b,'plein'); p.evaluate(LENT); q=p.evaluate("""()=>{let bad=[],n=0,rc=0;for(let s=0;s<60;s++){let z=s*7919+13;const R=()=>(z=(z*1103515245+12345)&0x7fffffff)/0x7fffffff,N=5+Math.floor(R()*60),now=Date.now(),L=[];for(let i=0;i<N;i++){const a=now-R()*40*864e5,e=24000+R()*300,q=10+R()*80,d=R()<.5?1:-1,open=R()<.15,x=e+d*q*(R()*4-1.7);L.push({id:'r'+i,source:R()<.2?'retro':'prep',tInstrument:R()<.7?'DAX':'DJ',tDirection:d>0?'Achat':'Vente',tEntryActual:String(e.toFixed(1)),tLotActual:String((R()*3+.1).toFixed(2)),tStop:String((e-d*q).toFixed(1)),stopInit:String((e-d*q).toFixed(1)),tExecAt:new Date(a).toISOString(),created:new Date(a-R()*6e5).toISOString(),events:[],images:[],tSecure:R()<.1?'gave':'',close:open?{}:{pnl:String(Math.round(R()*400-200)),plan:'yes'},...(open?{}:{tExitActual:String(x.toFixed(1)),closedAt:new Date(a+R()*5*36e5).toISOString()})})}
     trades=L;dataRev++;settings={...settings,dayPlans:Object.fromEntries(L.slice(0,6).map(t=>[dayOf(execTsOf(t)),{instr:['DAX'],maxPos:2}]))};
     for(const t of L){const o={retro:t.source==='retro',risk:riskAtEntry(t),createdTs:t.source==='retro'?0:toTs(t.created),excludeId:t.id,instr:t.tInstrument||''},A=sitsAt(execTsOf(t),o).join(),B=sitsOld(execTsOf(t),o).join();n++;if(A!==B)bad.push([s,t.id,A,B]);const at=now-R()*30*864e5,o2={...o,excludeId:L[Math.floor(R()*N)].id,now:R()<.5};if(sitsAt(at,o2).join()!==sitsOld(at,o2).join())bad.push([s,'libre',sitsAt(at,o2),sitsOld(at,o2)]);if(JSON.stringify(riskContext(at,t.id))!==JSON.stringify(rcOld(at,t.id)))rc++}}return [n,bad.length,bad.slice(0,3),'riskContext',rc]}"""); T('situations à risque : mêmes réponses que le calcul complet',q[1]==0 and q[4]==0,q); ctx.close()
    for n,lim in ((100,400),(1500,2500)):
        ctx,p,e=opened(b,'plein'); q=p.evaluate(FILL,n); print('  ',n,'fiches, en ms :',q); T(f'{n} fiches : tout se redessine en moins de {lim} ms',max(q.values())<lim,q); T(f'{n} fiches : aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
