"""Journal : des blocs qu'on distingue (titre avec son filet, une position = une carte). « Comportement maintenant » : cases alignées, rien ne bouge sous le doigt, tout ce qui se notait avant se note encore."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f' {x}'))
OFF="()=>document.querySelectorAll('.toast,#toast').forEach(x=>x.style.display='none')"
BOX="s=>[...document.querySelectorAll(s)].filter(x=>x.offsetParent).map(x=>{const r=x.getBoundingClientRect();return [r.left,r.top+scrollY,r.width,r.height,x.scrollWidth-x.clientWidth]})"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((412,915),(360,740),(320,640),(844,390)):
        ctx,p,e=opened(b,'plein',w=w,h=h); p.evaluate("go('journal')"); p.wait_for_timeout(800); p.evaluate(OFF)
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
    b.close()
print(f'\n{sum(R)}/{len(R)}')
