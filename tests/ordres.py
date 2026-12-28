import sys
from base import *
CS=lire('traits.js'); N=[0,0]; E=[]
def ok(c,l):
    N[0 if c else 1]+=1
    if not c: print('  ✗',l)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    def start(sc,w=412,h=915,ut='H1',still='true'):
        ctx,p,e=opened(b,sc,w=w,h=h); p.evaluate("()=>{localStorage.cvTips=9;"+CS+"}"); p.evaluate(f"__FK.still={still};chartOpen()"); p.wait_for_timeout(1100); p.evaluate(f"cvSet('DAX','{ut}')"); p.wait_for_timeout(1000); E.append(e); return ctx,p
    J=lambda p,s:p.evaluate(s)
    sent=lambda p,t:p.evaluate("t=>__FK.log.filter(x=>x[0]===t).map(x=>x[1])",t)
    def hold(p,sel,ms):
        'send' in sel and trois(p); q=p.locator('#orSheet '+sel).first; q.scroll_into_view_if_needed(); bx=q.bounding_box(); p.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); p.mouse.down(); p.wait_for_timeout(ms); p.mouse.up(); p.wait_for_timeout(450)
    def xy(p,price,x=250): return p.evaluate("([v,x])=>{const r=CV.cv.getBoundingClientRect();return [r.left+x,r.top+cvYp(v)]}",[price,x])
    def tap(p,x,y): p.mouse.move(x,y); p.mouse.down(); p.mouse.up(); p.wait_for_timeout(560)
    def drag(p,x,y,x2,y2):
        p.mouse.move(x,y); p.mouse.down(); p.mouse.move((x+x2)/2,(y+y2)/2,steps=5); p.mouse.move(x2,y2,steps=5); p.mouse.up(); p.wait_for_timeout(350)
    # --- graphique : en-tête, outils, sélection
    ctx,p=start('calme')
    ok(p.locator('[data-cvut]').count()==9,'9 UT'); 
    vis=J(p,"[...document.querySelectorAll('[data-cvut]')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>=30})"); ok(vis,'UT toutes visibles')
    p.click('[data-cvut=M15]'); p.wait_for_timeout(700); ok(J(p,"CV.ut")=='M15','UT change'); p.click('[data-cvut=H1]'); p.wait_for_timeout(700)
    p.click('#cvIb'); ok(p.locator('#cvInst [data-cvinst]').count()==3,'instruments'); p.click('[data-cvinst=DJ]'); p.wait_for_timeout(700); ok(J(p,"CV.inst")=='DJ' and p.locator('#cvInst').get_attribute('class').find('hide')>0,'instrument choisi'); p.click('#cvIb'); p.click('[data-cvinst=DAX]'); p.wait_for_timeout(800)
    left=J(p,"cvLeft()"); ok(':' in left,'compte à rebours '+left)
    outil(p,'seg'); ok(p.locator('#cvHint').is_visible() and 'Glisse' in p.inner_text('#cvHint'),'consigne tracé')
    bx=p.locator('#cvCanvas').bounding_box(); drag(p,bx['x']+80,bx['y']+500,bx['x']+260,bx['y']+350)
    ok(J(p,"cvDrList().length")==1 and p.locator('#cvSelBar').is_visible(),'oblique tracée, barre de réglage'); ok(J(p,"CV.tool")is None,'outil relâché')
    p.click('[data-cvact=sty]'); ok(p.locator('#cvStyle').is_visible(),'style ouvert'); p.click('#cvsFld',position={'x':p.locator('#cvsFld').bounding_box()['width']*3.5/12,'y':6}); ok(J(p,"cvDrList()[0].col")=='#d57573','couleur touchée dans le champ'); p.click('[data-cvw="4"]'); ok(J(p,"cvDrList()[0].w")==4,'épaisseur'); p.click('[data-cvact=sty]')
    p.click('[data-cvact=lock]'); ok(J(p,"cvDrList()[0].lock")and not p.locator('#cvDel').is_visible(),'verrou : pas d’effacement'); p.click('[data-cvact=lock]')
    p.click('[data-cvact=inf]'); ok(J(p,"cvDrList()[0].ext")==1,'infini'); p.click('[data-cvact=pass]'); ok(J(p,"cvDrList()[0].pass")and p.locator('.cv-tol').is_visible(),'passages + tolérance')
    p.click('#cvDel'); ok(J(p,"cvDrList().length")==0,'effacé'); p.click('.t-act'); p.wait_for_timeout(200); ok(J(p,"cvDrList().length")==1,'remis'); p.evaluate("cvDrSet([]);CV.sel=null;cvDrChrome();cvDirty()")
    ok(p.locator('#cvDock').is_visible() and not p.locator('#cvSelZ').is_visible(),'barre du pouce revenue')
    # réticule
    p.mouse.move(150,400); p.mouse.down(); p.wait_for_timeout(500); ok(J(p,"!!CV.cross"),'réticule'); p.screenshot(path='o-cross.png'); p.mouse.up(); p.wait_for_timeout(350); ok(J(p,"!!CV.cross") and not J(p,"!!CV.full"),'réticule : il reste au lever du doigt'); tap(p,150,400); ok(not J(p,"!!CV.cross") and not J(p,"!!CV.full"),'un toucher le ferme')
    # --- ticket au marché, placement au doigt
    p.click('[data-cvord]'); p.wait_for_timeout(700)
    ok(J(p,"document.querySelector('#orSendBox .or-hold').disabled"),'rien d’envoyable au départ'); p.click('[data-or-side="1"]')
    ok('stop' in p.inner_text('#orSendBox').lower(),'stop réclamé')
    h0=J(p,"$('orPanel').offsetHeight"); p.wait_for_timeout(200); ok(J(p,"OT.pick")=='sl','sens choisi : le graphique attend le stop tout seul'); ok(p.locator('#cvHint').is_visible() and 'stop' in p.inner_text('#cvHint'),'consigne stop sur le graphique')
    p.click('[data-or-pick=sl]'); ok(J(p,"OT.pick")=='','retoucher annule'); ok(abs(J(p,"$('orPanel').offsetHeight")-h0)<3,'le ticket ne change pas de taille en visant'); p.click('[data-or-pick=sl]'); p.wait_for_timeout(300)
    x,y=xy(p,24280,60); tap(p,x,y); sl=J(p,"ordNum(OT.sl)"); ok(24250<sl<24311,'stop posé '+str(sl)); ok(J(p,"OT.pick")=='tp' and 'sans objectif' in p.inner_text('#orSendBox') and p.locator('[data-hold=send]').count()==0,'puis l’objectif, facultatif ; rien d’envoyable pendant qu’on vise'); p.click('[data-or=next]')
    if not(sl<24309): p.evaluate("ordSetField('sl','24285')")
    p.evaluate("ordSetField('sl','24285');ordSetField('lot','0.01');OR.fit=null;cvDirty()"); p.wait_for_timeout(200)
    # glisser l'étiquette
    p.evaluate("ordSetField('tp','24360');ordRenderNew();cvDirty()"); p.wait_for_timeout(300)
    g=J(p,"OR.grips.find(g=>g.k==='tp')"); cb=p.locator('#cvCanvas').bounding_box(); gx,gy=cb['x']+(g['x0']+g['x1'])/2,cb['y']+(g['y0']+g['y1'])/2; tp0=J(p,"ordNum(OT.tp)"); drag(p,gx,gy,gx,gy-60); tp=J(p,"ordNum(OT.tp)"); ok(tp>tp0+3,f'étiquette TP glissée {tp0} → {tp}')
    trois(p); ok('Préparer' in p.inner_text('#orWarn'),'alerte sans fiche'); ok('2 s' in p.inner_text('#orSendBox'),'appui 2 s hors fiche')
    ok(J(p,"$('orPanel').scrollHeight<=$('orPanel').clientHeight+2"),'ticket entier sans défilement')
    # appui court : rien
    hold(p,'[data-hold=send]',900); ok(not sent(p,2106),'appui de 0,9 s hors règles : rien ne part')
    p.locator('[data-hold=send]').first.click(); ok(not sent(p,2106),'un clic n’envoie rien')
    # stop et lot : pas de −/+
    p.click('[data-or-foc=sl]'); ok(p.locator('.or-edit .or-row').count()==1,'une case touchée : un seul réglage ouvert'); p.click('[data-stp=sl][data-dir="1"]'); ok(J(p,"ordNum(OT.sl)")<24285,'achat, stop + : plus loin'); p.click('[data-stp=sl][data-dir="-1"]'); ok(J(p,"ordNum(OT.sl)")==24285,'achat, stop − : plus près'); t0=J(p,"ordNum(OT.tp)"); p.click('[data-or-foc=tp]'); p.click('[data-stp=tp][data-dir="1"]'); ok(J(p,"ordNum(OT.tp)")>t0,'achat, objectif + : plus loin'); p.evaluate(f"ordSetField('tp','{t0}')"); p.evaluate("ordSetField('sl','24285')")
    p.click('[data-or-foc=lot]'); p.click('#orLotRisk'); mx=J(p,"ordNum(OT.lot)"); ok(3<mx<5,'lot max '+str(mx)); p.evaluate("ordSetField('lot','0.02')")
    n=J(p,"OR.hold"); hold(p,'[data-hold=send]',2200); p.wait_for_timeout(600); L=sent(p,2106); ok(len(L)==1 and L[0]['volume']==2 and L[0]['tradeSide']==1 and L[0]['relativeStopLoss']==2600000,'ordre 0,02 lot, SL relatif '+str(L))
    ok(p.locator('.or-done.ok').is_visible(),'position ouverte affichée'); p.screenshot(path='o-done.png')
    am=sent(p,2110); ok(J(p,"Math.abs(Number(Object.values(__FK.pos)[0].stopLoss)-24285)<.01"),'stop au prix exact')
    p.click('.or-done [data-or-tab=pos]'); p.wait_for_timeout(500); pid=J(p,"Object.keys(__FK.pos)[0]"); ok(p.locator('[data-opos]').count()==1 and 'R' in p.inner_text('.or-pl'),'carte en cours')
    # break even refusé si prix sous l'entrée ; prix monte puis BE
    p.evaluate("__FK.px=24340"); p.wait_for_timeout(1000); p.click('[data-p-act=be]'); p.wait_for_timeout(500); ok(J(p,f"Number(__FK.pos['{pid}'].stopLoss)")==24311,'BE posé'); ok('stop protégé' in p.inner_text('[data-opos]') or 'on' in p.locator('[data-p-act=be]').get_attribute('class'),'BE visible')
    # éloigner le stop : 2 s
    p.click('[data-p-act=edit]'); p.wait_for_timeout(300); a=J(p,"[ordNum(OR.edit.sl),ordNum(OR.edit.tp)]"); p.evaluate("ordEditStep('sl',1);ordEditStep('tp',1)"); z=J(p,"[ordNum(OR.edit.sl),ordNum(OR.edit.tp)]"); ok(z[0]<a[0] and z[1]>a[1],'position ouverte : + éloigne aussi '+str((a,z))); p.evaluate("ordEditStep('sl',-1);ordEditStep('tp',-1)"); ok(J(p,"[ordNum(OR.edit.sl),ordNum(OR.edit.tp)]")==a,'… et − revient'); p.fill('[data-or-ed=sl]','24290'); p.wait_for_timeout(150); ok('Éloigner' in p.inner_text('#orEdBtn'),'éloigner signalé'); p.keyboard.press('Tab')
    hold(p,'[data-hold=edapply]',900); ok(J(p,f"Number(__FK.pos['{pid}'].stopLoss)")==24311,'0,9 s : stop pas éloigné'); hold(p,'[data-hold=edapply]',2200); ok(J(p,f"Number(__FK.pos['{pid}'].stopLoss)")==24290,'2 s : stop éloigné')
    # ½ puis tout
    ok(p.locator('#orSheet [data-hold=phalf]').count()==1,'½ possible à 0,02'); p.locator('#orSheet [data-hold=phalf]').click(); ok(J(p,f"__FK.pos['{pid}'].tradeData.volume")==2,'clic : rien'); hold(p,'[data-hold=phalf]',1100); p.wait_for_timeout(300); ok(J(p,f"__FK.pos['{pid}'].tradeData.volume")==1,'½ clôturée'); ok(p.locator('#orSheet [data-hold=phalf]').count()==0,'½ impossible à 0,01')
    hold(p,'[data-hold=pclose]',1100); p.wait_for_timeout(500); ok(J(p,"Object.keys(__FK.pos).length")==0,'tout clôturé')
    # --- ordre à un prix : attente puis annulation
    p.evaluate("__FK.px=24310"); p.wait_for_timeout(900); p.click('[data-or-tab=new]'); p.wait_for_timeout(400); p.evaluate("ordClose()"); p.wait_for_timeout(300); p.evaluate("ordOpen({fresh:true})"); p.wait_for_timeout(500)
    p.click('[data-or-side="-1"]'); p.click('[data-or-foc=price]'); p.click('[data-or-type=px]'); p.evaluate("ordSetField('price','24340');ordSetField('sl','24360');ordSetField('tp','24290');ordSetField('lot','1')"); p.wait_for_timeout(200)
    ok('limite' in p.inner_text('#orKind'),'limite déduite'); rows=J(p,"[...document.querySelectorAll('#orTrade [data-lv]')].map(x=>x.dataset.lv).join()"); ok(rows=='sl,price,tp,lot','stop, entrée, objectif, lot '+rows); ok(p.locator('#orNow').is_visible(),'prix sur le rail'); p.screenshot(path='o-sell.png')
    p.click('[data-or-foc=tp]'); p.click('[data-stp=tp][data-dir="1"]'); ok(J(p,"ordNum(OT.tp)")<24290,'vente, objectif + : plus loin'); p.click('[data-stp=tp][data-dir="-1"]'); ok(J(p,"ordNum(OT.tp)")==24290,'vente, objectif − : plus près'); p.click('[data-or-foc=sl]'); p.click('[data-stp=sl][data-dir="1"]'); ok(J(p,"ordNum(OT.sl)")>24360,'vente, stop + : plus loin'); p.click('[data-stp=sl][data-dir="-1"]')
    p.click('[data-or-foc=price]'); p.click('[data-stp=price][data-dir="1"]'); ok(J(p,"ordNum(OT.price)")>24340,'entrée + : prix plus haut'); p.click('[data-stp=price][data-dir="-1"]')
    p.evaluate("for(let i=0;i<200;i++)ordStepField('tp',-1)"); ok(J(p,"ordNum(OT.tp)<24340"),'« plus près » ne traverse pas l’entrée'); p.evaluate("ordSetField('tp','');ordStepField('tp',1)"); ok(J(p,"ordNum(OT.tp)<24340"),'objectif vide : posé du bon côté'); p.evaluate("ordSetField('tp','24290')")
    hold(p,'[data-hold=send]',2200); p.wait_for_timeout(400); L=sent(p,2106); ok(len(L)==2 and L[1]['orderType']==2 and L[1]['limitPrice']==24340,'limite envoyée'); ok(p.locator('.or-done.pend').is_visible(),'confirmation'); p.screenshot(path='o-pend.png')
    p.evaluate("ordClose()"); p.wait_for_timeout(700); ok(p.locator('#cvPos').is_visible() and 'attend' in p.inner_text('#cvPos'),'bouton : un ordre attend'); p.click('#cvPos'); p.wait_for_timeout(500); ok(p.locator('[data-oord]').count()==1,'carte ordre'); hold(p,'[data-hold=ocancel]',900); p.wait_for_timeout(300); ok(J(p,"Object.keys(__FK.ord).length")==0,'annulé')
    # refus cTrader
    p.click('[data-or-tab=new]'); p.wait_for_timeout(300); p.evaluate("__FK.reject=true;OT.side=1;OT.type='mkt';OT.sl='24285';OT.lot='1';OT.tp='24360';ordRenderNew()"); p.wait_for_timeout(200); hold(p,'[data-hold=send]',2200); p.wait_for_timeout(400); ok(p.locator('.or-err').is_visible(),'refus affiché'); p.screenshot(path='o-err.png'); p.evaluate("__FK.reject=false")
    # --- entrée sur ligne
    p.evaluate("ordClose()"); p.wait_for_timeout(400); p.evaluate("demoLines()"); p.evaluate("()=>{const m=CV.yMap;cvDrList()[0].a.p=m.lo+(m.hi-m.lo)*.9;cvDirty()}"); p.wait_for_timeout(300) # toujours dans l'écran, quelle que soit l'heure
    x,y=xy(p,J(p,"cvDrList()[0].a.p"),200); tap(p,x,y); ok(p.locator('[data-cvact=lnent]').is_visible(),'ligne touchée : entrer dessus'); p.click('[data-cvact=lnent]'); p.wait_for_timeout(600); ok(J(p,"!!OT.ln"),'mode ligne'); p.evaluate("CV.sel=null;cvDrChrome()")
    p.click('[data-ln=kind][data-v=break]'); ok(J(p,"OT.ln.kind")=='break','cassure'); p.click('[data-ln=kind][data-v=touch]'); p.click('[data-ln=exp][data-v="4"]'); ok(J(p,"OT.ln.exp")==4,'valable 4 h'); p.click('.ln-kind .bk'); ok(J(p,"!OT.ln")and p.locator('[data-or-type=mkt]').is_visible(),'‹ revient aux choix')
    p.click('[data-or-type=ln]'); p.wait_for_timeout(300); ok(J(p,"OT.pick")=='line' and 'ligne' in p.inner_text('#cvHint'),'attend une ligne'); p.click('[data-or-type=mkt]'); ok(J(p,"OT.pick")=='','au marché annule l’attente')
    p.click('[data-or-type=ln]'); p.wait_for_timeout(400); x,y=xy(p,J(p,"cvDrList()[0].a.p"),200); tap(p,x,y); ok(J(p,"!!OT.ln"),'ligne choisie au doigt'); p.evaluate("OT.lot='1';ordRenderNew()"); p.wait_for_timeout(200)
    n0=len(sent(p,2106)); hold(p,'[data-hold=send]',900); ok(J(p,"!Object.values(CT.orLines||{}).length"),'0,9 s : pas armé'); hold(p,'[data-hold=send]',2200); p.wait_for_timeout(600); ok(J(p,"lnList().length")==1 and p.locator('.or-done.pend').is_visible(),'armée'); p.screenshot(path='o-armed.png')
    p.click('.or-done [data-or-tab=pos]'); p.wait_for_timeout(500); p.screenshot(path='o-lncard.png'); ok(p.locator('[data-hold=lnoff]').count()==1,'carte armée'); hold(p,'[data-hold=lnoff]',900); p.wait_for_timeout(500); ok(J(p,"lnList().length")==0,'désarmée')
    ctx.close()
    # --- journée arrêtée : alerte lourde
    ctx,p=start('calme'); p.evaluate("()=>{settings.dayLog={...(settings.dayLog||{}),[todayKey()]:{at:new Date().toISOString(),vol:true}}}"); p.evaluate("ordOpen({fresh:true});OT.side=1;OT.sl='24285';OT.lot='1';ordRenderNew()"); p.wait_for_timeout(500); ok(p.locator('.or-w.heavy',has_text='arrêté ta journée').count()==1,'journée arrêtée signalée')
    # robot : arrêté puis en marche
    p.evaluate("()=>{CT.robotSeen=new Date().toISOString()}"); p.evaluate("demoLines()"); p.evaluate("lnBind(OT,cvDrList()[1])"); p.wait_for_timeout(400); ok('Robot arrêté' in p.inner_text('#orWarn'),'robot arrêté signalé'); ctx.close()
    # --- placer depuis la fiche
    ctx,p=start('calme'); p.evaluate("chartClose()"); p.wait_for_timeout(300); p.evaluate("go('prepare');$('tInstrument').value='DAX'"); p.evaluate("ordPlanOpen('t')"); p.wait_for_timeout(1500)
    for v in (24300,24280,24360):
        x,y=xy(p,v,120); tap(p,x,y)
    ok(J(p,"OT.pick")=='' and J(p,"OT.side")==1,'3 touches, sens déduit'); v=J(p,"[OT.price,OT.sl,OT.tp].map(ordNum).join()"); p.click('.or-planok'); p.wait_for_timeout(600); ok(J(p,"['tEntryPlan','tStop','tTarget'].map(k=>ordNum($(k).value)).join()")==v,'écrit dans la fiche '+v); ok(not sent(p,2106),'mode fiche : rien d’envoyé'); ctx.close()
    # --- largeurs
    for w,h in((360,740),(320,640),(768,1024),(915,412)):
        ctx,p=start('live',w=w,h=h); p.screenshot(path=f'o-w{w}.png')
        ov=lambda:J(p,"[...document.querySelectorAll('.cv-top *,.cv-dock *,.or-panel *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.or-inst,.or-hold-fill')}).map(e=>e.className||e.tagName).slice(0,4).join()")
        ok(ov()=='',f'débord {w} graphique {ov()}'); p.evaluate("ordOpen({fresh:true});OT.side=1;OT.sl='24285';OT.tp='24360';OT.exit={...OT.exit,m:'tp'};ordRenderNew()"); p.wait_for_timeout(400); p.screenshot(path=f'o-t{w}.png'); ok(ov()=='',f'débord {w} ticket {ov()}')
        cut=J(p,"[...document.querySelectorAll('.or-panel button,.or-sub,.or-lab b')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.className+':'+e.textContent.slice(0,20)).join()"); ok(cut=='',f'coupé {w} {cut}')
        p.click('#orTabPos'); p.wait_for_timeout(400); ok(ov()=='',f'débord {w} en cours'); p.screenshot(path=f'o-p{w}.png'); ctx.close()
    b.close()
bad=[x for e in E for x in e if 'favicon' not in x and 'ERR_' not in x]
print('OK',N[0],'échecs',N[1],'erreurs',bad[:6])
