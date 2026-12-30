"""Le mode scalp (85-scalp.js) : trois boutons, languette, cohérence avec la durée, place commune, sortie à l'heure, jamais deux ordres, jamais une position préparée fermée."""
import sys
from base import *
N=[0,0]; E=[]
def ok(c,l):
    N[0 if c else 1]+=1
    if not c: print('  ✗',l)
J=lambda p,s:p.evaluate(s)
sent=lambda p,t:p.evaluate("t=>__FK.log.filter(x=>x[0]===t).map(x=>x[1])",t)
CFG="v=>ctSave({scCfg:{...(CT.scCfg||{}),DAX:v}})"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    def start(sc='calme',w=412,h=915,cfg=None,ouvre=True):
        ctx,p,e=opened(b,sc,w=w,h=h); E.append(e); p.evaluate("localStorage.cvTips=9;chartOpen()"); p.wait_for_timeout(1100); p.evaluate("cvSet('DAX','M5')"); p.wait_for_timeout(900)
        if cfg: p.evaluate(CFG,cfg)
        if ouvre: p.click('.cv-scb'); p.wait_for_timeout(1500)
        return ctx,p
    def hold(p,sel,ms):
        bx=p.locator(sel).bounding_box(); p.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); p.mouse.down(); p.wait_for_timeout(ms); p.mouse.up(); p.wait_for_timeout(150)
    off=lambda p,i:'off' in p.locator(i).get_attribute('class').split()
    msg=lambda p:p.locator('#scMsg').inner_text() if p.locator('#scMsg').is_visible() else ''
    C10={'sl':8,'tp':10,'min':10,'lot':1}
    # 1. première ouverture : rien de réglé, rien ne part
    ctx,p=start(ouvre=False); p.screenshot(path='sc-0.png'); p.click('.cv-scb'); p.wait_for_timeout(1700)
    ok(p.locator('#scCfg').is_visible(),'jamais réglé : la languette s’ouvre seule'); ok(off(p,'#scS') and off(p,'#scB') and off(p,'#scC'),'trois boutons éteints'); ok('stop' in msg(p).lower(),'dit ce qui manque : '+msg(p)); ok(not p.locator('#cvDock').is_visible(),'barre d’avant rangée')
    p.screenshot(path='sc-1.png'); hold(p,'#scB',1100); ok(not sent(p,2106),'éteint : rien ne part')
    L=J(p,"scLim()"); ok(4<L['cap']<200 and L['typ']<L['cap'],'bornes '+str(L)[:80])
    p.evaluate("()=>{for(const [k,v] of [['sl',.6],['tp',.8]]){const i=$('scI_'+k);i.value=Math.round(i.max*v);i.dispatchEvent(new Event('input',{bubbles:true}))}}"); p.wait_for_timeout(200)
    a=J(p,"scCfg()"); ok(0<a['sl']<=L['cap'] and 0<a['tp']<=L['cap'],'curseurs '+str(a)); p.click('[data-sc-st=sl][data-dir="1"]'); ok(J(p,"scCfg().sl")>a['sl'],'+ : un cran'); p.click('[data-sc-min="15"]'); ok(J(p,"scCfg().min")==15,'durée'); ok(J(p,"scLim().cap")>L['cap'],'plus de temps = plus loin'); p.wait_for_timeout(300); p.screenshot(path='sc-2.png')
    ok(J(p,"SC_MIN.at(-1)")==15,'15 min au plus')
    for _ in range(90): p.evaluate("document.querySelector('[data-sc-st=tp][data-dir=\"1\"]').click()")
    ok(J(p,"scCfg().tp<=scLim().cap+1e-9"),'le + s’arrête à la limite'); p.reload(); p.wait_for_timeout(1500); ok(J(p,"CT.scCfg.DAX.min")==15,'réglages gardés'); ctx.close()
    # 2. incohérent avec la durée : refusé, le chiffre n'est pas changé dans son dos
    ctx,p=start(cfg={'sl':1000,'tp':10,'min':10,'lot':.1}); ok(off(p,'#scB') and 'trop loin pour 10 min' in msg(p),'1000 pts refusés : '+msg(p)); ok(J(p,"scCfg().sl")==1000,'rien changé tout seul')
    p.evaluate(CFG,{**C10,'tp':900}); p.wait_for_timeout(600); ok('Objectif trop loin' in msg(p),'TP aussi : '+msg(p))
    p.evaluate(CFG,{**C10,'min':60}); p.wait_for_timeout(600); ok(off(p,'#scB'),'durée inconnue refusée')
    p.evaluate("v=>{__FK.spread=6;}",0); p.evaluate(CFG,C10); p.wait_for_timeout(1500); ok('Écart' in msg(p),'spread trop large : '+msg(p)); ctx.close()
    # 3. un scalp, de l'appui à la fermeture
    ctx,p=start(cfg=C10); ok(not off(p,'#scS') and not off(p,'#scB') and off(p,'#scC'),'prêt '+msg(p)); p.screenshot(path='sc-3.png')
    ok(J(p,"$('scB').dataset.ms")=='800' and '2 s' not in p.inner_text('#scB'),'dans ses règles : 0,8 s'); hold(p,'#scB',500); ok(not sent(p,2106),'appui court : rien'); ok('Maintiens' in msg(p),'et c’est dit')
    p.evaluate("()=>{window.__was=OT=ordNewTicket({inst:'DAX',side:-1,sl:'24500'})}"); hold(p,'#scB',1100); p.wait_for_timeout(2500); O=sent(p,2106); ok(len(O)==1 and O[0]['orderType']==1 and O[0]['tradeSide']==1 and O[0]['volume']==100,'un achat au marché '+str(O)[:200])
    ok(O[0]['relativeStopLoss']==800000 and O[0]['relativeTakeProfit']==1000000,'stop et objectif partent AVEC l’ordre'); ok(not sent(p,2110),'pas de recalage : la distance est la sienne'); ok(J(p,"OT===window.__was&&OT.sl==='24500'"),'son ticket d’avant est intact')
    P=J(p,"Object.values(__FK.pos)[0]"); ok(abs(P['price']-P['stopLoss']-8)<.02 and abs(P['takeProfit']-P['price']-10)<.02,'8 et 10 pts depuis l’entrée'); ok(J(p,"Object.values(CT.orHx)[0].dur")==10,'sortie à 10 min notée')
    t=J(p,"(()=>{const t=trades.find(t=>t.scalp);return t&&{m:t.tMode,s:t.scalp,b:(t.execBreach||[]),l:(t.stopLog||[]).length,e:t.events.map(x=>x.label)}})()"); ok(t and t['m']=='Scalping' and t['s']['min']==10 and t['l']==0,'fiche « Scalping », stop de départ juste '+str(t)[:300])
    ok(off(p,'#scS') and off(p,'#scB') and not off(p,'#scC'),'ouvert : seulement Fermer'); ok(':' in p.inner_text('#scTab') and ' R' in p.inner_text('#scTab'),'compte à rebours et R : '+p.inner_text('#scTab')); p.screenshot(path='sc-4.png')
    ok(abs(J(p,"rsRoom().room")-(J(p,"rsRoom().lim")-8))<.1,'la place des autres baisse d’autant'); hold(p,'#scB',1100); ok(len(sent(p,2106))==1,'jamais un 2ᵉ')
    hold(p,'#scC',300); ok(J(p,"Object.keys(__FK.pos).length")==1,'Fermer : appui court, rien'); hold(p,'#scC',1000); p.wait_for_timeout(900); ok(J(p,"Object.keys(__FK.pos).length")==0,'Fermer'); ok(p.locator('.cwq').count()==0,'pas de question après'); p.wait_for_timeout(2500); ok(not off(p,'#scB') or 'attends' in msg(p),'prêt à nouveau '+msg(p)); ctx.close()
    # 4. la place : jamais plus que ce qui reste, position préparée jamais fermée
    ctx,p=start('live',cfg=C10); z=J(p,"rsRoom().room"); ok(off(p,'#scC') and J(p,"$('scC').dataset.pos")=='','la position préparée n’est pas pour « Fermer »'); hold(p,'#scC',1200); ok(not sent(p,2111),'rien fermé')
    p.evaluate("()=>{window.__rc=expoFree;window.expoFree=()=>({cap:1000,why:'essai'})}"); p.evaluate(CFG,{**C10,'lot':z/8+1}); p.wait_for_timeout(700); ok(off(p,'#scB') and 'Il manque' in msg(p),f'plus que la place ({z}) : '+msg(p)); p.screenshot(path='sc-5.png'); hold(p,'#scB',1100); ok(not sent(p,2106),'pas parti')
    p.evaluate("()=>{window.expoFree=window.__rc}"); p.evaluate(CFG,{**C10,'lot':1}); p.wait_for_timeout(700); ok(not off(p,'#scB'),'plus petit : ça passe '+msg(p)); hold(p,'#scS',1100); p.wait_for_timeout(2000); ok(J(p,"Object.keys(__FK.pos).length")==2,'vente ouverte à côté'); hold(p,'#scC',1000); p.wait_for_timeout(900); ok(J(p,"Object.keys(__FK.pos).join()")=='5001','seul le scalp est fermé'); ctx.close()
    # la place disparaît pendant l'appui
    ctx,p=start(cfg=C10); bx=p.locator('#scB').bounding_box(); p.mouse.move(bx['x']+20,bx['y']+20); p.mouse.down(); p.wait_for_timeout(300); p.evaluate("()=>{CT.scCfg.DAX.lot=90}"); p.wait_for_timeout(1900); p.mouse.up(); p.wait_for_timeout(600); ok(not sent(p,2106),'plus la place pendant l’appui : rien ne part'); ctx.close()
    # ses trois limites : éteint, pas 2 s (30/12, 11 h 56)
    ctx,p=start(cfg={**C10,'lot':20}); ok(off(p,'#scB') and off(p,'#scS') and 'ton maximum est' in msg(p),'au-dessus de son maximum : '+msg(p)); hold(p,'#scB',2400); ok(not sent(p,2106),'même 2,4 s : rien ne part')
    p.screenshot(path='sc-9.png'); p.evaluate(CFG,C10); p.wait_for_timeout(700); ok(not off(p,'#scB'),'lot réduit : ouvert'); p.evaluate("()=>{const f=dayStats;window.dayStats=(...a)=>({...f(...a),n:3})}"); p.wait_for_timeout(700); ok(off(p,'#scB') and '3 positions du jour' in msg(p),'maximum du jour : '+msg(p)); hold(p,'#scB',2400); ok(not sent(p,2106),'rien ne part'); ctx.close()
    ctx,p=start(cfg=C10); p.evaluate("()=>{settings.dayLog={...(settings.dayLog||{}),[todayKey()]:{at:new Date().toISOString(),vol:true}}}"); p.wait_for_timeout(700); ok(off(p,'#scB') and 'arrêté ta journée' in msg(p),'journée arrêtée : '+msg(p)); hold(p,'#scB',2400); ok(not sent(p,2106),'rien ne part'); ctx.close()
    # arrêtée PENDANT l'appui, juste avant la fin
    ctx,p=start(cfg=C10); bx=p.locator('#scB').bounding_box(); p.mouse.move(bx['x']+20,bx['y']+20); p.mouse.down(); p.wait_for_timeout(350); p.evaluate("()=>{settings.dayLog={[todayKey()]:{at:new Date().toISOString(),vol:true}}}"); p.wait_for_timeout(1200); p.mouse.up(); ok(not sent(p,2106),'arrêtée pendant l’appui : rien ne part'); ctx.close()
    # pause après une perte : un rappel, 0,8 s
    ctx,p=start('perte',cfg=C10); J(p,"window.lossPauseLeft=()=>12"); p.wait_for_timeout(1200); ok(not off(p,'#scB') and 'Pause' in msg(p) and J(p,"$('scB').dataset.ms")=='800','pause : rappelée, pas bloquée : '+msg(p)); ctx.close()
    # 5. ligne d'arrêt touchée, compte réel, hors ligne
    ctx,p=start('stop',cfg=C10); ok('Journée terminée' in msg(p),'journée finie : rappelé '+msg(p)); ctx.close()
    ctx,p=start('perte',cfg=C10); p.evaluate("()=>{window.dayStopLine=()=>80}"); p.wait_for_timeout(1500); ok('Ligne d’arrêt' in msg(p),'dit : '+msg(p)); ok(off(p,'#scB') and off(p,'#scS'),'ligne d’arrêt : '+msg(p)); hold(p,'#scB',1100); ok(not sent(p,2106),'rien ne part'); ctx.close()
    ctx,p=start(cfg=C10); p.evaluate("()=>{CT.live=true;CT.ordLive=false}"); p.wait_for_timeout(700); ok(off(p,'#scB'),'compte réel : '+msg(p)); p.evaluate("()=>{CT.live=false}"); p.wait_for_timeout(600); p.evaluate("__FK.tunnel();ordDisconnect()"); p.wait_for_timeout(900); ok(off(p,'#scB'),'réseau coupé : '+msg(p)); ctx.close()
    # 6. l'heure : fermé seul, lui seulement
    ctx,p=start('live',cfg={**C10,'sl':4,'tp':5,'min':3}); hold(p,'#scB',1100); p.wait_for_timeout(1800); ok(J(p,"Object.keys(__FK.pos).length")==2,'ouvert'); p.evaluate("()=>{const q=Object.values(OR.pos).find(scOf);for(const x of [q,__FK.pos[q.positionId]])x.tradeData.openTimestamp-=181e3}"); p.wait_for_timeout(7000); ok(J(p,"Object.keys(__FK.pos).join()")=='5001','3 min : fermé seul, l’autre reste'); p.screenshot(path='sc-6.png'); ctx.close()
    ctx,p=start(cfg=C10); hold(p,'#scB',1100); p.wait_for_timeout(1800); p.click('[data-sc=off]'); p.wait_for_timeout(600); ok(p.locator('#cvDock').is_visible() and J(p,"!CV.sc"),'mode quitté'); p.click('#cvPos'); p.wait_for_timeout(700); t=p.inner_text('#orSheet'); ok('Fermée au plus tard' in t and 'enlever' not in t,'« En cours » : heure dite, pas enlevable'); p.screenshot(path='sc-7.png'); ctx.close()
    # 7. réponse perdue : un seul ordre, et le ticket attend
    ctx,p=start(cfg=C10); p.evaluate("__FK.lose=true"); hold(p,'#scB',1100); p.wait_for_timeout(6000); ok(len(sent(p,2106))==1 and J(p,"Object.keys(__FK.pos).length")==1,'réponse perdue : une position'); ok(not off(p,'#scC'),'et « Fermer » la connaît'); ctx.close()
    ctx,p=start(cfg=C10); p.evaluate("__FK.reject=true"); hold(p,'#scB',1100); p.wait_for_timeout(700); ok(J(p,"Object.keys(__FK.pos).length")==0 and len(msg(p))>5,'refus dit : '+msg(p)); p.screenshot(path='sc-8.png'); ctx.close()
    # 8. un trait ne se règle pas ici ; retour ; tailles
    ctx,p=start(cfg=C10); p.evaluate("()=>{const m=CV.yMap;cvDrSet([{id:'h1',type:'h',ut:'M5',a:{t:CV.bars.at(-20).t,p:(m.lo+m.hi)/2}}]);cvDirty()}"); p.wait_for_timeout(300); r=p.locator('#cvCanvas').bounding_box(); y=J(p,"cvYp(cvDrList()[0].a.p)"); p.mouse.click(r['x']+200,r['y']+y); p.wait_for_timeout(500); ok(J(p,"!CV.sel") and p.locator('#scC').is_visible(),'toucher un trait : les boutons restent'); p.evaluate("chartClose()"); p.wait_for_timeout(400); p.evaluate("chartOpen()"); p.wait_for_timeout(500); ok(p.locator('#cvDock').is_visible(),'graphique rouvert : normal'); ctx.close()
    for w,h in((412,915),(360,740),(320,640),(720,1081),(915,412),(1280,800)):
        ctx,p=start(w=w,h=h,cfg=C10); p.click('.sc-tab'); p.wait_for_timeout(400); p.screenshot(path=f'sc-w{w}.png')
        ov=J(p,"[...document.querySelectorAll('#cvSc *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('.or-hold-fill')}).map(e=>e.className||e.tagName).join()"); ok(ov=='',f'{w} : dépasse {ov}')
        cut=J(p,"[...document.querySelectorAll('#cvSc button,#cvSc .sc-v,#cvSc .sc-l,#scTab>*')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.className+':'+e.textContent.slice(0,24)).join()"); ok(cut=='',f'{w} : coupé {cut}')
        ok(J(p,"['scS','scB','scC'].every(i=>{const r=$(i).getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.bottom<=innerHeight&&e&&!!e.closest('#'+i)})"),f'{w} : trois boutons touchables'); p.evaluate("scOff()"); p.wait_for_timeout(450); dk=J(p,"[...document.querySelectorAll('#cvDock *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).length"); ok(dk==0,f'{w} : barre du bas'); p.screenshot(path=f'sc-d{w}.png'); ctx.close()
    b.close()
bad=[x for e in E for x in e if 'favicon' not in x and 'ERR_' not in x]
print('OK',N[0],'échecs',N[1],'erreurs',bad[:6])
sys.exit(1 if N[1] or bad else 0)
