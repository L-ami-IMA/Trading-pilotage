"""Le bon côté (25/12, 23 h 56, son retour : en vente, une oblique SOUS le prix était acceptée comme stop). Un stop ou un objectif du mauvais côté est refusé et dit, quel que soit le geste :
prix, horizontale, oblique, bord de canal ou de triangle, ligne tracée exprès, étiquette tirée ; au marché, à un prix, sur une ligne, dans une fiche. Seules les lignes utilisables s'éclairent."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
norm=lambda s:' '.join(s.split())
# prix 24 300 ; dessous : horizontale 24 260, oblique 24 240, canal 24 180 / 24 210 ; dessus : oblique 24 340, horizontale 24 360, triangle 24 390 / 24 420
DR="""async()=>{localStorage.cvTips=9;const n=Date.now(),H=36e5,at=new Date(n-9e8).toISOString(),s=(id,p,q)=>({id,type:'seg',ut:'H1',at,ext:1,a:{t:n-200*H,p:q},b:{t:n,p}});await cvDrLoad();CV.drAll.DAX=[{id:'hb',type:'h',ut:'H1',at,a:{t:n-300*H,p:24260}},s('ob',24240,24236),s('oh',24340,24344),{id:'hh',type:'h',ut:'H1',at,a:{t:n-300*H,p:24360}},{id:'cb',type:'chan',ut:'H1',at,ext:1,a:{t:n-100*H,p:24178},b:{t:n,p:24180},dp:30},{id:'th',type:'tri',ut:'H1',at,ext:1,a:{t:n-100*H,p:24440},b:{t:n,p:24420},c:{t:n-100*H,p:24380},d:{t:n,p:24390}}];cvDrSave()}"""
PATH="()=>{__FK.still=true;__FK.px=24300;__FK.wig=7;__FK.path=(m,i)=>i===101?(24300+Math.round(40*Math.sin((m-Date.now()/6e4)/60/6))):i===103?98100:47210}"
def go(b,w=412,h=915):
    ctx,p,e=opened(b,'calme',w,h); p.evaluate(PATH); p.evaluate(DR); p.evaluate("()=>{chartOpen()}"); p.wait_for_timeout(900); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(1100); p.locator('[data-cvord]').tap(); p.wait_for_timeout(600); return ctx,p,e
def neuf(p,side,pick,prix=None): # ticket vide, on attend un niveau, tout est à l'écran
    p.evaluate("([s,k,px])=>{document.querySelectorAll('.toast').forEach(x=>x.remove());OT.side=s;OT.ln=null;OT.type=px?'px':'mkt';OT.typeAuto=false;OT.price=px||'';OT.sl='';OT.tp='';OT.lk={};OT.state='';OT.pick=k;OT.foc=k;OR.fit=null;OR.pickFit=null;CV.ym={mid:24300,span:320};ordRender();cvDraw()}",[side,pick,prix]); p.wait_for_timeout(500)
def touche(p,did): # le doigt sur cette ligne, à l'écran
    x,y=p.evaluate("d=>{const l=lnFind(d,CV.drAll.DAX,'DAX'),x=cvPW()*.45;if(l.type==='h')return [x,cvYp(l.a.p)];const g=cvSegPx(l),k=(x-g.s0[0])/(g.s1[0]-g.s0[0]);return [x,g.s0[1]+k*(g.s1[1]-g.s0[1])]}",did); c=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(c['x']+x,c['y']+y); p.wait_for_timeout(650)
def prix(p,v,x=120): c=p.locator('#cvCanvas').bounding_box(); p.touchscreen.tap(c['x']+x,c['y']+p.evaluate("v=>cvYp(v)",v)); p.wait_for_timeout(650)
ET="()=>({ut:CV.ut,ck:CV.sel,n:cvDrVis().length,v:OT[OT.pick]||'',pick:OT.pick,lk:Object.fromEntries(Object.entries(OT.lk).map(([k,x])=>[k,x.did])),sl:ordNum(OT.sl),tp:ordNum(OT.tp)})"
DESS=['hb','ob','cb#0','cb#1']; DESSUS=['oh','hh','th#0','th#1']
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=go(b);
    for side,nom in ((-1,'vente'),(1,'achat')):
        for k,mot in (('sl','stop'),('tp','objectif')):
            haut=(k=='sl')!=(side>0); bons,mauv=(DESSUS,DESS) if haut else (DESS,DESSUS)
            for d in mauv:
                neuf(p,side,k); touche(p,d); s=p.evaluate(ET); t=norm(p.inner_text('#toastBox')); T(f'{nom} au marché, {mot} sur {d} (mauvais côté) : refusé, dit, il attend toujours',s['pick']==k and not s['lk'] and not s['v'] and 'autre côté' in t and nom in t,(s,t))
            for d in bons:
                neuf(p,side,k); touche(p,d); s=p.evaluate(ET); T(f'{nom} au marché, {mot} sur {d} (bon côté) : accroché',s['lk'].get(k)==d and s['pick']!=k,(s,norm(p.inner_text('#toastBox'))))
    neuf(p,1,'sl'); touche(p,'cb#0'); T('toucher une ligne tout en bas : le ticket grandit, l’UT ne change pas sous le doigt',p.evaluate('CV.ut')=='H1',p.evaluate('CV.ut'))
    # son geste exact, puis on force : rien ne part
    neuf(p,-1,'sl'); touche(p,'ob'); neuf(p,-1,'sl'); p.evaluate("()=>{OT.lk={sl:lkRefOf(lnFind('ob',CV.drAll.DAX,'DAX'))};OT.lot='0.1';OT.pick='';OT.foc='';ordRenderNew()}"); trois(p); n=p.evaluate("Object.keys(__FK.pos).length"); p.evaluate("ordSend().catch(()=>{})"); p.wait_for_timeout(1500); T('même forcé dans le ticket, l’ordre ne part pas',p.evaluate("Object.keys(__FK.pos).length")==n and p.evaluate("ordState(OT).miss.some(m=>/mauvais côté/.test(m))"))
    # à un prix d'entrée, pas au prix du marché : c'est l'entrée qui compte
    neuf(p,-1,'sl','24400'); touche(p,'oh'); T('vente à 24 400 : la ligne à 24 340 est SOUS l’entrée, refusée',not p.evaluate(ET)['lk']); neuf(p,-1,'sl','24400'); touche(p,'th#0'); T('… celle à 24 420 est acceptée',p.evaluate(ET)['lk'].get('sl')=='th#0',p.evaluate(ET))
    neuf(p,-1,'sl'); prix(p,24275); T('prix nu du mauvais côté : toujours refusé',not p.evaluate(ET)['v'] and 'autre côté' in p.inner_text('#toastBox'))
    # ligne tracée exprès pendant que le ticket attend
    neuf(p,-1,'sl'); p.evaluate("()=>{const n=Date.now();ordLineDrawn({id:'nv',type:'h',ut:'H1',a:{t:n-36e5,p:24250}})}"); p.wait_for_timeout(400); T('ligne tracée du mauvais côté : refusée aussi',not p.evaluate(ET)['lk'] and p.evaluate(ET)['pick']=='sl')
    # étiquette tirée
    def tire(k,v):
        g=p.evaluate("k=>{cvDraw();return OR.grips.find(g=>g.k===k)}",k); c=p.locator('#cvCanvas').bounding_box(); x=c['x']+(g['x0']+g['x1'])/2; y=c['y']+(g['y0']+g['y1'])/2; y2=c['y']+p.evaluate("v=>cvYp(v)",v); p.mouse.move(x,y); p.mouse.down(); [p.mouse.move(x,y+(y2-y)*i/8) for i in range(1,9)]; p.mouse.up(); p.wait_for_timeout(500)
    pose=lambda s,sl,tp:(neuf(p,s,''),p.evaluate("([a,b])=>{ordSetField('sl',a);ordSetField('tp',b);OT.pick='';OT.foc='';ordRenderNew();cvDraw()}",[sl,tp]),p.wait_for_timeout(400))
    pose(-1,'24345','24230'); tire('sl',24262); s=p.evaluate(ET); T('étiquette du stop lâchée sous l’entrée d’une vente : elle revient, et c’est dit',s['sl']==24345 and not s['lk'] and 'revient' in p.inner_text('#toastBox'),(s,p.inner_text('#toastBox')))
    tire('sl',24361); s=p.evaluate(ET); T('… lâchée sur une ligne du bon côté : accrochée',s['lk'].get('sl')=='hh',s); tire('sl',24262); s=p.evaluate(ET); T('… depuis sa ligne vers le mauvais côté : elle garde sa ligne',s['lk'].get('sl')=='hh' and s['sl']==24360,s)
    # tirée lentement hors de sa ligne : le ticket rapetisse, mais ni le graphique ni le stop ne bougent sous le doigt
    pose(-1,'24345','24230'); tire('sl',24361); p.wait_for_timeout(500); H="()=>Math.round(cvYp(CV.yMap.lo)-cvYp(CV.yMap.hi))"; TK="document.getElementById('orPanel').offsetHeight"; t0=p.evaluate(TK)
    g=p.evaluate("()=>{cvDraw();return OR.grips.find(g=>g.k==='sl')}"); c=p.locator('#cvCanvas').bounding_box(); x=c['x']+(g['x0']+g['x1'])/2; y=c['y']+(g['y0']+g['y1'])/2; d=y-c['y']-p.evaluate("cvYp(24360)"); y2=c['y']+p.evaluate("cvYp(24322)")+d; h0=p.evaluate(H); M=[]; p.mouse.move(x,y); p.mouse.down()
    for i in range(1,11): p.mouse.move(x,y+(y2-y)*i/10); p.wait_for_timeout(120); M.append([p.evaluate(H),abs(p.evaluate("cvYp(ordNum(OT.sl))")-(y+(y2-y)*i/10-d-c['y']))])
    s=p.evaluate(ET); T('stop tiré hors de sa ligne : le graphique ne bouge pas pendant le geste',all(m[0]==h0 for m in M),(h0,M)); T('… ni le ticket',p.evaluate(TK)==t0,(t0,p.evaluate(TK))); T('… et le stop finit sous le doigt (à l’aimant près, 16 px)',not s['lk'] and M[-1][1]<=16,(s,M[-1])); p.mouse.up(); p.wait_for_timeout(400); T('… lâché : le stop reste où il est, le graphique reprend sa place',p.evaluate(ET)['sl']==s['sl'] and p.evaluate(H)>h0 and p.evaluate(TK)<t0,(p.evaluate(ET),p.evaluate(H),h0))
    p.evaluate("()=>document.querySelectorAll('.toast').forEach(x=>x.remove())"); tire('tp',24355); s=p.evaluate(ET); T('… objectif lâché au-dessus : il revient',s['tp']==24230,s)
    # entrée sur une ligne : le côté se compte depuis elle
    neuf(p,-1,'sl'); p.evaluate("()=>{OT.lot='0.1';lnBind(OT,lnFind('oh',CV.drAll.DAX,'DAX'));OT.side=-1;OT.ln.auto=false;OT.pick='sl';OT.foc='sl';CV.ym={mid:24300,span:320};ordRender();cvDraw()}"); p.wait_for_timeout(500); touche(p,'hb'); T('entrée sur ligne, vente : stop sous elle refusé','sl' not in p.evaluate(ET)['lk']); touche(p,'hh'); T('… au-dessus d’elle accepté',p.evaluate(ET)['lk'].get('sl')=='hh',p.evaluate(ET))
    # ce qui s'éclaire, et la consigne
    G="""()=>{const P=CanvasRenderingContext2D.prototype,o=P.stroke;let n=0;P.stroke=function(){if(Math.abs(this.globalAlpha-.33)<.01&&this.lineWidth>12)n++;return o.apply(this,arguments)};cvDraw();P.stroke=o;return n}"""
    for side,k in ((-1,'sl'),(1,'sl'),(-1,'tp')): neuf(p,side,k); T(f"{'vente' if side<0 else 'achat'}, {k} : seules les quatre lignes utilisables s’éclairent",p.evaluate(G)==4,p.evaluate(G))
    neuf(p,-1,'sl'); T('la consigne dit de quel côté','plus haut' in p.inner_text('#cvHint'),p.inner_text('#cvHint')); p.screenshot(path='cote-vente.png'); neuf(p,-1,'price'); T('entrée : toutes s’éclairent',p.evaluate(G)==8,p.evaluate(G))
    T('aucune erreur',not e,e); ctx.close()
    # fiche : le stop dit le sens, puis l'objectif doit être en face
    ctx,p,e=go(b); r=p.evaluate("""()=>{const F=(sl,k,d)=>{const T={...OT,sc:'t',mode:'plan',inst:'DAX',side:0,price:'24300',sl:sl||'',tp:'',lk:{},exit:{m:'tp'},ln:null};if(sl)T.side=+sl<24300?1:-1;return lkSet(T,k,lnFind(d,CV.drAll.DAX,'DAX'))};return [F('','sl','ob'),F('','sl','oh'),F('24350','tp','ob'),F('24350','tp','hh'),F('24250','tp','hh'),F('24250','tp','ob')]}"""); T('fiche : stop libre des deux côtés, objectif toujours en face du stop',r==[True,True,True,False,True,False],r); T('aucune erreur',not e,e); ctx.close()
    for w,h in ((360,740),(320,640),(844,390)):
        ctx,p,e=go(b,w,h); neuf(p,-1,'sl'); T(f'{w} px : la consigne tient, rien ne dépasse',p.evaluate("(()=>{const r=$('cvHint').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&$('cvHint').scrollWidth<=$('cvHint').clientWidth+1})()") and not e,(p.inner_text('#cvHint'),e)); ctx.close()
    b.close(); print(f'{sum(R)}/{len(R)}')
