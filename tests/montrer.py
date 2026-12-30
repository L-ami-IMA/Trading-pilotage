"""Une ligne de « Pendant ton absence » touchée (83-montrer.js) : le trait s'allume, le rond tombe sur la bonne bougie et sur le trait, puis tout s'éteint. Bougies du faux cTrader : la carte et le graphique lisent les mêmes."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f'   -> {x}'))
# des traits choisis d'après les vraies bougies du faux serveur : une cassée, une oblique cassée, une touchée, une zone, un triangle, une proche
PREP="""async h=>{await cvDrLoad();rdBars('BTC','M15');for(let i=0;i<60&&!rdBars('BTC','M15');i++)await new Promise(r=>setTimeout(r,100));const B=rdBars('BTC','M15'),P=9e5,now=Date.now(),from=now-h*36e5,at=new Date(now-9e8).toISOString(),n=B.length;
 const hi=Math.max(...B.slice(-h*4).map(b=>b.h)),lo=Math.min(...B.slice(-h*4).map(b=>b.l));window.__J=(d,E)=>{const out=[];cvReads(d,'BTC').forEach((e,i)=>out.push(mnJudge(B,t=>lnAt(e,t,'BTC'),lnTol(e),from,P,now,.2*(hi-lo))));return out};
 const cherche=(mk,ks)=>{for(let k=1;k<400;k++){const d=mk(lo+(hi-lo)*k/400);if(__J(d).some(q=>q&&ks.includes(q.k)&&(q.k!=='t'||!q.fx)))return d}return null};
 const pt=(i,p)=>({t:B[i].t,p}),z={at};const D={h:cherche(p=>({...z,id:'H',ut:'M15',type:'h',a:pt(n-60,p)}),['x']),o:cherche(p=>({...z,id:'O',ut:'M15',type:'seg',ext:1,a:pt(n-110,p-(hi-lo)*.35),b:pt(n-20,p)}),['x']),t:cherche(p=>({...z,id:'S',ut:'H1',type:'h',a:pt(n-60,p)}),['t']),
  b:cherche(p=>({...z,id:'Z',ut:'M15',type:'box',a:pt(n-90,p+(hi-lo)*.04),b:pt(n-1,p-(hi-lo)*.04),ext:1}),['x','t']),g:cherche(p=>({...z,id:'G',ut:'4H',type:'tri',a:pt(0,p+(hi-lo)*.3),b:pt(n-5,p),c:pt(0,lo-(hi-lo)*3),d:pt(n-5,lo-(hi-lo)*.8)}),['x','t'])};
 window.__D=D;window.__F=from;window.__B=B;return Object.fromEntries(Object.entries(D).map(([k,v])=>[k,!!v]))}"""
CARTE="""k=>{CV.drAll={...CV.drAll,BTC:[__D[k]]};localStorage.setItem(MN_K,JSON.stringify({seen:Date.now(),from:__F,at:Date.now(),ok:false}));go('home');$('hMorn')._h='';renderHome();window.__AV=JSON.stringify(CV.drAll);return [...document.querySelectorAll('[data-mn-f]')].map(b=>b.dataset.mnF)}"""
ETAT="""()=>{const q=MF.q;if(!q||!q.spot)return null;const d=cvDrList()[0],b=CV.bars[q.spot[2]],nx=CV.bars[q.spot[2]+1],e=cvReads(d,'BTC')[+(q.id.split('#')[1]||0)],L=mfLine(q),k=(q.spot[0]-L.a[0])/((L.b[0]-L.a[0])||1);return{ut:CV.ut,s:q.s,bon:q.t<0?!nx:b.t<=q.t&&(!nx||q.t<nx.t),dy:Math.abs(q.spot[1]-(L.a[1]+(L.b[1]-L.a[1])*k)),box:!!L.box,dedans:q.spot[0]>5&&q.spot[0]<cvPW()-5&&q.spot[1]>5&&q.spot[1]<cvPH()-5,mot:q.box&&q.box[0]>=0&&q.box[0]+q.box[2]<=cvPW()&&q.box[1]>=0&&q.box[1]+q.box[3]<=cvPH()&&[...document.querySelectorAll('#srBtn,#cvMsB,#cvCam')].every(b=>{if(!b.checkVisibility())return true;const r=b.getBoundingClientRect(),w=CV.cv.getBoundingClientRect(),x=r.left-w.left,y=r.top-w.top;return x>q.box[0]+q.box[2]||x+r.width<q.box[0]||y>q.box[1]+q.box[3]||y+r.height<q.box[1]})}}"""
def touche(p,k):
    r=p.evaluate(CARTE,k); p.wait_for_timeout(150); p.locator('[data-mn-f]').first.scroll_into_view_if_needed(); p.locator('[data-mn-f]').first.tap(); return r
def attend(p): p.wait_for_function("()=>MF.q&&MF.q.t0&&performance.now()-MF.q.t0>1700",timeout=9000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(320,640)):
        ctx,p,e=opened(b,'calme',w,h); d=p.evaluate(PREP,20); T(f'{w} : les traits d’essai existent',all(d.values()),d); envoi=p.evaluate("()=>(__FK.log||[]).length")
        for k,nom in (('h','horizontale cassée'),('o','oblique M15 cassée'),('t','horizontale H1 touchée'),('g','triangle 4H'),('b','zone')):
            if not d[k]: continue
            mot=p.evaluate(CARTE,k); touche(p,k)
            if w==448 and k=='o':
                p.wait_for_function("()=>MF.q&&MF.q.t0&&performance.now()-MF.q.t0>230",timeout=9000); p.screenshot(path='mo-balaye.png')
            attend(p); q=p.evaluate(ETAT); T(f'{w} {nom} : rond sur la bonne bougie, sur le trait, à l’écran, mot entier',q and q['bon'] and (q['box'] or q['dy']<1) and q['dedans'] and q['mot'],q)
            T(f'{w} {nom} : le même mot que la carte',q and q['s'] and q['s'].split(' à ')[-1] in p.evaluate("document.querySelector('#hMorn').textContent"),(q,mot)); p.screenshot(path=f'mo-{w}-{k}.png')
            if k in 'ho': p.wait_for_function("()=>!MF.q",timeout=9000); p.wait_for_timeout(200); T(f'{w} {nom} : éteint seul, plus rien ne tourne',p.evaluate("()=>new Promise(r=>{let n=0,o=cvDraw;cvDraw=()=>{n++;o()};setTimeout(()=>{cvDraw=o;r(n)},600)})")<20)
            T(f'{w} {nom} : le trait n’a pas changé',p.evaluate("JSON.stringify(CV.drAll)===__AV")); p.evaluate('chartClose()'); p.wait_for_timeout(250); T(f'{w} {nom} : graphique fermé = plus rien',p.evaluate('MF.q===null'))
        T(f'{w} : aucune erreur',not e,e); ctx.close()
    # ---------- cas limites
    ctx,p,e=opened(b,'calme',448,923); p.evaluate(PREP,60)
    p.evaluate("()=>{const B=__B,P=9e5,n=B.length,i=n-170;__D.v={id:'V',ut:'M15',type:'h',at:new Date(0).toISOString(),a:{t:B[i-5].t,p:B[i].c}}}"); p.evaluate(CARTE,'v'); p.evaluate("()=>{OR.posFit={inst:'BTC',v:[__D.v.a.p]};chartOpen();cvSet('BTC','M15');mfGo({id:'V',k:'t',dir:1,t:__B[__B.length-170].t,s:'Touchée avant-hier',inst:'BTC',ut:'M15'})}"); attend(p); q=p.evaluate(ETAT); T('il y a presque deux jours : le graphique y va tout seul',q and q['bon'] and q['dedans'] and p.evaluate('CV.off>50'),(q,p.evaluate('CV.off'))); p.screenshot(path='mo-loin.png')
    p.evaluate('chartClose()'); p.wait_for_timeout(200); go="t=>{OR.posFit={inst:'BTC',v:[__D.v.a.p]};chartOpen();cvSet('BTC','M15');CV.off=0;mfGo({id:'V',k:t?'t':'n',dir:1,t:t?__B[__B.length-10].t:0,s:t?'Touchée à 13 h 00':'',inst:'BTC',ut:'M15'})}"
    p.evaluate(go,0); attend(p); T('ligne seulement proche : le trait s’allume, aucun rond inventé',p.evaluate("!!MF.q&&!MF.q.spot")); p.evaluate('chartClose()'); p.wait_for_timeout(200)
    p.evaluate(go,1); attend(p); a=p.evaluate("()=>{const q=MF.q,o=0;const f=()=>phShot();const u=f().data;MF.q=null;const v=f().data;MF.q=q;return u===v}"); T('jamais sur une photo',a); p.evaluate("()=>{CV.tool='h';cvDirty()}"); p.wait_for_timeout(120); T('un outil en main : ça s’arrête',p.evaluate('MF.q===null')); p.evaluate("()=>{CV.tool=null;chartClose()}"); p.wait_for_timeout(200)
    p.evaluate(go,1); attend(p); p.evaluate("cvSet('BTC','H1')"); p.wait_for_timeout(200); T('autre UT choisie : ça s’arrête',p.evaluate('MF.q===null')); p.evaluate('chartClose()'); p.wait_for_timeout(200)
    p.evaluate("()=>{__FK.barMs=2500;CV.bars=[]}"); p.evaluate(go,1); p.wait_for_timeout(1500); T('bougies lentes : rien ne joue devant un graphique vide',p.evaluate("!!MF.q&&!MF.q.t0")); p.wait_for_function("()=>MF.q&&MF.q.spot",timeout=12000); T('puis il joue en entier',p.evaluate(ETAT)['bon']); p.evaluate("()=>{__FK.barMs=0;chartClose()}"); p.wait_for_timeout(200)
    p.evaluate(go,1); attend(p); p.evaluate("()=>{CV.drAll.BTC=[];cvDirty()}"); p.wait_for_timeout(120); T('trait effacé pendant ce temps : ça s’arrête sans erreur',p.evaluate('MF.q===null'))
    # fluide : le graphique n'est plus redessiné à chaque image (30/12, « elle fait ralentie un peu »), et seuls glissement, taille et fondu bougent
    p.evaluate("()=>{CV.drAll.BTC=[__D.v];__FK.still=true}"); p.evaluate(go,1); p.wait_for_function("()=>MF.q&&MF.q.el",timeout=9000); r=p.evaluate("()=>new Promise(k=>{let n=0;const o=cvDraw;cvDraw=()=>{n++;o()};const A=$('mfL').getAnimations({subtree:true}),P=[...new Set(A.flatMap(a=>a.effect.getKeyframes().flatMap(f=>Object.keys(f))))].filter(x=>!['offset','easing','composite','computedOffset'].includes(x)).sort();setTimeout(()=>{cvDraw=o;k([n,A.length,P])},2000)})"); T('fluide : le graphique n’est pas redessiné pendant l’animation',r[0]<=6 and r[1]>=8 and r[2]==['opacity','transform'],r)
    a=p.evaluate("()=>{const r=e=>e.getBoundingClientRect(),w=r(CV.cv),q=MF.q,c=r(document.querySelector('#mfL .p'));return[c.left+c.width/2-w.left-q.spot[0],c.top+c.height/2-w.top-q.spot[1]]}"); T('le rond est bien là où il est calculé',all(abs(z)<1 for z in a),a)
    a=p.evaluate("()=>{const x=MF.q.spot[0],e=MF.q.el;CV.off+=4;cvDraw();const c=document.querySelector('#mfL .p').getBoundingClientRect(),w=CV.cv.getBoundingClientRect();return[MF.q.spot[0]-x-4*CV.bw,c.left+c.width/2-w.left-MF.q.spot[0],e===MF.q.el]}"); T('le graphique glisse dessous : le rond reste sur sa bougie, sans recommencer',abs(a[0])<.5 and abs(a[1])<1 and a[2],a); p.evaluate('chartClose()'); T('fermé : le calque est parti',p.locator('#mfL').count()==0)
    T('aucune erreur',not e,e); ctx.close()
    # la carte de la nuit entière : chaque sorte de ligne a son moment et son mot
    ctx,p,e=opened(b,'calme',448,923); q=p.evaluate("""()=>{const P=9e5,t=Date.now()-36e5,f=o=>{const r=mfWhat(o,P);return [r.t===0?0:r.t<0?-1:(r.t-t)/P,r.s.replace(/ (à|hier|le) .*/,'')]};return [f({k:'x',dir:1,ev:{at:t}}),f({k:'r',dir:1,ev:{at:t}}),f({k:'t',dir:1,at:t}),f({k:'t',dir:1,at:t,fx:{at:t}}),f({k:'t',dir:-1,fg:1,at:t,fx:{at:t}}),f({k:'v'}),f({k:'on'}),f({k:'n'})]}"""); T('cassure, reprise, touchée, passé, sorti, en cours, dessus, proche',q==[[-1,'Cassure'],[-1,'Reprise'],[0,'Touchée'],[-1,'Passé au-dessous'],[-1,'Sorti'],[-1,'En train de passer'],[-1,'Le prix est dessus'],[0,'']],q); T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
