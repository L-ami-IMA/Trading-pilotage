// construit les fiches de démo ; exécuté dans la page, puis rechargement
window.mkSeed=(sc)=>{const D=864e5,H=36e5,n=Date.now(),iso=t=>new Date(t).toISOString(),loc=t=>{const d=new Date(t);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);};
 const T=[];let k=0;
 const tr=(ts,o={})=>{const buy=o.buy??(k%2===0),e=o.e||24000+k*13,r=o.risk||40,st=buy?e-r:e+r,tp=buy?e+2*r:e-2*r,res=o.r??1;k++;
  const f={tDate:loc(ts),tInstrument:o.i||'DAX',tDirection:buy?'Achat':'Vente',tMode:'Day trading',tEntryPlan:String(e),tStop:String(st),tTarget:String(tp),tLotPlan:'2',tRisk:'80',tExitMode:'tp'};
  const t={...f,id:o.id||'s'+k,source:'prep',tSelf:[],tSelfG:[],images:[],links:[],exitm:{},close:{},events:[],created:iso(ts-H),updated:iso(ts),snapshot:{preExec:true,at:iso(ts-H/2),fields:{...f}}};
  if(o.open||o.closed!==false){t.tEntryActual=String(e);t.tLotActual='2';t.tExecAt=iso(ts);t.stopInit=String(st);}
  if(!o.open&&o.closed!==false){const x=buy?e+res*r:e-res*r;t.tExitActual=String(x);t.close={pnl:String(Math.round(res*80)),plan:o.plan===undefined?'yes':o.plan,lesson:o.lesson||''};t.closedAt=iso(ts+(o.dur||H));t.tExitAt=t.closedAt;t.exitm={how:o.how===undefined?(res>1?'tp':res<0?'sl':'manual'):o.how,afterM:'tp',afterS:'none',afterT:'none'};}
  if(o.retro)t.source='retro';if(o.wide){t.stopLog=[{at:iso(ts+6e5),from:st,to:st-20,widened:true}];t.tStop=String(buy?st-20:st+20);}
  Object.assign(t,o.x||{});T.push(t);return t;};
 const base=new Date();base.setHours(10,0,0,0);const day=d=>base.getTime()-d*D;
 if(sc!=='vide'){(sc==='calme'?[[16,1.8],[15,-1],[14,2],[13,-1,{plan:'no'}],[12,1.2],[9,2],[8,-1],[7,2],[6,1],[5,-1],[2,2],[1,-1]]:[[16,1.8],[15,-1],[14,2],[13,-1,{plan:'no'}],[12,1.2],[9,2],[8,-1],[7,2],[6,1],[5,-1],[2,2],[1,.6]]).forEach(([d,r,o])=>tr(day(d),{r,...(o||{})}));}
 const today=n-3*H<new Date().setHours(0,0,0,0)?n-6e5:n-3*H;
 const A=[];const an=(o)=>A.push({id:'a'+A.length,aDate:loc(n-2*H),aInstrument:'DAX',aUT:'H3',created:iso(n-2*H),updated:iso(n-2*H),images:[],...o});
 const fk={pos:{},deals:[],ord:{}};
 if(['live','plein'].includes(sc)){const t=tr(n-50*6e4,{open:true,buy:true,e:24280,risk:40,id:'live1'});t.ct={posId:'5001',symId:101,sym:'GER40.cash',nDeals:1,lots:2,closedLots:0,openTs:n-50*6e4};
  fk.pos['5001']={positionId:5001,tradeData:{symbolId:101,volume:200,tradeSide:1,openTimestamp:n-50*6e4,comment:'TP-app abc'},price:24280,stopLoss:24240,takeProfit:24360,positionStatus:1};
  fk.deals.push({dealId:1,orderId:1,positionId:5001,executionPrice:24280,volume:200,filledVolume:200,tradeSide:1,symbolId:101,executionTimestamp:n-50*6e4,dealStatus:2});}
 if(sc==='plein'){tr(n-1.2*H,{r:2,how:'',dur:6e5,plan:'',x:{}});tr(n,{closed:false,id:'prep1',buy:false,i:'DJ',e:47300});an({aNextKind:'opp',aOppDir:'Achat',aOppEntry:'24200',aOppStop:'24150',aOppTarget:'24320',aName:'Retour sur le bas du canal'});an({aNextKind:'wait',aWaitUntil:'Clôture H3 au-dessus de 98 500',aInstrument:'BTC'});}
 if(sc==='stop'){tr(today,{r:-1,dur:5e5});tr(today+15*6e4,{r:-1,dur:5e5,wide:true});}
 if(sc==='perte'){tr(n-40*6e4,{r:-1,dur:6e5,lesson:'Après une perte je cherche à me refaire : fermer l’appli 30 min.'});}
 const today0=new Date().toLocaleDateString('sv');
 const set={id:'settings',loss:'750',riskDef:'250',maxPos:'3',acctBase:'100000',acctType:'2step',favs:'BTC, DJ, DAX',pv:'DAX=1\nDJ=1\nBTC=1',pvOk:true,expoStart:iso(n-20*D),lastExport:iso(n-D),firstName:'',commit:sc==='vide'?null:{rule:'stop',since:iso(n-3*D),until:iso(n+4*D)},dayPlans:sc==='vide'||sc==='matin'?{}:{[today0]:{instr:['DAX','DJ'],maxPos:3,obst:'revenge',parade:'',at:iso(n-4*H)}}};
 const ct={id:'ctrader',cid:'x',csec:'y',tok:'z',acc:'7634451',live:false,ordOn:true,ordPerm:'ok',syms:{101:{name:'GER40.cash',lotSize:100,digits:2}},deals:{},matchFrom:iso(n-3*H),lastSync:iso(n-6e5),map:{}};
 return {T,A,set,ct:sc==='sansct'||sc==='vide'?null:ct,fk};};
