(()=>{ // faux serveur cTrader minimal
 const now=Date.now(); const S=window.__FK={px:24310,pos:{},ord:{},deals:[],socks:[],nid:9000,log:[],delay:20,fail:false};
 const sc=window.__SC||{}; Object.assign(S,sc.fk||{});
 /* jours fermés : __FK.shut = [[début, fin] en ms] ; aucune bougie dedans. __FK.spread = écart achat / vente */
 const fermé=t=>(S.shut||[]).some(([a,b])=>t>=a&&t<b);
 /* bougies vues par le miroir du robot (robot/miroir-test.js) */
 S.bars=(code,_,to)=>{const per={5:5,7:15,9:60}[code]||60,f=S.path||(()=>S.px),out=[];for(let t=Math.floor(to/6e4/per)*per-320*per;t*6e4<to;t+=per){if(fermé(t*6e4)||S.week&&(d=>{const w=d.getUTCDay(),h=d.getUTCHours();return w===6||w===0&&h<22||w===5&&h>=21})(new Date(t*6e4)))continue;const o=f(t,101),c=f(t+per,101),w=S.wig??1.5;out.push({t:t*6e4,o,h:Math.max(o,c)+w,l:Math.min(o,c)-w,c});}return out;};
 const SYM={101:{symbolId:101,symbolName:'GER40.cash',digits:2,lotSize:100,minVolume:1,maxVolume:100000,stepVolume:1,schedule:[]},102:{symbolId:102,symbolName:'US30.cash',digits:2,lotSize:100,minVolume:1,maxVolume:100000,stepVolume:1},103:{symbolId:103,symbolName:'BTCUSD',digits:2,lotSize:100,minVolume:1,maxVolume:100000,stepVolume:1}};
 class WS{constructor(u){this.u=u;this.readyState=0;setTimeout(()=>{ if(S.fail){this.onerror&&this.onerror({});this.onclose&&this.onclose({});return;} this.readyState=1;S.socks.push(this);this.onopen&&this.onopen({});},S.delay);}
  out(pt,p,id){this.onmessage&&this.onmessage({data:JSON.stringify({payloadType:pt,payload:p,clientMsgId:id})});}
  close(){this.readyState=3;S.socks=S.socks.filter(x=>x!==this);clearInterval(this.iv);this.onclose&&this.onclose({});}
  send(d){const m=JSON.parse(d),p=m.payload||{},r=x=>setTimeout(()=>this.out(m.payloadType+1,x||{},m.clientMsgId),S.delay);S.log.push([m.payloadType,p]);
   /* pannes voulues : lose = l'ordre passe mais la réponse se perd (réseau coupé) ; noClose = clôture sans réponse ni effet ; badAuth / badRec = n refus avant que ça marche */
   if(m.payloadType===2100&&S.badAuth>0){S.badAuth--;return setTimeout(()=>this.out(2142,{errorCode:'CH_SERVER_MAINTENANCE',description:'maintenance'},m.clientMsgId),S.delay);}
   if(m.payloadType===2124&&S.badRec>0){S.badRec--;return setTimeout(()=>this.out(2142,{errorCode:'X',description:'timeout'},m.clientMsgId),S.delay);}
   if(m.payloadType===2111&&S.noClose)return setTimeout(()=>this.out(2132,{errorCode:'MARKET_CLOSED',description:'Market closed',positionId:p.positionId}),S.delay);
   if(m.payloadType===2106&&S.lose){S.lose=false;const o=this.out;this.out=()=>{};this.dead=true;setTimeout(()=>this.close(),S.delay*8);}
   switch(m.payloadType){case 51:return;case 2114:return r({symbol:Object.values(SYM).map(s=>({symbolId:s.symbolId,symbolName:s.symbolName,enabled:true}))});
    case 2116:return r({symbol:p.symbolId.map(i=>({...SYM[i],...(S.hol?{holiday:S.hol}:{})}))});
    case 2133:return r({deal:S.deals.filter(d=>d.executionTimestamp>=p.fromTimestamp&&d.executionTimestamp<=p.toTimestamp)});
    case 2124:return r({position:Object.values(S.pos),order:Object.values(S.ord)});
    case 2181:case 2183:if(S.mute)return;if(S.loose)return setTimeout(()=>this.out(2142,{errorCode:'BLOCKED_PAYLOAD_TYPE',description:'refus'}),S.delay);
     if(m.payloadType===2181){const o=Object.values(S.orders||{}).flat().find(x=>String(x.orderId)===String(p.orderId));return S.noOrders||S.noDet||!o?setTimeout(()=>this.out(2142,{errorCode:'ORDER_NOT_FOUND',description:'refus'},m.clientMsgId),S.delay):r({order:o,deal:[]});}
    return S.noOrders||S.noList||p.toTimestamp-p.fromTimestamp>6048e5?setTimeout(()=>this.out(2142,{errorCode:'X',description:'refus'},m.clientMsgId),S.delay):r({order:(S.orders||{})[p.positionId]||[],hasMore:false});
    case 2121:return r({trader:{balance:9940000,moneyDigits:2}});
    case 2137:if(S.barMs&&!p._l){p._l=1;return setTimeout(()=>{const k=S.barMs;S.barMs=0;this.send(JSON.stringify({...m,payload:p}));S.barMs=k;},S.barMs);}if(S.barMax&&p.toTimestamp-p.fromTimestamp>S.barMax||S.barKo)return setTimeout(()=>this.out(2142,{errorCode:'INCORRECT_BOUNDARIES',description:'refus'},m.clientMsgId),S.delay);if(S.barT0)p.fromTimestamp=Math.max(p.fromTimestamp,S.barT0); /* début des données du broker, plage refusée */
     {const per={1:1,2:2,5:5,6:10,7:15,9:60,10:240,12:1440,13:10080}[p.period]||60,b=[],base=p.symbolId===102?47210:p.symbolId===103?98100:S.px;
      /* marche aléatoire reproductible, calée pour finir au prix actuel : bougies vraisemblables, mêmes à chaque prise */
      const t0=Math.ceil(p.fromTimestamp/6e4/per)*per,ts=[];for(let t=t0;t*6e4<p.toTimestamp&&ts.length<9000;t+=per){const d=new Date(t*6e4),w=d.getUTCDay(),h=d.getUTCHours();if(per<1440&&p.symbolId!==103&&(w===6||w===0&&h<22||w===5&&h>=21))continue;if(per<1440?fermé(t*6e4):per===1440&&fermé(t*6e4)&&fermé(t*6e4+864e5-1))continue;ts.push(t);} ts.splice(0,Math.max(0,ts.length-(p.count||1500))); /* comme le vrai serveur : les plus récentes */
      const R=n=>{let x=Math.imul(n^(n>>>15),2246822519);x^=x>>>13;x=Math.imul(x,3266489917);return((x^(x>>>16))>>>0)/4294967296;};
      /* __FK.path(minute, symbole) : prix imposé, le même quelle que soit la demande (essais du film d'une position) */
      if(S.path){const h=n=>{let x=Math.imul(n^(n>>>15),2246822519);x^=x>>>13;return((x>>>0)%1000)/1000;};return r({trendbar:ts.map(t=>{const o=S.path(t,p.symbolId),c=S.path(t+per,p.symbolId),w=S.wig??1.5,hi=Math.max(o,c)+h(t)*w,lo=Math.min(o,c)-h(t+7)*w;return{utcTimestampInMinutes:t,low:Math.round(lo*1e5),deltaOpen:Math.round((o-lo)*1e5),deltaClose:Math.round((c-lo)*1e5),deltaHigh:Math.round((hi-lo)*1e5),volume:10};})});}
      const v=base*.00055*Math.sqrt(per/60),st=ts.map(t=>{const k=t/per|0;return(R(k)+R(k+7e5)+R(k+14e5)-1.5)*v*1.7+Math.sin(k/19)*v*.33+Math.sin(k/7.3)*v*.22;});
      let c=base;for(let i=ts.length-1;i>=0;i--){const o=c-st[i],k=ts[i]/per|0,hi=Math.max(o,c)+R(k+21e5)*v*.75,lo=Math.min(o,c)-R(k+28e5)*v*.75;b.unshift({utcTimestampInMinutes:ts[i],low:Math.round(lo*1e5),deltaOpen:Math.round((o-lo)*1e5),deltaClose:Math.round((c-lo)*1e5),deltaHigh:Math.round((hi-lo)*1e5),volume:10});c=o;}
      return r({trendbar:b});}
    case 2127:r({});{const f=()=>p.symbolId.forEach(i=>{const x=i===101?S.px+(S.still?0:Math.sin(Date.now()/900)*2):i===102?47210:98100;this.out(2131,{symbolId:i,bid:Math.round(x*1e5),ask:Math.round((x+(S.spread||1))*1e5)});});setTimeout(f,S.spotMs||40);if(!this.iv)setTimeout(()=>{if(this.readyState===1&&!this.iv)this.iv=setInterval(f,700)},(S.spotMs||40)-40);}return; /* spotMs = premier prix en retard */
    case 2108:{const o=S.ord[p.orderId];if(S.noCancel){return setTimeout(()=>this.out(2132,{errorCode:'X',description:'refus'},m.clientMsgId),S.delay);}delete S.ord[p.orderId];setTimeout(()=>this.out(2126,{executionType:5,order:{...o,orderStatus:5}},m.clientMsgId),S.delay);return;}
    case 2106:{const px=p.symbolId===101?S.px:p.symbolId===102?47210:98100,sd=p.tradeSide===1?1:-1,oid=++S.nid,td={symbolId:p.symbolId,volume:p.volume,tradeSide:p.tradeSide,openTimestamp:Date.now(),comment:p.comment,label:p.label};
      if(S.reject){setTimeout(()=>this.out(2132,{errorCode:'NOT_ENOUGH_MONEY',description:'Not enough money'},m.clientMsgId),S.delay);return;}
      const o={orderId:oid,tradeData:td,orderType:p.orderType,orderStatus:1,clientOrderId:p.clientOrderId,limitPrice:p.limitPrice,stopPrice:p.stopPrice,stopLoss:p.stopLoss,takeProfit:p.takeProfit,expirationTimestamp:p.expirationTimestamp};
      if(p.orderType!==1){S.ord[oid]=o;setTimeout(()=>this.out(2126,{executionType:2,order:o},m.clientMsgId),S.delay);return;}
      const e=sd>0?px+1:px,pid=++S.nid,q={positionId:pid,tradeData:td,price:e,stopLoss:p.relativeStopLoss?e-sd*p.relativeStopLoss/1e5:0,takeProfit:p.relativeTakeProfit?e+sd*p.relativeTakeProfit/1e5:0,positionStatus:1,trailingStopLoss:!!p.trailingStopLoss};
      setTimeout(()=>this.out(2126,{executionType:2,order:o},m.clientMsgId),S.delay);setTimeout(()=>{S.pos[pid]=q;const d={dealId:++S.nid,orderId:oid,positionId:pid,executionPrice:e,volume:p.volume,filledVolume:p.volume,tradeSide:p.tradeSide,symbolId:p.symbolId,executionTimestamp:Date.now(),dealStatus:2};S.deals.push(d);this.out(2126,{executionType:3,order:{...o,orderStatus:2},position:q,deal:d});},S.delay*3);return;}
    case 2109:{const o=S.ord[p.orderId];Object.assign(o,{limitPrice:p.limitPrice??o.limitPrice,stopPrice:p.stopPrice??o.stopPrice,stopLoss:p.stopLoss,takeProfit:p.takeProfit});setTimeout(()=>this.out(2126,{executionType:4,order:o},m.clientMsgId),S.delay);return;}
    case 2110:{const q=S.pos[p.positionId];S.pos[p.positionId]={...q,stopLoss:p.stopLoss,takeProfit:p.takeProfit,trailingStopLoss:!!p.trailingStopLoss};setTimeout(()=>this.out(2126,{executionType:4,position:S.pos[p.positionId]},m.clientMsgId),S.delay);return;}
    case 2111:{const q=S.pos[p.positionId];const full=p.volume>=q.tradeData.volume;const d={dealId:++S.nid,orderId:++S.nid,positionId:p.positionId,executionPrice:S.px,volume:p.volume,filledVolume:p.volume,tradeSide:q.tradeData.tradeSide===1?2:1,symbolId:q.tradeData.symbolId,executionTimestamp:Date.now(),dealStatus:2,closePositionDetail:{grossProfit:Math.round((S.px-q.price)*p.volume/100*100),swap:0,commission:0,moneyDigits:2}};S.deals.push(d);if(full)delete S.pos[p.positionId];else q.tradeData.volume-=p.volume;setTimeout(()=>this.out(2126,{executionType:3,position:{...q,positionStatus:full?2:1},order:{orderId:d.orderId,closingOrder:true,tradeData:q.tradeData,orderType:1,orderStatus:2},deal:d},m.clientMsgId),S.delay);return;}
    default:return r({});}}}
 WS.OPEN=1; window.WebSocket=WS;
})();
