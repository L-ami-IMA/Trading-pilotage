import base64,io,sys
from base import *
from PIL import Image
im=Image.open(ICI+'/capture.jpg').convert('RGB').resize((1236,2390),Image.LANCZOS); B=io.BytesIO(); im.save(B,'JPEG',quality=88); IMG='data:image/jpeg;base64,'+base64.b64encode(B.getvalue()).decode()
N=[0,0];E=[]
def ok(c,l):
    N[0 if c else 1]+=1
    if not c: print('  ✗',l)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    def start(w=412,h=915,marks=None,keep=None):
        ctx,p,e=opened(b,'calme',w=w,h=h); E.append(e)
        if keep: p.evaluate("k=>localStorage.setItem('ieSty',k)",keep)
        p.evaluate("""([d,m])=>{window.IM={data:d,name:'x',...(m?{orig:d,marks:m}:{})};window.R='…';openImageEditor(IM).then(r=>{window.R=r});}""",[IMG,marks]); p.wait_for_timeout(500); return ctx,p
    def box(p): return p.locator('.ie-stage canvas').bounding_box()
    def at(p,fx,fy): q=box(p); return q['x']+q['width']*fx,q['y']+q['height']*fy
    def tap(p,fx,fy): x,y=at(p,fx,fy); p.mouse.move(x,y); p.mouse.down(); p.mouse.up(); p.wait_for_timeout(380)
    def drag(p,a,c,shot=None):
        x,y=at(p,*a); X,Y=at(p,*c); p.mouse.move(x,y); p.mouse.down(); p.mouse.move((x+X)/2,(y+Y)/2,steps=4); p.mouse.move(X,Y,steps=4); p.wait_for_timeout(120)
        if shot: p.screenshot(path=shot)
        p.mouse.up(); p.wait_for_timeout(150)
    sel=lambda p:p.locator('.ie-bot.pk').count()==1 and p.locator('.ie-sel').is_visible() and not p.locator('.ie-tools').is_visible()
    def save(p): p.click('.ie [data-save]'); p.wait_for_timeout(500); return p.evaluate("R&&{n:R.marks&&R.marks.length,m:R.marks,o:R.orig===IM.data,d:R.data.length,same:R.data===IM.data}")
    # une rangée, une barre : tout sous le pouce, et ni l'image ni la barre ne bougent, quoi qu'on ouvre
    for w,h in((412,915),(360,640),(320,568),(844,390),(768,1024)):
        ctx,p=start(w,h); q=lambda s:p.locator('.ie '+s).bounding_box(); P=lambda:[q(s) for s in('[data-x]','[data-undo]','[data-redo]','[data-save]','.ie-st','.ie-stage canvas')]
        a=P(); im=q('.ie-mid'); ok(len({r['y'] for r in a[:4]})==1 and all(r['y']>=im['height'] and r['height']>=44 and r['width']>=44 for r in a[:4]) and h-a[0]['y']<=90,f'{w} la barre tout en bas {a}'); ok(im['y']==0 and im['height']>=h-142,f'{w} image : toute la place')
        ok(p.evaluate("[...document.querySelectorAll('.ie-acts button,.ie-tools button')].filter(b=>b.offsetWidth).every(b=>b.scrollWidth<=b.clientWidth+1&&b.offsetWidth>=32)"),f'{w} textes entiers, touches assez larges')
        drag(p,(.25,.75),(.55,.45)); drag(p,(.3,.3),(.6,.2)); ok(P()==a,f'{w} dessiner ne bouge rien'); p.click('[data-tool=line]'); p.tap('.ie-st'); p.wait_for_timeout(250)
        ok(P()==a and all(p.locator(k).is_visible() for k in('.ie-pan','[data-ray]','[data-clear]')),f'{w} réglages au-dessus, rien ne bouge'); p.screenshot(path=f'ie-pan-{w}.png')
        p.tap('#ieCols [data-col="#4b9af5"]'); p.wait_for_timeout(100); ok(p.locator('.ie-pan').is_hidden() and '75, 154, 245' in p.evaluate("document.querySelector('.ie-st i').style.background"),f'{w} couleur choisie, panneau rangé')
        x=a[1]['x']+a[1]['width']/2; y=a[1]['y']+22; p.touchscreen.tap(x,y); p.touchscreen.tap(x,y); p.wait_for_timeout(120); ok(p.locator('[data-undo]').is_disabled() and p.locator('[data-redo]').is_enabled(),f'{w} deux touches = deux retours')
        p.tap('[data-redo]'); p.tap('[data-redo]'); p.wait_for_timeout(120); ok(p.locator('[data-redo]').is_disabled(),f'{w} refaits')
        tap(p,.4,.6); ok(sel(p) and P()==a,f'{w} annotation choisie : réglages à la place des outils, rien ne bouge'); p.tap('.ie-sel [data-col="#f0a13b"]'); tap(p,.05,.05); ok(not sel(p),f'{w} toucher à côté : les outils reviennent')
        p.click('[data-tool=text]'); tap(p,.5,.9); p.wait_for_timeout(250); t=q('.ie-txt'); z=q('.ie-stage canvas'); ok(P()[:5]==a[:5] and abs(z['width']-a[5]['width'])<1 and z['y']+z['height']*.9+10<=t['y'],f'{w} mots : image de même taille, endroit visible'); p.screenshot(path=f'ie-txt-{w}.png')
        p.tap('[data-word="Stop"]'); p.wait_for_timeout(300); ok(P()==a,f'{w} puis l’image revient en place')
        p.tap('[data-x]'); p.wait_for_timeout(250); k=q('[data-keep]'); g=q('[data-ok]'); ok(p.locator('.ie-q').is_visible() and all(abs(k[c]-a[0][c])<16 for c in k) and abs(g['x']+g['width']-a[3]['x']-a[3]['width'])<1 and q('.ie-stage canvas')==a[5],f'{w} Fermer : la barre pose la question, Continuer sous le doigt'); p.screenshot(path=f'ie-ask-{w}.png')
        p.tap('[data-ok]'); p.wait_for_timeout(400); m=p.evaluate("R&&R.marks.map(m=>[m.t,m.c])"); ok(m==[['arrow','#f0a13b'],['arrow','#3bc78b'],['text','#e6535b']],f'{w} Garder garde tout {m}'); ctx.close()
    # la couleur en un seul geste : le pouce glisse et se lève dessus ; levé ailleurs = rien ne change
    ctx,p=start(); c=ctx.new_cdp_session(p); T=lambda t,*a:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y} for x,y in a]}); st=p.locator('.ie-st').bounding_box(); X,Y=st['x']+27,st['y']+24; HC=lambda:p.locator('#ieCols .on').get_attribute('data-col')
    T('touchStart',(X,Y)); p.wait_for_timeout(250); d=p.locator('#ieCols [data-col="#e6535b"]').bounding_box(); T('touchMove',(X-40,Y-40)); T('touchMove',(d['x']+20,d['y']+20)); p.wait_for_timeout(200); ok(p.locator('#ieCols .hot').get_attribute('data-col')=='#e6535b','la couleur sous le pouce grossit'); p.screenshot(path='ie-glisse.png')
    T('touchEnd'); p.wait_for_timeout(200); ok(p.locator('.ie-pan').is_hidden() and HC()=='#e6535b','levé dessus : choisie, panneau rangé')
    T('touchStart',(X,Y)); T('touchMove',(X-60,Y-300)); T('touchEnd'); p.wait_for_timeout(200); ok(HC()=='#e6535b','levé ailleurs : rien ne change'); drag(p,(.2,.3),(.5,.2)); p.locator('.ie-st').focus(); p.keyboard.press('Enter'); ok(p.locator('.ie-pan').is_visible(),'au clavier aussi')
    p.go_back(); p.wait_for_timeout(300); ok(p.locator('.ie-pan').is_hidden() and p.locator('.ie').count()==1 and not p.locator('.ie-ask').is_visible(),'retour ferme d’abord le panneau')
    p.click('[data-undo]'); p.click('[data-x]'); p.wait_for_timeout(300); ok(p.locator('.ie').count()==0,'tout défait : Fermer ne demande rien'); ctx.close()
    ctx,p=start(); p.screenshot(path='ie0.png')
    ok(p.locator('.ie-tools .on').get_attribute('data-tool')=='arrow','flèche par défaut'); ok('Glisse' in p.inner_text('.ie-hint'),'consigne')
    drag(p,(.25,.75),(.55,.45),'ie1.png'); drag(p,(.55,.45),(.7,.6)); ok(p.locator('[data-undo]').is_enabled(),'annuler possible'); ok(not sel(p),'on enchaîne sans sélection')
    tap(p,.4,.6); ok(sel(p),'toucher la flèche la choisit'); p.screenshot(path='ie2.png')
    p.click('.ie-sel [data-col="#e6535b"]'); drag(p,(.55,.45),(.6,.35)); p.click('.ie-sel [data-dup]'); ok(sel(p),'copie choisie'); p.click('.ie-sel [data-del]'); ok(not sel(p),'copie effacée')
    p.click('[data-tool=hline]'); tap(p,.5,.3); drag(p,(.5,.2),(.5,.25),'ie3.png'); p.click('[data-pan]'); p.click('[data-lw="3"]'); p.click('[data-dash="1"]'); p.screenshot(path='ie4.png'); tap(p,.5,.4); ok(p.locator('.ie-pan').is_hidden(),'réglages refermés en dessinant')
    p.click('[data-tool=rect]'); drag(p,(.15,.5),(.45,.62)); tap(p,.3,.5); ok(sel(p),'zone choisie par son bord'); drag(p,(.45,.5),(.5,.47)); tap(p,.9,.95); ok(not sel(p),'lâchée'); drag(p,(.2,.55),(.3,.58))
    p.click('[data-tool=text]'); tap(p,.6,.15); ok(p.locator('.ie-txt').is_visible(),'mots proposés'); p.screenshot(path='ie5.png'); p.click('[data-word="Entrée"]'); ok(p.locator('.ie-txt').is_hidden(),'un toucher suffit')
    tap(p,.1,.9); p.fill('.ie-in input','Retour raté'); p.keyboard.press('Enter'); p.wait_for_timeout(300); tap(p,.3,.1); tap(p,.8,.5); 
    r0=p.evaluate("document.querySelector('[data-redo]').disabled"); p.click('[data-undo]'); ok(p.locator('[data-redo]').is_enabled(),'rétablir possible'); p.click('[data-redo]')
    p.click('[data-tool=pen]'); drag(p,(.7,.7),(.85,.8)); p.click('[data-tool=dot]'); tap(p,.62,.62); p.click('[data-tool=line]'); p.click('[data-pan]'); p.click('[data-ray]'); drag(p,(.1,.45),(.3,.35)); p.screenshot(path='ie6.png')
    r=save(p); t=[m['t'] for m in r['m']]; print(t); ok(t==['arrow','arrow','hline','hline','hline','rect','rect','text','text','pen','dot','ray'],'toutes les formes gardées'); ok(r['m'][0]['c']=='#e6535b','recolorée'); ok([m['s'] for m in r['m'] if m['t']=='text']==['Entrée','Retour raté'],'textes, vide oublié'); ok(r['o'] and not r['same'],'original gardé'); ok(p.locator('.ie').count()==0,'fermé'); ok('wait' not in str(r['m']),'rien de parasite')
    marks=r['m']; ctx.close()
    # rouvrir : modifiable ; terminé sans changement = rien d'enregistré
    ctx,p=start(marks=marks); r=save(p); ok(r is None,'inchangé : rien réécrit'); ctx.close()
    ctx,p=start(marks=marks); p.click('.ie-tools .on'); tap(p,.6,.153) ; ok(p.locator('.ie-in input').input_value()=='Entrée','texte rouvert'); p.fill('.ie-in input','Entrée 2'); p.click('[data-txtok]'); p.tap('.ie-st'); p.click('[data-clear]'); p.wait_for_timeout(200); ok(p.evaluate("(()=>{const t=document.querySelector('.toast').getBoundingClientRect();const z=getComputedStyle(document.querySelector('.toast-box')).zIndex;return +z>70&&t.height>0})()"),'message visible au-dessus'); p.click('[data-undo]'); r=save(p); ok(any(m.get('s')=='Entrée 2' for m in r['m']) and len(r['m'])==12,'texte corrigé, annuler ramène tout'); ctx.close()
    ctx,p=start(marks=marks); p.tap('.ie-st'); p.click('[data-clear]'); r=p.click('.ie [data-save]'); p.wait_for_timeout(300); ok(p.evaluate("R.marks===null&&R.data===IM.data"),'tout effacé : original rendu'); ctx.close()
    # retour du téléphone, ✕
    ctx,p=start(); drag(p,(.2,.7),(.5,.4)); p.evaluate("history.back()"); p.wait_for_timeout(400); ok(p.locator('.ie').count()==1 and p.locator('.ie-ask').is_visible() and not p.locator('.ie-hist').is_visible(),'retour : on demande'); p.screenshot(path='ie7.png'); p.click('[data-keep]'); ok(p.locator('.ie-tools').is_visible(),'continuer'); p.click('[data-x]'); ok(p.locator('.ie-ask').is_visible(),'✕ : on demande'); p.click('[data-drop]'); p.wait_for_timeout(300); ok(p.locator('.ie').count()==0 and p.evaluate("R===null"),'abandonné'); ctx.close()
    ctx,p=start(); p.evaluate("history.back()"); p.wait_for_timeout(400); ok(p.locator('.ie').count()==0,'rien dessiné : retour ferme'); ctx.close()
    # zoom : double tape, deux doigts, déplacement
    ctx,p=start(); tap0=at(p,.5,.5); w0=box(p)['width']; p.mouse.click(*tap0); p.mouse.click(*tap0); p.wait_for_timeout(200); ok(box(p)['width']>w0*2,'double tape zoome'); ok(p.locator('[data-fit]').is_visible(),'voir tout'); p.click('.ie-tools .on'); s0=p.evaluate("document.querySelector('.ie-stage').scrollTop"); p.mouse.move(200,400); p.mouse.down(); p.mouse.move(200,300,steps=4); p.mouse.up(); ok(p.evaluate("document.querySelector('.ie-stage').scrollTop")>s0+60,'outil éteint : on déplace'); p.click('[data-tool=arrow]'); p.mouse.move(150,300); p.mouse.down(); p.mouse.move(250,400,steps=4); p.mouse.up(); p.screenshot(path='ie8.png'); p.click('[data-fit]'); ok(abs(box(p)['width']-w0)<1,'vue entière')
    c=ctx.new_cdp_session(p); q=lambda t,pts:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    q('touchStart',[(150,400)]); q('touchMove',[(155,405)]); q('touchStart',[(155,405),(260,405)]); q('touchMove',[(100,405),(330,405)]); q('touchMove',[(80,405),(350,405)]); q('touchEnd',[]); p.wait_for_timeout(200); ok(box(p)['width']>w0*1.8,'pincé'); r=save(p); ok(r and r['n']==1,'le pincé ne dessine rien '+str(r and r['n'])); ctx.close()
    # préférences reprises
    ctx,p=start(keep='{"tool":"rect","color":"#4b9af5","lw":3}'); ok(p.locator('.ie-tools .on').get_attribute('data-tool')=='rect' and p.locator('#ieCols .on').get_attribute('data-col')=='#4b9af5','dernier réglage repris'); ctx.close()
    # fiche réelle : enregistrée et relue
    ctx,p,e=opened(b,'calme'); E.append(e); p.evaluate("""async d=>{const t=trades[0];t.images=[{name:'c',data:d,note:''}];await dbPut('trades',t);window.TID=t.id;showT(t.id)}""",IMG); p.wait_for_timeout(700)
    p.evaluate("document.querySelector('#tDetail .thumb-edit').click()"); p.wait_for_timeout(500); drag(p,(.2,.7),(.5,.4)); p.click('.ie [data-save]'); p.wait_for_timeout(900); p.reload(); p.wait_for_timeout(1500); ok(p.evaluate("(()=>{const t=trades.find(t=>(t.images||[]).some(i=>i.marks));return t&&t.images[0].marks.length===1&&!!t.images[0].orig})()"),'relue après rechargement')
    p.evaluate("openLightbox(trades.find(t=>(t.images||[]).some(i=>i.marks)).images.filter(i=>i.data))"); p.wait_for_timeout(400); p.screenshot(path='ie10.png'); p.click('[data-lbedit]'); p.wait_for_timeout(500); ok(p.locator('.ie').count()==1,'éditeur depuis la photo'); p.click('.ie [data-save]'); p.wait_for_timeout(400); ok(p.locator('.lb').count()==1,'retour à la photo'); ctx.close()
    ctx,p,e=opened(b,'calme'); E.append(e); open('cap.jpg','wb').write(B.getvalue()); p.evaluate("newTrade();setPTab('read')"); p.wait_for_timeout(500); p.evaluate("$('tInstrument').value='DAX'"); p.evaluate("$('tAddGal').scrollIntoView({block:'center'})")
    with p.expect_file_chooser(timeout=3000) as fc: p.click('#tAddGal')
    fc.value.set_files('cap.jpg'); p.wait_for_timeout(1500); ok(p.locator('.ie').count()==1,'première capture du scénario : l’éditeur s’ouvre'); p.locator('.ie').evaluate('e=>0'); p.click('[data-word]') if p.locator('.ie-txt:not(.hide)').count() else None; drag(p,(.2,.7),(.5,.4)); p.click('.ie [data-save]'); p.wait_for_timeout(700); ok(p.evaluate("newT[0].marks.length")==1,'gardée dans l’idée'); p.evaluate("document.querySelector('#tPreview').scrollIntoView({block:'center'})"); p.wait_for_timeout(300); p.screenshot(path='ie9.png'); ctx.close()
    for w,h in((360,740),(320,640),(768,1024),(915,412)):
        ctx,p=start(w,h,marks=marks); p.click('.ie-tools .on'); tap(p,.4,.6)
        ov=p.evaluate("[...document.querySelectorAll('.ie button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1)}).map(e=>e.outerHTML.slice(0,40)).join()"); ok(ov=='',f'débord {w} {ov}'); mn=p.evaluate("Math.min(...[...document.querySelectorAll('.ie-tools button,.ie-cols button')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().width))"); ok(mn>=26,f'{w} touche {mn}'); ok(box(p)['height']>150,f'{w} image visible'); p.screenshot(path=f'ie-w{w}.png'); ctx.close()
    b.close()
print('OK',N[0],'échecs',N[1],[x for e in E for x in e if 'ERR_' not in x][:5])
