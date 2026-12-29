from base import *
import re
def T(name,cond,x=''): print(('OK   ' if cond else 'ECHEC ')+name,'' if cond else x)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # --- matin : plan, anneau, état, semaine
    ctx,p,e=opened(b,'matin')
    p.screenshot(path='i-matin.png')
    p.tap('[data-hm-info]'); p.wait_for_timeout(200); T('anneau : détail ouvert',p.locator('.hi').is_visible()); p.screenshot(path='i-info.png')
    p.tap('[data-hm-info]'); p.wait_for_timeout(100); T('détail refermé',p.locator('.hi').count()==0)
    T('une situation sans historique : pas de flèche',p.locator('[data-hm-sits]').count()==0)
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(200); T('plan : formulaire',p.locator('#hPlan [data-pl-go]').is_visible())
    p.tap('#hPlan [data-pl-i=DAX]'); p.tap('#hPlan [data-pl-n="2"]'); p.tap('#hPlan [data-pl-o=gains]'); p.wait_for_timeout(100)
    p.tap('#hPlan [data-pl-p]'); p.keyboard.press('Control+End'); p.keyboard.type(' Test.'); p.evaluate('renderHome()'); T('texte gardé pendant un redessin',p.locator('#hPlan [data-pl-p]').input_value().endswith('Test.') )
    p.tap('#hPlan [data-pl-go]'); p.wait_for_timeout(500); T('plan validé -> 2 segments',p.locator('.hr-s').count()==2); T('plan en ligne',p.locator('#hPlan .hp b').inner_text()=='DAX'); T('parade une seule fois',p.locator('#home').inner_text().count('position de moins que prévu')==1 or print(p.locator('#home').inner_text()[:900]))
    p.screenshot(path='i-plan.png')
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(100); p.tap('#hPlan [data-plan-close]'); p.wait_for_timeout(100); T('modifier puis replier',p.locator('#hPlan .hp').is_visible())
    p.tap('[data-hm-act=state]'); p.wait_for_timeout(100); T('mon état ouvert',p.locator('#hState .hq4').is_visible()); p.screenshot(path='i-etat.png')
    p.tap('#hState [data-l="8"]'); p.wait_for_timeout(900); T('chaud -> Stop + pause',p.locator('.hd.bad').count()==1 and p.locator('#pauseSasH .sas').is_visible()); T('plus de Graphique en Stop',p.locator('[data-hm-act=chart]').count()==0); p.screenshot(path='i-pause.png')
    p.locator('.hk-d').nth(0).tap(); p.wait_for_timeout(150); T('jour : détail',p.locator('.hk .tl').count()>=1); p.locator('.hk').scroll_into_view_if_needed(); p.screenshot(path='i-jour.png')
    p.locator('.hk .tl').first.tap(); p.wait_for_timeout(400); T('jour -> fiche',p.locator('#journal').is_visible()); p.evaluate("go('home')")
    p.locator('.hk-d').nth(2).tap(); p.wait_for_timeout(100); T('jour de repos',p.locator('.hk-e').is_visible())
    p.tap('.hg'); p.wait_for_timeout(150); T('règles du droit',p.locator('.exi').is_visible()); p.tap('[data-exi-close]')
    p.tap('[data-hm-sync]'); p.wait_for_timeout(60); T('synchro visible',p.locator('.hm-sync.busy').count()==1); p.wait_for_timeout(1500); T('synchro finie',p.locator('.hm-sync.ok').count()==1)
    p.evaluate("__FK.fail=true"); p.tap('[data-hm-sync]'); p.wait_for_timeout(900); T('cTrader injoignable',p.locator('.hm-sync.bad').count()==1); p.evaluate("__FK.fail=false")
    p.evaluate("window.scrollTo(0,0)"); T('rien à relire : pas de bouton',p.locator('[data-hm-act=review]').count()==0)
    T('aucun « Clore ma séance »','Clore ma séance' not in p.content()); print(' erreurs',e); ctx.close()
    # --- vert : préparer, analyser, graphique
    ctx,p,e=opened(b,'vide'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(400); T('préparer',p.locator('#prepPos').is_visible()); T('une seule fiche : plus de bascule Analyse / Position',p.locator('#prepTabs,#prepAna').count()==0); p.tap('#instChips [data-v=DAX]'); p.evaluate("go('home')"); p.wait_for_timeout(300); T('idée commencée : le bouton la reprend et la nomme','Reprendre DAX' in p.locator('[data-hm-act=prep]').inner_text()); print(' erreurs',e); ctx.close()
    # --- plein
    ctx,p,e=opened(b,'plein'); p.wait_for_timeout(800)
    T('position en tête',p.locator('#hLive .lv-card').bounding_box()['y']<400); BX="[...document.querySelectorAll('#hLive .rruler circle')].at(-1).getAttribute('cx')"; r1=p.evaluate(BX); p.wait_for_timeout(1500); T('prix en direct bouge',r1!=p.evaluate(BX))
    T('à faire : toutes les lignes fermées, le bilan en premier',p.locator('#home .hl.open').count()==0 and p.evaluate("document.querySelector('#hTodo .hl').id")=='lane-bil'); p.tap('[data-hm-lane=bil]'); p.wait_for_timeout(400); T('une touche : il s’ouvre',p.locator('#lane-bil.open').count()==1); p.tap('[data-hm-lane=bil]'); p.wait_for_timeout(300)
    T('une seule ligne pour tes idées',p.locator('#lane-idee').count()==1 and p.locator('#lane-prep,#lane-armed,#lane-opp,#lane-wait').count()==0); p.locator('[data-hm-lane=idee]').tap(); p.wait_for_timeout(400); T('ligne dépliée',p.locator('#lane-idee [data-ord-go]').is_visible()); p.locator('#hTodo').scroll_into_view_if_needed(); p.screenshot(path='i-todo.png')
    p.locator('#lane-idee [data-xc-open=sk]').tap(); p.wait_for_timeout(100); p.evaluate('renderHome()'); T('panneau « pas prise » gardé',p.locator('#lane-idee .xc-panel[data-panel=sk]').is_visible())
    p.evaluate("goHomeTo('prep1')"); p.wait_for_timeout(500); T('goHomeTo clignote',p.evaluate("!!document.querySelector('[data-open-t=prep1].hflash')"))
    p.locator('#lane-idee [data-prep-a]').first.tap(); p.wait_for_timeout(400); T('opportunité -> préparer',p.locator('#prepPos').is_visible()); p.evaluate("go('home')")
    p.evaluate("()=>{const l=document.querySelector('[data-hm-bil]').closest('.hl');if(!l.classList.contains('open'))hmLane(l.id.slice(5),true)}"); p.wait_for_timeout(400); p.locator('[data-hm-bil]').tap(); p.wait_for_timeout(500); T('bilan -> fiche, étape bilan',p.evaluate("document.querySelector('#tTabs .on')?.dataset.tab")=='s4'); p.evaluate("go('home')")
    p.evaluate("window.scrollTo(0,0)"); p.locator('#hLive [data-graph-t]').tap(); p.wait_for_timeout(900); T('graph ouvert',p.evaluate('CV.on')); p.screenshot(path='i-graph.png'); p.evaluate("chartClose&&chartClose()"); p.wait_for_timeout(300)
    p.locator('#hLive [data-lv-act=be]').tap(); p.wait_for_timeout(1500); T('BE parti chez cTrader',p.evaluate("Object.values(__FK.pos)[0].stopLoss")==24280); p.screenshot(path='i-be.png')
    bx=p.locator('#hLive [data-hold=pclose]').bounding_box(); p.mouse.move(bx['x']+30,bx['y']+20); p.mouse.down(); p.wait_for_timeout(500); p.evaluate('renderHome()'); p.wait_for_timeout(900); p.mouse.up(); p.wait_for_timeout(4500)
    T('clôturée chez cTrader',p.evaluate("Object.keys(__FK.pos).length")==0); T('carte partie, anneau revenu',p.locator('#hLive .lv-card').count()==0 and p.locator('.hd.mini').count()==0); p.evaluate("window.scrollTo(0,0)"); p.screenshot(path='i-clos.png'); print(' erreurs',e); ctx.close()
    ctx,p,e=opened(b,'perte'); p.tap('[data-hm-sits]'); p.wait_for_timeout(200); T('situations dépliées',p.locator('.hw .sc-card').count()==2); p.locator('.hw .sc-card').first.tap(); p.wait_for_timeout(100); T('carte situation',p.locator('.hw .sc-det').count()==1); p.screenshot(path='i-perte.png'); ctx.close()
    # --- stop : protocole
    ctx,p,e=opened(b,'stop'); p.tap('[data-hm-act=review]'); p.wait_for_timeout(300); T('relire -> journal',p.locator('#journal').is_visible()); p.evaluate("go('home')"); T('protocole visible',p.locator('.pf-sum').is_visible()); p.screenshot(path='i-stop.png'); p.tap('.pf-sum'); p.wait_for_timeout(500); T('protocole ouvert',p.locator('[data-pr=what]').is_visible()); print(' erreurs',e); ctx.close()
    # --- position sans fiche, hors appli
    ctx,p,e=opened(b,'matin'); p.evaluate("""()=>{const n=Date.now();__FK.pos['7']={positionId:7,tradeData:{symbolId:101,volume:1,tradeSide:2,openTimestamp:n-6e4},price:24320,stopLoss:24350,positionStatus:1};__FK.deals.push({dealId:77,orderId:77,positionId:7,executionPrice:24320,volume:1,filledVolume:1,tradeSide:2,symbolId:101,executionTimestamp:n-6e4,dealStatus:2});__FK.socks.forEach(x=>x.out(2126,{executionType:3,position:__FK.pos['7'],order:{orderId:77,orderType:1,orderStatus:2,tradeData:__FK.pos['7'].tradeData}}));ctSyncNow(false)}"""); p.wait_for_timeout(2500)
    T('position 0,01 lot sans fiche visible en tête',p.locator('#hLive .lv-card').count()==1); p.evaluate("window.scrollTo(0,0)"); p.screenshot(path='i-sansfiche.png'); print(' erreurs',e); ctx.close()
    # --- la place de chaque chose (28/12) : ce qui sert sur le premier écran, rien en double, rien de coupé
    Y="s=>{const x=document.querySelector(s);return x&&x.offsetParent?Math.round(x.getBoundingClientRect().top+scrollY):null}"; BAS="()=>Math.round(document.querySelector('#nav').getBoundingClientRect().top)"
    for w,h in ((448,867),(412,820),(360,640),(320,568)):
        for sc in ('matin','calme','perte','plein','stop','vide'):
            ctx,p,e=opened(b,sc,w,h); p.wait_for_timeout(700); y=lambda s:p.evaluate(Y,s); n=f'{w}, {sc} : '
            T(n+'rien ne dépasse, rien n’est coupé, touches de 40 px',p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.hd-w b,.hd-st b,.ha-t span,.hl-t b,.hz .hc>b,.hg-h>b')].filter(x=>x.offsetParent).every(x=>x.scrollWidth<=x.clientWidth+1||getComputedStyle(x).display==='inline')&&[...document.querySelectorAll('.ha button,.hp,.hl-h,#hRemind button')].filter(x=>x.offsetParent).every(x=>x.getBoundingClientRect().height>=40)"))
            T(n+'verdict, puis position, puis le reste',y('#hDial')<(y('#hLive') or 9999) and (y('#hLive') or 0)<(y('#hAct') or 9999)<y('#hProgSec'))
            if sc in ('matin','calme','perte','vide') and w>=412: T(n+'verdict, attention, plan et actions sur le premier écran',p.evaluate("Math.round(document.querySelector('.ha-g').getBoundingClientRect().bottom)")<=p.evaluate(BAS),(p.evaluate("Math.round(document.querySelector('.ha-g').getBoundingClientRect().bottom)"),p.evaluate(BAS)))
            if sc=='plein': T(n+'ce qui presse passe avant « Nouvelle idée »',y('#hTodoSec')<y('#hAct')); T(n+'l’exposition n’est dite qu’une fois',p.evaluate("document.querySelector('#home').innerText.match(/exposés/g).length")==1)
            if sc=='matin': T(n+'un simple rappel passe après',y('#hTodoSec')>y('#hAct') and 'Relecture de la semaine' in p.inner_text('#hTodoSec'))
            if sc=='vide': T(n+'rien à faire : pas de titre vide',not p.locator('#hTodoSec').is_visible())
            if sc=='stop': T(n+'Stop : pas de chiffre de positions restantes',p.locator('.hd-n svg').count()==1 and p.inner_text('.hd-n').strip()=='')
            T(n+'aucune erreur',not e); w in (448,320) and p.screenshot(path=f'i-place-{w}-{sc}.png'); ctx.close()
    # « J'arrête » : une touche dans la rangée, la question au-dessous, jamais arrêté d'un seul toucher
    ctx,p,e=opened(b,'calme',448,867); p.tap('.ha-g [data-hm-stop=ask]'); p.wait_for_timeout(1200); T('J’arrête : la question s’affiche, rien n’est arrêté',p.locator('.ha-q').is_visible() and p.evaluate("!(settings.dayLog||{})[todayKey()]")); p.screenshot(path='i-arrete.png'); p.tap('[data-hm-stop=no]'); p.wait_for_timeout(200); T('Pas encore : la touche revient',p.locator('.ha-g [data-hm-stop=ask]').is_visible()); T('aucune erreur',not e); ctx.close()
    # largeurs
    for w in (360,320,768):
        ctx,p,e=opened(b,'plein',w=w); T(f'{w}px sans débordement',p.evaluate('document.documentElement.scrollWidth')<=w); p.screenshot(path=f'i-w{w}.png',full_page=True); ctx.close()
    b.close()
