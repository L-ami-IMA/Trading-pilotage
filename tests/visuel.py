"""Journal : des blocs qu'on distingue (titre avec son filet, une position = une carte). « Comportement maintenant » : cases alignées, rien ne bouge sous le doigt, tout ce qui se notait avant se note encore."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f' {x}'))
OFF="()=>document.querySelectorAll('.toast,#toast').forEach(x=>x.style.display='none')"
BOX="s=>[...document.querySelectorAll(s)].filter(x=>x.offsetParent).map(x=>{const r=x.getBoundingClientRect();return [r.left,r.top+scrollY,r.width,r.height,x.scrollWidth-x.clientWidth]})"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((412,915),(360,740),(320,640),(844,390)):
        ctx,p,e=opened(b,'plein',w=w,h=h); p.evaluate("go('journal');jGo('done')"); p.wait_for_timeout(800); p.evaluate(OFF)
        C=p.evaluate(BOX,'#tList .jw'); T(f'{w} px : une carte par position, jamais collées',len(C)>=8 and all(b2[1]-(a[1]+a[3])>=8 for a,b2 in zip(C,C[1:])),[round(b2[1]-a[1]-a[3]) for a,b2 in zip(C,C[1:])])
        H=p.evaluate(BOX,'#tList .js h3'); T('… deux groupes nettement séparés',all(min(abs(x[1]-(c[1]+c[3])) for c in C if c[1]<x[1])>=28 for x in H if any(c[1]<x[1] for c in C))); T('… un filet à côté de chaque titre',p.evaluate("[...document.querySelectorAll('#tList .js h3 i')].every(x=>x.offsetWidth>20&&x.offsetHeight===1)"))
        T('… la question du plan est dans la carte de sa position',p.evaluate("[...document.querySelectorAll('#tList .jq')].every(q=>q.parentNode.matches('.jw')&&q.parentNode.querySelector('.jr').dataset.t===q.dataset.jq)")); p.screenshot(path=f'visuel-j{w}.png',full_page=w==412)
        p.evaluate("go('home')"); p.wait_for_timeout(700)
        if p.locator('#hLive .ml-r').count(): p.locator('#hLive .ml-r').first.tap(); p.wait_for_timeout(500)
        D='#hLive .lv-psy '; p.locator('#hLive .lv-psy>summary').first.tap(); p.wait_for_timeout(300); B=p.evaluate(BOX,D+'.mo-b')
        T(f'{w} px : 18 cases, assez grandes, aucun mot coupé',len(B)==18 and all(x[2]>=56 and x[3]>=48 and x[4]<=0 for x in B),B); T('… rien ne dépasse',p.evaluate("document.documentElement.scrollWidth")<=w)
        T('… plus aucun dessin de clavier dans le bloc',not p.evaluate("/\\p{Extended_Pictographic}/u.test(document.querySelector('#hLive .lv-psy').textContent)"))
        if w==412:
            y=lambda s:p.evaluate("s=>document.querySelector(s).getBoundingClientRect().top+scrollY",D+s); tap=lambda s:(p.locator(D+s).tap(),p.wait_for_timeout(900),p.evaluate(OFF)); on=lambda s:p.locator(D+s).get_attribute('aria-pressed')=='true'; M=lambda:p.evaluate("trades.find(t=>isLiveT(t)&&document.querySelector('#hLive [data-lv=\"'+t.id+'\"]')).tMoments")
            y0=y('[data-v=tense]'); tap('[data-v=tense]'); T('état noté, la case reste sous le doigt',on('[data-v=tense]') and abs(y('[data-v=tense]')-y0)<1.5,(y0,y('[data-v=tense]'))); T('… dans la fiche',M()[-1]['st']=='tense',M())
            y0=y('[data-v=fear]'); tap('[data-v=fear]'); T('ce qui pilote : noté, la case ne bouge pas',on('[data-v=fear]') and abs(y('[data-v=fear]')-y0)<1.5 and M()[-1]['d']==['fear']); tap('[data-v=cool]'); T('deux à la fois possible',on('[data-v=fear]') and on('[data-v=cool]'))
            y0=y('[data-v=cut]'); tap('[data-v=cut]'); T('envie : la réponse s’écrit sous la rangée, la case ne bouge pas',abs(y('[data-v=cut]')-y0)<1.5 and len(p.locator(D+'[data-mo=urge]').inner_text())>20); p.screenshot(path='visuel-c.png')
            tap('[data-v=hot]'); T('chaud : la réponse est sous les états, une seule à la fois','chaud' in p.locator(D+'[data-mo=state]').inner_text() and p.locator(D+'[data-mo=urge]').inner_text()=='' and not on('[data-v=tense]')); tap('[data-v=fear]'); T('retoucher enlève',not on('[data-v=fear]') and M()[-1]['d']==['cool']); T('un seul relevé pour tout ça',len(M())==1)
            p.evaluate("async()=>{const t=trades.find(t=>isLiveT(t)&&(t.tMoments||[]).length),o=t.tMoments[0],k=x=>new Date(Date.now()-x*6e4).toISOString();const u={...t,tMoments:[50,40,30,20,10].map(x=>({...o,at:k(x),last:k(x)}))};await dbPut('trades',u);upsert(trades,u);renderAll()}"); p.wait_for_timeout(600)
            if not p.locator(D+'.mo').is_visible(): p.locator('#hLive .lv-psy>summary').first.tap(); p.wait_for_timeout(300)
            T('relevés d’avant : trois, puis les plus anciens',p.locator(D+'.mo-tl>.mo-row').count()==3 and 'Les 2 plus anciens' in p.locator(D+'.mo-more').inner_text() and 'Chaud, Sang-froid, envie : couper maintenant' in p.locator(D+'.mo-tl').inner_text(),p.locator(D+'.mo-tl').inner_text()); T('… rien d’allumé d’avance',p.locator(D+'.mo-b.on').count()==0); p.screenshot(path='visuel-c2.png')
            i=p.evaluate("trades.find(t=>isLiveT(t)&&(t.tMoments||[]).length).id"); p.evaluate("i=>{go('journal');showT(i,false,'edit','s2')}",i); p.wait_for_timeout(900); d=p.locator('#tDetail .mg-mo-d'); T('même bloc dans la fiche',d.count()==1 and d.locator('.mo-b').count()==18)
            if d.locator('.mo-b').first.is_hidden(): d.locator('summary').first.tap(); p.wait_for_timeout(300)
            d.locator('[data-v=calm]').tap(); p.wait_for_timeout(900); T('… et il note',p.locator('#tDetail .mo [data-v=calm]').get_attribute('aria-pressed')=='true' and p.evaluate("i=>trades.find(t=>t.id===i).tMoments.at(-1).st",i)=='calm'); p.evaluate(OFF); p.locator('#tDetail .mo').evaluate("x=>scrollBy(0,x.getBoundingClientRect().top-120)"); p.wait_for_timeout(200); p.screenshot(path='visuel-f.png')
        T('aucune erreur',not e,e); ctx.close()
    # ---------- LE MÊME HABILLAGE PARTOUT (65-icones.js)
    src=lire('journal.py'); RICH=src[src.index('RICH="""')+8:]; RICH=RICH[:RICH.index('"""')]
    EMO=r"""()=>{const o={},re=/\p{Extended_Pictographic}/u,w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e||!re.test(n.data)||!e.offsetParent||e.closest('desc,script,style,textarea'))continue;const r=e.getBoundingClientRect();if(r.width)o[n.data.trim().slice(0,30)]=1}return Object.keys(o)}"""
    COL="""()=>[...document.querySelectorAll('.tx')].filter(x=>{const e=x.parentElement,c=getComputedStyle(e);return((/flex/.test(c.display)&&/column/.test(c.flexDirection))||/grid/.test(c.display))&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())}).map(x=>x.parentElement.textContent.slice(0,40))"""
    for w,h in ((412,915),(320,640)):
        ctx,p,e=opened(b,'plein',w=w,h=h); d0=p.evaluate("JSON.stringify(trades)"); p.evaluate(RICH); p.wait_for_timeout(700); bad=[]; col=[]; big=[]; nb=0
        ids=p.evaluate("trades.filter(isClosed).sort((a,b)=>execTsOf(b)-execTsOf(a)).map(t=>t.id)"); live=p.evaluate("trades.find(isLiveT).id")
        def vu(n):
            global nb
            p.wait_for_timeout(500); p.evaluate(OFF); x=p.evaluate(EMO); bad.extend([(n,y) for y in x]); col.extend(p.evaluate(COL)); nb+=p.locator('.tx:visible').count()
            if p.evaluate("document.documentElement.scrollWidth")>w: big.append(n)
        for g in ('home','journal','analyses','backup','activation'): p.evaluate("g=>go(g)",g); vu(g)
        for k in ('week','disc','stats','mind'): p.evaluate("k=>{go('evolution');document.querySelector(`#eTabs [data-etab=\"${k}\"]`).click()}",k); vu('évolution '+k)
        p.evaluate("go('prepare')"); p.wait_for_timeout(400)
        for n in range(1,5): p.evaluate("n=>document.querySelectorAll('#pTabs button')[n].click()",n); vu(f'préparer {n}')
        for i in (ids[2],ids[4]): p.evaluate("i=>{go('journal');showT(i)}",i); p.wait_for_timeout(500); p.evaluate("()=>document.querySelectorAll('#tDetail details:not([open])>summary').forEach(x=>x.click())"); vu('fiche')
        for i,k in ((live,'s1'),(live,'s2'),(ids[2],'s3'),(ids[2],'s4')): p.evaluate("([i,k])=>{go('journal');showT(i,false,'edit',k)}",[i,k]); vu('écriture '+k)
        T(f'{w} px : 19 écrans, plus aucun dessin de clavier visible',not bad and nb>60,(bad,nb)); T('… aucune icône séparée de son mot',not col,col); T('… rien ne dépasse',not big,big)
        if w==412:
            T('le texte d’origine reste lisible par l’appli',p.evaluate("()=>{const d=document.createElement('button');d.textContent='😨 Peur de rater';document.body.append(d);return new Promise(r=>setTimeout(()=>{const o=[d.textContent,d.querySelectorAll('svg').length];d.remove();r(o)}))}")==['😨 Peur de rater',1])
            T('ce qu’il tape et la feuille d’ordre : intouchés',p.evaluate("()=>{const t=document.createElement('textarea'),s=document.createElement('span'),v=document.createElement('div');t.textContent='🎯 à moi';v.id='orSheet';s.textContent='🔒';v.append(s);document.body.append(t,v);return new Promise(r=>setTimeout(()=>{const o=t.value==='🎯 à moi'&&!s.querySelector('svg');t.remove();v.remove();r(o)}))}"))
            p.evaluate("go('home')"); p.wait_for_timeout(800)
            if p.locator('#hLive .ml-r').count(): p.locator('#hLive .ml-r').first.tap(); p.wait_for_timeout(500)
            X=p.evaluate(BOX,'#hLive .lv-px'); T('carte en cours : stop, entrée, objectif, lot sur une ligne',len(X)==4 and max(x[1] for x in X)-min(x[1] for x in X)<1 and max(x[3] for x in X)-min(x[3] for x in X)<1 and all(x[4]<=0 for x in X) and [y.split('\n')[0] for y in p.locator('#hLive .lv-px').all_inner_texts()]==['Stop','Entrée','Objectif','Lot'],X); T('… mêmes gestes',p.locator('#hLive [data-lv-act=be]').count()==1 and p.locator('#hLive [data-lv-act=stop]').count()==1 and p.locator('#hLive [data-graph-t]').count()==1 and p.locator('#hLive .op-close').count()>=1)
            ms=p.evaluate("()=>{const a=performance.now();for(let i=0;i<20;i++)renderAll();return (performance.now()-a)/20}"); print('un redessin complet :',round(ms,1),'ms')
        T('aucune erreur',not e,e); ctx.close()
    # ---------- LES CHIFFRES DE LA FICHE (sa capture du 25/12, 23 h 30 : « ça ne s'inscrit pas »)
    MK="""async()=>{const at=new Date(Date.now()-6*36e5).toISOString(),cl=new Date(Date.now()-3*36e5).toISOString(),b={};TF.forEach(k=>b[k]='');Object.assign(b,{source:'retro',auto:{at,from:'app',cid:'z1'},tDate:at.slice(0,16),tInstrument:'BTC',tDirection:'Achat',tEntryActual:'50100.25',tLotActual:'0.01',tExecAt:at,tStop:'49000.5',stopInit:'49000.5',tTarget:'51500.75',tRisk:'11',tExitActual:'48991.5',closedAt:cl,tExitAt:cl,tSelf:[],tSelfG:[],images:[],links:[],close:{pnl:'-11.09'},exitm:{how:'sl'},events:[],created:at,updated:cl});
      const mk=async(id,x,y={})=>{const r={...JSON.parse(JSON.stringify(b)),id,...x};r.snapshot=await makeSnapshot(r,false);Object.assign(r,y);await dbPut('trades',r);upsert(trades,r)};await mk('rt1',{});await mk('rt2',{},{tStop:'48800.5'});await mk('rt3',{stopInit:''})}"""
    for w,h in ((412,915),(360,740),(320,640)):
        ctx,p,e=opened(b,'plein',w=w,h=h); p.evaluate(MK); p.wait_for_timeout(300); ok=p.evaluate("trades.find(t=>isClosed(t)&&t.source!=='retro'&&t.snapshot.fields.tEntryPlan).id")
        def lit(i): p.evaluate("i=>{go('journal');showT(i,true,'read')}",i); p.wait_for_timeout(500); p.evaluate("()=>document.querySelectorAll('#tDetail details').forEach(x=>x.open=true)"); p.wait_for_timeout(150); return p.locator('#tDetail .ph-exec').inner_text().replace('\u202f',' ').replace('\xa0',' ')
        s=lit(ok); V=p.evaluate("[...document.querySelectorAll('#tDetail .ph-exec .cmprow .cvl')].map(x=>[x.offsetWidth,x.offsetHeight,x.scrollWidth-x.offsetWidth])"); T(f'{w} px : fiche préparée, prévu ET réel écrits en face de chaque ligne',len(V)>=10 and all(x[0]>20 and x[1]>20 and x[2]<=1 for x in V) and 'Prévu' in s and 'Réel' in s,V)
        s=lit('rt1'); T('… sans fiche : entrée, stop et objectif écrits, rien de « conforme »',all(x in s for x in ('50 100,25','49 000,5','51 500,75','pas bougé','rien à comparer')) and 'conforme' not in s and 'dans le plan' not in s,s[:600]); T('… perte au stop et gain visé calculés','11 €' in s and '14 €' in s and '—' not in s); T('… un léger glissement n’est pas un dépassement','un peu glissé' in s and 'au-delà' not in s)
        s=lit('rt2'); T('… stop éloigné : les deux prix et « éloigné »','49 000,5' in s and '48 800,5' in s and 'éloigné' in s); s=lit('rt3'); T('… stop de départ pas vu : dit, pas deviné','pas vu' in s and 'pas bougé' not in s and 'dernier stop vu' in s)
        T('… rien ne dépasse, aucune erreur',p.evaluate("document.documentElement.scrollWidth")<=w and not e,e); ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
