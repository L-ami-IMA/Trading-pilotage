"""Tablettes et ordinateur (large.css, 28/12) : rien ne déborde, tout se touche, deux colonnes, ticket à droite ; et un TÉLÉPHONE n'applique aucune règle de ce fichier."""
from base import *
import re
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
CF=open(os.path.join(ICI,'confrontation.py'),encoding='utf-8').read(); DR=re.search(r'DR="""(.*?)"""',CF,re.S)[1]; FILL=re.search(r'FILL="""(.*?)"""',CF,re.S)[1]
CALME="async()=>{await dbPut('meta',{id:'acts',items:[{id:'x1',date:new Date().toISOString(),level:3,urge:1,triggers:[],note:''}]});await refresh();updatePrepareStatus();renderHome();localStorage.cvTips=9}"
VERT={'v':2,'el':['sr'],'d':{'sr':{'ut':'D1','n':'1'}},'tr':'with','play':'court'}
# un bouton visible est entier dans l'écran (en largeur), son texte n'est pas coupé, et la page ne défile pas de côté
SAIN="""()=>{const L=[...document.querySelectorAll('.page.active button,#nav button,.pdock button,.sticky-bar button')].filter(x=>x.offsetParent&&!x.closest('[inert],details:not([open])')&&!x.closest('.srows,.eg-w,.ut-strip')),z=x=>x.getBoundingClientRect(),k=L.filter(x=>z(x).width>1&&(z(x).left<-1||z(x).right>innerWidth+1));return {cote:document.documentElement.scrollWidth-innerWidth,hors:k.map(x=>x.innerText.slice(0,20))}}"""
NAV="""()=>[...document.querySelectorAll('#nav button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight+1&&r.height>=44&&r.width>=44&&x.contains(h)&&x.scrollWidth<=x.clientWidth+1})"""
TEL=((448,867),(412,820),(360,640),(320,568),(998,448),(915,412)); TAB=((701,1000,'juste après le téléphone'),(720,1081,'sa tablette'),(744,1133,'iPad mini'),(800,1280,'Galaxy Tab'),(820,1180,'iPad'),(1024,1366,'iPad Pro')); ORD=((1024,768,'iPad couché, ancien'),(1152,590,'sa Xiaomi Pad 6 couchée, dans Chrome'),(1152,696,'sa Xiaomi Pad 6 couchée, installée'),(1180,820,'iPad couché'),(1280,800,'Galaxy Tab couchée'),(1366,641,'portable 1366 x 768'),(1536,730,'portable 1536 x 864'),(1920,950,'écran 1920 x 1080'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H in TEL:
        ctx,p,e=opened(b,'calme',W,H); q=p.evaluate("()=>{const l=document.querySelector('link[href*=large]');return {actif:matchMedia(l.media).matches,transparent:[...document.querySelectorAll('.w2')].every(x=>getComputedStyle(x).display==='contents'),n:document.querySelectorAll('.w2').length}}"); T(f'téléphone {W} x {H} : aucune règle de grand écran',q=={'actif':False,'transparent':True,'n':6},q); ctx.close()
    # ---------- aucun trou entre le téléphone (700 et moins) et les grands écrans (29/12 : sa tablette de 720 retombait sur l'ancienne barre du haut), même clavier ouvert
    ctx,p,e=opened(b,'calme',720,1081); c=ctx.new_cdp_session(p); BAS="()=>{const r=$('nav').getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<2&&r.width>=innerWidth-1&&$('gearBtn').offsetWidth>0}"
    def taille(w,h,sw,sh): c.send('Emulation.setDeviceMetricsOverride',{'width':w,'height':h,'deviceScaleFactor':1.5,'mobile':True,'screenWidth':sw,'screenHeight':sh}); p.wait_for_timeout(120)
    go_=lambda js:(p.evaluate(js),p.wait_for_timeout(700))
    # comme sur le téléphone : une barre au-dessus = « Préparer » redevient un onglet ; la barre du bilan sur toute la largeur ; en écrivant, tout laisse la place
    PREP="()=>{const x=getComputedStyle(document.querySelector('#nav .nav-prep'));return [x.backgroundColor,x.marginTop]}"
    def bilan(): go_("()=>{go('journal');showT(trades.filter(isClosed).slice(-1)[0].id,false,'edit','s4')}")
    go_("go('home')"); a=p.evaluate(PREP); bilan(); q=p.evaluate(PREP); T('sa tablette : Préparer est bleu, sauf sous une autre barre',a==['rgb(40, 97, 154)','-14px'] and q==['rgba(0, 0, 0, 0)','0px'],(a,q))
    q=p.evaluate("[...document.querySelectorAll('#bilanStickyBar button')].filter(x=>x.offsetParent).map(x=>{const r=x.getBoundingClientRect();return [r.left,r.right]})"); T('sa tablette : la barre du bilan prend toute la largeur',q and q[0][0]<=13 and q[-1][1]>=707,q)
    q=p.evaluate("()=>{document.body.classList.add('typing');const r=['nav','bilanStickyBar','hdr'].map(i=>$(i).offsetHeight);document.body.classList.remove('typing');return r}"); T('sa tablette : en écrivant, les barres et l’en-tête laissent la place',q==[0,0,0],q)
    q=p.evaluate("async()=>{let m=0;newTrade();go('prepare');for(const s of ['read','uts','levels','test','uts']){setPTab(s,true);for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,25));m=Math.max(m,document.documentElement.scrollWidth-720)}}return m}"); T('sa tablette : changer d’étape n’élargit jamais la page',q<=0,q)
    ko=[]
    for w in (600,699,700,701,702,719,720,739,740,741,800,1023): taille(w,1100,w,1100); ko+=[] if p.evaluate(BAS) else [w]
    T('du téléphone à la tablette debout : toujours la barre du bas',not ko,ko)
    taille(720,520,720,1152); T('sa tablette, clavier ouvert : la mise en page ne rebascule pas',p.evaluate("[matchMedia(document.querySelector('link[href*=large]').media).matches,innerHeight]")==[True,520] and p.evaluate(BAS)); ctx.close()
    for W,H,nom in TAB+ORD:
        L=W>=1024; t=f'{nom} : '; ctx,p,e=opened(b,'plein',W,H); p.evaluate(DR); p.evaluate(CALME); p.wait_for_timeout(900); T(t+'tous les écrans se touchent',p.evaluate(NAV))
        for pg,js in (('Accueil',"go('home')"),('En cours',"()=>{go('journal');jGo('live')}"),('Finies',"jGo('done')"),('fiche',"showT(trades.filter(isClosed).slice(-1)[0].id,false,'read')"),('bilan',"showT(trades.filter(isClosed).slice(-1)[0].id,false,'edit','s4')"),('Idées',"go('analyses')"),('Évolution',"go('evolution')"),('Résultats',"setETab('stats')"),('Réglages',"go('backup')"),('Mon état',"goAct('now')"),('Préparer',"()=>{newTrade();go('prepare')}")):
            p.evaluate(js); p.wait_for_timeout(420); q=p.evaluate(SAIN); T(t+pg+' : rien ne dépasse',q['cote']<=0 and not q['hors'],q)
        p.evaluate("()=>{go('journal');jGo('done')}"); p.wait_for_timeout(400)
        if W>=800: a=p.evaluate("(()=>{const L=[...document.querySelectorAll('#tList .jw')].map(x=>x.getBoundingClientRect());return L.every(r=>Math.abs(r.width-L[0].width)<2)&&L[0].width>300})()"); T(t+'Journal : des cartes de même largeur',a)
        p.evaluate("go('home')"); p.wait_for_timeout(400)
        if W>=800: a=p.evaluate("[$('hDial').getBoundingClientRect(),$('hTodoSec').getBoundingClientRect()].map(r=>[r.left,r.right,r.top])"); T(t+'Accueil : l’anneau et « À faire » côte à côte, sans défiler',a[1][0]>=a[0][1] and a[1][2]<H*.4,a)
        # ---------- graphique et ticket
        p.evaluate("chartOpen()"); p.wait_for_timeout(1100); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(900); p.evaluate("ordOpen({inst:'DAX',side:1,sl:'24270',lot:'1'})"); p.wait_for_timeout(900); g=p.locator('#cvWrap').bounding_box(); k=p.locator('#orPanel').bounding_box()
        if L: T(t+'ticket à droite, les bougies gardent la hauteur',k['x']>=g['x']+g['width']-1 and g['height']>H*.75 and abs(k['x']+k['width']-W)<2,(g,k))
        else: T(t+'ticket en bas, sur toute la largeur',k['width']>=W-1 and g['height']>H*.4,(g,k))
        T(t+'ticket : tout est dedans',p.evaluate("[...document.querySelectorAll('#orPanel button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect(),q=$('orPanel').getBoundingClientRect();return r.left>=q.left-1&&r.right<=q.right+1})")); p.screenshot(path=f'la-ticket-{W}.png')
        p.keyboard.press('Escape'); p.wait_for_timeout(600); T(t+'Échap ferme le ticket, pas le graphique',p.evaluate('[!!OR.sheet,CV.on]')==[False,True]); p.keyboard.press('Escape'); p.wait_for_timeout(600); T(t+'… puis le graphique',p.evaluate('CV.on')==False and p.evaluate('curPage')=='home'); T(t+'aucune erreur',not e,e); ctx.close()
        # ---------- Préparer : ce qui se remplit est à l'écran, le verdict aussi
        ctx,p,e=opened(b,'calme',W,H); p.evaluate(DR); p.evaluate(CALME); p.evaluate("()=>{newTrade();go('prepare')}"); p.wait_for_timeout(400); p.locator('#instChips [data-v=DAX]').tap(); p.wait_for_timeout(900)
        if H>=700: T(t+'Marché : les six UT à l’écran',p.evaluate("[...document.querySelectorAll('.utblock')].every(x=>{const r=x.getBoundingClientRect();return r.top>=kbTop()-1&&r.bottom<=bottomObstacle()+1})"))
        p.evaluate(FILL); p.wait_for_timeout(400); p.evaluate("window.__prepOpenedAt=Date.now()-40*6e4")
        for s in ('uts','read','levels','test'): p.evaluate("s=>setPTab(s,true)",s); p.wait_for_timeout(450); q=p.evaluate(SAIN); T(t+f'étape {s} : rien ne dépasse',q['cote']<=0 and not q['hors'],q); p.screenshot(path=f'la-{s}-{W}.png')
        p.evaluate("()=>{CF.man=true;fxRender('t');cfGo('fx')}"); p.wait_for_timeout(400)
        for s in ('[data-fpt=sr]','[data-fpd="sr|ut|D1"]','[data-fpd="sr|n|1"]','[data-fxk=play][data-fxv=court]'): l=p.locator('#prepPos '+s).first; l.scroll_into_view_if_needed(); l.tap(); p.wait_for_timeout(650)
        p.wait_for_timeout(900); a=p.evaluate("(()=>{const r=document.querySelector('#workTest .vdt').getBoundingClientRect();return [r.top,r.bottom,kbTop(),bottomObstacle(),r.height]})()"); T(t+'dernière réponse : le verdict est à l’écran',(a[0]>=a[2]-2 or a[4]>a[3]-a[2]) and (a[1]<=a[3]+2 or a[4]>a[3]-a[2]-24),a); p.screenshot(path=f'la-verdict-{W}.png')
        # un vrai ordre, à la souris : une seule demande
        if W in (820,1366): p.locator('#btnExecuted').click(); p.wait_for_timeout(1400); r=p.locator('#orSheet [data-hold=send]').bounding_box(); p.mouse.move(r['x']+60,r['y']+20); p.mouse.down(); p.wait_for_timeout(2300); p.mouse.up(); p.wait_for_timeout(900); T(t+'ordre envoyé à la souris, une seule fois',p.evaluate("__FK.log.filter(x=>x[0]===2106).length")==1)
        T(t+'aucune erreur',not e,e); ctx.close()
    # ---------- couchée dans Chrome (30/12, « catastrophique ») : 590 de haut, l'en-tête, le titre, les onglets et la barre du bas en prenaient 337 dans Préparer
    ctx,p,e=opened(b,'plein',1152,590); HAUT="""q=>{const t=document.querySelector(q),d=[...document.querySelectorAll('.pdock,.sticky-bar')].find(x=>x.offsetHeight);return Math.round((d?d.getBoundingClientRect().top:innerHeight)-t.getBoundingClientRect().bottom)}"""
    LIB="""()=>{const z=x=>{const r=x.getBoundingClientRect();return r.width&&getComputedStyle(x).visibility!=='hidden'?r:null},L=[...document.querySelectorAll('#hdr h1,#headerActBadge,#nav button,.beta-flag')].map(x=>[x.id||x.dataset.page||x.className||x.tagName,z(x)]).filter(x=>x[1]),k=[];L.forEach(([a,r],i)=>{if(r.right>105||r.top<0||r.bottom>innerHeight+1)k.push(a+' dehors');L.slice(i+1).forEach(([c,q])=>{if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1)k.push(a+' sur '+c)})});return k}"""
    for g,q,mini in (("go('prepare')",'#pTabs',400),("go('evolution')",'#ePer',500),("go('journal')",'.jsteps',500)):
        go_=(p.evaluate("g=>{eval(g);scrollTo(0,0)}",g),p.wait_for_timeout(600)); v=p.evaluate(HAUT,q); T(f'couchée dans Chrome, {g} : au moins {mini} points sous les onglets',v>=mini,v); v=p.evaluate(LIB); T('… logo, écrans et alerte dans la colonne, sans se toucher',not v,v)
        p.evaluate("scrollTo(0,400)"); p.wait_for_timeout(250); v=p.evaluate("q=>Math.round(document.querySelector(q).getBoundingClientRect().top)",q); T('… les onglets restent collés tout en haut',-1<=v<=12 or p.evaluate("scrollY")<60,v)
    v=p.evaluate("()=>{const r=q=>document.querySelector(q).getBoundingClientRect();go('evolution');return Math.abs((r('#eTabs').top+r('#eTabs').bottom)-(r('#ePer').top+r('#ePer').bottom))/2}"); T('… Évolution : onglets et période sur la même ligne',v<8,v)
    p.evaluate("()=>{go('home');ordOpen({inst:'DAX'})}"); p.wait_for_timeout(600); v=p.evaluate("()=>{const r=document.querySelector('#orPanel').getBoundingClientRect();return [r.top,r.bottom,r.right,r.width].map(Math.round)}"); T('… ticket seul : à droite, toute la hauteur',v==[0,590,1152,428],v); T('… aucune erreur',not e,e[:2]); ctx.close()
    # ---------- tablette tournée pendant qu'il remplit : rien de perdu, aucune erreur
    ctx,p,e=opened(b,'calme',820,1180); p.evaluate(DR); p.evaluate(CALME); p.evaluate(FILL); p.evaluate("setPTab('levels',true)"); p.wait_for_timeout(400); a=p.evaluate("['tEntryPlan','tStop','tTarget','tReason'].map(k=>$(k).value).join()"); p.set_viewport_size({'width':1180,'height':820}); p.wait_for_timeout(700); q=p.evaluate(SAIN); T('tablette tournée : tout tient, rien de perdu',q['cote']<=0 and a==p.evaluate("['tEntryPlan','tStop','tTarget','tReason'].map(k=>$(k).value).join()") and p.evaluate('pTab')=='levels',q); p.evaluate("()=>{chartOpen()}"); p.wait_for_timeout(1200); p.set_viewport_size({'width':820,'height':1180}); p.wait_for_timeout(800); T('… le graphique aussi',p.evaluate("Math.abs(CV.w-$('cvWrap').getBoundingClientRect().width)<2")); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
