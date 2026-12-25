"""Notes écrites sur le graphique : poser, écrire, déplacer, changer, effacer ; quelles UT ; sauvegarde, envoi d'un appareil à l'autre ; jamais prises pour une ligne. Et le graphique plus fin (décimales, tailles)."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
CL="()=>document.querySelectorAll('.toast').forEach(x=>x.remove())"
N="cvDrList().filter(d=>d.type==='txt')"
PK="()=>{cvDraw();const B=CV.bars,b=B[B.length-14],r=CV.cv.getBoundingClientRect();return [r.left+cvX(cvIdxT(b.t)),r.top+cvYp(b.h)]}"
BX="i=>{cvDraw();const d=cvDrList().filter(d=>d.type==='txt')[i||0],q=NT.R.get(d.id),r=CV.cv.getBoundingClientRect();return q&&{x:r.left+q.x+q.w/2,y:r.top+q.y+q.h/2,w:q.w,h:q.h,b:!!q.b,ax:r.left+q.ax,ay:r.top+q.ay}}"
def ouvre(b,w=412,h=915,ut='D1',cas='calme'):
    ctx,p,e=opened(b,cas,w,h); p.evaluate("()=>{localStorage.cvTips=9;chartOpen()}"); p.wait_for_timeout(1300); p.evaluate(f"cvSet('DAX','{ut}')"); p.wait_for_timeout(1300); p.evaluate(CL); return ctx,p,e
def note(p,txt,dy=0):
    p.tap('[data-cvdraw]'); p.wait_for_timeout(150); p.tap('[data-cvtool=txt]'); p.wait_for_timeout(150); x,y=p.evaluate(PK); p.touchscreen.tap(x,y+dy); p.wait_for_timeout(600); p.keyboard.type(txt)
def tire(p,x0,y0,x1,y1):
    p.evaluate("""([a,b,c,d])=>{const v=CV.cv,f=(t,x,y)=>v.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,button:0,buttons:t==='pointerup'?0:1}));f('pointerdown',a,b);for(let i=1;i<=6;i++)f('pointermove',a+(c-a)*i/6,b+(d-b)*i/6);f('pointerup',c,d)}""",[x0,y0,x1,y1]); p.wait_for_timeout(250)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=ouvre(b); note(p,'Faux depart'); T('le toucher ouvre la case, prête à écrire',p.evaluate("document.activeElement.id")=='ntTxt' and p.input_value('#ntTxt')=='Faux depart',p.input_value('#ntTxt'))
    T('rien n’est encore rangé, mais ça se voit',p.evaluate(N+".length")==0 and p.evaluate("NT.R.size")==1); p.tap('[data-ntw=Rejet]'); T('un mot tout prêt s’ajoute, le clavier reste',p.input_value('#ntTxt')=='Faux depart Rejet ' and p.evaluate("document.activeElement.id")=='ntTxt',p.input_value('#ntTxt'))
    p.tap('[data-nt=no]'); p.wait_for_timeout(200); T('Annuler : aucune note',p.evaluate(N+".length")==0 and p.locator('#cvNt.hide').count()==1)
    note(p,'   '); p.tap('[data-nt=ok]'); T('texte vide : aucune note',p.evaluate(N+".length")==0)
    note(p,'Fausse cassure du haut, j’attends un retour en bas'); p.keyboard.press('Enter'); p.wait_for_timeout(300); d=p.evaluate(N+"[0]"); T('Entrée du clavier = Garder, sur l’UT affichée, accrochée au haut de la bougie',d and d['ut']=='D1' and d['s'].startswith('Fausse cassure') and p.evaluate("d=>CV.bars.some(b=>b.t===d.a.t&&Math.abs(b.h-d.a.p)<.01)",d),d)
    T('ses boutons : modifier, copier, style, verrou, effacer, rien d’une ligne',p.evaluate("[...document.querySelectorAll('#cvSelBar [data-cvact]')].filter(b=>b.offsetParent).map(b=>b.dataset.cvact)")==['txt','dup','sty','lock','del'] and not p.locator('#cvLnBar').is_visible(),p.evaluate("[...document.querySelectorAll('#cvSelBar [data-cvact]')].filter(b=>b.offsetParent).map(b=>b.dataset.cvact)"))
    q=p.evaluate(BX,0); T('entière à l’écran, reliée à son endroit',q and not q['b'] and q['x']-q['w']/2>0 and q['x']+q['w']/2<412-54+1,q)
    tire(p,q['x'],q['y'],q['x']-40,q['y']+60); q2=p.evaluate(BX,0); d2=p.evaluate(N+"[0]"); T('glisser le texte : il bouge, l’endroit non',abs(q2['x']-q['x']+40)<4 and abs(q2['y']-q['y']-60)<4 and d2['a']==d['a'],(q,q2))
    tire(p,q2['ax'],q2['ay'],q2['ax']-60,q2['ay']+80); d3=p.evaluate(N+"[0]"); T('glisser le rond : c’est l’endroit qui change',d3['a']['t']<d2['a']['t'] and d3['ox']==d2['ox'],(d2,d3))
    q=p.evaluate(BX,0); p.touchscreen.tap(q['x'],q['y']); p.wait_for_timeout(600); T('la toucher encore : on change le texte',p.input_value('#ntTxt').startswith('Fausse cassure')); p.fill('#ntTxt','Retest <b>&"du" bas'); p.tap('[data-nt=ok]'); p.wait_for_timeout(300); T('texte changé, au même endroit, tel qu’écrit',p.evaluate(N+"[0].s")=='Retest <b>&"du" bas' and p.evaluate(N+"[0].a")==d3['a'] and p.evaluate(N+"[0].ox")==d3['ox'],p.evaluate(N))
    T('ce n’est pas une ligne : ni bord, ni passage, ni entrée possible',p.evaluate("()=>{const d=cvDrList().find(d=>d.type==='txt');return cvEdges(d).length===0&&!lnFind(d.id,cvDrList(),'DAX')&&!cvIsLine(d)&&srMine().length===0}"))
    p.evaluate("()=>{CV.sel=null;cvDrChrome();cvDirty()}")
    for u,vu in (('W1',None),('D1',False),('H3',True)):
        p.evaluate(f"cvSet('DAX','{u}')"); p.wait_for_timeout(1200); p.evaluate("()=>{if(CV.ut==='H3'){const d=cvDrList().find(d=>d.type==='txt');CV.off=CV.bars.length-1-cvIdxT(d.a.t)-15;CV.ym={mid:d.a.p,span:900}}cvDirty()}"); p.wait_for_timeout(250); q=p.evaluate(BX,0)
        T({'W1':'W1, plus grande : la note D1 ne s’y voit pas','D1':'D1 : le texte entier','H3':'H3, plus petite : une bulle'}[u],(q is None) if vu is None else (q and q['b']==vu),q)
    p.touchscreen.tap(q['x'],q['y']); p.wait_for_timeout(350); q=p.evaluate(BX,0); T('toucher la bulle : le texte se lit',q and not q['b'] and q['w']>40,q); p.evaluate("()=>{CV.sel=null;cvDrChrome()}")
    # effacer, remettre, verrou, copie
    p.evaluate("cvSet('DAX','D1')"); p.wait_for_timeout(1100); p.evaluate("()=>{CV.sel=cvDrList().find(d=>d.type==='txt').id;cvDrChrome()}"); p.tap('[data-cvact=dup]'); p.wait_for_timeout(200); T('copier',p.evaluate(N+".length")==2); p.evaluate(CL); p.tap('[data-cvact=del]'); p.wait_for_timeout(200); T('effacer, avec « Remettre »',p.evaluate(N+".length")==1 and 'Note effacée' in p.inner_text('#toastBox')); p.locator('#toastBox .t-act').tap(); p.wait_for_timeout(200); T('Remettre la rend',p.evaluate(N+".length")==2)
    p.evaluate("()=>{CV.sel=cvDrList().find(d=>d.type==='txt').id;cvDrChrome()}"); p.tap('[data-cvact=lock]'); q=p.evaluate(BX,0); o=p.evaluate(N+"[0]"); tire(p,q['x'],q['y'],q['x']+30,q['y']+40); n=p.evaluate(N+"[0]"); T('verrouillée : elle ne bouge plus',o['ox']==n['ox'] and o['oy']==n['oy']); p.tap('[data-cvact=lock]')
    p.tap('[data-cvact=sty]'); p.wait_for_timeout(200); T('Style : couleur et UT, pas d’épaisseur',p.locator('#cvStyle .cvs-ut').is_visible() and not p.locator('#cvStyle .cvs-w').is_visible()); p.evaluate("()=>{CV.styOpen=false;CV.sel=null;cvDrChrome()}")
    # en grand
    p.evaluate("cvFull(true)"); p.wait_for_timeout(300); q=p.evaluate(BX,1); p.touchscreen.tap(q['x'],q['y']); p.wait_for_timeout(500); T('en grand : la roue, avec « Modifier »',p.locator('#cvRo:not(.hide) [data-ro=txt]').count()==1); p.tap('#cvRo [data-ro=txt]'); p.wait_for_timeout(600); T('… qui ouvre la case',p.locator('#cvNt:not(.hide)').count()==1)
    # quitter en écrivant = gardé ; fermer l'appli
    p.fill('#ntTxt','Gardée en quittant'); p.evaluate("chartClose()"); p.wait_for_timeout(400); p.reload(); p.wait_for_timeout(1800); p.evaluate("chartOpen()"); p.wait_for_timeout(1300); s=p.evaluate(N+".map(d=>d.s)"); T('quitter le graphique garde ce qui est écrit, même après fermeture','Gardée en quittant' in s and len(s)==2,s)
    # aller-retour d'un appareil à l'autre
    r=p.evaluate("""()=>{const L=cvDrList().filter(d=>d.type==='txt').map(d=>JSON.parse(JSON.stringify(d))),o=L.map(xtTrait);return {same:JSON.stringify(o)===JSON.stringify(L),vide:xtTrait({...L[0],s:''}),long:xtTrait({...L[0],s:'x'.repeat(900)}).s.length,ctl:xtTrait({...L[0],s:'a\\u0000b'}).s,pt:xtTrait({...L[0],a:{t:'x',p:1}}),ico:xtIco(L).includes('2 notes'),mini:xtMini('DAX',L,null,[],null,{})}}"""); T('envoyée et reçue telle quelle ; un fichier abîmé est filtré',r['same'] and r['vide'] is None and r['long']==240 and r['ctl']=='a b' and r['pt'] is None and r['ico'] and r['mini']=='',r)
    T('dans la photo du graphique',p.evaluate("async()=>{const c=cvDrList().find(d=>d.type==='txt');CV.shot=1;cvDraw();const v=NT.R.has(c.id);CV.shot=0;cvDraw();return v}")); T('point du matin, lecture, second regard : aucune erreur avec des notes',p.evaluate("async()=>{try{rdRead('DAX','Achat',24300,24200,24500,'')}catch(e){return String(e)}renderAll();return true}") is True); e=[x for x in e if 'setPointerCapture' not in x]; T('aucune erreur',not e,e); ctx.close()
    # plus fin : décimales
    ctx,p,e=ouvre(b,ut='H1'); r=p.evaluate("()=>{const f=(a,b)=>{CV.yMap={lo:a,hi:b};return [cvDec(),cvFit(24250),cvFit(24287.5)]};const o=f(23000,26000),z=f(24280,24300);const g=CV.sym.digits;CV.sym.digits=5;CV.yMap={lo:1.08,hi:1.09};const fx=cvDec();CV.sym.digits=g;CV.ym=null;cvDraw();return {o,z,fx}}".replace("CV.sym.digits=5;","CV.sym.digits=5;")); nb=lambda s:s.replace('\u202f',' ').replace('\xa0',' ')
    T('prix : sans décimales de loin, exact de près, complet sur une devise',r['o'][0]==0 and nb(r['o'][1])=='24 250' and nb(r['o'][2])=='24 287,5' and r['z'][0]>=1 and r['fx']>=4,r); T('aucune erreur',not e,e); ctx.close()
    for w,h in ((320,640),(360,740),(844,390)):
        ctx,p,e=ouvre(b,w,h); p.evaluate("()=>{CV.tool='txt';cvDrChrome()}"); p.wait_for_timeout(200); o=p.evaluate("()=>[...document.querySelectorAll('.cv button')].filter(b=>b.offsetParent&&!b.closest('.nt-w')).filter(b=>{const r=b.getBoundingClientRect();return r.right>innerWidth+.5||r.left<-.5||b.scrollWidth>b.clientWidth+1}).map(b=>b.textContent.slice(0,12)||b.dataset.cvtool)"); T(f'{w} px : les six outils tiennent',not o,o)
        x,y=p.evaluate(PK); p.touchscreen.tap(x,y); p.wait_for_timeout(600); q=p.locator('#cvNt').bounding_box(); T('… la case aussi',q and q['x']>=0 and q['x']+q['width']<=w and q['y']+q['height']<=h+1 and q['y']>=0,q); p.keyboard.type('mot'*30); p.tap('[data-nt=ok]'); p.wait_for_timeout(250); q=p.evaluate(BX,0); T('… un mot très long est coupé, dans l’écran',q and q['w']<w*.6,q); T('… aucune erreur',not e,e); ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
