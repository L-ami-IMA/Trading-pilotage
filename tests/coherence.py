"""COHÉRENCE DES ORDRES (28/12) : le même marché rejoué minute par minute, appli seule, appli + robot, robot seul puis appli rouverte. Le résultat doit être LE MÊME : entrée, stop, objectif, lot, sortie.
Puis ce qui avait été trouvé ce jour-là : stop resserré à la réouverture, prix fixes, cassure ratée ou en retard, saut de prix, réserve, raison du robot, monnaie. Chiffres inventés."""
from base import *
MI=lire('../robot/miroir-test.js'); SIMJ=lire('marche.js'); R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else str(x)[:700],flush=True)
# arme par le vrai ticket : ordOpen puis ordSend
ARMT="""async o=>{const L=SIM.L0,d=o.dir;if(o.fiche){const D=new Date().toISOString(),t={id:'ff',source:'prep',created:D,updated:D,tDate:D,events:[],images:[],links:[],tSelf:[],tSelfG:[],tInstrument:'DAX',tDirection:d>0?'Achat':'Vente',tMode:'Day trading',tEntryPlan:String(L),tStop:String(L-d*40),tTarget:String(L+d*80),tLotPlan:'1',tRisk:'40',tExitMode:'tp'};await dbPut('trades',t);upsert(trades,t)}
 ordOpen({inst:'DAX',...(o.fiche?{fid:'ff'}:{}),fresh:true});for(let i=0;i<40&&!(OT&&OT.spec&&ordQuote(OT.spec.id).ask>0);i++){SIM.push();await SIM.sleep(25)}
 const T=OT;T.side=d;T.lot=String(o.lot||1);T.exit=o.exit||{m:'tp',d:1,be:1,at:2};T.sf={pl:'sr',re:'rej',me:'chart'};
 const D=o.D||40,G=o.G||80,n=Date.now();
 if(o.k==='px'){T.type='px';T.price=String(L);T.sl=String(L-d*D);T.tp=String(L+d*G);}
 else{const g=o.obl?{type:'seg',id:'gz',ut:'M15',a:{t:n-6*36e5,p:L-d*6*(o.obl)},b:{t:n,p:L},ext:1,kb:9,tol:5}:{type:'h',id:o.px?'prix':'gz',...(o.px?{px:1}:{}),ut:'M15',a:{t:n-6*36e5,p:L},tol:5};
  {CV.inst='DAX';await cvDrLoad();cvDrSet([...cvDrList(),...(o.px?[]:[{...g,at:new Date(n).toISOString()}]),...(o.lks?[{type:'seg',id:'gs',ut:'M15',at:new Date(n).toISOString(),a:{t:n-6*36e5,p:L-d*D-d*6*o.lks},b:{t:n,p:L-d*D},ext:1,kb:9,tol:5}]:[])])}
  lnMake(T,g);T.ln.kind=o.k;T.ln.me=1;T.ln.ut=o.ut||'M5';T.ln.minN=o.minN||0;T.ln.slD=String(D);T.ln.tpD=String(G);
  if(o.fix)T.lk={sl:{did:'fixe',fix:1,geo:{type:'h',id:'fixe',ut:'M15',a:{t:n,p:L-d*D}}},tp:{did:'fixe',fix:1,geo:{type:'h',id:'fixe',ut:'M15',a:{t:n,p:L+d*G}}}};
  if(o.lks)T.lk={sl:{did:'gs',geo:{type:'seg',id:'gs',ut:'M15',a:{t:n-6*36e5,p:L-d*D-d*6*o.lks},b:{t:n,p:L-d*D},ext:1,kb:9,tol:5}}};
 }
 const X=ordState(T),W=X.warn.map(w=>(w.heavy?'!':'')+w.t);if(X.miss.length)return {miss:X.miss,W};
 await ordSend();for(let i=0;i<60&&OT&&OT.state==='sending';i++)await SIM.sleep(25);const r={st:OT&&OT.state,err:OT&&OT.errMsg,W};try{ordClose()}catch(e){}await SIM.sleep(60);return r}"""
def joue(b,o,ex): # ex : a appli seule · ra appli + robot · rf robot seul, appli rouverte à `back` · f personne, appli rouverte
    rob='r' in ex; ctx,p,e=opened(b,'calme',extra=(o.get('js','')+'\n'+MI if rob else ''))
    try:
        p.evaluate(SIMJ); p.evaluate("o=>SIM.init(o)",{k:v for k,v in o.items() if k!='js'}); p.evaluate("async()=>{settings.maxPos=99;await ordC();SIM.push()}")
        if rob: p.evaluate("async()=>{__RB.start();await ordReconcile();await SIM.sleep(60)}")
        a=p.evaluate(ARMT,o); end=o['pts'][-1][0]; cut=o.get('back',45)
        if ex in('a','ra'): p.evaluate("([a,b,m])=>SIM.go(a,b,m)",[0,end,ex])
        else:
            p.evaluate("m=>SIM.go(0,1,m)",'ra' if rob else 'a'); p.evaluate("()=>{window.__hid=true;__FK.fail=true;ordDisconnect();[...__FK.socks].forEach(x=>x.close());__FK.socks=[]}")
            p.evaluate("([a,b,m])=>SIM.go(a,b,m)",[2,min(cut-1,end),'r' if rob else '-']); p.evaluate("async()=>{window.__hid=false;__FK.fail=false;for(let i=0;i<40&&!(OR.c&&OR.rec===OR.gen);i++){await ordC().catch(()=>{});await SIM.sleep(150)}}")
            if cut<=end: p.evaluate("([a,b,m])=>SIM.go(a,b,m)",[cut,end,'ra' if rob else 'a'])
        p.evaluate("SIM.go(%d,%d,'%s')"%(end+1,end+3,'ra' if rob else 'a')); p.wait_for_timeout(1700); p.evaluate("async()=>{for(let i=0;i<3;i++){await SIM.app();await SIM.sleep(300)}}"); p.wait_for_timeout(300)
        r=p.evaluate("()=>({ev:SIM.ev,st:Object.values(CT.orLines||{}).map(s=>[s.state,s.msg]),ord:Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment||'')).length,mk:Object.values(__FK.ord).filter(o=>/ F=/.test(o.tradeData.comment||'')).length})"); r['arm']=a
        if o.get('fiche'): p.evaluate('ctSyncNow(false)'); p.wait_for_timeout(4000); r['f']=p.evaluate("()=>{const t=trades.find(t=>t.id==='ff'),c=t.ctOrd||{};return {st:c.status,ent:t.tEntryActual,lot:t.tLotActual,stop:num(stop0(t)||t.tStop)===num(t.tStop)?t.tStop:stop0(t),pnl:t.close&&t.close.pnl,risk:riskR1(t)}}")
        r['err']=[x for x in e if 'PAGEERR' in x]; return r
    finally: ctx.close()
# même résultat : mêmes gestes dans le même ordre, à un demi-point et deux minutes près (l'appli et le robot ne regardent pas à la même seconde)
def pareil(x,y):
    if len(x)!=len(y): return False
    for a,c in zip(x,y):
        if a[0]!=c[0] or abs(a[1]-c[1])>2 or len(a)!=len(c): return False
        for u,v in zip(a[2:],c[2:]):
            if isinstance(u,(int,float)) and isinstance(v,(int,float)):
                if abs(u-v)>.8: return False
            elif u!=v: return False
    return True
# le stop reste sur sa ligne et le lot baisse (appli, 29/12) ; le robot v8 garde encore la distance de départ et le lot entier. Seul écart permis entre eux : à l'entrée au contact ou au retour, stop du robot plus près, et le même risque compté depuis la ligne. À enlever quand le robot aura la règle
def pareil_robot(a,r,o):
    if pareil(a,r): return True
    if o['k'] not in ('touch','retest') or not (o.get('lks') or (o.get('fix') and o.get('obl'))) or not a or not r or a[0][0]!='IN' or r[0][0]!='IN': return False
    A,B=a[0],r[0]; return B[6]==100 and A[6]<100 and A[3]>B[3] and abs((A[3]-A[2])*A[6]/100-40)<1 and B[3]<=40.1 and pareil([A[:3]+[0]+A[4:6]+[0]]+a[1:],[B[:3]+[0]+B[4:6]+[0]]+r[1:])
BT={'m':'betrail','d':1,'be':1,'at':2}; T2={'m':'trail','d':2,'be':1,'at':2}
PIL=[[0,30],[12,-2],[20,45],[30,90],[40,60],[43,60],[60,34],[80,140]]; PCA=[[0,-30],[6,-30],[7,12],[8,12],[20,57],[30,97],[42,60],[60,40],[70,140]]; PRO=[[0,-30],[6,-30],[7,12],[20,12],[26,-2],[50,95]]
entre=lambda v:lambda E:E and E[0][0]=='IN' and abs(E[0][2]-v)<=1.2
stop0=lambda E:round(E[0][2]-E[0][3],1); tp0=lambda E:round(E[0][2]+E[0][4],1) # places du stop et de l'objectif, comptées depuis la ligne
CAS=[ # nom, réglages, sens, ce qui doit se passer
 ('contact, BE puis suiveur',{'k':'touch','exit':BT,'pts':PIL},1,lambda E:entre(-2)(E) and not any(x[0]=='OUT' for x in E) and E[-1][2]<=1),
 ('contact, suiveur 2 R',{'k':'touch','exit':T2,'pts':PIL},-1,lambda E:entre(-2)(E) and not any(x[0]=='OUT' for x in E) and E[-1][2]<=-35),
 ('à un prix, BE puis suiveur',{'k':'px','exit':BT,'pts':PIL},-1,lambda E:entre(-2)(E) and E[-1][2]<=1),
 ('cassure, BE puis suiveur',{'k':'break','exit':BT,'pts':PCA},1,lambda E:entre(12)(E) and not any(x[0]=='OUT' for x in E)),
 ('cassure, stop et objectif à un prix',{'k':'break','fix':1,'pts':PRO},1,lambda E:entre(12)(E) and abs(stop0(E)+40)<.3 and abs(tp0(E)-80)<.3 and E[0][6]==77),
 ('cassure sur oblique, stop et objectif à un prix',{'k':'break','fix':1,'obl':4,'pts':PRO},-1,lambda E:entre(12)(E) and abs(stop0(E)+40)<.3 and abs(tp0(E)-80)<.3 and E[0][6]<80),
 ('cassure, stop sur une oblique',{'k':'break','lks':12,'pts':PRO},1,lambda E:entre(12)(E) and -40<stop0(E)<-36 and E[0][6]<=85),
 ('cassure, simple distance',{'k':'break','pts':PRO},-1,lambda E:entre(12)(E) and abs(stop0(E)+28)<.3 and E[0][6]==100),
 ('cassure trop loin',{'k':'break','pts':[[0,-30],[6,-30],[7,60],[20,60],[30,-2],[50,95]]},1,lambda E:E==[]),
 ('cassure, prix revenu',{'k':'break','pts':[[0,-30],[6,-30],[7,12],[7.6,12],[8,-25],[20,-25],[40,95],[60,95]]},-1,lambda E:E==[]),
 ('retour',{'k':'retest','pts':PRO},1,lambda E:E and E[0][0]=='IN' and -3<=E[0][2]<=0 and abs(stop0(E)+40)<.3),
 ('retour à ton prix',{'k':'retest','px':1,'pts':PRO},-1,lambda E:E and E[0][0]=='IN' and -3<=E[0][2]<=0 and abs(stop0(E)+40)<.3 and abs(tp0(E)-80)<.3),
 ('2ᵉ passage',{'k':'touch','minN':2,'pts':[[0,60],[8,60],[10,2],[20,2],[22,60],[50,60],[55,-3],[60,90],[70,90]],'back':65},1,entre(-3)),
 ('2ᵉ passage, revenu avant la fin de la bougie',{'k':'touch','minN':2,'pts':[[0,60],[8,60],[10,2],[20,2],[22,60],[33,60],[36,-3],[40,60],[50,95]]},-1,entre(-3)),
 ('à un prix, petit saut',{'k':'px','pts':[[0,-30],[10,-30],[11,5],[30,95]]},1,lambda E:E and E[0][0]=='IN' and E[0][2]<=10.1 and abs(stop0(E)+40)<.3),
 ('à un prix, gros saut',{'k':'px','pts':[[0,-30],[10,-30],[11,45],[30,95]]},-1,lambda E:[x[0] for x in E]==['RETIRE']),
]
# grille complète : `coherence.py grille 1 9` = 1re part sur 9. Toutes les entrées, tous les chemins, achat ET vente : seul critère, le même résultat partout
CH={'contact':[[0,30],[12,0],[14,-3],[40,90],[55,90]],'proche':PRO,'presque':[[0,-30],[6,-30],[7,38],[20,38],[50,95]],'loin':[[0,-30],[6,-30],[7,60],[20,60],[30,-2],[50,95]],'revenue':[[0,-30],[6,-30],[7,12],[7.6,12],[8,-25],[20,-25],[40,95],[55,95]],
 'reviens':[[0,-30],[6,-30],[7,12],[7.6,12],[8,-8],[10,14],[20,14],[50,95]],'dejaloin':[[0,60],[20,60],[30,-2],[50,95]],'traverse':[[0,30],[12,-3],[30,-60],[50,-60]],'saut':[[0,-30],[10,-30],[11,45],[30,95],[50,95]],'pilote':PIL,'pilcas':PCA}
def grille():
    G=[]; add=lambda nom,ch,**o:G.append((f'{nom}, {ch}',{**o,'pts':CH[ch]}))
    for c in ('contact','dejaloin','saut','traverse'): add('à un prix',c,k='px')
    for c in ('contact','dejaloin','proche','traverse'): add('contact',c,k='touch')
    for c in ('proche','presque','loin','revenue','reviens','dejaloin'): add('cassure',c,k='break'); add('cassure prix fixes',c,k='break',fix=1); add('retour',c,k='retest'); add('retour à ton prix',c,k='retest',px=1)
    for n,x in (('BE suiveur',BT),('suiveur 2 R',T2),('suiveur 1 R',{'m':'trail','d':1,'be':1,'at':2})):
        add('à un prix '+n,'pilote',k='px',exit=x); add('contact '+n,'pilote',k='touch',exit=x); add('cassure '+n,'pilcas',k='break',exit=x); add('cassure prix fixes '+n,'pilcas',k='break',fix=1,exit=x); add('retour '+n,'pilcas',k='retest',exit=x)
    for ob in (4,-4):
        for k,c in (('touch','contact'),('break','proche'),('break','presque'),('retest','proche')): add(f'{k} oblique {ob} prix fixes',c,k=k,obl=ob,fix=1); add(f'{k} oblique {ob}',c,k=k,obl=ob); add(f'{k} stop oblique {ob*4}',c,k=k,lks=ob*4)
        add(f'contact stop oblique {ob*4} BE suiveur','pilote',k='touch',lks=ob*4,exit=BT); add(f'cassure stop oblique {ob*4} BE suiveur','pilcas',k='break',lks=ob*4,exit=BT)
    return [(n,o,d) for n,o in G for d in (1,-1)]
if __name__!='__main__': raise SystemExit
if sys.argv[1:2]==['grille']:
    i,n=int(sys.argv[2]),int(sys.argv[3])
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for j,(nom,o,d) in enumerate(grille()):
            if j%n!=i-1: continue
            X={ex:joue(b,{**o,'dir':d,'back':45},ex) for ex in ('a','ra','rf')}; E=X['a']['ev']; m={k:(v['st'][0][1] if v['st'] and v['st'][0][0] in('expired','invalid') else '') for k,v in X.items()}
            T(f"{nom} ({'achat' if d>0 else 'vente'}) : {E[0] if E else m['a'] or 'rien'}",pareil_robot(E,X['ra']['ev'],o) and pareil_robot(E,X['rf']['ev'],o) and len(set(m.values()))==1 and not any(v['err'] or v['mk'] for v in X.values()) and X['a']['arm'].get('st')=='done',({k:v['ev'] for k,v in X.items()},m,X['a']['arm'],[v['err'] for v in X.values()]))
        b.close(); print(sum(R),'/',len(R))
    raise SystemExit
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); V={}
    for nom,o,d,bon in CAS:
        X={ex:joue(b,{**o,'dir':d},ex) for ex in ('a','ra','rf')}; V[nom]=X; E=X['a']['ev']; sens='achat' if d>0 else 'vente'
        T(f'{nom} ({sens}) : ce qui était prévu',bon(E),(E,X['a']['st'],X['a']['arm'])); T('… pareil avec le robot, et appli fermée puis rouverte',pareil(E,X['ra']['ev']) and pareil(E,X['rf']['ev']),{k:v['ev'] for k,v in X.items()}); T('… aucune erreur, rien ne traîne',all(not v['err'] and not v['ord'] and not v['mk'] for v in X.values()),{k:(v['err'],v['ord'],v['mk']) for k,v in X.items()})
    # la raison, avec les mêmes mots
    m=lambda nom,ex:V[nom][ex]['st'][0][1]
    for nom,mot in (('cassure trop loin','trop loin de ta ligne (60 pts, limite 40)'),('cassure, prix revenu','le prix est revenu de l’autre côté')): T(f'{nom} : la même raison, dite par l’appli ou par le robot',mot in m(nom,'a') and m(nom,'a')==m(nom,'ra')==m(nom,'rf'),[m(nom,x) for x in ('a','ra','rf')])
    # lot : le plus petit ne peut pas baisser
    for ex in ('a','rf'):
        r=joue(b,{'k':'break','fix':1,'lot':0.01,'dir':1,'pts':[[0,-30],[6,-30],[7,8],[20,8],[50,95]]},ex); T(f'plus petit lot, 8 points plus loin ({ex}) : elle part, un cinquième de risque en plus au pire',r['ev'] and r['ev'][0][6]==1 and abs(stop0(r['ev'])+40)<.3,r['ev'])
        r=joue(b,{'k':'break','fix':1,'lot':0.01,'dir':-1,'pts':[[0,-30],[6,-30],[7,30],[20,30],[50,95]]},ex); T(f'… 30 points plus loin ({ex}) : rien, et c’est dit',r['ev']==[] and 'plus petit lot' in r['st'][0][1],(r['ev'],r['st']))
    # en retard : appli rouverte 7 puis 3 minutes après la clôture M15
    P15=[[0,-30],[6,-30],[7,12],[40,14]]
    r=joue(b,{'k':'break','ut':'M15','dir':1,'pts':P15,'back':21},'f'); T('cassure M15, appli rouverte plus de 5 min après : rien, et c’est dit',r['ev']==[] and 'plus de 5 min' in r['st'][0][1],(r['ev'],r['st']))
    r=joue(b,{'k':'break','ut':'M15','dir':1,'pts':P15,'back':15},'f'); T('… moins de 5 min après : elle part',entre(12)(r['ev']),(r['ev'],r['st']))
    # depuis une fiche, stop et objectif à un prix, lot réduit : la fiche dit le vrai lot, le vrai stop de départ et le vrai risque, même si le robot a tout fait appli fermée
    for nom,ex,pts,fin in (('appli seule','a',[[0,-30],[6,-30],[7,12],[20,12],[26,8],[50,40]],0),('robot, appli rouverte, position ouverte','rf',[[0,-30],[6,-30],[7,12],[20,12],[26,8],[50,40]],0),('robot, position déjà refermée','rf',[[0,-30],[6,-30],[7,12],[20,12],[26,8],[35,90],[55,90]],1)):
        r=joue(b,{'k':'break','fix':1,'dir':1,'pts':pts,'fiche':1},ex); f=r['f']; T(f'fiche, {nom} : lot réduit, stop de la fiche, 40 de risque',f['st']=='filled' and f['ent']=='24312' and f['lot']=='0.77' and f['stop']=='24260' and abs(f['risk']-40)<.5 and (f['pnl']=='52.36' if fin else not f['pnl']),(f,r['ev'])); T('… aucune erreur',not r['err'],r['err'])
    # une position dont le pilote avait déjà été mal réglé (avant le 28/12) : son R est refait
    ctx,p,e=opened(b,'calme'); p.evaluate("""async()=>{const F=__FK,n=Date.now();F.still=true;F.px=24360;F.pos[51]={positionId:51,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-6e5,comment:'TP-app ra1 Lt05/a/a/5/1/40/0/b1,2,1/h,24300,0/-'},price:24300,stopLoss:24302,positionStatus:1};await ctSave({orSent:{ra1:{at:new Date(n-6e5).toISOString(),inst:'DAX',d:1,lot:1,sl:NaN,exit:{m:'betrail',d:1,be:1,at:2},robot:true,pil:'51'}},orPil:{51:ordPilRec({m:'betrail',d:1,be:1,at:2},1,24300,24302,'',101)}});await ordC();await ordReconcile()}"""); p.wait_for_timeout(1500)
    x=p.evaluate("()=>[CT.orPil[51].sl0,__FK.pos[51].stopLoss,!!__FK.pos[51].trailingStopLoss]"); T('ancien pilote mal réglé : 1 R redevient 40 points, le stop ne bouge pas',x==[24260,24302,False],x); T('aucune erreur',not e,e); ctx.close()
    # ordre à franchir : dit avant, envoyé avec son écart, gardé quand il est modifié ; refusé par le courtier = rien ne part sans le dire
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{__FK.still=true;settings.maxPos=99}"); OUV="ordOpen({inst:'DAX',side:1,type:'px',price:'24350',sl:'24310',tp:'24430',lot:'1',fresh:true})"; ENV="__FK.log.filter(l=>l[0]===2106).map(l=>[l[1].orderType,l[1].stopPrice,l[1].slippageInPoints||0])"
    p.evaluate(OUV); p.wait_for_timeout(1200); trois(p); w=p.evaluate("ordState(OT).warn.map(w=>w.t).join(' | ')"); T('le ticket dit l’écart maximum','saute de plus de 10 pts' in w,w); p.screenshot(path='co-saut.png'); p.evaluate("ordSend()"); p.wait_for_timeout(900); T('… envoyé avec un quart du stop',p.evaluate(ENV)==[[6,24350,1000]],p.evaluate(ENV)); T('… compté comme un ordre à franchir',p.evaluate("ordListOrds().length")==1 and 'stop' in p.evaluate("ordOrdCard(ordListOrds()[0])")); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{__FK.still=true;__FK.slimKo=true;settings.maxPos=99}"); p.evaluate(OUV); p.wait_for_timeout(1200); trois(p); p.evaluate("ordSend()"); p.wait_for_timeout(900); x=p.evaluate("[OT.state,OT.errMsg,Object.keys(__FK.ord).length,ordState(OT).warn.filter(w=>w.heavy).map(w=>w.t).join()]"); T('courtier qui refuse l’écart : rien n’est parti, et c’est dit',x[0]=='err' and 'Rien n’est parti' in x[1] and x[2]==0 and 'loin de ton prix' in x[3],x); p.screenshot(path='co-refus.png')
    p.evaluate("ordSend()"); p.wait_for_timeout(900); T('… au 2ᵉ appui (long, averti) : un seul ordre simple',p.evaluate(ENV)==[[6,24350,1000],[3,24350,0]] and p.evaluate("Object.keys(__FK.ord).length")==1,p.evaluate(ENV)); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{__FK.still=true;__FK.reject=true;settings.maxPos=99}"); p.evaluate(OUV); p.wait_for_timeout(1200); trois(p); p.evaluate("ordSend()"); p.wait_for_timeout(900); x=p.evaluate("[OT.errMsg,!!CT.noSlim]"); T('refus pour une autre raison (marge) : l’écart reste exigé','Marge' in x[0] and not x[1],x); ctx.close()
    # la monnaie du compte
    for a,c in ((None,'€'),(5,'$'),(6,'CHF')):
        ctx,p,e=opened(b,'plein'); p.evaluate("a=>{__FK.asset=a;ordDisconnect()}",a); p.evaluate("ordC()"); p.wait_for_timeout(1200); x=p.evaluate("[cuS(),opEur(60),document.querySelector('#set-lim em[data-cu]')?.textContent||document.querySelector('em[data-cu]').textContent]"); T(f'compte en {c} : partout {c}',x==[c,'60 '+c,c],x)
        if c=='$': t=p.evaluate("()=>{const o=[];for(const g of ['home','prepare','journal','evolution']){go(g);o.push(document.querySelector('#'+g).innerText)}return o.join(' ').match(/.{0,25}€.{0,10}/g)||[]}"); T('… plus aucun « € » sur les écrans',t==[],t); p.evaluate("go('home')"); p.wait_for_timeout(400); p.screenshot(path='co-dollar.png')
        T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
