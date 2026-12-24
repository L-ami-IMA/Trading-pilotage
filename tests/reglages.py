"""Réglages et « Mon état », refaits le 24/12 : rien de perdu, contrat d'Ulysse inchangé, tout sous le pouce."""
from base import *
import json
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
IDS='export csv import importConfirmArea bkAge pwaState pwaInstall ctBox sPending sTodayCut sMaxPos sLoss sStreak sRed sPause sLossPause sRecMin sFresh sRiskDef sRiskFavs sScaleTol sFavs pvTable pvAudit sPv sPvOk sName sGageOn sGageStop sGageAdds sGageLoss sAcctBase sAcctType sMoney sStyNotif saveSettings'.split()+[f'sty_{c}_{f}' for c in 'SDW' for f in ('dmin','dmax','rmin','rmax')]
DB="async k=>(await dbGet('meta','settings'))[k]"
def vis(p,s): return p.locator(s).count()>0 and p.locator(s).first.is_visible()
def clean(p): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
def BL(p): p.evaluate('document.activeElement.blur()'); p.wait_for_timeout(300) # clavier refermé : la barre du pouce revient
def op(p,k): p.evaluate("k=>{go('backup');setGo(k)}",k); p.wait_for_timeout(650)
def rs(p,i,n):
    for _ in range(abs(n)): p.locator(f'.rs:has(#{i}) [data-rs="{1 if n>0 else -1}"]').tap()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---------- rien de perdu
    ctx,p,e=opened(b,'plein'); p.evaluate("go('backup')"); p.wait_for_timeout(400); T('tous les réglages d’avant sont là',not [i for i in IDS if p.evaluate("i=>!$(i)",i)],[i for i in IDS if p.evaluate("i=>!$(i)",i)])
    p.evaluate("document.querySelectorAll('#backup .hl').forEach(x=>x.classList.add('open'))"); t=p.inner_text('#backup')
    for m in ('0 = pas de limite','jamais l’inverse','plus souple : demain','raison écrite','Stay Focused','mode strict','capital de départ','5 % par jour','3 % par jour','perte réelle','courtier','45m, 1h30','en cours, à la clôture et dans Évolution','Notification du téléphone','le montant reste dans la fiche','qu’est-ce que Marc','rien ne part sur un serveur','Navigation privée','compressées','restaure ta sauvegarde','Restaurer remplace tout','Installer l’application','Droit de trading','Photos automatiques','Robot cloud','LISEZMOI','Début de ton suivi','Noms des instruments','GER40.cash','Stockage non protégé','Modifier les accès'): T('dit encore : '+m,m.lower() in t.lower())
    p.evaluate("setSync()"); T('ouvrir l’écran ne compte pas comme un changement',not p.evaluate("setDirty()") and not vis(p,'#setDock'))
    # ---------- enregistrer garde le reste (avant : effacé)
    p.evaluate("patchSettings({utSty:{H1:{col:'#abc'}},exitDef:{m:'trail',d:2},trailOpts:{cap:true}})"); p.wait_for_timeout(200)
    op(p,'lim'); T('une seule ligne ouverte, le dessin reste à l’écran',p.locator('#backup .hl.open').count()==1 and p.locator('#setDraw').bounding_box()['y']>=50,p.locator('#setDraw').bounding_box())
    rs(p,'sLoss',-1); T('− : un cran, dit tout de suite',p.input_value('#sLoss')=='700' and 'Tout de suite' in p.inner_text('#setWhat') and '750 → 700' in p.inner_text('#setWhat'),p.inner_text('#setWhat')); T('le dessin suit','−700' in p.inner_text('#setDraw'),p.inner_text('#setDraw'))
    p.tap('#saveSettings'); p.wait_for_timeout(500); T('plus strict : appliqué tout de suite',p.evaluate(DB,'loss')=='700' and not vis(p,'#setDock')); T('couleurs des UT, sortie et suiveur gardés',p.evaluate("async()=>{const s=await dbGet('meta','settings');return [s.utSty.H1.col,s.exitDef.d,s.trailOpts.cap,!!s.dayPlans,!!s.commit,s.expoStart===settings.expoStart]}")==['#abc',2,True,True,True,True]); T('on reste sur l’écran',p.evaluate("curPage")=='backup')
    # ---------- plus souple : demain, avec une phrase
    clean(p); rs(p,'sMaxPos',2); T('plus souple : annoncé pour demain','Demain' in p.inner_text('#setWhat') and '3 → 5' in p.inner_text('#setWhat')); p.tap('#saveSettings'); p.wait_for_timeout(400); T('la raison n’est demandée que là',vis(p,'.st-ask #sWhy') and p.locator('[data-st-ok]').is_disabled())
    p.fill('#sWhy','trop court'); T('trop court : refusé',p.locator('[data-st-ok]').is_disabled()); p.tap('[data-st-keep]'); p.wait_for_timeout(300); T('« Garder ma règle » : rien ne bouge',p.input_value('#sMaxPos')=='3' and p.evaluate(DB,'maxPos')=='3' and not p.evaluate("settings.pending") and not vis(p,'.nxs'))
    clean(p); rs(p,'sMaxPos',1); rs(p,'sStreak',-1); p.tap('#saveSettings'); p.wait_for_timeout(300); p.fill('#sWhy','Je prends des positions plus petites depuis deux semaines.'); p.tap('[data-st-ok]'); p.wait_for_timeout(500); s=p.evaluate("dbGet('meta','settings')")
    T('24 h : l’ancienne règle tient, la demande attend, le reste est appliqué',s['maxPos']=='3' and s['pending']['ch']=={'maxPos':'4'} and s['streak']=='2' and 'deux semaines' in s['pending']['why'],s['pending']); T('gardé dans le journal des règles',s['settingsLog'][-1]['loosen']=={'maxPos':'4'}); T('visible en haut, avec ta phrase','deux semaines' in p.inner_text('#sPending') and 'Positions par jour' in p.inner_text('#sPending'))
    p.tap('#sPendCancel'); p.wait_for_timeout(300); T('annulable',p.evaluate(DB,'pending') is None and p.inner_text('#sPending')=='')
    # ---------- gage, cadre, point : les mêmes verrous
    op(p,'gage'); p.locator('label:has(#sGageStop)').tap(); T('retirer un déclencheur : demain','Demain' in p.inner_text('#setWhat'),p.inner_text('#setWhat')); p.tap('#setUndo'); T('Annuler remet tout',p.is_checked('#sGageStop') and not p.evaluate("setDirty()"))
    op(p,'sty'); p.fill('#sty_S_dmax','2h'); T('cadre élargi : demain','Demain' in p.inner_text('#setWhat')); p.fill('#sty_S_dmax','bidule'); BL(p); p.tap('#saveSettings'); p.wait_for_timeout(200); T('durée illisible : refusée','illisible' in p.inner_text('#toastBox') and vis(p,'#setDock')); p.tap('#setUndo'); clean(p)
    # ---------- instruments
    op(p,'inst'); T('favoris et valeurs du point dans une seule table',p.evaluate("[...document.querySelectorAll('[data-pvr]')].map(r=>[r.querySelector('[data-pvk]').value,r.querySelector('[data-pvv]').value,r.querySelector('.pv-st').classList.contains('on')])")==[['BTC','1',True],['DJ','1',True],['DAX','1',True]])
    p.locator('[data-pvup]').nth(2).tap(); T('monter change l’ordre',p.input_value('#sFavs')=='BTC, DAX, DJ',p.input_value('#sFavs')); p.locator('[data-pvstar]').nth(0).tap(); T('étoile éteinte : plus favori, valeur gardée',p.input_value('#sFavs')=='DAX, DJ' and 'BTC=1' in p.input_value('#sPv'))
    p.tap('[data-pvadd]'); p.locator('[data-pvk]').last.fill('Or'); p.locator('[data-pvv]').last.fill('100'); p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(300); p.tap('#saveSettings'); p.wait_for_timeout(500); T('instrument ajouté',p.evaluate("[settings.favs,pvMap().OR,pvMap().BTC]")==['DAX, DJ, Or',100,1],p.evaluate("[settings.favs,settings.pv]")); T('pas pris pour un changement ensuite',not p.evaluate("setDirty()"),p.evaluate("setDiff().tight.join()+setDiff().free.join()"))
    p.locator('[data-pvdel]').last.tap(); T('retirer une valeur du point : demain','Demain' in p.inner_text('#setWhat')); p.tap('#setUndo'); clean(p)
    # ---------- compte, affichage, sauvegarde, cTrader
    op(p,'acct'); p.tap('#setAcct [data-v="1step"]'); T('FTMO : la perte autorisée suit','3 000' in p.inner_text('#setAcctN').replace('\u202f',' ').replace('\xa0',' '),p.inner_text('#setAcctN')); op(p,'aff'); p.locator('label:has(#sMoney)').tap(); p.fill('#sName','Marc'); p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(300)
    p.evaluate("go('home')"); p.wait_for_timeout(300); T('quitter sans enregistrer : c’est dit, avec retour','pas encore enregistrés' in p.inner_text('#toastBox') and p.locator('#gearBtn.todo').count()==1); p.locator('#toastBox .t-act').tap(); p.wait_for_timeout(400); T('rien n’est perdu',p.input_value('#sName')=='Marc' and vis(p,'#setDock'))
    p.evaluate("async()=>{const s=await dbGet('meta','settings');await dbPut('meta',{...s,lastReview:'x'});await syncSettingsFromDb()}"); T('une relecture de la base n’efface pas la saisie',p.input_value('#sName')=='Marc' and p.evaluate("settings.lastReview")=='x'); p.tap('#saveSettings'); p.wait_for_timeout(500); T('enregistré',p.evaluate("[settings.firstName,settings.showMoney,settings.acctType,settings.lastReview]")==['Marc',True,'1step','x'])
    op(p,'ct'); p.locator('label:has([data-ord-set=ordOn])').tap(); p.wait_for_timeout(300); T('ordres coupés d’une touche, sans Enregistrer',p.evaluate("CT.ordOn")==False and not vis(p,'#setDock')); p.locator('label:has([data-ord-set=ordOn])').tap(); p.wait_for_timeout(200); p.tap('[data-ct-edit]'); p.wait_for_timeout(200); T('accès modifiables',all(p.locator('#'+i).count()==1 for i in ('ctCid','ctCsec','ctTok','ctRtok','ctAcc','ctLive')) and vis(p,'[data-ct-forget]')); p.tap('[data-ct-edit]')
    p.evaluate("scrollTo(0,0)"); n=p.evaluate("CT.lastSync"); p.tap('#setCt'); p.wait_for_function("n=>CT.lastSync!==n&&!ctBusy",arg=n,timeout=9000); T('« Synchroniser » en haut',True); clean(p)
    with p.expect_download(timeout=8000) as d: p.tap('#export')
    T('« Sauvegarder » en haut',d.value.suggested_filename.startswith('trading-sauvegarde')); d.value.save_as('rg.json'); p.wait_for_timeout(300); p.evaluate("setSync()"); T('âge remis à jour','aujourd’hui' in p.inner_text('#setBk'))
    op(p,'sav'); p.set_input_files('#import','rg.json'); p.wait_for_timeout(400); T('restaurer demande toujours confirmation',vis(p,'#confirmImportBtn') and vis(p,'#cancelImportBtn')); p.tap('#cancelImportBtn'); T('aucune erreur',not e,e); ctx.close()
    # sans cTrader
    ctx,p,e=opened(b,'sansct'); p.evaluate("go('backup')"); p.wait_for_timeout(300); T('sans cTrader : « Brancher »','Brancher' in p.inner_text('#setCt')); p.tap('#setCt'); p.wait_for_timeout(600); T('le formulaire est prêt',vis(p,'#ctCid') and 'ne passe jamais' not in p.inner_text('#ctBox')); T('aucune erreur',not e,e); ctx.close()
    # compte réel : la case dangereuse reste à part
    ctx,p,e=opened(b,'calme'); p.evaluate("ctSave({live:true}).then(()=>{go('backup');ctRender();setGo('ct')})"); p.wait_for_timeout(600); T('compte réel : autorisation séparée, éteinte',vis(p,'label:has([data-ord-set=ordLive])') and not p.is_checked('[data-ord-set=ordLive]')); ctx.close()
    # ---------- MON ÉTAT
    ctx,p,e=opened(b,'calme'); p.evaluate("go('activation')"); p.wait_for_timeout(400); T('trois vues, une à la fois',p.locator('[data-actv]').count()==3 and vis(p,'#actCols') and not vis(p,'#actDay')); B=lambda i:p.locator(f'[data-en={i}] .en-b').bounding_box()
    def col(i,v,frm=None):
        r=B(i); x=r['x']+r['width']/2; y=lambda q:r['y']+r['height']*(1-q/10)
        p.mouse.move(x,y(frm if frm is not None else v)); p.mouse.down(); p.mouse.move(x,y(v),steps=6); p.mouse.up(); p.wait_for_timeout(120)
    col('actRange',9,2); T('le doigt remplit la colonne',p.input_value('#actRange')=='9' and p.inner_text('#actWord')=='Chaud',p.input_value('#actRange')); T('ce que ça déclenche est annoncé','Pause de 10 min' in p.inner_text('#actWill')); col('actRange',3); y0=B('actRange')['y']; col('actUrgeRange',7); T('rien ne bouge sous le doigt',B('actRange')['y']==y0 and p.input_value('#actUrgeRange')=='7',p.input_value('#actUrgeRange')); T('l’envie seule suffit à te classer tendu, et c’est dit',p.inner_text('#actWord')=='Tendu' and 'envie de cliquer' in p.inner_text('#actZone'),p.inner_text('#actZone')); col('actUrgeRange',1); T('calme',p.inner_text('#actWord')=='Calme')
    p.locator('#actTrig [data-trig]').nth(4).tap(); p.locator('#actCtx .chip').first.tap(); p.fill('#actNote','mal au dos'); p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(300); p.tap('#saveAct'); p.wait_for_timeout(500)
    if vis(p,'#breathe'): p.evaluate("$('brOk')?0:0"); p.wait_for_timeout(31000); p.locator('#breathe button').last.click()
    p.wait_for_timeout(400); a=p.evaluate("(async()=>(await dbGet('meta','acts')).items[0])()"); T('même relevé qu’avant, au complet',[a['level'],a['urge'],a['triggers'],a['ctx'],a['note']]==[3,1,['Fatigue'],['Mal dormi'],'mal au dos'],a); T('et la suite est proposée',vis(p,'.en-ok .go'))
    col('actRange',9); p.tap('#saveAct'); p.wait_for_timeout(500); T('chaud : pause lancée, pas de « Préparer »',p.evaluate("pauseLeft()")>=9 and not vis(p,'.en-ok .go') and vis(p,'#actSas .sas')); clean(p); p.evaluate("$('actCols').scrollIntoView({block:'start'});scrollBy(0,-140)"); p.wait_for_timeout(600); col('actRange',2); n=p.evaluate("acts.length"); v=p.input_value('#actRange'); p.tap('#saveAct'); p.wait_for_timeout(400); T('pas de relevé calme pendant la pause',v=='2' and p.evaluate("acts.length")==n and 'Pause en cours' in p.inner_text('#toastBox'),(v,p.evaluate('acts.length'),n))
    clean(p); p.tap('[data-actv=day]'); p.wait_for_timeout(300); T('ma journée : courbe et relevés',vis(p,'#actDay svg') and p.locator('#actHistory .act-hi').count()>=2 and 'mal au dos' in p.inner_text('#actHistory') and not vis(p,'#actDock')); p.tap('[data-actv=num]'); p.wait_for_timeout(200); T('mes chiffres',vis(p,'#actInsight .en-w')); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=opened(b,'plein'); p.evaluate("""async()=>{const n=Date.now(),I=[{date:new Date(n-9e5).toISOString(),level:4,urge:2,triggers:[],ctx:[],note:''}];await dbPut('meta',{id:'acts',items:I});acts=I;renderActs();goAct('day')}"""); p.wait_for_timeout(500); g=p.locator('#actDay [data-act-t]').first; g.click(position={'x':18,'y':60}); p.wait_for_timeout(500); T('une entrée touchée ouvre sa fiche',p.evaluate("curPage")=='journal' and not p.evaluate("$('tDetail').classList.contains('hide')")); T('aucune erreur',not e,e); ctx.close()
    # ---------- petits écrans, touches
    for w,h in ((412,915),(360,640),(320,568),(768,1024)):
        ctx,p,e=opened(b,'plein',w,h); bad=[]
        for g in ('activation','backup'):
            p.evaluate("g=>go(g)",g); p.wait_for_timeout(300)
            for k in (('now','day','num') if g=='activation' else ('lim','risk','etat','sty','gage','inst','ct','acct','aff','sav')):
                p.evaluate("([g,k])=>g==='activation'?actShow(k):setGo(k)",[g,k]); p.wait_for_timeout(380)
                if p.evaluate("document.documentElement.scrollWidth")>w: bad.append(k+' déborde')
                bad+=p.evaluate("g=>[...document.querySelectorAll('#'+g+' button,#'+g+' summary')].filter(x=>x.offsetParent&&!x.closest('[inert]')&&x.getBoundingClientRect().height<39).map(x=>(x.id||x.textContent).slice(0,24)+' '+Math.round(x.getBoundingClientRect().height))",g)
        T(f'{w} px : rien ne déborde, touches d’au moins 40 px',not bad and not e,(bad,e)); ctx.close()
    b.close(); print(sum(R),'/',len(R))
