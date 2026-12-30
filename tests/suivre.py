"""Un trait qui suit le prix, et jusqu'à quelle UT il se voit (84-suivre.js, 30/12). Traits et bougies inventés."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f'   -> {x}'))
SETUP="""()=>{window.mk=(id,o)=>({id,ut:'H3',at:new Date().toISOString(),...o});window.q=(i,v='l')=>{const B=CV.bars,n=B.length;return{t:B[n-1-i].t,p:B[n-1-i][v]}};
 window.fin=d=>{const n=CV.bars.length-1;if(cvIsBox(d))return bxPx(d)[2]-cvX(n);const e=cvEdges(d)[0];return (e.type==='h'?cvHx(e)[1]:cvSegPx(e).s1[0])-cvX(n)};
 window.avance=k=>{const P=cvPer(CV.ut);for(let i=0;i<k;i++){const b=CV.bars[CV.bars.length-1];CV.bars.push({t:b.t+P,o:b.c,h:b.c+30,l:b.c-30,c:b.c})}cvDraw()};
 window.pose=(...D)=>{CV.drAll.BTC=D;CV.sel=null;cvDrSave();cvDrChrome();cvDraw()};
 window.D5=k=>({h:{type:'h',a:q(30),t1:q(k).t},seg:{type:'seg',ext:0,a:q(35),b:q(k)},chan:{type:'chan',ext:0,a:q(35),b:q(k),dp:300},box:{type:'box',a:q(30,'h'),b:q(k)},tri:{type:'tri',a:q(80),b:q(40),c:{t:q(80).t,p:q(80).p+2000},d:{t:q(40).t,p:q(40).p+1500},t1:q(k).t}})}"""
def graphe(b,w=448,h=923,ut='H3'):
    ctx,p,e=opened(b,'calme',w,h); p.evaluate("u=>{chartOpen();cvSet('BTC',u)}",ut); p.wait_for_function("()=>CV.live&&CV.drAll&&CV.bars.length>100",timeout=9000); p.evaluate(SETUP); return ctx,p,e
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=graphe(b)
    for k in ('h','seg','chan','box','tri'):
        r=p.evaluate("""k=>{const d=mk('x',{...D5(3)[k]});svSet(d);pose(d);const J=JSON.stringify(d),u=CV.drUp.x,a=fin(d);avance(6);const c=fin(d);cvDrSave();const s=mk('y',{...D5(9)[k]});svSet(s);return{fw:d.fw,a,c,same:J===JSON.stringify(d)&&u===CV.drUp.x,loin:s.fw}}""",k)
        T(f'{k} : fini 3 bougies avant le prix, il va jusqu’au prix, puis avance avec lui',r['fw']==1 and abs(r['a']-24)<1.5 and abs(r['c']-24)<1.5,r); T(f'{k} : rien de réécrit bougie après bougie',r['same'],r); T(f'{k} : fini 9 bougies avant : il reste court',r['loin']==0,r)
        r=p.evaluate("""k=>{const f=D5(20)[k];const d=mk('x',{...f,fw:0});pose(d);const a=fin(d);avance(5);return[a,fin(d)]}""",k); T(f'{k} : arrêté, il ne bouge pas quand le prix avance',r[0]<-50 and r[1]<r[0]-20,r)
    r=p.evaluate("()=>{const d=mk('x',{...D5(-0)['h'],t1:cvHEnd(CV.bars.length+20)});svSet(d);pose(d);const a=fin(d);avance(10);const c=fin(d);avance(20);return[a,c,fin(d)]}"); T('fini bien après le prix : il attend, puis avance quand le prix le rattrape',r[0]>100 and r[1]<r[0]-30 and abs(r[2]-24)<1.5,r)
    # la pointe : jamais dépassée, dessin et lecture
    r=p.evaluate("""()=>{const d=mk('x',{type:'tri',a:q(40),b:{t:q(20).t,p:q(40).p+300},c:{t:q(40).t,p:q(40).p+1000},d:{t:q(20).t,p:q(40).p+700},t1:q(1).t,fw:1});pose(d);const E=cvEdges(d),pt=cvX(cvIdxT(E[0].a.t)+(cvIdxT(E[0].b.t)-cvIdxT(E[0].a.t))*E[0].kb);avance(60);const F=cvEdges(d),pt2=cvX(cvIdxT(F[0].a.t)+(cvIdxT(F[0].b.t)-cvIdxT(F[0].a.t))*F[0].kb);return{tip:E.tip,x:cvSegPx(F[0]).s1[0]-pt2,y:cvSegPx(F[1]).s1[0]-pt2,lu:Number.isFinite(lnAt(F[0],CV.bars.at(-1).t,'BTC'))}}"""); T('biseau : arrivé à sa pointe, il s’arrête là, dessin et lecture',r['tip'] and abs(r['x'])<1.5 and abs(r['y'])<1.5 and not r['lu'],r)
    # lecture = dessin ; ordres : aucune différence
    r=p.evaluate("""()=>{const o={...D5(4).seg},A=mk('x',{...o,fw:1}),Z=mk('x',{...o,fw:0}),t=CV.bars.at(-1).t;const f=(d)=>{CV.drAll.BTC=[d];const g=lnFind('x',[d],'BTC');return[lnAt(g,t,'BTC'),lnEnd(g,'BTC'),JSON.stringify(lnCopy(g))].join()};const c={...D5(4).chan},g=d=>{const e=lnFind('x#1',[d],'BTC');return[lnAt(e,t,'BTC'),lnEnd(e,'BTC')].join()};return{lu:Number.isFinite(lnAt(A,t,'BTC')),pas:Number.isNaN(lnAt(Z,t,'BTC')),ordre:f(A)===f(Z),canal:g(mk('x',{...c,fw:1}))===g(mk('x',{...c,fw:0}))}}"""); T('il se lit jusqu’où il se voit ; pour un ordre, la même ligne qu’avant',all(r.values()),r)
    r=p.evaluate("""()=>{const z=x=>({t:Date.UTC(2026,11,x),p:24000+x}),o={h:{type:'h',a:z(1),t1:z(20).t},seg:{type:'seg',ext:0,a:z(1),b:z(20)},chan:{type:'chan',ext:0,a:z(1),b:z(20),dp:9},box:{type:'box',a:z(1),b:z(20)},tri:{type:'tri',a:z(1),b:z(9),c:z(2),d:z(10),t1:z(20).t}},J=k=>svOn(mk('x',o[k]));const avant=['h','seg','chan','box','tri'].map(J);const D={type:'h',a:q(9),t1:Date.UTC(2026,11,30,9)};return{avant,apres:svOn(mk('x',D)),inf:svOn(mk('x',{type:'h',a:q(9)}))}}"""); T('traits d’avant : ceux qui finissaient bien avant le 30/12 ne bougent pas, les autres suivent',r['avant']==[False]*5 and r['apres'] and not r['inf'],r)
    T('aucune erreur',not e,e); ctx.close()
    # ---------- au doigt
    for w,h in ((448,923),(320,640)):
        ctx,p,e=graphe(b,w,h); p.evaluate("()=>{const d=mk('x',{...D5(3).h,fw:1});pose(d);CV.sel='x';cvDrChrome();cvDirty()}"); p.wait_for_timeout(300); t=p.inner_text('#suRow'); T(f'{w} : la rangée dit les deux choses','Suit le prix' in t and 'jusqu’en H3' in t,t)
        q=p.evaluate("()=>[...document.querySelectorAll('#suRow>button')].map(x=>{const r=x.getBoundingClientRect();return[r.height>=40,r.left>=0&&r.right<=innerWidth,x.scrollWidth<=x.clientWidth+1]})"); T(f'{w} : touches assez grandes, rien de coupé',all(all(z) for z in q),q)
        # le vrai geste : tirer le bout carré en arrière l'arrête, le ramener le relance
        def tire(dx):
            g=p.evaluate("()=>{const r=CV.cv.getBoundingClientRect(),d=cvDrList()[0];return[r.left+cvHx(d)[1],r.top+cvYp(d.a.p)]}")
            p.evaluate("""([a,b,c])=>{const v=CV.cv,f=(t,x)=>v.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:b,button:0,buttons:t==='pointerup'?0:1}));f('pointerdown',a);for(let i=1;i<=8;i++)f('pointermove',a+c*i/8);f('pointerup',a+c)}""",[g[0],g[1],dx]); p.wait_for_timeout(200); return p.evaluate("()=>{const d=cvDrList()[0];return[d.fw,Math.round(fin(d))]}")
        r=tire(-110); T(f'{w} : bout tiré loin en arrière = il s’arrête là',r[0]==0 and -95<r[1]<-75 and 'Suivre le prix' in p.inner_text('#suRow'),r); r=tire(80); T(f'{w} : ramené au prix = il suit de nouveau',r==[1,24],r)
        p.tap('#suRow [data-su=fw]'); p.wait_for_timeout(300); r=p.evaluate("()=>{const d=cvDrList()[0],a=fin(d);avance(5);return[d.fw,a,fin(d)]}"); T(f'{w} : « Suit le prix » touché : il s’arrête où il est, sans sauter',r[0]==0 and abs(r[1]-24)<2 and r[2]<r[1]-20,r)
        p.tap('#suRow [data-su=fw]'); p.wait_for_timeout(300); T(f'{w} : retouché : il rattrape le prix',abs(p.evaluate("fin(cvDrList()[0])")-24)<1.5)
        p.tap('#suRow [data-su=vs]'); p.wait_for_timeout(300); t=p.evaluate("()=>[...document.querySelectorAll('#suRow .u')].map(x=>x.textContent)"); T(f'{w} : seulement son UT et les plus grandes',t==['W1','D1','4H','H3'],t); p.screenshot(path=f'su-{w}-choix.png')
        p.tap('#suRow [data-su=D1]'); p.wait_for_timeout(300); T(f'{w} : « jusqu’en D1 », écrit partout pareil',p.inner_text('#suRow').strip().endswith('D1') and 'jusqu’en D1' in p.inner_text('#vtSeg'),(p.inner_text('#suRow'),p.inner_text('#vtSeg')))
        r={}
        for u in ('W1','D1','4H','H3','M15'): p.evaluate("u=>cvSet('BTC',u)",u); p.wait_for_timeout(500); r[u]=p.evaluate("()=>[cvDrVis().length,cvDrList()[0].ut]"); u=='D1' and p.screenshot(path=f'su-{w}-D1.png')
        T(f'{w} : vu en D1, 4H, H3, M15, pas en W1 ; il reste un trait H3',r=={'W1':[0,'H3'],'D1':[1,'H3'],'4H':[1,'H3'],'H3':[1,'H3'],'M15':[1,'H3']},r)
        r=p.evaluate("async()=>{const o=(await dbGet('meta','cvDraws')).byInst.BTC[0];return[o.vs,o.fw,xtTrait(o).vs]}"); T(f'{w} : gardé, et suit dans le fichier de tracés',r==['D1',1,'D1'],r)
        p.evaluate("()=>{cvSet('BTC','H3')}"); p.wait_for_timeout(500); p.evaluate("()=>vtSet('x','b')"); T(f'{w} : remis en brouillon = son UT seulement',p.evaluate("()=>{const d=cvDrList()[0];return d.st==='b'&&!d.vs}"))
        p.evaluate("()=>{CV.sel='x';cvDrChrome()}"); p.tap('#suRow [data-su=vs]'); p.wait_for_timeout(300); p.tap('#suRow [data-su=W1]'); p.wait_for_timeout(200); T(f'{w} : un brouillon montré plus haut passe au propre',p.evaluate("()=>{const d=cvDrList()[0];return !d.st&&d.vs==='W1'}"))
        n=p.evaluate("(__FK.log||[]).filter(x=>[2106,2109,2110,2111].includes(x.payloadType||x[0])).length"); T(f'{w} : rien envoyé à cTrader, aucune erreur',not n and not e,(n,e)); ctx.close()
    # ---------- un trait tracé pour de vrai, et un trait dont dépend un ordre
    ctx,p,e=graphe(b); r=p.evaluate("()=>{CV.tool='seg';const d=mk('n',{type:'seg',ext:0,a:q(30),b:q(2)});cvDrDone(d);return cvDrList().find(x=>x.id==='n').fw}"); T('tracé près du prix : il suit tout de suite, sans rien régler',r==1,r)
    r=p.evaluate("()=>{const f=vtBound;vtBound=()=>new Set(['n']);CV.sel='n';cvDrChrome();const t=$('suRow').innerText;vtBound=f;return t}"); T('un ordre s’en sert : on ne peut pas l’arrêter, seulement choisir où il se voit','le prix' not in r and 'Visible' in r,r); T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
