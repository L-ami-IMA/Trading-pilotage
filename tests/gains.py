"""Gains protégés (89) : la ligne d'arrêt suit ses gains. Calcul refait à part, places et ordres, ligne touchée en gain (appli, puis robot appli fermée), réserve, scalp, écrans, réglage.
RACINE= python3 tests/gains.py = la version en service."""
import re,random
from base import *
_d=os.path.dirname(os.path.abspath(__file__)); _s=open(_d+'/robot6.py',encoding='utf-8').read(); exec(_s[_s.index('_d='):_s.index('\nif __name__')]); rgo=go # réserve et robot : mêmes gestes que leurs essais
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
ROOT=os.environ.get('RACINE','beta/')
nb=lambda s:' '.join(s.replace('\u00a0',' ').replace('\u202f',' ').split())
clean=lambda p:p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
MI='\n'+open(DEPOT+'/robot/miroir-test.js').read(); src=open(os.path.join(ICI,'ligne.py')).read()
ARME=re.search(r'ARME="""(.*?)"""',src,re.S).group(1).replace("d:1,lot:1}","d:1,lot:1,kind:'limit',px:24100,sl:24070}"); FERME=re.search(r'FERME="""(.*?)"""',src,re.S).group(1)
LEFT="()=>Object.values(__FK.ord).map(o=>o.orderId>200?o.limitPrice:o.orderId).sort((a,b)=>a-b)"; CM="()=>Object.values(__FK.ord).map(o=>o.tradeData.comment||'(main)').sort()"
# positions fermées : [jours avant, heure, résultat en €], 100 € de risque chacune
SEED="""async L=>{Object.assign(settings,{acctBase:'100000',riskDef:'250',loss:'750',maxPos:'3',expoStart:new Date(Date.now()-60*864e5).toISOString()});await dbPut('meta',{...settings,id:'settings'});
 const b=trades.filter(isClosed)[0]||window.__b;window.__b=b;for(const t of trades)await dbDel('trades',t.id);trades=[];
 for(const [i,[d,h,v]] of L.entries()){const x=new Date();x.setDate(x.getDate()-d);x.setHours(Math.floor(h),Math.round(h%1*60),0,0);const at=x.toISOString(),en=new Date(+x-18e5).toISOString();
 const u={...b,id:'pg'+i,tInstrument:'DAX',tDirection:'Achat',tEntryActual:'24000',tEntryFirst:'',tLotActual:'1',tLotFirst:'',tLotPlan:'1',tRisk:'100',tStop:'23900',stopInit:'23900',stopLog:[],addsLog:[],tAdds:'',tExitActual:String(24000+v),tDate:en,tExecAt:en,tExitAt:at,closedAt:at,created:en,updated:at,execBreach:[],snapshot:{preExec:true,at:en,fields:{...b.snapshot.fields,tEntryPlan:'24000',tStop:'23900',tLotPlan:'1',tRisk:'100'}},ct:null,film:null,exitm:{how:v>0?'tp':'sl'},close:{pnl:String(v),plan:window.__plan||'no'}};await dbPut('trades',u);trades.push(u)}
 dataRev++;_expoC=null;renderAll()}"""
# une autre position, ouverte puis fermée chez cTrader avec ce résultat ; `vu` : l'appli ouverte la voit
AUTRE="""async([id,v,vu])=>{const F=__FK,n=Date.now(),b={orderId:++F.nid,positionId:id,executionPrice:24310,volume:300,filledVolume:300,symbolId:101,dealStatus:2};F.deals.push({...b,dealId:++F.nid,tradeSide:1,executionTimestamp:n-3e5},{...b,dealId:++F.nid,tradeSide:2,executionTimestamp:n-1e3,closePositionDetail:{grossProfit:Math.round(v*100),swap:0,commission:0,moneyDigits:2}});if(vu){await ctSyncNow(false);await arCheck(true)}}"""
SHUT="()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});ordDisconnect();window.__shut=1}"
OPEN="async()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});await ctSave({lastSync:new Date(Date.now()-36e5).toISOString()});await ordC();await ordReconcile();await lnTick();await arCheck(true)}"
def go(p,k): p.evaluate(f"go('{k}')"); p.wait_for_timeout(450); clean(p)
def ouvre(b,sc='calme',extra='',w=412,h=915): return opened(b,sc,w,h,extra=extra,root=ROOT)
# ---------- le calcul, refait à part ----------
NIV={1:dict(d=(2,1,1/2),w=(3,2,1/2),m=(5,2,1/2),y=(8,2,2/3)),2:dict(d=(1,1,1/2),w=(2,2,1/2),m=(4,2,2/3),y=(6,2,3/4)),3:dict(d=(1,1,2/3),w=(1.5,2,2/3),m=(3,2,3/4),y=(4,2,4/5))}
U,L0=100,300
def rejoue(V,r,g,un):
    s=top=0; F=None
    for v in V:
        s+=v
        if s>top+1e-9:
            top=s
            if top>=r*un-.005: F=max(F or 0,top-max(r*un,(1-g)*top))
    return s,top,F
def attendu(L,niv,J): # J : jour de la semaine, du mois, de l'année (rang du jour d'aujourd'hui dans la période)
    C=NIV[niv]; jour=[v for d,h,v in L if d==0]; F=rejoue(jour,C['d'][0],C['d'][2],U)[2]; lim=L0
    for k,n in zip('wmy',J):
        s,t,f=rejoue([v for d,h,v in L if 0<d<n],C[k][0],C[k][2],L0)
        if f is not None: lim=min(lim,max(U/2,(s-f)/C[k][1]))
    pnl=sum(jour); place=max(0,lim-max(0,-pnl)) if F is None else max(0,min(lim-max(0,-pnl),pnl-F))
    return F,lim,place
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=ouvre(b); J=p.evaluate("()=>{const d=new Date();return [(d.getDay()+6)%7+1,d.getDate(),Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,1))/864e5+.1)+1]}")
    rnd=random.Random(7); ko=[]; nF=nC=0
    for i in range(180):
        L=[]
        for d in sorted({0,*rnd.sample(range(0,45),rnd.randint(4,26))},reverse=True):
            for h in sorted(rnd.sample(range(1,15),rnd.randint(1,3))): L.append([d,h,round((rnd.choice([-1,-1,1,1.5,2,2.6,3,4]) if i%2 else rnd.choice([1,2,3,4]) if d>5 else -1)*rnd.choice([30,60,100,100])+rnd.choice([0,0,.37]),2)])
        niv=rnd.choice([1,2,2,3]); p.evaluate("n=>{settings.pg=String(n)}",niv); p.evaluate(SEED.replace("await dbPut('trades',u);","").replace("await dbDel('trades',t.id)","0").replace("renderAll()","0").replace("await dbPut('meta',{...settings,id:'settings'});",""),L)
        a=p.evaluate("()=>{const E=exNow(),R=rsRoom();return [pgDayF(),dayStopLine(),E.free,R.room,riskCap(),dayStopLine()-dayLoss(dayStats())]}"); w=attendu(L,niv,J); nF+=w[0] is not None; nC+=w[1]<L0
        if (a[0] is None)!=(w[0] is None) or abs((a[0] or 0)-(w[0] or 0))>.02 or abs(a[1]-w[1])>.02 or any(abs(x-w[2])>.03 for x in (a[2],max(0,a[3]),max(0,a[5]))) or abs(a[4]-min(U,w[1]))>.02: ko.append((niv,a,w))
    T(f'180 historiques recalculés à part : même plancher, même ligne, même place partout ({nF} jours protégés, {nC} lignes resserrées)',not ko and nF>15 and nC>8,ko[:2])
    # le palier monte en cours de semaine : l'unité change, un plancher déjà atteint ne redescend pas
    p.evaluate("()=>{settings.pg='2';window.__plan='yes'}"); L=[[40-i,h,40 if (i+h)%3 else -20] for i in range(10) for h in (9,11)]; H=[[2,9,400],[2,11,300]]
    p.evaluate(SEED,[[d,h,v*2] for d,h,v in L]+H+[[1,10,100]]); a=p.evaluate("[expoLadder().lvl,pgUnit(Date.now()).u,pgUnit(Date.now()-60*864e5).u,pgAll().P.w.F]"); T('palier monté : l’unité suit (125 €), à partir de ce jour-là seulement',a[0]==1 and a[1]==125 and a[2]==100 and a[3] is not None,a); p.evaluate("()=>{window.__plan=''}")
    # palier monté, semaine au plus haut : la ligne entière du NOUVEAU palier, jamais « resserrée » par un droit gagné
    V=p.evaluate("()=>{const V={...pgAll(),on:true,C:PG_L[2],U:{u:125,L:375}},d=pgFrom('w',Date.now())+36e5,o=pgUnit;pgUnit=()=>({u:100,L:300});try{const D=pgFrom('d',Date.now())+864e5,a=pgCapAt({...V,A:[{ts:d,v:600}]},D),b=pgCapAt({...V,A:[{ts:d,v:600},{ts:d+1,v:-300}]},D);return [a.eur,b.eur]}finally{pgUnit=o}}"); T('… au plus haut 375 € de ligne, puis la moitié si la moitié est rendue',V==[375,187.5],V)
    # ---------- le compte : le même principe vers le bas ----------
    def solde(b,x=''): return p.evaluate("async([b,x])=>{await ctSave({deals:{},ftmo:{bal:b,at:Date.now(),eb:{},op:{},full:true,cov:Date.now(),reg:1}});if(x==='seul')settings.pg='0';else settings.pg='2';dataRev++;const c=pgCap();return [dayStopLine(),riskCap(),c&&c.k]}",[b,x])
    p.evaluate(SEED,[[3,10,-100]]); a=solde(98000); T('compte loin de la limite : rien ne change',a==[300,100,None],a); a=solde(92000); T('à 2 000 € de la limite : ligne à −200 €',a==[200,100,'a'],a); a=solde(90400,'seul'); T('à 400 €, protection des gains éteinte : 40 €, et 40 € par trade au plus',a==[40,40,'a'],a); a=solde(89900); T('limite passée : une ligne à un centime, jamais zéro (zéro = « pas de ligne »)',a==[.01,.01,'a'] and len(p.evaluate("execBreaches({id:'x',tInstrument:'DAX',tDirection:'Achat',tEntryActual:'24000',tStop:'23990',tLotActual:'1'},undefined,true)"))>=2,a); a=solde(45000); T('solde d’un autre compte : aucune règle inventée',a==[300,100,None],a)
    a=p.evaluate("async()=>{const n=Date.now();await ctSave({ftmo:undefined,deals:{9:{dealId:9,positionId:9,dealStatus:2,executionTimestamp:n-1e3,closePositionDetail:{grossProfit:0,balance:9200000,moneyDigits:2}}}});const d=new Date();d.setHours(9,0,0,0);const t={...trades[0],id:'auj',closedAt:d.toISOString(),tExitAt:d.toISOString(),ct:{posId:'9'},close:{pnl:'-100',plan:'no'}};trades.push(t);dataRev++;const r=[pgBal().v,dayStopLine()];trades.pop();dataRev++;return r}"); T('solde lu dans la dernière clôture ; la perte du jour ne resserre pas la ligne en cours de route',a==[92000,210],a)
    solde(92000); go(p,'home'); s=nb(p.inner_text('#hDial')); T('Accueil : « Compte protégé », −200 €','−200 € ligne d’arrêt' in s and 'Compte protégé' in s,s); p.tap('[data-pg]'); p.wait_for_timeout(450); s=nb(p.inner_text('.pgs')); T('… expliqué en une phrase','il restait 2 000 € avant la limite de perte FTMO' in s and '200 €' in s,s); p.screenshot(path='pg-compte.png'); p.go_back(); p.wait_for_timeout(450)
    p.evaluate("async()=>{await ctSave({ftmo:undefined,deals:{}});settings.pg='2';dataRev++}")
    # ---------- scalps et droit : préparé, le premier du jour compte ; les autres non ----------
    SC="""async L=>{window.__plan='yes';for(const t of trades)await dbDel('trades',t.id);const b={...window.__b,execBreach:[]};trades=L.map(([d,h,v,sc,plan,lot],i)=>{const x=new Date();x.setDate(x.getDate()-d);x.setHours(h,0,0,0);const at=x.toISOString(),en=new Date(+x-6e5).toISOString(),F={tInstrument:'DAX',tDirection:'Achat',tEntryPlan:'24000',tStop:'23900',tLotPlan:'1',tRisk:'100'};
      return {...b,...F,id:'sc'+i,source:sc==='nu'?'retro':'prep',tEntryActual:'24000',tEntryFirst:'',tLotActual:String(lot??1),tLotFirst:'',tStop:'23900',stopInit:'23900',stopLog:[],addsLog:[],tAdds:'',tExitActual:String(24000+v),tDate:en,tExecAt:en,tExitAt:at,closedAt:at,created:en,updated:at,ct:null,film:null,exitm:{how:'tp'},tMode:sc?'Scalping':'Day trading',scalp:sc==='zone'?{sl:100,tp:100,min:10,z:{fid:'x',lo:23990,hi:24010}}:sc==='nu'?{sl:100,tp:100,min:10}:undefined,snapshot:sc==='nu'?null:{preExec:true,at:en,fields:F},close:{pnl:String(v),plan:plan??'yes'}}});dataRev++;_expoC=null;const X=expoLadder();return [X.lvl,X.streak,X.pend.length]}"""
    q=lambda *L:p.evaluate(SC,list(map(list,L)))
    T('scalp sans fiche : neutre',q([1,9,100,'nu'])==[0,0,0]); T('scalp dans sa zone : compte, perdu aussi',q([1,9,100,'zone'])==[0,1,0] and q([1,9,-100,'zone'])==[0,1,0]); T('deux le même jour : un seul',q([1,9,100,'zone'],[1,10,100,'zone'],[1,11,100,'ticket'])==[0,1,0]); T('un par jour, trois jours : trois',q([3,9,100,'zone'],[2,9,100,'ticket'],[1,9,100,'zone'])==[0,3,0])
    T('un scalp sans fiche avant ne prend pas la place du préparé',q([1,8,100,'nu'],[1,9,100,'zone'])==[0,1,0]); T('trop petite mise : sans effet, et elle ne prend pas la place',q([1,8,100,'zone','yes',.2],[1,9,100,'zone'])==[0,1,0]); T('il compte dans les deux sens : plan pas suivi = compteur à zéro',q([3,9,100,None],[2,9,100,'zone','no'])==[0,0,0]); T('… mais pas le deuxième du jour',q([3,9,100,None],[2,9,100,'zone'],[2,10,100,'zone','no'])==[0,2,0]); T('bilan pas fait : il attend, comme un trade',q([0,9,100,'zone',''])==[0,0,1])
    a=q(*[[21-i,9,60,'zone'] for i in range(20)]); T('20 jours de scalps préparés et propres : un palier',a==[1,0,0],a); p.evaluate("()=>{window.__plan=''}")
    # la promesse, jour après jour
    X=p.evaluate("""()=>{const bad=[];let n=0;for(const lv of [1,2,3]){const C=PG_L[lv];for(let g=0;g<400;g++){let r=g*7919+lv;const rn=()=>(r=(r*48271)%2147483647)/2147483647,V=[];let F=null,top=0,s=0,U={u:100,L:300};
      for(let d=0;d<5;d++){const A=V.slice(),R=pgRun(A,0,1e15,C.w),line=R.F===null?300:Math.max(50,Math.min(300,(R.v-R.F)/C.w.n));if(lv<3&&R.F!==null&&Math.abs(R.v-R.top)<.01&&line<299.9)bad.push(['au plus haut, ligne entière',lv,R]);let day=0;for(let k=0;k<3;k++){const room=Math.min(100,line+Math.min(0,day));if(room<1)break;const v=rn()<.45?room*(1+2*rn()):-room;day+=v;V.push({ts:V.length+1,v})}
       const Q=pgRun(V,0,1e15,C.w);if(F!==null&&(Q.F===null||Q.F<F-.01))bad.push(['le plancher a reculé',lv,F,Q]);F=Q.F;n++;if(lv===2&&Q.F!==null&&Q.v<-.01)bad.push(['semaine protégée finie en perte',Q])}}}return [n,bad.slice(0,3)]}""")
    T(f'{X[0]} jours tirés au hasard : le plancher ne recule jamais, la ligne est entière au plus haut, une semaine protégée ne finit pas en perte',not X[1],X[1])
    # ---------- les écrans disent la même chose ----------
    p.evaluate("()=>{settings.pg='2'}"); p.evaluate(SEED,[[2,10,-100],[0,10,80]]); go(p,'home'); s=nb(p.inner_text('#hDial')); T('petit gain : rien ne change, la ligne reste à −300 €','−300 €' in s and 'Gains protégés' not in s,s)
    p.evaluate(SEED,[[0,10,250]]); go(p,'home'); s=nb(p.inner_text('#hDial')); T('+250 € : la ligne monte à +125 €, 125 € disponibles','+125 € ligne d’arrêt' in s and '125 € disponibles' in s and 'Gains protégés Jour' in s and 'Stop' not in s,s)
    p.tap('[data-hm-info]'); p.wait_for_timeout(350); s=nb(p.inner_text('#hDial')); T('… le détail dit d’où elle vient','montée avec tes gains : +250 € au plus haut' in s and '1 stop plein' in s and 'perdu' not in s,s); p.tap('[data-hm-info]')
    p.tap('[data-pg]'); p.wait_for_timeout(450); s=nb(p.inner_text('.pgs')); T('la feuille : quatre périodes, plancher ou seuil','Jour plancher +125 €' in s and 'Semaine dès +600 €' in s and 'Mois dès +1 200 €' in s and 'Année dès +1 800 €' in s,s); T('… tient sans défiler',p.evaluate("(()=>{const x=document.querySelector('.pgs .nx-p');return x.scrollHeight<=x.clientHeight+1})()")); p.screenshot(path='pg-feuille.png'); p.go_back(); p.wait_for_timeout(450); T('« retour » la ferme, et rien d’autre',p.locator('.pgs').count()==0 and p.evaluate('curPage')=='home')
    p.evaluate(SEED,[[0,10,250],[0,11,-125]]); go(p,'home'); s=nb(p.inner_text('#home')); T('revenu au plancher : journée finie, et ce qu’il garde','tu gardes +125 €' in s and 'Plus d’entrée aujourd’hui' in s and 'disponibles' not in s,s[:500]); T('… pas de « reprendre la main », pas de gage : il a gagné',not p.evaluate('dayOverInfo().length') and not p.evaluate('gageTriggered().length')); p.screenshot(path='pg-touche.png')
    W=[[2,9,300],[2,11,300],[1,9,300],[1,10,-100],[1,11,-100],[1,12,-100]]; p.evaluate(SEED,W); go(p,'home'); s=nb(p.inner_text('#hDial')); T('semaine rognée : ligne resserrée à −150 €, rien d’arrêté','−150 € ligne d’arrêt' in s and 'Ligne d’arrêt resserrée' in s and '100 € max par trade' in s and p.evaluate("nextAction().tone")!='bad',s)
    T('… au minimum, une demi-position',p.evaluate("()=>{trades.forEach(t=>{if(Number(t.close.pnl)<0)t.close.pnl='-190'});dataRev++;return [dayStopLine(),riskCap()]}")==[50,50],p.evaluate("[dayStopLine(),riskCap()]"))
    p.evaluate(SEED,W+[[0,9,-100]]); T('… 100 € perdus sur 150 : 50 € de place',abs(p.evaluate('exNow().free')-50)<.01); p.evaluate(SEED,W+[[0,9,-150]]); T('… 150 € perdus : fini, sans gage (la vraie perte max n’est pas touchée)',p.evaluate("nextAction().tone")=='bad' and not p.evaluate('gageTriggered().length'))
    p.evaluate(SEED,W); go(p,'evolution'); p.evaluate("document.querySelector('[data-etab=stats]').click()"); p.wait_for_timeout(600); s=nb(p.inner_text('#evPg')); T('Évolution : même phrase, mêmes chiffres','Semaine plancher +300 €' in s and '+600 € maintenant, +900 € au plus haut' in s and 'resserrée à −150 €' in s,s)
    for w in (412,360,320):
        p.set_viewport_size({'width':w,'height':760}); p.wait_for_timeout(200); T(f'{w} px : rien ne déborde',p.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#evPg .pg-t')].every(x=>x.scrollWidth<=x.clientWidth+1)"))
    p.set_viewport_size({'width':412,'height':915})
    # ---------- une entrée dans la place, une entrée au-delà ----------
    p.evaluate(SEED,[[0,10,150]]); B=lambda lot,d=0:p.evaluate("([l,d])=>execBreaches({id:'x',tInstrument:'DAX',tDirection:'Achat',tEntryActual:'24000',tStop:String(23900-d),tLotActual:String(l)},undefined,true)",[lot,d])
    T('+150 € : un stop plein tient, même avec 3 points de glissement',not B(1) and not B(1,3),(B(1),B(1,3))); p.evaluate(SEED,[[0,10,150],[0,11,-60]]); x=B(1); T('… après −60 €, il ne tient plus : écart, avec sa raison',any('montée à +50 € avec tes gains' in nb(t) for t in x),x); T('… 0,4 lot tient',not B(.4),B(.4))
    p.evaluate("t0=>{window.__x=1}",0); y=p.evaluate("()=>{const h=new Date();h.setHours(9,0,0,0);return execBreaches({id:'x',tInstrument:'DAX',tDirection:'Achat',tEntryActual:'24000',tStop:'23900',tLotActual:'1'},+h)}"); T('saisie après coup, entrée AVANT le gain : pas jugée avec la ligne montée plus tard',not any('montée' in t for t in y),y)
    # ---------- réglage ----------
    go(p,'backup'); p.evaluate("setGo('pg')"); p.wait_for_timeout(700); s=nb(p.inner_text('#set-pg')); T('réglage : ses montants écrits','+100 €' in s and '+600 €' in s and '+1 200 €' in s and '+1 800 €' in s and 'Équilibrée' in s,s)
    p.tap('[data-pg-v="3"]'); p.wait_for_timeout(200); s=nb(p.inner_text('#setDock')); T('plus serré : tout de suite','Tout de suite' in s and 'équilibrée → serrée' in s,s); p.tap('#saveSettings'); p.wait_for_timeout(700); T('… enregistré',p.evaluate("settings.pg")=='3')
    p.tap('[data-pg-v="0"]'); p.wait_for_timeout(200); s=nb(p.inner_text('#setDock')); T('éteindre : demain, avec une raison','Demain' in s and 'serrée → éteinte' in s,s); p.tap('#saveSettings'); p.wait_for_timeout(500); T('… la raison est demandée, la règle tient',p.locator('#sWhy').count()==1 and p.evaluate("settings.pg")=='3'); p.tap('[data-st-keep]'); p.wait_for_timeout(500); T('… « Garder ma règle » remet Serrée',p.evaluate("$('sPg').value")=='3')
    p.evaluate("()=>{settings.pg='0';dataRev++}"); p.evaluate(SEED,[[0,10,250]]); go(p,'home'); s=nb(p.inner_text('#hDial')); T('éteinte : tout comme avant','−300 €' in s and 'Gains protégés' not in s and p.evaluate("[pgDayF(),pgCap(),exNow().free]")==[None,None,300],s); T('aucune erreur (écrans)',not e,e); ctx.close()

    # ---------- vrais ordres : ligne montée, puis touchée, appli ouverte ----------
    def live(extra='',robot=False):
        ctx,p,e=ouvre(b,'live',extra); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}"); p.evaluate("()=>patchSettings({maxPos:'6'})"); p.evaluate("async()=>{for(const t of trades.filter(isClosed))await dbDel('trades',t.id);trades=trades.filter(t=>!isClosed(t));dataRev++}")
        if robot: p.evaluate("()=>__RB.start()"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(700)
        return ctx,p,e
    ctx,p,e=live(); p.evaluate(ARME); p.wait_for_timeout(800); p.evaluate(FERME,240); p.wait_for_timeout(8000); T('+240 € encaissés : ligne à +120 €, ce qui attend reste armé',p.evaluate("pgDayF()")==120 and p.evaluate(LEFT)==[77,79,24150,24500],(p.evaluate("pgDayF()"),p.evaluate(LEFT)))
    p.evaluate(AUTRE,[5002,-119,True]); p.wait_for_timeout(1500); T('un euro au-dessus : rien ne bouge',p.evaluate(LEFT)==[77,79,24150,24500],p.evaluate(LEFT)); p.evaluate(AUTRE,[5003,-1,True]); p.wait_for_timeout(2500); T('pile dessus : les trois entrées sont retirées, pas l’ordre posé ailleurs',p.evaluate(LEFT)==[79],p.evaluate(LEFT)); go(p,'home'); s=nb(p.inner_text('#hWatch')); T('… l’Accueil le dit, et ce qu’il garde','Ligne d’arrêt touchée' in s and 'tu gardes +120 €' in s,s); T('aucune erreur (ligne)',not e,e); ctx.close()

    # ---------- ticket : pas la place pour ce lot ----------
    ctx,p,e=live(); p.evaluate(FERME,150); p.wait_for_timeout(7000); p.evaluate(AUTRE,[5002,-60,True]); p.wait_for_timeout(1200); T('place : 40 €',abs(p.evaluate("rsRoom().room")-40)<.01,p.evaluate("rsRoom().room"))
    p.evaluate("()=>{settings.lossPause='0';ordOpen({inst:'DAX',side:1,type:'mkt',sl:'24210',tp:'24500',lot:'1',fresh:true})}"); p.wait_for_timeout(1200); trois(p); p.wait_for_timeout(200); s=nb(p.inner_text('#orWarn')); T('ticket : dit où finirait la journée, et propose le lot qui tient','sous ta ligne d’arrêt (+50 €)' in s and re.search(r'Lot 0,\d+',s),s); p.screenshot(path='pg-ticket.png')
    p.tap('#orWarn [data-or=fit]'); p.wait_for_timeout(400); X=p.evaluate("(()=>{const X=ordState(OT);return [X.lot,X.risk,X.warn.filter(w=>w.room).length]})()"); T('un toucher : le plus gros lot qui tient, plus d’alerte de place',35<X[1]<=40.5 and X[2]==0,X); T('aucune erreur (ticket)',not e,e); ctx.close()

    # ---------- robot v10, appli fermée ----------
    ctx,p,e=live(MI,True); p.evaluate(ARME); p.wait_for_timeout(900); p.evaluate(FERME,240); p.wait_for_timeout(8000); p.evaluate("()=>arMark()"); p.wait_for_timeout(500); M=[c for c in p.evaluate(CM) if c.startswith('TP-ligne')]; T('consigne du robot : −120, donc « arrêter quand il reste 120 € »',len(M)==1 and M[0].startswith('TP-ligne -120,'),M)
    p.evaluate(SHUT); rt=lambda n=3:(p.evaluate("n=>{for(let i=0;i<n;i++)__RB.tick()}",n),p.wait_for_timeout(250)); rt(); k=lambda:[c for c in p.evaluate(CM) if c.startswith('TP-app')]; T('appli fermée, au-dessus du plancher : il garde tout',len(k())==3,p.evaluate(CM))
    p.evaluate(AUTRE,[5002,-60,False]); rt(); T('… encore au-dessus : pareil',len(k())==3,p.evaluate(CM)); p.evaluate(AUTRE,[5003,-65,False]); rt(4); T('… passé dessous, toujours en gain : il retire tout seul',k()==[] and p.evaluate("Object.keys(__FK.pos).length")==0,p.evaluate(CM))
    p.evaluate(OPEN); p.wait_for_timeout(2500); go(p,'home'); s=nb(p.inner_text('#hWatch')); T('au retour : dit que le robot l’a fait','Le robot s’en est chargé appli fermée' in s,s); T('aucune erreur (robot)',not e,e); ctx.close()

    # ---------- réserve, robot v10 : un jour protégé, c'est l'appli qui la tient (robot v11 : robot11.py) ----------
    ctx,p,e=rgo(b,extra='\nwindow.__RB_V10=1;'); i=put(p,24230,24130,24430,1); T('avant tout gain : confiée au robot, comme avant',chez(p) and 'Le robot l’armera' in say(p,i),say(p,i)); n0=new(p)
    def sync(): p.evaluate("async()=>{await ctSyncNow(false);await ordReconcile();await opRun();RS.C=null}"); p.wait_for_timeout(900)
    ferm(p,901,200); sync(); T('un gain de 200 € : ligne à +100 €, la place se compte de là',p.evaluate("pgDayF()")==100 and p.evaluate("rsRoom().room")<0,p.evaluate("[pgDayF(),rsRoom().room]")); T('… l’appli reprend l’entrée au robot, et retire son autorisation',att(p,lambda:res(p)==[] and pl(p)==[] and st(p)==['res'],20000),(res(p),pl(p),st(p))); rb(p,6); T('… le robot ne peut plus rien armer',app(p)==[] and p.evaluate("Object.keys(__FK.pos).length")==2); T('… c’est dit : appli ouverte','Elle s’armera seule ensuite' in say(p,i) and 'obot' not in say(p,i),say(p,i))
    maj(p,"__FK.pos[902].stopLoss=24295;__FK.pos[903].stopLoss=24300"); T('les deux autres à break even : 100 € de place, elle s’arme seule',att(p,lambda:st(p)==['armed'],20000) and app(p)==[[24230,24130]],(st(p),app(p),p.evaluate("[rsRoom().room,RS.err]"))); tick(p,4); rb(p,4); T('… un seul ordre',len(app(p))==1 and new(p)==n0+1,(app(p),new(p)))
    ferm(p,903,-40); sync(); T('40 € rendus : plus que 60 de place, elle retourne en réserve',att(p,lambda:st(p)==['res'] and app(p)==[],20000),(st(p),app(p),p.evaluate("rsRoom().room"))); ferm(p,902,-60); sync(); p.evaluate("()=>{settings.lossPause='0'}"); tick(p,4); T('au plancher : plus rien ne s’arme, et c’est dit',app(p)==[] and 'tu gardes +100 €' in say(p,i),say(p,i)); T('aucune erreur (réserve)',not e,e); ctx.close()
    # ---------- scalp : au plancher, refusé, et c'est dit ----------
    ctx,p,e=live(); p.evaluate(FERME,150); p.wait_for_timeout(7000); p.evaluate(AUTRE,[5002,-100,True]); p.wait_for_timeout(1200); s=p.evaluate("()=>{settings.lossPause='0';const no=scNo({inst:'DAX',side:1,scalp:{sl:5,tp:8,min:10},spec:OR.spec[101],fid:''},{S:OR.spec[101],q:ordQuote(101),ref:24310,lot:.1,risk:.5,cap:100,miss:[],warn:[]});return no&&no.t}"); T('scalp : refusé avec la même phrase',s and 'tu gardes +50 €' in nb(s),s); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}'); sys.exit(0 if all(R) else 1)
