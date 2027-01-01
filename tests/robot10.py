"""Robot v10 : la fin d'un biseau à la minute près, pour une entrée à un prix en réserve dont le stop est posé dessus. Le marché rejoué (entrées sur une ligne) est dans `biseau.py`.
L'heure de fin est écrite dans son plan, tenue par cTrader quand le robot arme ou ramène l'ordre ; biseau déplacé = nouvelle heure. Robot v9 : l'appli garde l'entrée."""
from base import *
_d=os.path.dirname(os.path.abspath(__file__)); _s=open(_d+'/robot6.py',encoding='utf-8').read(); exec(_s[_s.index('_d=os.path'):_s.index('\nif __name__')])
# biseau : bords 24250 et 24130 il y a 20 h, sa pointe dans `m` minutes, vers 24140
BIS="""async m=>{const n=Date.now(),H=36e5,T=n+m*6e4,y=(p,t)=>p+(24140-p)*(t-(n-20*H))/(T-(n-20*H)),t1=n-2*H;await cvDrLoad();const d={id:'bi',type:'tri',ut:'H1',at:new Date(n-9e8).toISOString(),ok:1,a:{t:n-20*H,p:24250},b:{t:t1,p:y(24250,t1)},c:{t:n-20*H,p:24100},d:{t:t1,p:y(24100,t1)}};CV.drAll={...CV.drAll,DAX:[...(CV.drAll.DAX||[]).filter(x=>x.id!=='bi'),d]};cvDrSave()}"""
LIE="()=>{const ok=lkSet(OT,'sl',lnFind('bi#1',cvDrList(),'DAX'));ordRenderNew();ordCalc();return ok}"
FINT="Math.floor(lnEnd(cvEdges(CV.drAll.DAX.find(d=>d.id==='bi'))[1],'DAX')/6e4)"
EXP="Object.values(__FK.ord).filter(o=>/^TP-app .* R[\\d.]+$/.test(o.tradeData.comment||'')).map(o=>Math.floor((o.expirationTimestamp||0)/6e4))"
def pose(p,m,px=24230):
    p.evaluate("async()=>{await cvSet('DAX','H1')}"); p.wait_for_timeout(600); p.evaluate(BIS,m); tk(p,px,24130,24430,1); r=p.evaluate(LIE); p.wait_for_timeout(300); p.evaluate("rsPut()"); p.wait_for_function("OT&&OT.state==='done'",timeout=8000); i=p.evaluate("OT.res.id"); p.evaluate("ordClose()"); p.wait_for_timeout(100); return i
if __name__!='__main__': raise SystemExit
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for m in (25,140):
        n=f'biseau fini dans {m} min : '; ctx,p,e=go(b); i=pose(p,m); T(n+'confiée au robot',chez(p),(p.evaluate("rsAll()"),p.evaluate("RS.err"))); f=p.evaluate(FINT); x=res(p); T(n+'l’heure est dans son plan, en 100 caractères',len(x)==1 and len(x[0][5])<=100 and p.evaluate("c=>parseInt(/ P=(\\S+)/.exec(c)[1].split(',')[6],36)",x[0][5])==f,(x,f)); T(n+'cTrader la connaît aussi',p.evaluate(EXP)==[f],(p.evaluate(EXP),f))
        ferme(p); p.evaluate("()=>{%s}"%BE); rb(p,3); x=res(p); T(n+'armée appli fermée, elle garde son heure',len(x)==1 and x[0][1]==24230 and p.evaluate(EXP)==[f],(x,p.evaluate(EXP),f,p.evaluate(LOG))); p.evaluate("()=>{%s}"%PRIS); rb(p,3); T(n+'ramenée en réserve, elle la garde encore',res(p)[0][0]==.3 and p.evaluate(EXP)==[f],(res(p),p.evaluate(EXP)))
        p.evaluate("t=>{__dt+=t}",(m-1)*6e4); p.evaluate("()=>{%s}"%REND); rb(p,3); T(n+'une minute avant, toujours là',len(res(p))==1,(res(p),p.evaluate(LOG))); p.evaluate("()=>{__dt+=125e3}"); rb(p,3); T(n+'une minute après, retirée',res(p)==[],(res(p),p.evaluate(LOG)))
        p.evaluate("()=>{window.__T=[];const t=toast;toast=(m,...a)=>{__T.push(m);return t(m,...a)}}"); ouvre(p); p.wait_for_timeout(1500); tick(p,3); T(n+'l’appli dit pourquoi, et ne renvoie rien',any('est fini' in t for t in p.evaluate("__T")) and p.evaluate("rsList().length")==0 and new(p)==1,(p.evaluate("__T"),p.evaluate("rsAll()"),new(p))); fin(e,ctx)
    # biseau déplacé pendant qu'elle est chez le robot
    ctx,p,e=go(b); i=pose(p,140); chez(p); f=p.evaluate(FINT); p.evaluate(BIS,300); g=p.evaluate(FINT); T('biseau déplacé : nouvelle heure dans le plan',att(p,lambda:p.evaluate(EXP)==[g]) and g>f+100 and len(res(p))==1,(p.evaluate(EXP),f,g)); fin(e,ctx)
    # robot v9 : il ne connaît pas l'heure de fin, l'appli la garde
    ctx,p,e=go(b,extra='\nwindow.__RB_V9=1;'); i=pose(p,140); tick(p,4); T('robot v9 : rien ne lui est confié, l’appli s’en occupe',res(p)==[] and len(p.evaluate("rsList()"))==1,(res(p),p.evaluate("rsAll()"))); T('… et l’appli demande la version 11','version 11' in p.evaluate("ordRobotHtml()")); fin(e,ctx)
    # sans biseau : le plan ne change pas
    ctx,p,e=go(b); put(p,24230,24130,24430,1); chez(p); T('sans biseau : aucun champ en plus',len(res(p)[0][5].split(' P=')[1].split(' ')[0].split(','))==6 and p.evaluate(EXP)==[0],(res(p),p.evaluate(EXP))); T('robot à jour : rien à mettre à jour','Mise à jour' not in p.evaluate("ordRobotHtml()")); fin(e,ctx)
    # une entrée sur ligne confiée à la v10, puis un robot v9 qui revient : il ne sait pas lire la durée, l'appli reprend
    ctx,p,e=go(b,P=[]); p.evaluate("async()=>{await cvSet('DAX','H1')}"); p.wait_for_timeout(600); p.evaluate(BIS,80); ligne(p,'z1',24230,'touch',1,60,1); p.evaluate("()=>{lkSet(OT,'sl',lnFind('bi#1',cvDrList(),'DAX'));ordRenderNew();ordCalc()}"); r=p.evaluate("lnArm(OT,ordState(OT)).then(()=>'ok',e=>String(e))"); p.wait_for_timeout(1500)
    LG="Object.values(__FK.ord).map(o=>o.tradeData.comment||'').filter(c=>/^TP-app \\S+ L/.test(c))"; x=p.evaluate(LG); S="Object.values(CT.orLines||{}).map(s=>[s.state,!!s.robot,s.msg])"; T('entrée sur ligne, stop sur le biseau : confiée, durée en minutes',r=='ok' and len(x)==1 and '/~' in x[0] and len(x[0])<=100,(r,x,p.evaluate(S)))
    p.evaluate("()=>{for(const S of [__FK.ord,OR.ord])for(const o of Object.values(S))if(/^TP-robot/.test(ordCmt(o)))o.tradeData.comment=o.tradeData.comment.replace(/v1\d/,'v9')}"); p.evaluate("ordClose()"); T('… l’appli voit la v9',p.evaluate("ordRobot().v")==9,p.evaluate("ordRobot()")); [ (p.evaluate("lnTick()"),p.wait_for_timeout(700)) for _ in range(5) ]; x=p.evaluate(LG); s=p.evaluate(S); T('… un robot v9 revient : le plan en minutes n’est plus chez cTrader, l’entrée n’est pas perdue',not any('/~' in c for c in x) and len(s)==1 and s[0][0] in('wait','placed'),(x,s)); fin(e,ctx)
    b.close()
print(f'{sum(R)}/{len(R)}')
