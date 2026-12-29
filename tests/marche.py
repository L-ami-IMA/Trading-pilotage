"""Glisser sur le nom du marché pour en changer : suivant, précédent, annuler, liste intacte, ticket ouvert, photo, un seul marché."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(360,640),(915,412),(820,1180)):
        ctx,p,e=opened(b,'calme',w,h); J=p.evaluate; J("()=>{localStorage.cvTips=9;__FK.still=true;chartOpen()}"); p.wait_for_timeout(1300); L=J("cvInsts()"); J("i=>cvSet(i,'H1')",L[0]); p.wait_for_timeout(900); c=ctx.new_cdp_session(p)
        ev=lambda k,*P:c.send('Input.dispatchTouchEvent',{'type':'touch'+k,'touchPoints':[{'x':q[0],'y':q[1]} for q in P]}); o=lambda:J("(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('#cvIb').getBoundingClientRect())"); ici=lambda:J("CV.inst"); vu=lambda:p.locator('#cvInB').is_visible(); lst=lambda:J("!!CV.instOpen")
        def g(dx,dy=0,lever=True,kind='End'):
            a=o(); ev('Start',a); [(ev('Move',[a[0]+dx*i/8,a[1]+dy*i/8]),p.wait_for_timeout(12)) for i in range(1,9)]
            if lever: ev(kind); p.wait_for_timeout(700)
        T(f'{w} px : plusieurs marchés dans les données d’essai',len(L)>=2,L); g(46,lever=False); T('pendant le glissé : mes marchés au-dessus, le suivant éclairé, rien n’a encore changé',vu() and p.inner_text('#cvInB .on')==L[1] and ici()==L[0],(L,ici())); T('la bulle tient dans l’écran',J("(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight)(document.querySelector('#cvInB').getBoundingClientRect())")); p.screenshot(path=f'ma-{w}.png'); ev('End'); p.wait_for_timeout(1200)
        T('levé : on y est, même UT, ses bougies, la liste ne s’ouvre pas',ici()==L[1] and J("CV.ut")=='H1' and J("CV.bars.length>50&&CV.bars.inst===CV.inst") and not lst() and not vu(),(ici(),J("CV.bars.length"))); g(-46); T('vers la gauche : le précédent',ici()==L[0]); g(-60); T('au début de la liste : on reste',ici()==L[0] and not lst()); g(500 if w>500 else 300); T('très loin : le dernier, jamais plus loin',ici() in L and L.index(ici())==min(len(L)-1,round((500 if w>500 else 300)/44)),(ici(),L)); J("i=>cvSet(i,'H1')",L[0]); p.wait_for_timeout(700)
        g(50,-120,False); T('doigt remonté sur le graphique : « Rester sur »','Rester sur '+L[0] in p.inner_text('#cvInB')); ev('End'); p.wait_for_timeout(400); T('et on reste',ici()==L[0]); g(50,kind='Cancel'); T('geste repris par le téléphone : on reste',ici()==L[0] and not vu())
        a=o(); ev('Start',a); ev('Move',[a[0]+5,a[1]+3]); ev('End'); p.wait_for_timeout(300); T('un simple toucher, même tremblé, ouvre toujours la liste',lst() and ici()==L[0]); g(46); T('glisser avec la liste ouverte : elle se referme, on change',not lst() and ici()==L[1])
        J("i=>cvSet(i,'H1')",L[0]); p.wait_for_timeout(700); g(20,lever=False); q=J("getSelection().toString()"); ev('End'); p.wait_for_timeout(500); T('petit glissé : un cran, aucun mot sélectionné',ici()==L[1] and q=='')
        J("i=>cvSet(i,'H1')",L[0]); p.wait_for_timeout(800); J("i=>{ordOpen({inst:i,from:'chart'});}",L[0]); p.wait_for_timeout(700)
        if p.locator('#cvIb').is_visible(): g(46); T('ticket ouvert : le ticket suit, et rien n’est parti',ici()==L[1] and J("OT.inst")==L[1] and J("__FK.log.filter(m=>m[0]===2106).length")==0,(ici(),J("OT&&OT.inst")))
        J("ordClose()"); p.wait_for_timeout(400); J("()=>{window.__ci=cvInsts;cvInsts=()=>[CV.inst]}"); i=ici(); g(60); T('un seul marché : rien',ici()==i and not vu()); J("()=>{cvInsts=__ci}"); T('aucune erreur',not e,e); ctx.close()
    # photo pour une fiche : le marché est celui de la fiche
    ctx,p,e=opened(b,'calme',448,923); J=p.evaluate; J("()=>{localStorage.cvTips=9;__FK.still=true;go('prepare');$('tInstrument').value='DAX';phOpen({sc:'p',ut:'H1'})}"); p.wait_for_timeout(1500); c=ctx.new_cdp_session(p); a=J("(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('#cvIb').getBoundingClientRect())"); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':a[0],'y':a[1]}]}); [c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':a[0]+i*8,'y':a[1]}]}) for i in range(1,8)]; c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); p.wait_for_timeout(500); T('photo pour une fiche : le marché ne change pas',J("CV.inst")=='DAX' and not e,(J("CV.inst"),e)); ctx.close(); b.close()
print(f'{sum(R)}/{len(R)}')
