"""Plan du jour : l'anneau qui se construit, ce qui est repris du dernier plan, l'obstacle avec ses faits, la parade, le plan élargi en cours de journée."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
def snap(p,n,full=False): p.wait_for_timeout(450); p.screenshot(path=f'pl-{n}.png',full_page=full)
HIER="""()=>{const k=new Date(Date.now()-864e5).toLocaleDateString('sv');return patchSettings({dayPlans:{[k]:{instr:['DAX','DJ'],maxPos:3,obst:'revenge',parade:'Si je perds, je pose le téléphone dans une autre pièce.',at:new Date(Date.now()-864e5).toISOString()}}})}"""
plan="settings.dayPlans[todayKey()]"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # premier plan de sa vie
    ctx,p,e=opened(b,'matin'); p.tap('#hPlan [data-plan-open]'); snap(p,'premier'); T('rien de choisi d’avance',p.locator('.pl-i .on,.pl-o .on').count()==0); T('le bouton dit ce qui manque','trades' in p.inner_text('.pl-go'))
    n=p.evaluate("JSON.stringify(settings.dayPlans)"); p.tap('.pl-go'); p.wait_for_timeout(300); T('bouton pas prêt : rien d’écrit, la question s’éclaire',p.evaluate("JSON.stringify(settings.dayPlans)")==n and p.locator('[data-pl-s=i].hint-on').count()==1)
    p.tap('[data-pl-i=DAX]'); p.wait_for_timeout(120); T('puis l’obstacle','obstacle' in p.inner_text('.pl-go'))
    for k in (1,2,3): p.tap(f'[data-pl-n="{k}"]'); p.wait_for_timeout(100); T(f'{k} : autant de segments',p.locator('#hPlan .pl-r path,#hPlan .pl-r circle').count()==k)
    T('un seul gros bouton vert',p.locator('.ha-go.calm').count()==1); p.tap('[data-plan-close]'); p.wait_for_timeout(200); T('replié sans rien garder',vis(p,'#hPlan .hp.todo') and p.evaluate('planDraft')==None); T('aucune erreur',not e,e); ctx.close()
    # repris d'hier
    ctx,p,e=opened(b,'calme'); p.evaluate(HIER); p.wait_for_timeout(200)
    p.evaluate("()=>{const L=trades.filter(isClosed).sort((a,b)=>execTsOf(b)-execTsOf(a));L[0].sits=['loss'];L[1].sits=['loss'];L[2].stopLog=[{at:new Date().toISOString(),from:'1',to:'2',widened:true}];renderHome()}")
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(700); T('instruments et nombre repris',p.locator('.pl-i .on').all_inner_texts()==['DAX','DJ'] or sorted(p.locator('.pl-i .on').all_inner_texts())==['DAX','DJ'],p.locator('.pl-i .on').all_inner_texts()); T('… mais l’obstacle se choisit',p.locator('.pl-o .on').count()==0 and 'obstacle' in p.inner_text('.pl-go'))
    T('les faits sont écrits','2 fois' in p.inner_text('[data-pl-o=revenge]') and '1 fois' in p.inner_text('[data-pl-o=stop]') and 'fois' not in p.inner_text('[data-pl-o=bored]'),p.inner_text('.pl-o')); snap(p,'repris')
    p.tap('[data-pl-o=revenge]'); p.wait_for_timeout(700); T('la parade reprend ses mots',p.input_value('[data-pl-p]')=='Si je perds, je pose le téléphone dans une autre pièce.'); r=p.locator('.pl-go').bounding_box(); T('le bouton est visible, au-dessus des onglets',r['y']+r['height']<=p.locator('#nav').bounding_box()['y'],(r,p.locator('#nav').bounding_box())); snap(p,'pret')
    p.tap('[data-pl-o=bored]'); p.wait_for_timeout(300); T('autre obstacle : sa propre parade','rien ne se présente' in p.input_value('[data-pl-p]')); p.tap('[data-pl-o=revenge]'); p.wait_for_timeout(300)
    p.tap('[data-pl-n="2"]'); p.wait_for_timeout(200); p.fill('[data-pl-p]','Si je perds, je sors marcher.'); p.evaluate('renderHome()'); T('texte gardé pendant un redessin',p.input_value('[data-pl-p]')=='Si je perds, je sors marcher.'); p.tap('[data-pl-n="3"]'); p.wait_for_timeout(200); T('… et après une autre touche',p.input_value('[data-pl-p]')=='Si je perds, je sors marcher.'); p.tap('[data-pl-n="2"]'); p.wait_for_timeout(200)
    p.evaluate("(()=>{const g=document.querySelector('.pl-go');g.click();g.click()})()"); p.wait_for_timeout(900); P=p.evaluate(plan); T('posé une fois',P['instr']==['DAX','DJ'] and P['maxPos']==2 and P['obst']=='revenge' and P['parade']=='Si je perds, je sors marcher.' and 'prev' not in P,P); T('l’anneau du haut prend sa forme',p.locator('#hDial .hr-s').count()==2); T('une ligne',vis(p,'#hPlan .hp')); T('le plan d’hier est gardé',p.evaluate("Object.keys(settings.dayPlans).length")==2); snap(p,'pose')
    # modifier avant d'avoir tradé : libre
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(600); T('rouvert tel quel',p.locator('.pl-o .on').count()==1 and 'Garder' in p.inner_text('.pl-go')); p.tap('[data-pl-n="3"]'); p.wait_for_timeout(150); p.tap('.pl-go'); p.wait_for_timeout(700); P=p.evaluate(plan); T('modifié d’une touche avant la première position',P['maxPos']==3 and P['prev'][0]['maxPos']==2,P); T('aucune erreur',not e,e); ctx.close()
    # élargir après une position
    ctx,p,e=opened(b,'live'); p.evaluate("()=>{settings.maxPos='';return patchSettings({maxPos:'',dayPlans:{[todayKey()]:{instr:['DAX'],maxPos:1,obst:'gains',parade:'x',at:new Date().toISOString()}}})}"); p.wait_for_timeout(200); p.evaluate('renderHome()'); p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(700); T('segment déjà utilisé',p.locator('.pl-r .u').count()==1)
    p.tap('[data-pl-n="4"]'); p.wait_for_timeout(150); p.tap('.pl-go'); p.wait_for_timeout(300); T('élargir en cours de journée : c’est dit','de 1 à 4' in p.inner_text('.pl-go') and p.evaluate(plan)['maxPos']==1); snap(p,'elargir'); p.tap('.pl-go'); p.wait_for_timeout(700); T('deuxième touche : fait, et gardé en mémoire',p.evaluate(plan)['maxPos']==4 and p.evaluate(plan)['prev'][0]['maxPos']==1)
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(600); p.tap('[data-pl-n="2"]'); p.wait_for_timeout(150); p.tap('.pl-go'); p.wait_for_timeout(700); T('resserrer : une touche',p.evaluate(plan)['maxPos']==2)
    p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(600); [ (p.tap('[data-pl-n="+"]'),p.wait_for_timeout(120)) for _ in range(3)]; T('au-delà de 6',p.evaluate('planDraft.maxPos')==9 and '9' in p.inner_text('[data-pl-n="+"]')); p.tap('[data-plan-close]'); T('aucune erreur',not e,e); ctx.close()
    # limite des Réglages
    ctx,p,e=opened(b,'matin'); p.evaluate("patchSettings({maxPos:'3'})"); p.wait_for_timeout(200); p.evaluate('renderHome()'); p.tap('#hPlan [data-plan-open]'); p.wait_for_timeout(200); T('jamais plus que les Réglages',p.locator('#hPlan .pl-n button').count()==3); ctx.close()
    # sur Préparer, et petits écrans
    for w,h in ((360,740),(320,640),(768,1024)):
        ctx,p,e=opened(b,'matin',w,h); p.evaluate(HIER); p.evaluate("newTrade()"); p.wait_for_timeout(400); p.tap('#pStateCard [data-plan-open]'); p.wait_for_timeout(500); p.tap('#pStateCard [data-pl-o=gains]'); p.wait_for_timeout(500); T(f'{w} : sans débord',p.evaluate("[...document.querySelectorAll('#pStateCard .pl *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth||e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)}).length")==0); snap(p,str(w)); T(f'{w} : bouton au-dessus de la barre',p.evaluate("document.querySelector('#pStateCard .pl-go').getBoundingClientRect().bottom<=(w=>w)([...['nav','prepareStickyBar'].map(k=>$(k)).filter(x=>x&&x.offsetHeight).map(x=>x.getBoundingClientRect().top)].filter(y=>y>60).sort((a,b)=>a-b)[0]||innerHeight)")); p.locator('#pStateCard .pl-go').tap(); p.wait_for_timeout(700); T(f'{w} : posé depuis Préparer',p.evaluate(plan)['obst']=='gains' and p.locator('#pStateCard .pl').count()==0 and not e,e); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
