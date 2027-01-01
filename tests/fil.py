"""Le Journal par étapes : Idées, En attente, En cours, Finies. Où il s'ouvre, passer de l'une à l'autre (doigt, glissé, retour), rien de caché, les idées rangées par ce qu'elles demandent."""
from base import *
import re
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,x if not c else '')
nb=lambda s:s.replace('\u202f',' ').replace('\xa0',' ')
PL=lire('plusieurs.py'); MET=re.search(r'MET="""(.*?)"""',PL,re.S).group(1); ORD=re.search(r'ORD="""(.*?)"""',PL,re.S).group(1) # mêmes positions et mêmes ordres inventés
IDE="""async()=>{const now=Date.now(),H=36e5,iso=h=>new Date(now-h*H).toISOString(),ut=o=>Object.fromEntries(Object.entries(o).map(([k,t])=>[k,{trend:t,rows:[],note:''}])),L=[
 {id:'i1',aInstrument:'DAX',aNextKind:'opp',aOppDir:'Achat',aOppEntry:'24100',aOppStop:'24060',aOppTarget:'24220',aScenario:'Scénario principal : rebond sur le bas du canal H3',uts:ut({D1:'up',H3:'up',H1:'down'}),h:3},
 {id:'i2',aInstrument:'BTC',aNextKind:'wait',aWaitUntil:'Clôture H3 au-dessus de 98 500',watch:{k:'up',ut:'H3',inst:'BTC',p:98500,at:iso(5)},aScenario:'Scénario principal : cassure du triangle par le haut',uts:ut({D1:'up',H3:'range'}),h:5},
 {id:'i3',aInstrument:'DJ',aNextKind:'wait',watch:{k:'touch',ut:'',inst:'DJ',p:47180,at:iso(9)},hit:{at:now-H,p:47180},aScenario:'Scénario principal : retour sur l’ancienne résistance',uts:ut({D1:'up',H3:'up'}),h:9},
 {id:'i4',aInstrument:'DAX',aNextKind:'',aReading:'Tendance de fond claire, mais H1 hésite.',uts:ut({D1:'up',H3:'up',H1:'range'}),h:26},
 {id:'i5',aInstrument:'DAX',aNextKind:'opp',aOppDir:'Vente',aOppEntry:'24500',aOppStop:'24540',aOppTarget:'24380',aScenario:'Scénario principal : rejet du haut du canal',uts:ut({H3:'down'}),end:{k:'inv',at:iso(20)},h:30},
 {id:'i6',aInstrument:'BTC',aNextKind:'opp',aOppDir:'Achat',aOppEntry:'97000',aOppStop:'96500',aOppTarget:'98500',aScenario:'Scénario principal : troisième passage sur le support',uts:ut({H3:'up',H1:'up'}),h:74},
 {id:'i7',aInstrument:'DJ',aNextKind:'wait',aWaitUntil:'Une réaction nette',aScenario:'',uts:ut({D1:'down'}),h:24*20}];
 for(const {h,...a} of L)await dbPut('analyses',{images:[],aUT:'H3',aName:'',aType:'',aNote:'',aReading:'',aScenario:'',aDate:iso(h).slice(0,16),created:iso(h),updated:iso(h),lvAt:iso(h),...a});
 const z=trades.filter(isClosed).sort((a,b)=>execTsOf(b)-execTsOf(a));await dbPut('trades',{...z[1],links:['i6']});
 const base=z[0],P={...base,id:'prepA',tInstrument:'BTC',tDirection:'Vente',tEntryPlan:'98900',tStop:'99200',tTarget:'98000',tEntryActual:'',tExitActual:'',tExecAt:'',tExitAt:'',closedAt:'',close:{},exitm:{},ct:null,links:[],created:iso(1.5),updated:iso(1.5),tDate:iso(1.5).slice(0,16)};await dbPut('trades',P);
 await dbPut('trades',{...P,id:'prepB',tInstrument:'DAX',tDirection:'Achat',tEntryPlan:'24200',tStop:'24160',tTarget:'24290',tAnticip:'Scénario principal : retour sur le bas du canal H3',updated:iso(.05),created:iso(.05),tDate:iso(.05).slice(0,16)});
 await dbPut('trades',{...P,id:'skA',skip:{at:iso(30),reason:'signal',note:'Cassure jamais clôturée'}});
 await refresh();}"""
def full(b,w=448,h=923,n=3,ordres=True):
    ctx,p,e=opened(b,'calme',w,h); p.evaluate(IDE); p.evaluate(MET,n); p.wait_for_timeout(2000)
    p.evaluate("window.lnTick=async()=>{}") # aucune entrée sur ligne ne se déclenche pendant l'essai : les nombres restent ceux posés ici
    if ordres: p.evaluate(ORD); p.wait_for_timeout(700)
    p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); return ctx,p,e
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
def et(p,k): p.tap(f'.page.active [data-jstep={k}]'); p.wait_for_timeout(300)
on=lambda p:p.evaluate("[...document.querySelectorAll('.page.active .jsteps .on')].map(x=>x.dataset.jstep).join()")
def gl(p,dx): p.evaluate("""dx=>{const f=document.querySelector('.page.active .jsteps button:nth-child(2)'),t=x=>new Touch({identifier:1,target:f,clientX:x,clientY:200}),v=(k,x)=>f.dispatchEvent(new TouchEvent(k,{bubbles:true,cancelable:true,touches:k==='touchend'?[]:[t(x)],changedTouches:[t(x)]}));v('touchstart',220);for(let i=1;i<=6;i++)v('touchmove',220+dx*i/6);v('touchend',220+dx)}""",dx); p.wait_for_timeout(450)
TROP="()=>[...document.querySelectorAll('.page.active *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&!e.closest('svg')&&(r.right>innerWidth+.5||r.left<-.5)}).map(e=>e.className).slice(0,5)"
COUPE="()=>[...document.querySelectorAll('.page.active .jsteps span,.page.active .jw .jq button,.page.active .jr-px,.page.active .xc>button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=full(b); p.tap('nav [data-page=journal]'); p.wait_for_timeout(500)
    T('il s’ouvre sur ce qui vit : en cours',on(p)=='live' and vis(p,'#jOpen .ml-r') and not vis(p,'#jWait') and not vis(p,'#jTop')); s=[x.replace('\n',' ') for x in p.locator('.page.active .jsteps button').all_inner_texts()]; T('une rangée, dans l’ordre où une position se vit',[x.split(' ',1)[-1].strip() for x in s]==['Idées','En attente','En cours','Finies'],s)
    N=p.evaluate("[aGroups().n,jState().wait,jState().live]"); T('chaque nombre = ce qui est là',N==[4,6,3],N); et(p,'wait'); T('En attente : autant de cartes que le nombre',p.locator('#jWait .ml-r').count()+p.locator('#jWait .rd').count()==6)
    s=nb(p.inner_text('#jWait')); T('tout ce qui attend est visible d’un coup, chaque sorte sous son nom',all(x in s for x in ('Attendent un prix','Attendent ta ligne','24 230','Ligne à 24 250')),s[:300]); T('ce que tout ça coûterait, dit une fois en tête','120 € de plus si tout part' in s,s[:80])
    T('fiches dépassées : à part, en dernier, et leur bouton ne brille plus','Dépassée' in s and s.index('Dépassée')>s.index('Attendent ta ligne') and p.evaluate("(()=>{const c=document.querySelector('#jWait .rd.past'),o=c.querySelector('[data-ord-go]'),n=c.querySelector('[data-xc-open=sk]');return o.classList.contains('ghost')&&!o.classList.contains('btn-green')&&!n.classList.contains('ghost')})()"))
    # Pas prise, en train d'être rempli
    p.locator('#jWait .rd.past [data-xc-open=sk]').first.tap(); p.wait_for_timeout(200); p.evaluate("renderAll()"); T('« Pas prise » ouvert : un redessin ne le referme pas',vis(p,'#jWait .xc-panel:not(.hide)')); q=p.evaluate("document.querySelector('#jWait .xc-panel:not(.hide)').dataset.id"); p.locator('#jWait .xc-panel:not(.hide) [data-v=gone]').tap(); p.locator('#jWait .xc-panel:not(.hide) [data-xc-ok=sk]').tap(); p.wait_for_timeout(900); T('… enregistré : elle quitte la liste, le nombre baisse',p.locator(f'#jWait [data-t={q}]').count()==0 and p.evaluate("jState().wait")==5 and p.evaluate("id=>skipped.some(x=>x.id===id)",q))
    # idées
    h0=p.evaluate("history.length"); et(p,'idea'); T('Idées : son écran, la rangée reste au même endroit',p.evaluate("curPage")=='analyses' and on(p)=='idea'); p.wait_for_timeout(1500)
    G=p.evaluate("Object.fromEntries(Object.entries(aGroups()).filter(x=>Array.isArray(x[1])).map(([k,v])=>[k,v.map(a=>a.id)]))"); T('rangées par ce qu’elles demandent',G=={'came':['i3'],'opp':[],'wait':['i2'],'draft':['i4'],'past':['i1'],'old':['i7'],'end':['i5','i6']},G)
    s=nb(p.inner_text('#aList')); T('« C’est arrivé » en premier, avec son geste',s.startswith('C’est arrivé') and 'Préparer maintenant' in s,s[:90]); T('trois idées DAX se distinguent : le scénario est écrit',all(x in s.lower() for x in ('rebond sur le bas du canal h3','retour sur l’ancienne résistance','cassure du triangle par le haut')),s)
    A=p.evaluate("()=>{renderHome();return idLive().filter(o=>o.a&&o.dead).map(o=>o.id)}"); T('même jugement que l’Accueil : l’idée dépassée n’est plus « à préparer »',A==G['past'] and p.locator('#aList .jw.past [data-a=i1]').count()==1 and p.locator('#aList .jw.past .go').count()==0,A)
    T('les terminées et l’oubliée sont repliées',p.locator('#aList [data-a=i5]').count()==0 and p.locator('#aList [data-a=i7]').count()==0); p.tap('[data-afold=end]'); p.wait_for_timeout(200); s=nb(p.inner_text('#aList')); T('dépliées : ce qu’elles sont devenues','Invalidée' in s and 'Devenue une position' in s,s[-300:]); p.evaluate("renderAll()"); T('… un redessin les laisse ouvertes',p.locator('#aList [data-a=i5]').count()==1); p.tap('[data-afold=end]'); p.wait_for_timeout(200); T('… et se replient',p.locator('#aList [data-a=i5]').count()==0)
    p.tap('#aFiltBtn'); p.fill('#aSearch','rejet'); p.wait_for_timeout(200); T('chercher fouille aussi les terminées',p.locator('#aList .jr').count()==1 and vis(p,'#aList [data-a=i5]')); T('… et la rangée garde les vrais nombres',p.locator('.page.active [data-jstep=idea] b').inner_text()=='4'); p.fill('#aSearch','zzz'); p.wait_for_timeout(200); p.tap('#aList [data-aclr]'); p.wait_for_timeout(200); T('rien trouvé : « Tout afficher »',p.locator('#aList .jw').count()==4); p.tap('#aFiltBtn')
    p.locator('#aList .past [data-id-end]').tap(); p.wait_for_timeout(700); T('ranger la dépassée d’ici',p.evaluate("aGroups().past.length")==0 and p.evaluate("analyses.find(a=>a.id==='i1').end.k")=='inv'); p.locator('.toast .t-act').tap(); p.wait_for_timeout(600); T('… « Remettre » la rend',p.evaluate("aGroups().past.length")==1)
    p.locator('#aList [data-a=i2]').tap(); p.wait_for_timeout(500); T('toucher une idée l’ouvre',vis(p,'#aDetail') and not vis(p,'#analyses .jsteps')); p.go_back(); p.wait_for_timeout(500); T('retour : ses idées',on(p)=='idea' and vis(p,'#aList'))
    # aller et venir
    for k in ('done','live','idea','wait','idea','done'): et(p,k); assert on(p)==k,k
    T('six étapes touchées : pas une page de plus à « retour »',p.evaluate("history.length")<=h0+1,(h0,p.evaluate("history.length"))); p.go_back(); p.wait_for_timeout(500); T('… un seul retour ramène à l’Accueil',p.evaluate("curPage")=='home',p.evaluate("curPage"))
    p.tap('nav [data-page=journal]'); p.wait_for_timeout(400); V=[on(p)]
    for d in (-160,160,160,160,160): gl(p,d); V.append(on(p) or p.evaluate('curPage'))
    T('glisser passe d’étape en étape, puis à Préparer',V==['live','done','live','wait','idea','prepare'],V); p.evaluate("go('evolution');setETab('week')"); p.wait_for_timeout(300); p.evaluate("gotoScreen(curScreen()-1,-1)"); p.wait_for_timeout(400); T('depuis Évolution : les finies, sa voisine',on(p)=='done',on(p))
    # une fiche refermée rend la liste où elle se trouve
    for i,k in (("trades.find(isClosed).id",'done'),("trades.find(jIsLive).id",'live'),("trades.find(t=>jStepOf(t)==='wait').id",'wait')):
        p.evaluate("go('home')"); p.evaluate(f"()=>{{const id={i};go('journal');showT(id)}}"); p.wait_for_timeout(400); p.evaluate("closeDetail($('tDetail'))"); p.wait_for_timeout(400); T(f'fiche refermée : la liste « {k} »',on(p)==k and vis(p,{'done':'#tList','live':'#jOpen','wait':'#jWait'}[k]),on(p))
    p.evaluate("()=>{go('home');jToday()}"); p.wait_for_timeout(400); T('« Relire mes positions du jour » sans position finie : en cours',on(p)=='live' and p.evaluate("$('jStatus').value")==''); p.evaluate("jDone('skip')"); p.wait_for_timeout(300); T('les abandonnées : dans Finies, filtre dit',on(p)=='done' and 'Pas prises' in p.inner_text('#jAct') and vis(p,'[data-unskip]')); et(p,'live'); T('un filtre des finies ne cache rien de ce qui est ouvert',p.locator('#jOpen .ml-r').count()==p.evaluate('jState().live')==3)
    # sans stop : le point rouge
    p.evaluate(MET,8); p.wait_for_timeout(2000); T('une position sans stop : point rouge, et c’est dit',p.locator('.page.active [data-jstep=live] i.r').count()==1 and 'sans stop' in p.locator('.page.active [data-jstep=live]').get_attribute('aria-label') and '1 sans stop' in p.inner_text('#jOpen .jsay')); T('aucune erreur',not e,e); ctx.close()
    # collée en haut, dans le défilement
    ctx,p,e=full(b); p.evaluate("go('journal');jGo('done')"); p.wait_for_timeout(300); p.evaluate("scrollTo(0,700)"); p.wait_for_timeout(200); q=p.locator('#journal .jsteps').bounding_box(); h=p.locator('#hdr').bounding_box(); T('la rangée reste sous le doigt quand on défile',abs(q['y']-(h['y']+h['height']))<=2,(q,h)); et(p,'wait'); T('… changer d’étape remonte en haut',p.evaluate('scrollY')==0); ctx.close()
    # rien en cours, rien du tout, sans cTrader
    ctx,p,e=opened(b,'calme'); p.evaluate("go('journal')"); p.wait_for_timeout(300); T('rien en cours : il s’ouvre sur les finies',on(p)=='done' and vis(p,'#jFrise')); et(p,'live'); T('… En cours vide : une phrase, et noter une position prise ailleurs','Aucune position en cours' in p.inner_text('#jOpen') and vis(p,'#journal .jext')); et(p,'wait'); T('… En attente vide : une phrase','Rien en attente' in p.inner_text('#jWait')); et(p,'idea'); T('… Idées vide : par où commencer',vis(p,'#aList [data-anew]')); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=opened(b,'plein'); p.evaluate("()=>{for(const k in __FK.pos)delete __FK.pos[k]}"); p.evaluate("async()=>{const t=trades.find(jIsLive);await dbDel('trades',t.id);const r=trades.find(t=>t.id==='prep1');Object.assign(r,{tInstrument:'ETH'});await dbPut('trades',r);await refresh()}"); p.evaluate("OR.pos={};go('home');go('journal')"); p.wait_for_timeout(400); T('seulement une fiche prête : il s’ouvre sur En attente, « à toi de jouer »',on(p)=='wait' and 'Prête, à toi de jouer' in p.inner_text('#jWait') and vis(p,'#jWait [data-ord-go=prep1]'),(on(p),p.inner_text('#jWait')[:80])); ctx.close()
    for c in ('vide','sansct'): ctx,p,e=opened(b,c); p.evaluate("go('journal')"); [et(p,k) for k in ('idea','wait','live','done')]; T(f'{c} : les quatre étapes s’ouvrent sans erreur',on(p)=='done' and not e,e); ctx.close()
    for w,h in ((448,923),(412,915),(360,740),(320,640),(844,390)):
        ctx,p,e=full(b,w,h); p.evaluate("()=>{go('journal');aOpen={old:true,end:true}}"); d=[]
        for k in ('idea','wait','live','done'): et(p,k); p.evaluate("renderAnalyses()"); d+=p.evaluate(TROP)+p.evaluate(COUPE); p.screenshot(path=f'fil-{w}-{k}.png')
        mi=p.evaluate("Math.min(...[...document.querySelectorAll('.page.active .jsteps button')].map(x=>x.getBoundingClientRect().height))"); T(f'{w} × {h} : rien ne dépasse, rien de coupé',not d and mi>=56,(d,mi)); T('aucune erreur',not e,e); ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
