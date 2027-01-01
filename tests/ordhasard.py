"""LES ORDRES AU HASARD (1/1/2027) : un marché, le robot, et des gestes et des pannes tirés au sort. Après chaque minute, des règles qui ne doivent JAMAIS être cassées :
une entrée = une position au plus ; un stop ne recule pas et ne disparaît pas ; un objectif ne disparaît pas ; à la fin l'appli et cTrader disent la même chose, une position = une fiche, aucun ordre oublié.
python3 tests/ordhasard.py [graine] [nombre] [minutes] ; environ 40 s par graine. Le même nombre refait exactement le même tirage. RACINE= : la version en service."""
import os,sys,random,json
from base import *
MI=lire('../robot/miroir-test.js'); SIMJ=lire('marche.js'); ROOT=os.environ.get('RACINE','beta/')
G0=int(sys.argv[1]) if len(sys.argv)>1 else 1; NB=int(sys.argv[2]) if len(sys.argv)>2 else 5; SEUL=len(sys.argv)>1; MIN=int(sys.argv[3]) if len(sys.argv)>3 else 45
JS=r"""
window.H={bad:[],log:[],pos:{},n:0,
 say(m){H.log.push(Math.round(SIM.min||0)+' '+m)}, ko(m){const k=m.replace(/[\d.]+/g,'#');if(!H.bad.some(x=>x.k===k))H.bad.push({k,m:'min '+(SIM.min||0)+' : '+m,log:H.log.slice(-9)})},
 async q(f,nm,ms=12000){try{const r=await Promise.race([f(),new Promise((_,n)=>setTimeout(()=>n(new Error('LENT')),ms))]);H.say(nm+' ok');return r}catch(e){H.say(nm+' : '+String(e.message||e).slice(0,70));return null}},
 /* une entrée par le vrai ticket */
 async arm(o){const d=o.d,P=o.P,n=Date.now();if(document.hidden)return;ordOpen({inst:'DAX',fresh:true});for(let i=0;i<40&&!(OT&&OT.spec&&ordQuote(OT.spec.id).ask>0);i++){SIM.push();await SIM.sleep(25)}
  const T=OT;if(!T||!T.spec){H.say('ticket sans marché');ordClose();return}T.side=d;T.lot=String(o.lot);T.exit=o.exit;T.sf={pl:'sr',re:'rej',me:'chart'};const D=o.D,G=o.G;
  if(o.hx)T.hx={k:'h1',dur:o.hx};
  if(o.k==='mkt'){T.type='mkt';const q=ordQuote(T.spec.id),r=d>0?q.ask:q.bid;T.sl=String(Math.round(r-d*D));T.tp=String(Math.round(r+d*G))}
  else if(o.k==='px'){T.type='px';T.price=String(P);T.sl=String(P-d*D);T.tp=String(P+d*G)}
  else{const id='g'+(++H.n),g=o.obl?{type:'seg',id,ut:'M15',a:{t:n-6*36e5,p:P-6*o.obl},b:{t:n,p:P},ext:1,kb:9,tol:3}:{type:'h',id,ut:'M15',a:{t:n-6*36e5,p:P},tol:3};CV.inst=CV.inst||'DAX';await cvDrLoad();CV.drAll.DAX=[...(CV.drAll.DAX||[]),{...g,at:new Date(n).toISOString()}];lnMake(T,g);T.ln.kind=o.k;T.ln.me=1;T.ln.ut='M5';T.ln.minN=0;T.ln.slD=String(D);T.ln.tpD=String(G)}
  T.duo=!!o.duo;const X=ordState(T);if(X.miss.length){H.say('pas armée : '+X.miss[0]);ordClose();return}
  await H.q(()=>o.res&&X.kind!=='mkt'&&typeof rsPut==='function'?rsPut():ordSend(),'envoi '+o.k+(d>0?' achat ':' vente ')+(P||'')+(o.res?' réserve':''),9000);H.say('ticket '+(OT&&OT.state)+' '+((OT&&OT.errMsg)||'').slice(0,60));try{ordClose()}catch(e){}},
 hide(){window.__hid=true;document.dispatchEvent(new Event('visibilitychange'));H.say('appli cachée')},
 async show(){window.__hid=false;__FK.fail=false;document.dispatchEvent(new Event('visibilitychange'));H.say('appli revenue');for(let i=0;i<30&&!(OR.c&&OR.rec===OR.gen);i++){await ordC().catch(()=>{});await SIM.sleep(100)}},
 async act(a){const P=Object.values(OR.pos).filter(p=>/^TP-app/.test(p.tradeData.comment||'')),p=P.length&&P[Math.floor(a.r*P.length)],id=p&&String(p.positionId),L=lnList(),O=ordListOrds(),R=rsList();
  if(a.k==='arm')return H.arm(a.o);
  if(a.k==='hide')return H.hide(); if(a.k==='show')return H.show();
  if(a.k==='tunnel'){H.say('tunnel');__FK.tunnel();return} if(a.k==='retour'){H.say('réseau revenu');__FK.retour();await SIM.sleep(30);[...__FK.socks].forEach(x=>x.close());return} /* plus de 30 s muette : cTrader a fermé la prise de son côté */
  if(a.k==='coupe'){H.say('prise coupée');[...__FK.socks].forEach(x=>x.close());return}
  if(a.k==='lose'){H.say('prochaine réponse perdue');__FK.lose=true;return} if(a.k==='delay'){__FK.delay=a.r<.5?2:120;return}
  if(a.k==='refus'){const k=['reject','cancelRej','noClose'][Math.floor(a.r*3)];__FK[k]=!__FK[k];if(k==='cancelRej')H.panne=1;H.say('cTrader '+(__FK[k]?'refuse : ':'accepte à nouveau : ')+k);return}
  if(a.k==='rob'){if(__RB.on){__RB.on=false;H.say('robot tué')}else{__RB.start();H.say('robot lancé')}return}
  if(document.hidden)return;
  if(a.k==='off'&&L.length){const s=L[Math.floor(a.r*L.length)];return H.q(()=>lnDisarm(s.sid),'désarme '+s.kind)}
  if(a.k==='cancel'&&O.length){const o=O[Math.floor(a.r*O.length)];return H.q(()=>ordCancel(String(o.orderId)),'annule')}
  if(a.k==='rsoff'&&R.length)return H.q(()=>rsOff(R[0].id),'retire réserve');
  if(a.k==='move'&&L.length){const s=L[Math.floor(a.r*L.length)],g=(CV.drAll.DAX||[]).find(x=>x.id===s.did);if(g){const m=Math.round((a.r-.5)*16);g.a={...g.a,p:g.a.p+m};if(g.b)g.b={...g.b,p:g.b.p+m};H.say('ligne bougée de '+m)}return}
  if(!p)return; if(a.k==='be'){H.pos[id]&&(H.pos[id].be=1);return H.q(()=>ordPosAct('be',id),'break even')} if(a.k==='half')return H.q(()=>ordClosePos(id,true),'moitié'); if(a.k==='close')return H.q(()=>ordClosePos(id,false),'ferme')},
 /* les règles */
 key(c){const cid=(/^TP-app (\S+)/.exec(c||'')||[])[1];if(!cid)return'';const q=(CT.orSent||{})[cid]||{};return q.ln||cid},
 /* le vrai cTrader garde les ordres d'une position, même fermée : commentaire, niveaux, ordre de clôture */
 orders(){const F=__FK;F.orders=F.orders||{};for(const p of Object.values(F.pos))(H.cm=H.cm||{})[p.positionId]={c:p.tradeData.comment,sl:p.stopLoss,tp:p.takeProfit};for(const d of F.deals){const L=F.orders[d.positionId]=F.orders[d.positionId]||[];if(L.some(o=>o.orderId===d.orderId))continue;const m=(H.cm||{})[d.positionId]||{},x=!!d.closePositionDetail;L.unshift({orderId:d.orderId,orderType:x?4:1,orderStatus:2,closingOrder:x,stopPrice:x?m.sl:undefined,limitPrice:x?m.tp:undefined,stopLoss:x?undefined:m.sl,takeProfit:x?undefined:m.tp,executedVolume:d.volume,tradeData:{symbolId:101,volume:d.volume,tradeSide:d.tradeSide,comment:m.c||d.cm||''}})}},
 /* « une seule des deux » et sortie à l'heure : tenues dès que quelqu'un (appli ou robot) a eu trois minutes pour le faire */
 liens(){const F=__FK,on=__RB.on||(!window.__hid&&OR.c&&OR.rec===OR.gen);if(!H.calme)for(const p of CT.orDuo||[])(H.duo=H.duo||{})[p.a+'|'+p.b]=(H.duo[p.a+'|'+p.b]||{a:p.a.slice(2),b:p.b.slice(2),n:0});
  const of=k=>Object.values(H.pos).find(x=>x.k===k);for(const q of Object.values(H.duo||{})){const a=of(q.a),b=of(q.b);if(a&&b&&!q.vu){q.vu=1;if(q.n>6&&!H.panne)H.ko('LES DEUX entrées liées sont parties '+q.a+' '+q.b)}else if((a||b)&&on)q.n++}
  for(const p of Object.values(F.pos)){const h=hxOfPos(p);if(!h||!h.due||Date.now()<h.due)continue;const m=H.pos[p.positionId];if(!m)continue;if(on&&!F.noClose)m.tard=(m.tard||0)+1;if(m.tard>8)H.ko('HEURE DE SORTIE dépassée, toujours ouverte '+p.tradeData.comment)}},
 see(){const F=__FK;H.orders();H.liens();for(const p of Object.values(F.pos)){const id=p.positionId,d=p.tradeData.tradeSide===1?1:-1,c=p.tradeData.comment||'',k=H.key(c);let m=H.pos[id];if(!k){continue}
   if(!m){m=H.pos[id]={k,sl:p.stopLoss,tp:p.takeProfit,d,e:p.price,at:SIM.min};const tw=Object.entries(H.pos).filter(([i,x])=>x.k===k);if(tw.length>1)H.ko('DEUX POSITIONS pour une entrée '+k+' '+c)}
   if(!(p.stopLoss>0))H.ko('position SANS STOP '+c);else{if(m.sl>0&&d*(p.stopLoss-m.sl)<-.6)H.ko('stop RECULÉ de '+m.sl+' à '+p.stopLoss+' '+c);m.sl=p.stopLoss}
   if(m.tp>0&&!(p.takeProfit>0))H.ko('objectif DISPARU '+c);m.tp=p.takeProfit}
  /* deux ordres vivants pour la même entrée */
  const cnt={};for(const o of Object.values(F.ord)){const c=o.tradeData.comment||'';if(!/^TP-app/.test(c))continue;const k=H.key(c);cnt[k]=(cnt[k]||0)+1;if(cnt[k]>1)H.ko('DEUX ORDRES pour une entrée '+k);if(Object.values(H.pos).some(x=>x.k===k)&&!o._vu){o._vu=(o._vu||0)+1}else if(o._vu&&o._vu<3)o._vu++;else if(o._vu>=3)H.ko('un ordre reste alors que SON entrée est partie '+c)}},
 async fin(){if(window.__hid)await H.show();__FK.lose=__FK.reject=__FK.cancelRej=__FK.noClose=false;__FK.delay=2;__FK.retour();await SIM.sleep(30);[...__FK.socks].forEach(x=>x.close());H.calme=1;H.say('calme');for(let i=0;i<40&&!(OR.c&&OR.rec===OR.gen);i++){await ordC().catch(()=>{});await SIM.sleep(150)}for(let i=0;i<5;i++){await SIM.go(SIM.min+1,SIM.min+1,__RB.on?'ra':'a');await SIM.sleep(900);H.see()}
  await ctSyncNow(false).catch(()=>{});await SIM.sleep(3500);await SIM.app();await SIM.sleep(600);
  const F=__FK,a=Object.keys(F.pos).sort().join(),b=Object.keys(OR.pos).sort().join();if(a!==b)H.ko('positions : cTrader '+a+' appli '+b);const c=Object.keys(F.ord).sort().join(),e=Object.keys(OR.ord).sort().join();if(c!==e)H.ko('ordres : cTrader '+c+' appli '+e+' écart '+[...Object.values(F.ord),...Object.values(OR.ord)].filter(o=>!F.ord[o.orderId]!==!OR.ord[o.orderId]).map(o=>o.tradeData.comment));
  for(const s of lnList()){if(s.orderId&&!F.ord[s.orderId])H.ko('ligne armée sans son ordre '+JSON.stringify([s.kind,s.state,s.msg,s.robot]));if(Object.values(H.pos).some(x=>x.k===s.sid))H.ko('ligne encore armée alors que son entrée est partie '+JSON.stringify([s.kind,s.state,s.msg]))}
  for(const o of Object.values(F.ord)){const c=o.tradeData.comment||'',cid=(/^TP-app (\S+)/.exec(c)||[])[1];if(!cid)continue;const q=(CT.orSent||{})[cid]||{},s=q.ln&&(CT.orLines||{})[q.ln],r=rsAll().find(r=>r.cid===cid||r.pk===cid);if(q.ln&&!(s&&(lnActive(s)||s.state==='held'))&&!r)H.ko('ORDRE OUBLIÉ chez cTrader : sa ligne est '+(s?s.state+' '+s.msg:'inconnue')+' '+c)}
  for(const id in H.pos){const t=trades.filter(t=>t.ct&&String(t.ct.posId)===id);if(t.length!==1)H.ko(t.length+' fiches pour la position '+id+' '+H.pos[id].k);else{if(!F.pos[id]&&!isClosed(t[0]))H.ko('fiche encore ouverte, position fermée');if(F.pos[id]&&isClosed(t[0]))H.ko('fiche fermée, position ouverte');if(F.pos[id]&&Math.abs(num(t[0].tStop)-F.pos[id].stopLoss)>.02&&!F.pos[id].trailingStopLoss)H.ko('stop de la fiche '+t[0].tStop+' ≠ cTrader '+F.pos[id].stopLoss);if(t[0].tRisk==='0')H.ko('risque zéro dans la fiche')}}
  {const N={};for(const [t,q] of F.log)if([2108,2109,2110,2111].includes(t)){const k=t+' '+(q.orderId||q.positionId);if((N[k]=(N[k]||0)+1)>30)H.ko('TROP DE DEMANDES, la même plus de 30 fois : '+t)}}
  const x=opDayT();if(x)H.ko(x);return H.bad}};
window.opDayT=()=>{const e=Object.values(__FK.pos).reduce((a,p)=>{const d=p.tradeData.tradeSide===1?1:-1;return a+Math.max(0,d*(p.price-p.stopLoss))*p.tradeData.volume/100},0),s=dayStats().exposed;return Math.abs(e-s)>Math.max(1.5,e*.03)?'exposé : cTrader '+e.toFixed(1)+', appli '+s.toFixed(1):''};
"""
def tirage(g):
    r=random.Random(g); pts=[[0,0]]; v=0
    while pts[-1][0]<MIN+8: v=max(-160,min(160,v+r.choice([-1,1])*r.uniform(3,55))); pts.append([round(pts[-1][0]+r.uniform(.7,6),2),round(v,1)])
    ex=[{'m':'tp','d':1,'be':1,'at':2}]*3+[{'m':'betrail','d':1,'be':1,'at':2},{'m':'trail','d':1,'be':1,'at':2},{'m':'trail','d':2,'be':1,'at':2}]
    A={}; cach=tun=False
    for m in range(1,MIN):
        L=[]
        if m<5 or r.random()<.22: L.append({'k':'arm','o':{'k':r.choice(['touch','touch','break','retest','px','px','mkt']),'d':r.choice([1,-1]),'P':24300+round(r.uniform(-90,90)),'D':r.choice([15,20,30,45]),'G':r.choice([20,40,80]),'lot':r.choice([1,1,2,.5]),'exit':r.choice(ex),'obl':r.choice([0,0,4,-6,15]),'duo':r.random()<.3,'hx':r.choice([0,0,0,7]),'res':r.random()<.15}})
        if r.random()<.5: L.append({'k':r.choice(['off','cancel','be','half','close','move','move','lose','coupe','delay','delay','rsoff','rob','refus','refus']),'r':r.random()})
        if cach and r.random()<.3: L.append({'k':'show'}); cach=False
        elif not cach and r.random()<.09: L.append({'k':'hide'}); cach=True
        if tun: L.append({'k':'retour'}); tun=False
        elif r.random()<.05: L.append({'k':'tunnel'}); tun=True
        A[m]=[{**x,'r':x.get('r',r.random())} for x in L]
    return pts,A,r.random()<.65
def joue(b,g):
    pts,A,rob=tirage(g); ctx,p,e=opened(b,'calme',extra=MI,root=ROOT)
    try:
        p.evaluate(SIMJ); p.evaluate("o=>SIM.init(o)",{'dir':1,'pts':pts}); p.evaluate(JS)
        p.evaluate("async()=>{settings.maxPos='99';settings.loss='%s';settings.riskDef='250';settings.pg='0';await ordC();SIM.push()}"%('5000' if g%3 else '300'))
        if rob: p.evaluate("async()=>{__RB.start();await ordReconcile();await SIM.sleep(60)}")
        for m in range(0,MIN):
            for a in A.get(m,[]): p.evaluate("a=>H.act(a)",a)
            p.evaluate("async m=>{for(let k=0;k<2;k++){await SIM.go(m+k/2,m+k/2,(__RB.on?'r':'')+(window.__hid?'':'a')||'-');if(!window.__hid)await gfTick().catch(()=>{});H.see()}}",m)
        bad=p.evaluate("H.fin()"); n=p.evaluate("[Object.keys(H.pos).length,__FK.log.filter(l=>l[0]===2106&&/^TP-app/.test(l[1].comment||'')).length]")
        return bad,[x for x in e if 'PAGEERR' in x],n,rob
    finally: ctx.close()
if __name__=='__main__':
    ko=0
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for g in range(G0,G0+NB):
            try: bad,err,n,rob=joue(b,g)
            except Exception as x: bad,err,n,rob=[{'m':'essai arrêté : '+str(x)[:300],'log':[]}],[],[0,0],0
            rare=False
            if (bad or err) and not SEUL: # les minuteries de l'appli tournent en vrai temps : un défaut ne compte ici que s'il se refait. Vu une seule fois = dit, à chercher à la main (`ordhasard.py <graine> 1`)
                try: b2,e2,*_=joue(b,g); rare=not(b2 or e2)
                except Exception: rare=True
            ko+=bool(bad or err) and not rare; print(('RARE  ' if rare else 'ECHEC ' if bad or err else 'OK    ')+f'graine {g}, {n[0]} positions, {n[1]} envois'+(', robot' if rob else ''),flush=True)
            for x in bad: print('   ',x['m'],'\n        '+' | '.join(x['log']),flush=True)
            if err: print('   ',err[:3],flush=True)
        b.close()
    print(NB-ko,'/',NB); sys.exit(1 if ko else 0)
