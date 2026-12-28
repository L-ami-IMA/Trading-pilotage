from base import *
R=[]
def T(n,c): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n)
def snap(p,n,full=False): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(900 if 'det' in n else 280); p.screenshot(path=f'j-{n}.png',full_page=full)
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
RICH="""async()=>{const L=trades.filter(isClosed).sort((a,b)=>execTsOf(b)-execTsOf(a)),up=async(t,o)=>{const u={...t,...o};await dbPut('trades',u);upsert(trades,u);};
 await up(L[2],{latAuto:{r:2.7},tLatent:'profit',exitm:{...L[2].exitm,part:'yes',partPrice:String(num(L[2].tEntryActual)+sgn(L[2].tDirection)*48),how:'manual',pxM:String(num(L[2].tEntryActual)+sgn(L[2].tDirection)*110)},tStop:String(num(L[2].tEntryActual)+sgn(L[2].tDirection)*20)});
 await up(L[4],{stopLog:[{at:L[4].tExecAt,from:L[4].tStop,to:'1',widened:true}],close:{...L[4].close}});
 await up(L[5],{latAuto:{r:1.3},tMode:'Swing',tPrep:'impulse',source:'retro'});
 await up(L[6],{close:{...L[6].close,plan:'yes',read:'ok',anticip:'ok',confirm:'na',exec:'ok',redo:'yes',lesson:'Laisser courir quand H3 pousse.',pride:{entry:'good',flow:'good',secure:'good',exit:'mid',risk:'good'}}});
 await up(L[7],{tInstrument:'BTC'});
 const a=analyses[0];const s={...trades.find(t=>t.id==='prep1'),id:'sk1',skip:{at:new Date().toISOString(),reason:'signal',note:'Cassure jamais clôturée'}};await dbPut('trades',s);const s2={...s,id:'sk2',skip:{at:new Date().toISOString(),reason:'state',note:''}};await dbPut('trades',s2);
 for(const [i,[u,k]] of [[{D1:'up',H3:'up',H1:'down',M15:'up'},'opp'],[{D1:'down',H3:'down',H1:'range'},'']].entries()){await dbPut('analyses',{...a,id:'an'+i,aName:'',aInstrument:i?'DJ':'DAX',aNextKind:k,aOppDir:k?'Achat':'',uts:Object.fromEntries(Object.entries(u).map(([x,t])=>[x,{trend:t,rows:[],note:''}])),aDate:'2026-12-1'+(5+i)+'T09:30',created:'2026-12-15T09:30:00Z',aReading:'Tendance de fond claire.',aScenario:'Scénario principal : rebond vers 24 400'});}
 await dbPut('trades',{...trades.find(t=>t.id===L[1].id),links:['an0']});
 await refresh();}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=opened(b,'plein'); p.evaluate(RICH); p.evaluate("go('journal')"); p.wait_for_timeout(500)
    et=lambda k:(p.tap(f'.page.active [data-jstep={k}]'),p.wait_for_timeout(250)); T('une position en cours : il s’ouvre dessus',p.evaluate('jStep')=='live')
    T('pas de bandeau de séance',not vis(p,'#sessionBar')); T('en cours en tête',vis(p,'#jOpen .ml-r')); et('done'); T('frise',p.locator('#jFrise rect').count()==13)
    n=lambda s:p.locator(s).count()
    ok,bad,w=[int(p.locator(f'#jLeg .{k} b').inner_text()) for k in ('ok','bad','wait')]; print(ok,bad,w); T('compte = 13',ok+bad+w==13); T('phrase',p.locator('#jHead').inner_text().replace('\n','')==f'{ok} positions sur {ok+bad} dans tes règles')
    snap(p,'liste',True)
    p.tap('#jLeg .bad'); p.wait_for_timeout(200); T('filtre écart',n('#tList .jr')==bad and n('#tList .jr.bad')==bad and n('#jFrise .dim')==13-bad); snap(p,'ecart'); 
    p.tap('#jLeg .bad'); p.wait_for_timeout(200); T('filtre levé',n('#jFrise .dim')==0)
    bx=p.locator('#jFrise').bounding_box(); p.mouse.move(bx['x']+bx['width']*.5,bx['y']+50); p.mouse.down(); p.mouse.move(bx['x']+bx['width']*.62,bx['y']+50,steps=6); p.mouse.up(); p.wait_for_timeout(200)
    T('frise : une position choisie',vis(p,'.jc-p') and n('#jFrise .on')==1); snap(p,'frise'); idp=p.locator('.jc-p').get_attribute('data-t'); p.tap('.jc-p'); p.wait_for_timeout(500); T('ouvre la bonne fiche',p.locator('#tDetail').get_attribute('data-tid')==idp)
    p.evaluate('history.back()'); p.wait_for_timeout(500); T('retour à la liste',vis(p,'#tList'))
    p.tap('#jFiltBtn'); p.wait_for_timeout(250); snap(p,'filtres'); T('tiroir : instruments',n('[data-jin]')>=2)
    p.tap('[data-jin=BTC]'); p.wait_for_timeout(200); T('BTC seul',n('#tList .jr')==1); T('… mais une position ouverte n’est jamais filtrée',n('#jOpen .ml-r')==1); p.tap('#jFiltBtn'); p.wait_for_timeout(200); T('filtre actif rappelé',vis(p,'#jAct [data-jclr=in]')); p.tap('#jAct [data-jclr=in]'); p.wait_for_timeout(200)
    p.tap('#jFiltBtn'); p.tap('[data-jst=skip]'); p.wait_for_timeout(250); p.tap('#jFiltBtn'); T('pas prises',n('[data-unskip]')==2); snap(p,'skip'); p.locator('[data-unskip]').first.tap(); p.wait_for_timeout(400); T('remise en préparée',n('[data-unskip]')==1); p.tap('#jAct [data-jclr=st]'); p.wait_for_timeout(200)
    # question plan
    q0=n('.jq [data-v=yes]'); idq=p.locator('#tList .jq[data-jq]').first.get_attribute('data-jq'); p.locator('.jq [data-v=yes]').first.tap(); p.wait_for_timeout(600)
    T('plan noté dans la fiche',p.evaluate("id=>trades.find(t=>t.id===id).close.plan",idq)=='yes' and n('.jq [data-v=yes]')==q0-1); T('noté dans la base',p.evaluate("async id=>(await dbAll('trades')).find(t=>t.id===id).close.plan",idq)=='yes')
    # prête
    et('wait'); T('préparée : passer l’ordre, tout de suite sous les yeux',vis(p,'#jWait [data-ord-go=prep1]') and p.locator('#jWait [data-ord-go=prep1]').bounding_box()['y']<700); et('done')
    # fiche riche
    ids=p.evaluate("jIds"); p.locator(f'#tList [data-t="{ids[2]}"]').tap(); p.wait_for_timeout(500); T('lecture',(vis(p,'.jh #fmSvg') or vis(p,'.jh .jt.big')) and vis(p,'.jn')); snap(p,'det1',True)
    p.tap('.jn button:last-child'); p.wait_for_timeout(400); T('voisine',p.locator('#tDetail').get_attribute('data-tid')==ids[3]); p.tap('.jn button:last-child'); p.wait_for_timeout(400); snap(p,'det2'); p.evaluate('history.back()'); p.wait_for_timeout(500); T('un seul retour suffit',vis(p,'#tList'))
    p.evaluate(f"showT('{ids[6]}')"); p.wait_for_timeout(400); p.locator('#tDetail details.rfold').nth(0).locator('> summary').tap(); p.locator('#tDetail details.rfold').nth(1).locator('> summary').tap(); p.wait_for_timeout(300); snap(p,'det3',True)
    p.tap('#bilanStickySave'); p.wait_for_timeout(600); T('édition',vis(p,'#tTabs') and vis(p,'.je-h') and not vis(p,'.jn')); snap(p,'edit-det',True); T('retour lecture',vis(p,'.modebar [data-mode=read]')); p.tap('.modebar [data-mode=read]'); p.wait_for_timeout(300); T('relue',vis(p,'.jh')); p.tap('#bilanStickyBack'); p.wait_for_timeout(500); T('liste',vis(p,'#tList'))
    et('live'); p.tap('#jOpen .ml-r'); p.wait_for_timeout(700); snap(p,'live-det',True); p.evaluate('history.back()'); p.wait_for_timeout(500)
    et('idea'); T('idées en cours, la terminée repliée',n('#aList .jr')==3 and n('[data-afold=end]')==1,); snap(p,'ana'); p.tap('[data-afold=end]'); p.wait_for_timeout(200); T('dépliée : devenue une position',n('#aList .jr')==4 and 'Devenue une position' in p.inner_text('#aList [data-a=an0]') and n('#aList .us')==2); p.tap('#aFiltBtn'); p.fill('#aSearch','dj'); p.wait_for_timeout(200); T('recherche',n('#aList .jr')>=1); snap(p,'anaf'); p.tap('#aFiltReset'); p.tap('#aFiltBtn'); p.locator('#aList [data-a=an0]').tap(); p.wait_for_timeout(500); snap(p,'anadet',True); p.evaluate('history.back()'); p.wait_for_timeout(400)
    p.locator('#aList [data-aprep]').first.tap(); p.wait_for_timeout(500); T('préparer depuis l’analyse',vis(p,'#prepare'))
    print(' erreurs',e); T('aucune erreur',not e); ctx.close()
    for w in (360,320,768):
        ctx,p,e=opened(b,'plein',w); p.evaluate(RICH); ov=[]
        for a in ("go('journal')","jGo('wait')","jGo('done')","jFold=true;renderTrades()","showT(jIds[2])","showT(jIds[2],true,'edit')","go('analyses')"):
            p.evaluate(a); p.wait_for_timeout(250); ov.append(p.evaluate('document.documentElement.scrollWidth')<=w)
            if a=="go('journal')": snap(p,f'w{w}')
        T(f'{w} px sans débordement {ov}',all(ov) and not e); ctx.close()
    for sc in ('vide','calme'):
        ctx,p,e=opened(b,sc); p.evaluate("go('journal')"); p.wait_for_timeout(300); snap(p,sc); T(sc,not e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
