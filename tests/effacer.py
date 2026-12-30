"""Une info de « Pendant ton absence » balayée (86-effacer.js) : elle s'efface seule, les autres restent. Vrais touchers (CDP), deux marchés, prix inventés."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f'   -> {x}'))
# deux marchés ; cinq lignes chacun : une cassée, quatre touchées et tenues
SET="""async()=>{await cvDrLoad();const P=9e5,now=Date.now(),T=Math.floor(now/P)*P,at=new Date().toISOString(),mk=m=>{const C=[...Array(120).fill(900),...Array(6).fill(700),300,60,300,600,300,60,300,600,500,400].map(x=>m+x);return C.map((c,i)=>{const o=i?C[i-1]:c;return{t:T-(C.length-1-i)*P,o,c,h:Math.max(o,c)+20,l:Math.min(o,c)-20}})};
 window.__B={BTC:mk(49000),DAX:mk(24000)};rdBars=(i,u)=>__B[i.toUpperCase()]||null;const L=(m,s)=>[50,70,90,110,650].map((p,i)=>({id:s+i,ut:['H3','H1','M15','D1','4H'][i],at,type:'h',a:{t:T-9e8,p:m+p}}));
 CV.drAll={BTC:L(49000,'b'),DAX:L(24000,'d')};localStorage.setItem(MN_K,JSON.stringify({seen:now,from:T-14*P,at:now,ok:false}));go('home');$('hMorn')._h='';renderHome()}"""
K="[...document.querySelectorAll('#hMorn .mn-s')].map(s=>s.dataset.mnK)"
def glisse(p,k,dx,dy=0,ms=400,lache=True,retour=0):
    s=p.locator(f'.mn-s[data-mn-k="{k}"]'); s.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})"); p.wait_for_timeout(150); r=s.bounding_box(); x=r['x']+r['width']*(.3 if dx>0 else .7); y=r['y']+r['height']/2; c=p.context.new_cdp_session(p); n=10 if ms>100 else 4
    ev=lambda t,X=None,Y=None:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if X is None else [{'x':X,'y':Y}]})
    ev('touchStart',x,y)
    for i in range(1,n+1): ev('touchMove',x+dx*i/n,y+dy*i/n); p.wait_for_timeout(ms/n)
    if retour: ev('touchMove',x+retour,y); p.wait_for_timeout(40)
    if lache: ev('touchEnd'); p.wait_for_timeout(550)
    return ev
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(320,640)):
        ctx,p,e=opened(b,'calme',w,h); p.evaluate(SET); p.wait_for_timeout(400); k=p.evaluate(K); T(f'{w} : deux infos par marché',len(k)==4 and len(set(k))==4,k); tr=p.evaluate('JSON.stringify(CV.drAll)'); envoi=p.evaluate('(__FK.log||[]).length'); W=w-90
        glisse(p,k[0],W*.2); T(f'{w} : trop court, elle revient',p.evaluate(K)==k)
        glisse(p,k[0],W*.3,ms=900); T(f'{w} : lent et pas assez loin, elle reste',p.evaluate(K)==k)
        glisse(p,k[0],W*.6,retour=20); T(f'{w} : ramenée avant de lâcher, elle reste',p.evaluate(K)==k)
        glisse(p,k[0],6,90); T(f'{w} : défiler vers le bas n’efface rien',p.evaluate(K)==k)
        ev=glisse(p,k[1],-W*.55,lache=False); T(f'{w} : la ligne suit le doigt sans quitter sa place',p.evaluate("""k=>{const s=document.querySelector(`[data-mn-k="${k}"]`),r=s.getBoundingClientRect(),v=s.previousElementSibling.getBoundingClientRect(),b=s.firstElementChild.getBoundingClientRect();return Math.abs(r.top-v.bottom-6)<1.5&&Math.abs(b.top-r.top)<1&&Math.abs(r.left-v.left)<1&&b.left<r.left-50}""",k[1])); p.evaluate("renderHome()"); T(f'{w} : pendant le geste, le mot est prêt et rien n’est redessiné',p.evaluate("document.querySelectorAll('.mn-s.me-mv.me-ok.me-g').length")==1); p.screenshot(path=f'ef-geste-{w}.png'); T(f'{w} : doigt immobile, elle attend',p.evaluate("document.querySelectorAll('.mn-s.me-mv.me-ok.me-g').length")==1); ev('touchEnd'); p.wait_for_timeout(550)
        q=p.evaluate(K); T(f'{w} : à gauche, elle seule part, l’autre du même marché reste, la suivante monte',k[1] not in q and k[0] in q and q[-2:]==k[-2:] and len(q)==4,q); T(f'{w} : toujours sur l’Accueil, graphique fermé',p.evaluate("curPage==='home'&&!CV.on")); p.screenshot(path=f'ef-apres-{w}.png')
        p.locator('.toast .t-act').tap(); p.wait_for_timeout(200); T(f'{w} : « Annuler » la remet à sa place',p.evaluate(K)==k,p.evaluate(K))
        glisse(p,k[2],W*.6); q=p.evaluate(K); T(f'{w} : à droite aussi, et l’autre marché ne bouge pas',k[2] not in q and q[:2]==k[:2],q)
        glisse(p,k[0],70,ms=60); T(f'{w} : un coup sec suffit',k[0] not in p.evaluate(K),p.evaluate(K))
        c=p.context.new_cdp_session(p); r=p.locator('.mn-s').first.bounding_box(); y=r['y']+20; n0=p.evaluate(K); t=lambda ty,*P:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x,'y':y,'id':i} for i,x in enumerate(P)]})
        t('touchStart',90); t('touchMove',200); t('touchMove',260); t('touchStart',260,120); t('touchEnd'); p.wait_for_timeout(500); T(f'{w} : un deuxième doigt posé, rien ne s’efface',p.evaluate(K)==n0)
        T(f'{w} : les tracés et cTrader n’ont pas bougé',p.evaluate('JSON.stringify(CV.drAll)')==tr and p.evaluate("(__FK.log||[]).filter(x=>/2106|2107|2108|2109|2110|2111/.test(JSON.stringify(x))).length")==0)
        # rouvrir, puis une vraie nouveauté
        p.evaluate("$('hMorn')._h='';mnSeen();renderHome()"); q=p.evaluate(K); T(f'{w} : redessinée, effacées toujours effacées',k[0] not in q and k[2] not in q,q)
        q=p.evaluate("""k=>{const [i,id]=k.slice(1).split('|'),off=mnGet().off,r=(ev,o)=>meGone({inst:i,id,k:'t',ev},{...off,...o}),t=Date.now();return [r(null),r({at:t,dir:-1}),r({at:t,dir:1},{[k]:t+'|1'}),r({at:t+9e5,dir:1},{[k]:t+'|1'}),r({at:t+9e5,dir:-1},{[k]:t+'|1'}),r({at:t+36e6,dir:1},{[k]:t+'|1'}),meGone({o:{id:7},k:'in'},{i7:'in'}),meGone({o:{id:7},k:'dead'},{i7:'in'})]}""",k[2]); T(f'{w} : retouchée = reste effacée ; cassée ou reprise ensuite = revient ; idée qui change = revient',q==[True,False,True,True,False,False,True,False],q)
        p.locator('.mn-s button').first.tap(); p.wait_for_timeout(600); T(f'{w} : un simple toucher ouvre toujours le graphique',p.evaluate('CV.on')); p.evaluate('chartClose()'); p.wait_for_timeout(300)
        reste=p.evaluate("()=>{const m=mnGet(),D=mnData(m.from);meFilter(D,m);return D.L.reduce((s,x)=>s+x.rows.length+x.ev.length,0)}")
        for i in range(12):
            q=p.evaluate(K)
            if not q: break
            glisse(p,q[0],W*.6 if i%2 else -W*.6)
        T(f'{w} : tout effacé une par une, la carte disparaît sans « aucune ligne touchée »',i==reste and reste>=4 and p.inner_text('#hMorn').strip()=='',(i,p.inner_text('#hMorn'))); p.locator('.toast .t-act').tap(); p.wait_for_timeout(200); T(f'{w} : la dernière peut encore revenir',len(p.evaluate(K))==1)
        q=p.evaluate("()=>{const m=mnGet(),n=Date.now();const a=Object.keys(m.off).length;m.ok=true;m.seen=n-5*36e5;mnPut(m);mnSeen();return [a,Object.keys(mnGet().off).length]}"); T(f'{w} : absence suivante, tout repart de zéro',q[0]>0 and q[1]==0,q)
        T(f'{w} : rien ne dépasse',p.evaluate('document.documentElement.scrollWidth<=innerWidth')); T(f'{w} : aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
