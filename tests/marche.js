// Marché rejoué minute par minute (horloge virtuelle) : ordres remplis, stops, suiveur natif, stop limite. À injecter après le faux serveur (coherence.py).
// SIM.go(de, à, mode) : a = appli ouverte, r = robot, - = personne. v = écart à la ligne ou au prix d entrée, vu du sens de l ordre.
window.SIM={
 L0:24300,
 async sleep(ms){return new Promise(r=>setTimeout(r,ms))},
 init(o){ // o: dir, pts [[min,v]...] , base
  const D=Date;window.__sh=0;class G extends D{constructor(...a){a.length?super(...a):super(D.now()+window.__sh)}static now(){return D.now()+window.__sh}}window.Date=G;window.__rd=D;
  const P=9e5,t=G.now(),t0=Math.ceil(t/P)*P+15e4+(o.ph||0)*6e4; /* toujours 2 min 30 après une clôture M15 (ph = décalage en minutes) : le résultat ne dépend pas de l'heure de l'essai */
  window.__sh+=t0-t;SIM.t0=G.now();SIM.m0=SIM.t0/6e4;SIM.o=o;
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>!!window.__hid});
  const f=m=>{const x=m-SIM.m0,p=o.pts;let v;if(x<=p[0][0])v=p[0][1];else{v=p[p.length-1][1];for(let i=1;i<p.length;i++)if(x<=p[i][0]){const[a,b]=[p[i-1],p[i]];v=a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1);break}}
   return SIM.L0+o.dir*v-(o.dir>0?1:0)}; // v = écart, vu du côté où l'on entre (ask à l'achat, bid à la vente)
  const F=__FK;F.fin=1;F.still=true;F.wig=.2;F.delay=2;F.spotMs=2;F.path=(m)=>f(m);F.px=f(SIM.m0);SIM.f=f;SIM.tr={};SIM.ev=[];
 },
 push(){const F=__FK;F.socks.forEach(s=>s.out(2131,{symbolId:101,bid:Math.round(F.px*1e5),ask:Math.round((F.px+(F.spread||1))*1e5)}))},
 bc(p){__FK.socks.forEach(s=>s.out(2126,p))},
 market(){const F=__FK,bid=F.px,ask=F.px+(F.spread||1),now=Date.now();
  for(const o of Object.values(F.ord)){if(o.expirationTimestamp&&o.expirationTimestamp<now){delete F.ord[o.orderId];SIM.bc({executionType:6,order:{...o,orderStatus:4}});continue}
   if(o.tradeData.symbolId!==101)continue;const d=o.tradeData.tradeSide===1?1:-1,q=d>0?ask:bid,lim=o.limitPrice,st=o.stopPrice;let fill=null;
   if(lim&&d*(q-lim)<=0)fill=q;else if(!lim&&st&&d*(q-st)>=0){if(o.orderType===6&&d*(q-st)>o.slippageInPoints/100+1e-9){delete F.ord[o.orderId];SIM.ev.push(['RETIRE',SIM.min,SIM.rel(q)]);SIM.bc({executionType:5,order:{...o,orderStatus:5}});continue}fill=q}if(fill===null)continue;
   delete F.ord[o.orderId];const pid=++F.nid,po={positionId:pid,tradeData:{...o.tradeData,openTimestamp:now},price:fill,stopLoss:o.stopLoss,takeProfit:o.takeProfit,positionStatus:1,trailingStopLoss:!!o.trailingStopLoss},de={dealId:++F.nid,orderId:o.orderId,positionId:pid,executionPrice:fill,volume:o.tradeData.volume,filledVolume:o.tradeData.volume,tradeSide:o.tradeData.tradeSide,symbolId:101,executionTimestamp:now,dealStatus:2};
   F.pos[pid]=po;F.deals.push(de);SIM.bc({executionType:3,order:{...o,orderStatus:2},position:po,deal:de});}
  for(const p of Object.values(F.pos)){const d=p.tradeData.tradeSide===1?1:-1,x=d>0?bid:ask;if(!SIM.seen)SIM.seen={};
   if(!SIM.seen[p.positionId]){SIM.seen[p.positionId]=1;SIM.ev.push(['IN',SIM.min,SIM.rel(p.price),SIM.dist(p,p.stopLoss),SIM.dist(p,p.takeProfit),p.trailingStopLoss?'tr':'',p.tradeData.volume])}
   const k=[p.stopLoss,p.takeProfit,p.trailingStopLoss].join();if(SIM.last&&SIM.last[p.positionId]&&SIM.last[p.positionId]!==k)SIM.ev.push(['SL',SIM.min,SIM.rel(p.stopLoss),SIM.rel(p.takeProfit),p.trailingStopLoss?'tr':'']);
   if(p.trailingStopLoss){const T=SIM.tr[p.positionId]||(SIM.tr[p.positionId]=Math.abs(x-p.stopLoss)),w=x-d*T;if(d*(w-p.stopLoss)>0){p.stopLoss=+w.toFixed(2);F.socks.forEach(s=>s.out(2107,{ctidTraderAccountId:Number(CT.acc),positionId:p.positionId,orderId:0,stopPrice:p.stopLoss,utcLastUpdateTimestamp:Date.now()}))}} /* comme le vrai cTrader : son propre message, pas une exécution (29/12) */
   (SIM.last=SIM.last||{})[p.positionId]=[p.stopLoss,p.takeProfit,p.trailingStopLoss].join();
   let out=null,w='';if(p.stopLoss>0&&d*(x-p.stopLoss)<=0){out=x;w='stop'}else if(p.takeProfit>0&&d*(x-p.takeProfit)>=0){out=p.takeProfit;w='tp'}
   if(out!==null){delete F.pos[p.positionId];const de={dealId:++F.nid,orderId:++F.nid,positionId:p.positionId,executionPrice:out,volume:p.tradeData.volume,filledVolume:p.tradeData.volume,tradeSide:d>0?2:1,symbolId:101,executionTimestamp:now,dealStatus:2,cm:p.tradeData.comment,closePositionDetail:{grossProfit:Math.round(d*(out-p.price)*p.tradeData.volume),swap:0,commission:0,moneyDigits:2}};F.deals.push(de);SIM.bc({executionType:3,position:{...p,positionStatus:2},order:{orderId:de.orderId,closingOrder:true,tradeData:p.tradeData,orderType:w==='tp'?4:4,orderStatus:2},deal:de});SIM.ev.push(['OUT',SIM.min,SIM.rel(out),w])}}
 },
 rel(p){return p>0?+(SIM.o.dir*(p-SIM.L0)).toFixed(1):null},
 dist(p,x){return x>0?+(Math.abs(x-p.price)).toFixed(1):null},
 async app(){try{await ordC();if(OR.rec!==OR.gen)await ordReconcile();SIM.push();await lnTick();await folTick();await rsTick()}catch(e){SIM.ev.push(['ERR',SIM.min,String(e.message||e)])}},
 async go(from,to,mode,step=1){ // mode: a appli, r robot
  for(let m=from;m<=to;m+=step){const real=window.__rd.now();window.__sh=SIM.t0+m*6e4-real;SIM.min=m;__FK.px=SIM.f(SIM.m0+m);
   SIM.push();SIM.market();if(mode.includes('r')&&window.__RB&&__RB.on)for(let i=0;i<16;i++)__RB.tick();SIM.market();if(mode.includes('a')){await SIM.app();await SIM.sleep(14);SIM.push();await SIM.sleep(6)}SIM.market()}
 },
 state(){return Object.values(CT.orLines||{}).map(s=>[s.kind,s.state,s.robot?'rob':'',(s.msg||'').slice(0,90)])}
};
