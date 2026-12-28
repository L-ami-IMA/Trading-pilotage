from base import *
opened=sans_feuille(opened) # ici : les trois champs de la page (sans cTrader ni photo) ; la feuille face au graphique a son essai, ecrire.py
R=[]
def T(n,c,i=''): R.append(c); print(('OK   ' if c else 'ECHEC ')+n,'' if c else i)
def clean(p): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
def snap(p,n,full=False): clean(p); p.wait_for_timeout(280); p.screenshot(path=f'q-{n}.png',full_page=full)
vis=lambda p,s:p.locator(s).first.is_visible()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---- position, contexte calme, de bout en bout
    ctx,p,e=opened(b,'calme'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(400)
    T('calme : pas de carte de situation',not vis(p,'.psit-wrap')); T('pas de bandeau de séance en double',not vis(p,'#sessionBar'))
    T('étape 1 : instrument visible sans défiler',p.locator('#instChips .chip').first.bounding_box()['y']<450)
    T('Suivant présent, pas « Passer l’ordre »',vis(p,'#ppNext') and not vis(p,'#btnExecuted'))
    snap(p,'c1')
    T('le mode n’est pas demandé au début',not vis(p,'.pp-mode') and p.locator('#pdMissing [data-gotol=mode]').count()==0)
    p.tap('#instChips [data-v=DAX]'); p.wait_for_timeout(200); T('les six UT sont là, avec l’appareil photo',p.locator('[data-utcam]:visible').count()==6 and p.locator('.utblock:visible').count()==6)
    T('titre = instrument',p.locator('#ppTitle').inner_text().startswith('DAX'))
    for k,t in (('D1','up'),('H3','up'),('H1','down'),('M15','up')): p.locator(f'[data-put={k}] [data-trend={t}]').tap()
    p.wait_for_timeout(500); T('structure : 4 tracés, les 2 autres à lire',p.locator('#pUtAlign .us path').count()==6 and p.locator('#pUtAlign .us path.none').count()==2 and p.locator('#pUtAlign .us path.up').count()==3); T('étape 1 pleine',p.locator('[data-ptab=uts].full').count()==1); T('Suivant vert',p.locator('#ppNext.done').count()==1)
    p.evaluate('scrollTo(0,0)'); snap(p,'c1b')
    p.tap('#ppNext'); p.wait_for_timeout(400); T('étape 2',vis(p,'#scnChips'))
    p.tap('[data-sc=anti]'); p.wait_for_timeout(200)
    if not vis(p,'[data-fold=tAnticip] .br-in'): p.tap('[data-fold=tAnticip] .fold-h')
    p.locator('[data-fold=tAnticip] .br-in').first.fill('Rebond sur 24 280 puis 24 360'); snap(p,'c2o')
    p.locator('[data-fold=tAnticip] [data-foldnext]').tap(); p.wait_for_timeout(200); p.locator('#tReason').fill('Zone D1 testée trois fois, tendance de fond alignée.'); p.locator('[data-fold=tReason] [data-foldnext]').tap(); p.wait_for_timeout(200)
    T('étape 2 pleine',p.locator('[data-ptab=read].full').count()==1); p.evaluate('scrollTo(0,0)'); snap(p,'c2')
    p.tap('#ppNext'); p.wait_for_timeout(400); T('étape 3',vis(p,'#tPlace'))
    p.locator('.seg[data-for=tDirection] [data-v=Achat]').tap(); p.fill('#tEntryPlan','24280'); p.fill('#tStop','24250'); p.fill('#tRisk','80'); p.keyboard.press('Tab'); p.wait_for_timeout(200)
    T('lot automatique',p.locator('#tLotPlan').input_value() not in ('','0')); p.locator('[data-rrctx=pos] [data-rr="2"]').tap(); p.wait_for_timeout(300)
    T('mode : rien de choisi à sa place, à 2 R tout va',p.locator('.pp-mode .on').count()==0 and p.locator('.pp-mode .out').count()==0 and p.inner_text('#utModeHint')==''); p.locator('[data-rrctx=pos] [data-rr="1"]').tap(); p.wait_for_timeout(300); T('à 1 R : ce qui sort du cadre est pâli, et dit',p.locator('.pp-mode .out').count()==2 and 'sort du cadre Day trading et Swing' in p.inner_text('#utModeHint'),p.inner_text('#utModeHint')); p.locator('[data-rrctx=pos] [data-rr="2"]').tap(); p.wait_for_timeout(300); T('il manque encore, et c’est dit',p.locator('#pdMissing [data-gotol=mode]').count()==1,p.inner_text('#pdMissing')); p.tap('.pp-mode [data-v="Day trading"]'); p.wait_for_timeout(250); T('toutes ses UT lues : rien à redire',p.inner_text('#utModeHint')==''); p.tap('.pp-mode [data-v=Swing]'); p.wait_for_timeout(250); T('ce que ce mode demande de lire en plus',p.inner_text('#utModeHint').startswith('Swing : W1 pas encore lue'),p.inner_text('#utModeHint')); p.tap('.pp-mode [data-v="Day trading"]'); p.wait_for_timeout(250)
    T('résumé : ratio',' R' in p.locator('#ppSum').inner_text()); T('étape 3 pleine',p.locator('[data-ptab=levels].full').count()==1); p.evaluate('scrollTo(0,0)'); snap(p,'c3',True)
    p.tap('#ppNext'); p.wait_for_timeout(400); T('étape 4 : « Suivant » tant que la confrontation n’est pas finie',vis(p,'#ppNext') and not vis(p,'#btnExecuted')); T('fiche express',vis(p,'.fxb.exp') or print(p.locator('#fxBanner').inner_text())); snap(p,'c4',True)
    # faits du graphique -> forte
    for s in ('[data-fpt=sr]','[data-fpd="sr|ut|D1"]','[data-fpd="sr|n|3"]'): p.locator('#prepPos '+s).first.tap(); p.wait_for_timeout(300)
    for k,v in (('tr','with'),('play','grand'),('q','good'),('t','calm'),('s','ok'),('r','frust')):
        l=p.locator(f'#prepPos .cq.open [data-fxk="{k}"][data-fxv="{v}"]:not(.on)')
        if l.count(): l.first.tap(); p.wait_for_timeout(300)
    print('   faits',p.locator('#tFx').input_value()[:160],'->',p.locator('#tProba').input_value(),'| reste',p.evaluate('prepMissing'))
    ctx.storage_state(); p.evaluate("scrollTo(0,0)"); snap(p,'c4b',True)
    if p.evaluate('prepMissing.length')==0:
        T('prête : Garder + Passer l’ordre',vis(p,'.btn-save-pos') and vis(p,'#btnExecuted')); T('pastille ✓','✓' in p.locator('#stickyGuardStatus').inner_text())
        p.evaluate("window.__prepOpenedAt=Date.now()-9e5"); print('   situations',p.evaluate("sitsNow({forEntry:true,tInstrument:'DAX'})")); p.tap('#btnExecuted'); p.wait_for_timeout(900)
        if vis(p,'.sitg'): T('sas de situation (comme avant)',True); p.locator('.sitg [data-sg=cancel]').tap(); p.wait_for_timeout(200); p.evaluate("sitGate=()=>Promise.resolve({v:'go',keys:[],q:null})"); p.tap('#btnExecuted'); p.wait_for_timeout(900)
        T('ticket ouvert et prérempli',p.evaluate("!!OR.sheet && OT && OT.fid!==undefined")); snap(p,'c5'); p.evaluate('ordClose()'); p.wait_for_timeout(300)
        p.tap('.btn-save-pos'); p.wait_for_timeout(700); T('fiche gardée → Accueil',vis(p,'#home') and p.locator('#lane-idee.open').count()==1)
        n=p.evaluate("trades.find(t=>!t.tEntryActual&&!isClosed(t)).id"); p.evaluate("i=>editT(trades.find(t=>t.id===i))",n); p.wait_for_timeout(400); T('modifier : Mettre à jour visible',p.locator('.btn-save-pos').inner_text()=='Mettre à jour' and vis(p,'.btn-save-pos')); snap(p,'c6')
    print(' erreurs',e); R.append(not e); ctx.close()
    # ---- brouillon jamais effacé, vider en deux touches
    ctx,p,e=opened(b,'calme'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(300); p.tap('#instChips [data-v=DJ]'); p.evaluate("go('home')"); p.wait_for_timeout(200); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(300)
    T('fiche en cours reprise',p.locator('#ppTitle').inner_text().startswith('DJ')); p.tap('#ppClear'); p.wait_for_timeout(100); T('1 touche ne vide pas',p.locator('#tInstrument').input_value()=='DJ'); p.tap('#ppClear'); p.wait_for_timeout(200); T('2 touches vident',p.locator('#tInstrument').input_value()==''); print(' erreurs',e); R.append(not e); ctx.close()
    # ---- situation à risque
    ctx,p,e=opened(b,'matin'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(400); T('plan du jour en une ligne',vis(p,'#pStateCard .hp.todo')); T('état demandé dans la carte',vis(p,'.hw-q')); snap(p,'r1')
    p.tap('#pStateCard [data-plan-open]'); p.wait_for_timeout(200); T('plan déplié',vis(p,'#pStateCard [data-pl-go]')); p.tap('#pStateCard [data-pl-i=DAX]'); p.tap('#pStateCard [data-pl-o=stop]'); p.wait_for_timeout(100); p.tap('#pStateCard [data-pl-go]'); p.wait_for_timeout(400); T('plan posé : ligne partie',p.locator('#pStateCard .hp').count()==0)
    p.tap('[data-pp-sit]'); p.wait_for_timeout(150); T('détail de la situation',vis(p,'#pStateCard .sc-grid')); p.tap('[data-pp-sit]')
    p.tap('.hw-q .ok'); p.wait_for_timeout(700); T('état noté',vis(p,'.hw-s.done')); T('« ton état » ne manque plus',not p.evaluate("prepMissing.some(x=>/relevé/.test(x))")); p.evaluate('scrollTo(0,0)'); snap(p,'r2',True)
    p.tap('[data-ptab=read]'); p.wait_for_timeout(300); T('situation absente des autres étapes',not vis(p,'.psit-wrap'))
    p.tap('[data-ptab=test]'); p.wait_for_timeout(300); T('confrontation complète annoncée',vis(p,'.fxb.full')); T('Passer l’ordre bloqué',p.locator('#btnExecuted.off').count()==1); p.evaluate("$('btnExecuted').click()"); p.wait_for_timeout(200); T('montre ce qui bloque, sans pavé rouge',p.locator('.hflash').count()>=1 and p.locator('.toast.err').count()==0); clean(p)
    p.evaluate("setPTab('uts');prepGoto('faits du graphique')"); p.wait_for_timeout(500); T('« faits du graphique » mène à la confrontation',p.evaluate('pTab')=='test' and p.evaluate('CF.open')=='fx')
    snap(p,'r4'); print(' erreurs',e); R.append(not e); ctx.close()
    # ---- chaud : pause
    ctx,p,e=opened(b,'matin'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(300); p.tap('.hw-q .bad'); p.wait_for_timeout(900); T('pause visible',vis(p,'#pauseSas .sas')); p.evaluate('scrollTo(0,0)'); snap(p,'pause',True); print(' erreurs',e); R.append(not e); ctx.close()
    # ---- une seule fiche : l'idée commence par la lecture, se garde à tout moment, puis mûrit
    ctx,p,e=opened(b,'calme'); p.tap('[data-hm-act=prep]'); p.wait_for_timeout(400); T('idée : rien à garder tant que rien n’est choisi',not vis(p,'#ppKeep')); p.tap('#instChips [data-v=DAX]')
    for k,t in (('W1','up'),('D1','up'),('H3','range'),('H1','down'),('M15','down'),('M5','up')): p.locator(f'[data-put={k}] [data-trend={t}]').first.tap()
    p.wait_for_timeout(500); p.evaluate('scrollTo(0,0)'); snap(p,'a1',True); T('Garder possible en route, à côté de « Suivant »',vis(p,'#ppKeep') and vis(p,'#ppNext') and p.locator('#ppNext').bounding_box()['x']+p.locator('#ppNext').bounding_box()['width']<=412)
    p.tap('#ppNext'); p.wait_for_timeout(400); p.evaluate("toggleFold('tAnticip',true)"); p.wait_for_timeout(200); p.locator('[data-fold=tAnticip] .br-in').first.fill('Retour sur le bas du canal'); p.wait_for_timeout(700); snap(p,'a2')
    p.locator('[data-fold=tAnticip] [data-foldnext]').tap(); p.wait_for_timeout(200); p.evaluate('document.activeElement.blur()'); p.wait_for_timeout(300)
    p.tap('#ppKeep'); p.wait_for_timeout(900); T('gardée → Accueil, « À finir »',vis(p,'#lane-idee.open .idc.grey') and 'À finir' in p.inner_text('#lane-idee')); T('le formulaire est vide pour la suivante',p.evaluate("!ppDirty()"))
    p.locator('#lane-idee [data-prep-a]').tap(); p.wait_for_timeout(600); T('rouverte : tendances et scénario là, première chose qui manque affichée',p.evaluate("[newPUT.H3.trend,/bas du canal/.test($('tAnticip').value),pTab].join()")=='range,true,read')
    p.tap('[data-sc=anti]'); p.tap('#ppNext'); p.wait_for_timeout(400); snap(p,'a3'); T('Trade : mes niveaux, ou j’attends',vis(p,'#fuKindBox [data-v=wait]'))
    p.locator('.seg[data-for=tDirection] [data-v=Achat]').tap(); p.fill('#tEntryPlan','24200'); p.fill('#tStop','24160'); p.keyboard.press('Tab'); p.locator('[data-rrctx=pos] [data-rr="2"]').tap(); p.wait_for_timeout(500); p.tap('.pp-mode [data-v="Day trading"]'); p.wait_for_timeout(200); p.evaluate('scrollTo(0,0)'); snap(p,'a3b',True)
    p.tap('#ppKeep'); p.wait_for_timeout(900); T('même idée, mise à jour, pas une deuxième',p.evaluate("analyses.length")==1 and 'À préparer' in p.inner_text('#lane-idee')); p.locator('#lane-idee [data-prep-a]').tap(); p.wait_for_timeout(600)
    T('rouverte : mode, type d’entrée, prix, rien de redemandé',p.evaluate("[$('tMode').value,$('tEntryType').value,$('tEntryPlan').value,$('tTarget').value].join()")=='Day trading,Anticipation,24200,24280'); T('elle s’ouvre là où il manque quelque chose : la raison',p.evaluate('pTab')=='read')
    p.tap('[data-ptab=uts]'); p.wait_for_timeout(300); T('idée liée visible à l’étape Marché, sans question (gardée à l’instant)',vis(p,'#anaBridge .pa-l') and not vis(p,'#anaBridge .pa-q')); p.evaluate('scrollTo(0,0)'); snap(p,'a4',True)
    p.tap('#ppClear'); p.tap('#ppClear'); p.wait_for_timeout(300); T('porte d’entrée : ton idée en cours',vis(p,'#anaBridge [data-pa-pick]')); snap(p,'a5'); print(' erreurs',e); R.append(not e); ctx.close()
    # ---- largeurs + exécutée intacte
    for w in (360,320,768):
        ctx,p,e=opened(b,'matin',w=w); p.evaluate('newTrade()'); p.wait_for_timeout(300)
        ok=True
        for t in ('uts','read','levels','test'): p.evaluate('t=>setPTab(t)',t); p.wait_for_timeout(120); ok&=p.evaluate('document.documentElement.scrollWidth')<=w; 
        T(f'{w}px sans débordement',ok or print(p.evaluate('[document.documentElement.scrollWidth,...[...document.querySelectorAll("#prepare *,.pp-dock *,#hdr *")].filter(x=>x.getBoundingClientRect().right>innerWidth+1&&x.offsetParent).slice(0,4).map(x=>x.id+x.className)]'))); p.evaluate("setPTab('uts')"); snap(p,f'w{w}'); 
        if w==360: p.evaluate("nxOpen()"); p.wait_for_timeout(300); snap(p,'ailleurs'); p.evaluate("nxClose()"); p.wait_for_timeout(200)
        ctx.close()
    b.close(); print(sum(R),'/',len(R))
