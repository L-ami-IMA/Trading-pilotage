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
    # beaucoup d'écarts : dire quoi faire, une seule barre réagit, défiler ne choisit rien (28/12)
    ctx,p,e=opened(b,'calme',448,867); p.evaluate(lire('donnees-ecarts.js')); p.evaluate("go('evolution')"); p.wait_for_timeout(700)
    tx=p.locator('#evTop').inner_text(); T('jamais « stable » à 1 sur 30','stable' not in tx and '1 sur 30 dans tes règles' in tx and 'Ce qui casse le plus' in tx)
    T('pas d’éclair sur tout l’encadré',p.evaluate("getComputedStyle($('evSlope')).webkitTapHighlightColor")=='rgba(0, 0, 0, 0)')
    bx=p.locator('#evSlope').bounding_box(); tape=lambda i:(p.touchscreen.tap(bx['x']+bx['width']*(i+.5)/5,bx['y']+90),p.wait_for_timeout(250)); op=lambda:p.evaluate("[...document.querySelectorAll('.es-c')].map(c=>c.classList.contains('on')+getComputedStyle(c.querySelector('i')).opacity)")
    y0=p.locator('#evWork').bounding_box()['y']; tape(1); T('une seule barre choisie',op()==['false1','true1','false1','false1','false1']); T('rien ne saute dessous',abs(p.locator('#evWork').bounding_box()['y']-y0)<1); T('causes comptées','fois' in p.locator('#evCap').inner_text())
    n1=p.evaluate("evB[1].T.length"); p.tap('[data-ev-wk]'); p.wait_for_timeout(900); T('« Fermer » visible sous les onglets',p.locator('[data-ev-wk]').bounding_box()['y']>=(lambda q:q['y']+q['height'])(p.locator('#eTabs').bounding_box())); T('positions de la semaine',p.locator('#evWk .jr').count()==min(8,n1)); p.tap('[data-ev-wk]'); p.wait_for_timeout(200); T('refermées',p.locator('#evWk .jr').count()==0)
    p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(200); bx=p.locator('#evSlope').bounding_box(); tape(1); T('retoucher relâche',not any(x.startswith('true') for x in op()))
    p.evaluate("""()=>{const c=document.querySelector('.es-c'),r=c.getBoundingClientRect(),f=(k,y)=>c.dispatchEvent(new PointerEvent(k,{bubbles:true,pointerId:5,pointerType:'touch',clientX:r.left+20,clientY:y}));f('pointerdown',r.top+60);f('pointermove',r.top+50);f('pointercancel',r.top+40)}"""); T('défiler ne choisit rien',not any(x.startswith('true') for x in op()))
    k=p.evaluate("trades.filter(t=>processScore(t).items.filter(x=>!x[1]).length===1&&!processScore(t).pending).length"); q=p.evaluate("evLists.ask.length"); print(' à une règle près',k,'réponses manquantes',q)
    T('à une règle près = un seul écart ET bilan fait',k>0 and p.evaluate("evB.reduce((a,b)=>a+b.one,0)")==k and p.locator('.es-c u.po').count()>0 and 'à une règle près' in p.locator('#evCap').inner_text())
    T('ce seul geste : le bon compte',f'{1+k} sur 30' in p.locator('.ew-s').inner_text()); p.tap('.ew-q'); p.wait_for_timeout(300); T('réponses manquantes ouvertes',q>0 and p.evaluate("evLists.ask.every(t=>processScore(t).pending)") and p.locator('.ew-q+.ev-l .jq').count()==min(8,q) and str(q) in p.locator('.ew-q').inner_text())
    p.locator('.ew-q+.ev-l .jq [data-v=yes]').first.tap(); p.wait_for_timeout(1500); T('répondre « oui » la fait passer à une règle près',p.evaluate("evB.reduce((a,b)=>a+b.one,0)")==k+1 and f'{2+k} sur 30' in p.locator('.ew-s').inner_text())
    T('à refaire : une position tenue',p.evaluate("jTone(trades.find(t=>t.id===document.querySelector('.ev-m').dataset.evT))")=='ok'); T('remises à zéro sur une ligne',p.locator('#evStairs li.z').count()==1)
    p.locator('.ev-m').tap(); p.wait_for_timeout(500); T('à refaire → fiche',vis(p,'#tDetail')); p.evaluate("go('evolution');setETab('mind')"); p.wait_for_timeout(300); p.tap('[data-ev-act]'); p.wait_for_timeout(500); T('mental vide → dire comment je suis',vis(p,'#activation'))
    p.evaluate("go('prepare')"); p.wait_for_timeout(300); T('« Les lire » de taille normale',p.evaluate("(()=>{const h=$('utModeHint'),w=h.closest('.pp-mode'),o=h.innerHTML;h.innerHTML='<button class=linkbtn>Les lire</button>';const c=getComputedStyle(h.firstChild).minHeight;h.innerHTML=o;return !!w&&c})()")=='40px')
    T('aucune erreur (écarts)',not e); ctx.close()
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
