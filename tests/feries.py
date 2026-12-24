"""Jours fermés : le dessin d'une oblique, le prix des ordres et le robot comptent le même temps. (24/12, défaut trouvé en préparant la v5)"""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
MI='\n'+open(DEPOT+'/robot/miroir-test.js').read()
H=36e5; D=864e5
# un jour ouvré de la semaine, entièrement fermé, il y a k jours (UTC)
JOUR="""k=>{const D=864e5;let t=Math.floor(Date.now()/D)*D-k*D;while([0,5,6].includes(new Date(t).getUTCDay()))t-=D;return [t,t+D]}"""
PO="""()=>{const d=CV.drAll.DAX[0],g=cvSegPx(d),n=CV.bars.length;return [1,8,30].map(k=>{const b=CV.bars[n-1-k],x=cvX(n-1-k);return [b.t,cvPy(g.ay+(g.by-g.ay)*(x-g.ax)/(g.bx-g.ax)),lnAt(d,b.t,'DAX')]})}"""
SCHED="()=>ctSave({cvSyms:{DAX:{id:101,name:'GER40.cash',digits:2,sched:[1,2,3,4,5].map(d=>[d*86400+3600,d*86400+82800]),tz:'Europe/Berlin',sv:1}}})"
def go(b,extra=''):
    ctx,p,e=opened(b,'calme',extra=extra); p.evaluate("()=>{localStorage.cvTips=9;__FK.still=true}"); return ctx,p,e
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for sched in (False,True):
        nm='horaires cTrader' if sched else 'sans horaires'
        ctx,p,e=go(b)
        if sched:
            p.evaluate(SCHED)
            # le faux serveur ne cote que pendant ces horaires
            p.evaluate("()=>{const S=__FK,n=Date.now(),D=864e5;S.shut=[];for(let t=Math.floor(n/D)*D-420*D;t<n+30*D;t+=D){const off=cvTzOff('Europe/Berlin',t+D/2),w=new Date(t).getUTCDay();if(w>=1&&w<=5){S.shut.push([t-off,t-off+3600e3],[t-off+23*3600e3,t-off+D])}else S.shut.push([t-off,t-off+D])}}")
        f=p.evaluate(JOUR,3); g=p.evaluate(JOUR,9)
        p.evaluate("()=>chartOpen()"); p.wait_for_timeout(900)
        DR="""([s,ut])=>{const B=CV.bars,n=B.length,A=B[n-1-230],C=B[n-1-200];CV.drAll={DAX:[{id:'z',type:'seg',ut:'H1',ext:1,at:new Date(A.t).toISOString(),a:{t:A.t,p:23000},b:{t:C.t,p:23000+s*30}}]};cvDirty()}"""
        p.evaluate("()=>cvSet('DAX','H1')"); p.wait_for_timeout(700); p.evaluate(DR,[5,'H1']); p.wait_for_timeout(300)
        a=p.evaluate(PO); BASE={}
        for u in ('M15','H3','D1'): p.evaluate("u=>{CV.bars=[];CV.ut='';return cvSet('DAX',u)}",u); p.wait_for_timeout(800); BASE[u]=max(abs(q[1]-q[2]) for q in p.evaluate(PO)[:2])
        p.evaluate("u=>{CV.bars=[];CV.ut='';return cvSet('DAX',u)}",'H1'); p.wait_for_timeout(800)
        T(f'{nm}, semaine normale : le dessin et l’ordre au même prix',max(abs(x[1]-x[2]) for x in a)<3,a)
        p.evaluate("L=>{__FK.shut=[...(__FK.shut||[]),...L];CV.bars=[]}",[f,g]); p.evaluate("()=>cvLoad()"); p.wait_for_timeout(900)
        a2=p.evaluate(PO); T(f'{nm}, deux jours fermés : toujours au même prix',max(abs(x[1]-x[2]) for x in a2)<3,a2); T('… et la ligne a bien reculé d’autant',a[0][2]-a2[0][2]>50,(a[0],a2[0]))
        iv=p.evaluate("()=>Object.values(CT.cvOff).map(x=>x.iv.length)"); T('jours fermés gardés (pas un par nuit)',iv and iv[0]<40,iv)
        for u in ('M15','H3','D1'):
            p.evaluate("u=>{CV.bars=[];CV.ut='';return cvSet('DAX',u)}",u); p.wait_for_timeout(900); x=p.evaluate(PO); y=max(abs(q[1]-q[2]) for q in x[:2]); T(f'{nm}, {u} : pas plus d’écart qu’une semaine normale',y<BASE[u]+(3 if u=='M15' else 12),(y,BASE[u],x))
        p.reload(); p.wait_for_timeout(1500); w=p.evaluate("()=>Object.values(CT.cvOff).map(x=>x.iv.map(i=>i.map(t=>new Date(t).toISOString().slice(0,16))))"); T('gardés après redémarrage',w and len(w[0])>=2,(w,iv))
        T(f'aucune erreur ({nm})',not e,e); ctx.close()
    # une ligne vieille de huit mois : les jours viennent des bougies D1, même si le graphique ne les a pas chargés
    ctx,p,e=go(b); f=p.evaluate(JOUR,150); p.evaluate("f=>{__FK.shut=[f]}",f); p.evaluate("()=>chartOpen()"); p.wait_for_timeout(800)
    p.evaluate("()=>{const n=Date.now(),D=864e5;CV.drAll={DAX:[{id:'v',type:'seg',ut:'D1',ext:1,at:new Date(n).toISOString(),a:{t:n-240*D,p:22000},b:{t:n-200*D,p:22400}}]}}"); q=lambda:p.evaluate("()=>lnAt(CV.drAll.DAX[0],Date.now(),'DAX')"); x0=q(); p.evaluate("()=>fmFor('DAX',CV.drAll.DAX[0])"); p.wait_for_timeout(300); x1=q(); T('vieille ligne : son jour fermé est retrouvé sans ouvrir le D1',9<x0-x1<16,(x0,x1)); n=p.evaluate("__FK.log.filter(l=>l[0]===2137).length"); p.evaluate("()=>fmFor('DAX',CV.drAll.DAX[0])"); T('… et pas redemandé à chaque fois',p.evaluate("__FK.log.filter(l=>l[0]===2137).length")==n); ctx.close()
    # marché fermé en ce moment (férié en cours), puis réouverture
    ctx,p,e=go(b); p.evaluate("()=>{const n=Date.now();__FK.shut=[[n-9*36e5,n+36e5]]}"); p.evaluate("()=>{const n=Date.now();CV.drAll={DAX:[{id:'v',type:'seg',ut:'H1',ext:1,at:new Date(n).toISOString(),a:{t:n-60*36e5,p:24000},b:{t:n-40*36e5,p:24100}}]};window.P0=lnAt(CV.drAll.DAX[0],n-9*36e5,'DAX')}"); p.evaluate("()=>fmFor('DAX',CV.drAll.DAX[0])"); p.wait_for_timeout(200); w=p.evaluate("new Date().getUTCDay()"); r=p.evaluate("()=>[P0,lnAt(CV.drAll.DAX[0],Date.now(),'DAX')]"); T('férié en cours : la ligne attend, elle ne monte pas',w in (0,6) or abs(r[0]-r[1])<6,r)
    p.evaluate("()=>{const n=Date.now();__FK.shut=[];FJ.done={}}"); p.evaluate("()=>fmFor('DAX',CV.drAll.DAX[0])"); p.wait_for_timeout(200); T('les bougies reviennent : le temps repart',w in (0,6) or p.evaluate("()=>lnAt(CV.drAll.DAX[0],Date.now(),'DAX')")-r[1]>20); T('aucune erreur (férié en cours)',not e,e); ctx.close()
    # fériés annoncés par cTrader : le dessin à venir les saute ; une bougie les contredit = elle gagne
    ctx,p,e=go(b); p.evaluate(SCHED); f=p.evaluate("()=>{const D=864e5;let t=Math.floor(Date.now()/D)*D+2*D;while([0,6].includes(new Date(t).getUTCDay()))t+=D;return t}"); pas=p.evaluate(JOUR,3)[0]
    p.evaluate("([f,q])=>{__FK.hol=[{holidayId:1,name:'Noël',scheduleTimeZone:'Europe/Berlin',holidayDate:f/864e5,isRecurring:false},{holidayId:2,name:'Faux',scheduleTimeZone:'Europe/Berlin',holidayDate:q/864e5,isRecurring:false}]}",[f,pas]); p.evaluate("()=>chartOpen()"); p.wait_for_timeout(700); p.evaluate("()=>cvSet('DAX','H1')"); p.wait_for_timeout(1200)
    r=p.evaluate("f=>{const off=cvTzOff('Europe/Berlin',f+432e5),a=f-off,b=a+864e5,L=[];for(let j=1;j<140;j++){const t=cvFut(j);if(t>=a&&t<b)L.push(new Date(t).toISOString())}return [L,lnOpenMs(a,b,'DAX')]}",f); T('férié annoncé : aucune bougie à venir ce jour-là',r[0]==[] and r[1]<6e4,r); T('annoncé mais coté quand même : les bougies ont raison',p.evaluate("q=>lnOpenMs(q,q+864e5,'DAX')",pas)>20*H)
    h=p.evaluate("()=>[fmHol({holiday:[{holidayDate:Date.UTC(2020,11,25)/864e5,isRecurring:true,scheduleTimeZone:'Europe/Berlin'}]},Date.UTC(2026,11,24)).map(x=>new Date(x[0]).toISOString()),fmHol({scheduleTimeZone:'UTC',holiday:[{holidayDate:Date.UTC(2026,11,31)/864e5,startSecond:50400,endSecond:86400}]},Date.UTC(2026,11,24))[0].map(x=>new Date(x).toISOString())]"); T('férié annuel, et demi-journée',h==[['2026-12-24T23:00:00.000Z','2027-12-24T23:00:00.000Z'],['2026-12-31T14:00:00.000Z','2027-01-01T00:00:00.000Z']],h); T('aucune erreur (annoncés)',not e,e); ctx.close()
    # l'ordre part au prix dessiné ; le robot aussi, appli fermée ensuite
    ctx,p,e=go(b,MI); f=p.evaluate(JOUR,2); p.evaluate("f=>{__FK.shut=[f];__FK.week=1;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}",f); p.evaluate("()=>{__RB.start();return ordC().then(()=>ordReconcile())}"); p.wait_for_timeout(500)
    r=p.evaluate("""async()=>{const n=Date.now(),H=36e5,t0=__FK.bars(9,0,n).at(-160).t;CV.drAll={DAX:[{id:'z',type:'seg',ut:'H1',ext:1,at:new Date(n).toISOString(),a:{t:t0,p:23700},b:{t:t0+20*H,p:23800}}]};const z=await fmFor('DAX',CV.drAll.DAX[0]),e=24200-lnAt(CV.drAll.DAX[0],Date.now(),'DAX');CV.drAll.DAX[0].a.p+=e;CV.drAll.DAX[0].b.p+=e;return fmFor('DAX',CV.drAll.DAX[0]).then(()=>lnAt(CV.drAll.DAX[0],Date.now(),'DAX'))}""")
    ST="""async()=>{const n=Date.now(),d=CV.drAll.DAX[0],s={sid:'q',inst:'DAX',symId:101,did:'z',geo:lnCopy(d),kind:'touch',ut:'H1',minN:0,exp:n+72*36e5,side:1,lot:1,slD:30,tpD:60,exit:{m:'tp',d:1,be:1,at:2},fid:'',slD0:30,state:'wait',phase:'',orderId:'',cid:'',ordPx:NaN,at:new Date(n).toISOString(),armT:n,msg:''};await ctSave({orLines:{q:s}});await lnRobotPlace(s)}"""
    p.evaluate(ST); p.wait_for_timeout(500); p.evaluate("()=>{for(let i=0;i<2;i++)__RB.tick()}"); o=p.evaluate("()=>Object.values(__FK.ord).filter(o=>/^TP-app/.test(o.tradeData.comment)).map(o=>o.limitPrice)"); T('robot : l’ordre est posé sur la ligne dessinée',len(o)==1 and abs(o[0]-r)<1.5,(o,r))
    # un jour férié APRÈS l'armement : le robot le voit seul dans ses bougies
    q=p.evaluate("""()=>{const c=Object.values(__FK.ord).find(o=>/^TP-app/.test(o.tradeData.comment)).tradeData.comment,n=Date.now(),L=__RB.ParseLine(c),D=864e5;let o=L.ArmT+20*36e5;while([0,5,6].includes(new Date(o).getUTCDay())||[0,6].includes(new Date(o+864e5).getUTCDay()))o+=D;const now=o+40*36e5;__FK.shut.push([o,o+D]);const a=__RB.LineAt(L,now);L.Shut=__RB.Shut(L,now);return [a,__RB.LineAt(L,now),L.Slope,L.Shut.length,__RB.OpenMs(L.ArmT,now,{...L,Shut:null})/36e5,__RB.OpenMs(L.ArmT,now,L)/36e5]}"""); T('férié après l’armement : le robot l’enlève aussi',abs((q[0]-q[1])/q[2]-(q[4]-q[5]))<.1 and q[4]-q[5]>=2,q)
    T('aucune erreur (robot)',not e,e); ctx.close(); b.close(); print(f'{sum(R)}/{len(R)}')
