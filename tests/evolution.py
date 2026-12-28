from base import *
R=[]
def T(n,c): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n)
def snap(p,n,full=False): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(650); p.screenshot(path=f'e-{n}.png',full_page=full)
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
RICH=lire('donnees-riches.js')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=opened(b,'plein'); p.evaluate(RICH); p.tap('nav [data-page=evolution]'); p.wait_for_timeout(600); n=lambda s:p.locator(s).count()
    T('pas de bandeau de séance',not vis(p,'#sessionBar')); T('réponse visible sans défiler',p.locator('#evTop .eh').bounding_box()['y']<330 and p.locator('#evSlope').bounding_box()['y']<460); print(p.locator('#evTop .eh').inner_text(),'|',p.locator('#evTop .es').inner_text())
    ok,tot=p.evaluate("(()=>{const f=Date.now()-30*864e5,D=trades.filter(t=>isClosed(t)&&closeTsOf(t)>=f),c=evCnt(D);return [c.ok,c.n]})()"); T('mêmes comptes que le Journal',f'{ok} sur {tot}' in p.locator('#evTop').inner_text()); T('colonnes = total',p.evaluate("evB.reduce((a,b)=>a+b.n,0)")==tot)
    bx=p.locator('#evSlope').bounding_box(); p.mouse.move(bx['x']+bx['width']*.3,bx['y']+60); p.mouse.down(); p.mouse.move(bx['x']+bx['width']*.5,bx['y']+60,steps=6); p.mouse.up(); p.wait_for_timeout(200); T('pente au doigt',vis(p,'.ec-p') and p.locator('#eTabs .on').get_attribute('data-etab')=='week'); snap(p,'pente')
    w=p.evaluate("(()=>{const w=topWeakness(30);return [w.label,w.n]})()"); T('même point faible que l’Accueil',p.locator('.ev-w>b').inner_text().lower()[:12]==w[0][:12]); p.tap('.ew-b'); p.wait_for_timeout(300); T('positions du point faible',n('#evWork .ev-l .jr')==min(8,w[1])); snap(p,'work',True)
    p.locator('#evWork .ev-l [data-t]').first.tap(); p.wait_for_timeout(500); T('fiche ouverte',vis(p,'#tDetail')); T('voisines = ces positions',f'sur {w[1]}' in p.locator('.jn').inner_text()); p.evaluate('history.back()'); p.wait_for_timeout(400); p.evaluate('history.back()'); p.wait_for_timeout(400); T('retour à Évolution',vis(p,'#evTop'))
    p.locator('.cm-edit > summary').tap(); p.locator('.cm-more summary').tap(); p.wait_for_timeout(200); snap(p,'commit',True); p.locator('.cm-more [data-cm=lot]').tap(); p.fill('#weekCommit','Je garde le lot de la fiche'); p.tap('#weekSave'); p.wait_for_timeout(300); p.tap('#weekSave'); p.wait_for_timeout(600); T('engagement changé',p.evaluate("settings.commit.rule")=='lot' and 'lot prévu' in p.locator('#evCommit').inner_text() and p.evaluate("settings.commitHist.length")>0)
    p.tap('#evStairs [data-exi]'); p.wait_for_timeout(300); T('règles du droit',vis(p,'.exi')); p.locator('[data-exi-close]').first.tap(); p.wait_for_timeout(200)
    p.tap('[data-etab=disc]'); p.wait_for_timeout(300); T('5 règles',n('#evRTop .er-w')==5); p.locator('#evRTop button.er').first.tap(); p.wait_for_timeout(300); T('écarts ouverts',n('#evRTop .ev-l .jr')>0); snap(p,'regles',True); p.locator('#eCal [data-doff]').first.tap(); p.wait_for_timeout(200); T('jour : pourquoi',vis(p,'.doff-pick')); p.locator('[data-doffset=edge]').tap(); p.wait_for_timeout(400); T('raison gardée',p.evaluate("Object.keys(settings.dayOff||{}).length")==1)
    p.tap('[data-etab=stats]'); p.wait_for_timeout(300); g=p.evaluate("[evSum(evSeq.filter(t=>jTone(t)!=='bad')),evSum(evSeq.filter(t=>jTone(t)==='bad')),evSum(evSeq)]"); T('règles + écarts = total',abs(g[0]+g[1]-g[2])<1e-6); bx=p.locator('#evLines').bounding_box(); p.mouse.move(bx['x']+80,bx['y']+60); p.mouse.down(); p.mouse.move(bx['x']+170,bx['y']+60,steps=5); p.mouse.up(); T('courbe au doigt',vis(p,'#evCap2 .jc-p')); snap(p,'res'); 
    for k in ('exit','expo','trail','skip'):
        p.tap(f'[data-ev-lane={k}]'); p.wait_for_timeout(350); T(f'repli {k}',p.locator(f'#ev-{k}.open .hl-b>div').bounding_box()['height']>40)
    snap(p,'lanes',True); p.tap('#evCap2 .jc-p'); p.wait_for_timeout(400); T('courbe → fiche',vis(p,'#tDetail')); p.evaluate("go('evolution')"); p.wait_for_timeout(200)
    p.tap('[data-etab=mind]'); p.wait_for_timeout(300); p.locator('[data-ev-lane=hon]').tap(); snap(p,'mental',True)
    for d in (7,90,0):
        p.tap(f'[data-days="{d}"]'); p.wait_for_timeout(200)
        for k in ('week','disc','stats','mind'): p.tap(f'[data-etab={k}]'); p.wait_for_timeout(200); snap(p,f'{d}-{k}',True) if (d,k) in ((7,'week'),(90,'week'),(0,'week'),(0,'stats'),(90,'mind')) else None
        tx=p.locator('#evolution').inner_text(); T(f'période {d}','NaN' not in tx and 'undefined' not in tx)
    # Accueil : goCommit ; Journal : frise sans changement d'écran
    p.evaluate("go('home')"); p.wait_for_timeout(200); p.evaluate("goCommit()"); p.wait_for_timeout(900); T('aller à l’engagement',p.locator('#evCommit').bounding_box()['y']<700)
    p.evaluate("go('journal');jGo('done')"); p.wait_for_timeout(300)
    p.evaluate("""()=>{const f=document.querySelector('#jFrise'),r=f.getBoundingClientRect(),t=(x)=>new Touch({identifier:1,target:f,clientX:x,clientY:r.top+40});const ev=(k,x)=>f.dispatchEvent(new TouchEvent(k,{bubbles:true,cancelable:true,touches:k==='touchend'?[]:[t(x)],changedTouches:[t(x)]}));ev('touchstart',300);for(let x=290;x>100;x-=20)ev('touchmove',x);ev('touchend',100)}"""); p.wait_for_timeout(500); T('glisser sur la frise ne change pas d’écran',p.evaluate('[curPage,jStep]')==['journal','done'])
    print(' erreurs',e); T('aucune erreur',not e); ctx.close()
    for w in (360,320,768):
        ctx,p,e=opened(b,'plein',w); p.evaluate(RICH); p.evaluate("go('evolution')"); ov=[]
        for k in ('week','disc','stats','mind'):
            p.evaluate("k=>{setETab(k);document.querySelectorAll('.hl').forEach(x=>x.classList.add('open'))}",k); p.wait_for_timeout(250); ov.append(p.evaluate('document.documentElement.scrollWidth')<=w)
            if w==320: snap(p,f'w-{k}')
        T(f'{w} px {ov}',all(ov) and not e); ctx.close()
    for sc in ('vide','calme','sansct'):
        ctx,p,e=opened(b,sc); p.evaluate("go('evolution')"); p.wait_for_timeout(300); snap(p,sc,True)
        for k in ('disc','stats','mind'): p.evaluate("k=>setETab(k)",k); snap(p,f'{sc}-{k}')
        tx=p.locator('#evolution').inner_text(); T(sc,not e and 'NaN' not in tx and 'undefined' not in tx); ctx.close()
    b.close(); print(sum(R),'/',len(R))
