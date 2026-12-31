"""Exposition : la part de la ligne d'arrêt prise par chaque position et chaque ordre, 0 % à break even, ce qu'il reste ; et « Graph » d'un ordre ou d'une entrée armée."""
from base import *
m=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'plusieurs.py'),encoding='utf-8').read(); exec(m[m.index('R=[]'):m.index('with sync_playwright')])
SET="""async([P,O])=>{const n=Date.now(),x=24310;__FK.still=true;__FK.path=()=>x;__FK.px=x;for(const k in __FK.pos)delete __FK.pos[k];for(const k in __FK.ord)delete __FK.ord[k];
 P.forEach(([id,sym,vol,side,px,sl])=>__FK.pos[id]={positionId:id,tradeData:{symbolId:sym,volume:vol,tradeSide:side,openTimestamp:n-3e6+id*6e4%6e5},price:px,stopLoss:sl||undefined,takeProfit:side===1?px+90:px-90,positionStatus:1});
 O.forEach(([id,vol,side,px,sl])=>__FK.ord[id]={orderId:id,tradeData:{symbolId:101,volume:vol,tradeSide:side,openTimestamp:n-6e5},orderType:2,limitPrice:px,stopLoss:sl||undefined,takeProfit:side===1?px+90:px-90,orderStatus:1});
 await ordC();await ordReconcile();await opRun();await ordReconcile();ordRenderSoft();renderAll()}"""
EX="()=>{const E=exNow(),f=v=>+v.toFixed(2);return {lim:f(E.lim),loss:f(E.loss),eur:f(E.eur),wait:f(E.wait),free:f(E.free),n:E.n,nw:E.nw,unk:E.unk}}"
def mk(b,P,O,w=412,h=915): ctx,p,e=opened(b,'calme',w,h); p.evaluate(SET,[P,O]); p.wait_for_timeout(2000); p.evaluate(ACC); p.wait_for_timeout(700); return ctx,p,e
def maj(p,js): p.evaluate("async()=>{%s;await ordReconcile();await opRun();ordRenderSoft();renderAll()}"%js); p.wait_for_timeout(900)
enc=lambda p:(p.evaluate("ordOpen({tab:'pos',fresh:false})"),p.wait_for_timeout(900))
A=(901,101,100,1,24290,24250)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # une position, un ordre : les nombres
    ctx,p,e=mk(b,[A],[(906,100,1,24230,24170)]); x=p.evaluate(EX); T('1 lot × 40 pts = 40 €, 1 lot × 60 pts = 60 €, il reste le reste',x=={'lim':300,'loss':0,'eur':40,'wait':60,'free':260,'n':1,'nw':1,'unk':0},x)
    g=nb(p.inner_text('.hd .ex')); T('Accueil : exposé en %, disponible, et après l’ordre',all(s in g for s in ('40 € exposés, 13 %','260 € disponibles','60 €, 20 %','resterait 200 € au pire','Ou 240 € si ta position en cours finit à BE ou mieux')),g)
    T('… une seule fois : dans l’anneau, pas répété sur la carte','40 € exposés, 13 %' in nb(p.inner_text('#hDial')) and 'exposés' not in p.inner_text('#hLive .lv-card'),p.inner_text('#hLive .lv-card'))
    T('… même total que la ligne d’arrêt (dayStats)',p.evaluate("Math.abs(dayStats().exposed-exNow().eur)<.01"))
    p.evaluate("mlShow('o906')"); p.wait_for_timeout(1200); c=nb(p.inner_text('#orMain .ml-o')); T('carte de l’ordre : montant, part, ce qu’il resterait, distance',all(s in c for s in ('60 € de plus si elle est prise, 20 %','Il te resterait 200 € au pire, 240 € si ta position en cours finit à BE ou mieux','81 pts','Graph','Annuler')),c)
    bb=[q.bounding_box() for q in p.locator('#orMain .ml-o .or-closes button').all()]; T('… boutons d’au moins 44 px',all(q['height']>=44 for q in bb),bb)
    # Graph d'un ordre
    p.locator('[data-ex-graph=o906]').tap(); p.wait_for_timeout(2200); s=p.evaluate("()=>({on:CV.on,sheet:!!OR.sheet,i:CV.inst,s:ML.s,lo:CV.yMap.lo,hi:CV.yMap.hi,n:Object.keys(__FK.ord).length})"); T('« Graph » : le graphique, feuille fermée, cet ordre choisi, ses trois niveaux à l’écran',s['on'] and not s['sheet'] and s['i']=='DAX' and s['s']=='o906' and s['lo']<24170 and s['hi']>24320 and s['n']==1,s)
    p.evaluate("chartClose()"); p.wait_for_timeout(500)
    # double toucher : la carte ne se referme pas
    p.evaluate("()=>{ML.s='';go('journal')}"); p.wait_for_timeout(600); p.tap('#journal [data-jstep=wait]'); p.wait_for_timeout(300); r=p.locator('#jWait .ml-r').first; T('Journal : l’ordre dit sa part, et ce que c’est','60 € 20 % si prise' in ' '.join(nb(r.inner_text()).split()),r.inner_text()); r.tap(); p.wait_for_timeout(250); T('… touché : sa carte ouverte',p.locator('#orMain .ml-o [data-oord="906"]').count()==1); p.wait_for_timeout(700); T('… et elle le reste',p.locator('#orMain .ml-o [data-oord="906"]').count()==1); p.evaluate("ordClose()"); p.evaluate(ACC); p.wait_for_timeout(500)
    # break even, protégée
    maj(p,"__FK.pos[901].stopLoss=24290"); x=p.evaluate(EX); T('break even : 0 €, toute la place revient',x['eur']==0 and x['free']==300,x); g=nb(p.inner_text('#hLive')+p.inner_text('.hd .ex')); T('… plus qu’un seul chiffre : le meilleur est devenu le pire','resterait 240 € au pire' in g and 'BE ou mieux' not in g,g[:300]); T('… « 0 % exposé »','0 % exposé' in g and '300 € disponibles' in g,g[:300])
    maj(p,"__FK.pos[901].stopLoss=24300"); x=p.evaluate(EX); T('stop en gain : 0 aussi, jamais négatif',x['eur']==0 and x['free']==300,x)
    # partiel : le lot restant
    maj(p,"__FK.pos[901].stopLoss=24250;__FK.pos[901].tradeData.volume=50"); x=p.evaluate(EX); T('moitié clôturée : la moitié exposée',x['eur']==20,x)
    # moitié fermée en perte : perdue tout de suite, pas seulement à la fin
    p.evaluate("()=>{const t=trades.find(t=>t.ct&&String(t.ct.posId)==='901');window.__c=t.ct;t.ct={...t.ct,closedLots:.5,net:-15};dataRev++;renderAll()}"); x=p.evaluate(EX); T('moitié fermée en perte : la perte compte déjà',x['loss']==15 and x['eur']==20 and x['free']==265,x)
    p.evaluate("()=>{const t=trades.find(t=>t.ct&&String(t.ct.posId)==='901');t.ct={...t.ct,net:15}}"); x=p.evaluate(EX); T('… en gain : prudent, rien n’est ajouté',x['loss']==0 and x['free']==280,x); p.evaluate("()=>{const t=trades.find(t=>t.ct&&String(t.ct.posId)==='901');t.ct=window.__c;dataRev++}")
    # fermée, résultat pas encore reçu : toujours le pire cas
    p.evaluate("()=>{window.__p=OR.pos[901];delete OR.pos[901];renderAll()}"); x=p.evaluate(EX); T('fermée, résultat pas encore reçu : la place n’est pas rendue trop tôt',x['eur']>=20 and x['free']<=280,x); p.evaluate("()=>{OR.pos[901]=window.__p;renderAll()}")
    # clôtures
    def clos(v): p.evaluate("""async v=>{const t=trades.find(t=>t.ct&&String(t.ct.posId)==='901'),m=trades.find(x=>isClosed(x));t.close={...m.close,pnl:v};for(const k of ['closeTs','exitAt','at','date'])if(k in t.close)t.close[k]=typeof t.close[k]==='number'?Date.now():new Date().toISOString();delete __FK.pos[901];delete OR.pos[901];window.__ts=window.__ts||closeTsOf;closeTsOf=x=>x===t||x.id===t.id?Date.now():window.__ts(x);dataRev++;renderAll()}""",v); p.wait_for_timeout(500)
    clos('25'); x=p.evaluate(EX); T('clôturée en gain : rien d’exposé, la ligne n’est pas agrandie',x['eur']==0 and x['loss']==0 and x['free']==300,x)
    clos('-45'); x=p.evaluate(EX); T('clôturée en perte : la perte reste comptée',x['loss']==45 and x['eur']==0 and x['free']==255,x); g=nb(p.inner_text('.hd .ex')); T('… et elle est dite','45 € perdus aujourd’hui, 15 %' in g,g); T('aucune erreur',not e,e); ctx.close()
    # dépassement, sans stop, liées
    ctx,p,e=mk(b,[A],[(906,500,1,24230,24170)]); g=nb(p.inner_text('.hd .ex')); T('ordre trop gros : ce qui dépasse est écrit','300 €, 100 %' in g and '40 € de trop au pire' in g and 'BE ou mieux' not in g,g); p.evaluate("mlShow('o906')"); p.wait_for_timeout(1000); c=nb(p.inner_text('#orMain .ml-o')); T('… sur sa carte aussi','40 € de trop au pire : il te reste 260 €' in c,c); T('… sans rien bloquer',p.locator('#orMain .ml-o [data-hold=ocancel]').count()==1); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=mk(b,[(901,101,100,1,24290,0)],[(906,100,1,24230,0)]); x=p.evaluate(EX); g=nb(p.inner_text('.hd .ex')); T('sans stop : jamais compté pour zéro en silence, et pas de « au pire »',x['unk']==2 and 'pas comptées' in g and 'au pire' not in g,(x,g)); enc(p); T('… dit sur la ligne','sans stop' in nb(p.inner_text('#orMain')).lower()); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=mk(b,[A],[]); p.evaluate(ORD); p.wait_for_timeout(500); x=p.evaluate(EX); T('ordres et lignes additionnés',x['wait']==120 and x['nw']==4,x)
    p.evaluate("async()=>{await ctSave({orDuo:[{a:'s:a',b:'s:b'}]})}"); y=p.evaluate("()=>duoAll().length?exNow().wait:-1"); T('« une seule des deux » : comptée une fois',y==100,y)
    p.evaluate("()=>{go('home');renderHome();hmGo('idee')}"); p.wait_for_timeout(700); g=nb(p.inner_text('#hTodo')); T('Accueil, « Tes idées » : la part de chaque entrée armée et de chaque ordre',' '.join(g.split()).count('20 € 7 % si prise')+g.count('20 €, 7 %')==3 and '60 € 20 % si prise' in ' '.join(g.split()),g[:900])
    p.evaluate("mlShow('la')"); p.wait_for_timeout(1200); c=nb(p.inner_text('#orMain .ml-o')); T('entrée armée : montant, part, et les autres qui attendent','20 € de plus si elle est prise, 7 %' in c and '240 € au pire, 280 € si' in c and 'sans compter les 3 autres' in c,c); p.locator('[data-ex-graph=la]').tap(); p.wait_for_timeout(2200); s=p.evaluate("()=>({on:CV.on,sheet:!!OR.sheet,s:ML.s,lo:CV.yMap.lo,hi:CV.yMap.hi,n:Object.keys(CT.orLines).length})"); T('… « Graph » : stop et objectif de la ligne à l’écran',s['on'] and not s['sheet'] and s['s']=='la' and s['lo']<24230 and s['hi']>24290 and s['n']==2,s); T('aucune erreur',not e,e); ctx.close()
    # sans limite fixée ; journée finie
    ctx,p,e=mk(b,[A],[(906,100,1,24230,24170)]); p.evaluate("()=>{dayStopLine=()=>0;renderAll()}"); p.wait_for_timeout(300); T('sans ligne d’arrêt : le montant, aucun % inventé',p.locator('.hd .ex').count()==0 and '40 € exposés' in nb(p.inner_text('#hLive .lv-card')) and '%' not in p.inner_text('#hLive .ex-l'),p.inner_text('#hLive .ex-l')); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=mk(b,[A],[]); p.evaluate("()=>{const f=hmVerdict;hmVerdict=()=>({...f(),vt:'bad',word:'Stop'});renderAll()}"); p.wait_for_timeout(300); T('journée finie : « disponibles » ne s’affiche plus','disponible' not in p.inner_text('.hd .ex')); ctx.close()
    # tailles
    for w,h in ((320,640),(360,740),(844,390),(768,1024)):
        ctx,p,e=mk(b,[A,(902,101,100,2,24318,24328),(905,103,1,1,97500,97650)],[(906,100,1,24230,24170)],w,h); o=p.evaluate("()=>[...document.querySelectorAll('.ex,.ex *,.ex-l,#hLive .ml-r *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+.5||r.left<-.5||(e.matches('.ml-v small,.ml-v b')&&e.scrollWidth>e.clientWidth+1))}).map(e=>e.textContent.slice(0,40))"); T(f'{w} px : rien ne déborde à l’Accueil',not o,o)
        p.evaluate("mlShow('o906')"); p.wait_for_timeout(1000); o=p.evaluate("()=>[...document.querySelectorAll('#orMain .ex *,#orMain .ml *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+.5||r.left<-.5)}).length"); T('… ni dans En cours',o==0,o); T('… aucune erreur',not e,e); ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
