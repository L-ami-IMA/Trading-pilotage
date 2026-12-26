"""Une photo en grand : Fermer, Graphique et Annoter sur la même rangée, sous le pouce, partout où une photo s'ouvre."""
from base import *
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
IM="""(n,w,h,cv)=>{const v=document.createElement('canvas');v.width=w;v.height=h;const x=v.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#3bc78b';for(let i=0;i<w/14;i++)x.fillRect(i*14,h/2+Math.sin(i/4)*h/4,8,h/9);x.fillStyle='#fff';x.font='22px sans-serif';x.fillText(n,12,28);return {id:n,data:v.toDataURL('image/jpeg',.7),name:n,label:n,note:'',...(cv?{cv:{inst:'DAX',ut:'M5',t:Date.now()}}:{})}}"""
OPEN="([n0,k])=>{const I="+IM+";const L=[I('Photo M5',412,560,1),I('Importée',900,500,0),I('Haute',500,1500,1)];L[1].note='Une note. '.repeat(n0);window.__L=L;openLightbox(k===undefined?L:[L[k]],0)}"
box=lambda p,s:p.locator('.lb '+s).first.bounding_box()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H in ((412,915),(360,640),(320,568),(844,390),(768,1024)):
        ctx,p,e=opened(b,'calme',w=W,h=H); p.evaluate(OPEN,[4]); p.wait_for_timeout(350); t=f'{W}x{H} : '
        f,g,a,l,r=[box(p,s) for s in ('.lb-close','[data-lbchart]','[data-lbedit]','[data-d="-1"]','[data-d="1"]')]; im=box(p,'img')
        T(t+'les trois sur la même rangée',f['y']==g['y']==a['y'] and f['height']==a['height']>=46 and min(f['width'],g['width'],a['width'])>=88,(f,g,a)); T(t+'tout en bas, rien de coupé',H-20<=a['y']+a['height']<=H and f['y']>H*.75 and a['x']+a['width']<=W,a)
        T(t+'flèches au-dessus des boutons, jamais sur la photo',l['y']>=im['y']+im['height']-1 and r['y']+r['height']<=a['y']+a['height'],(l,im)); T(t+'textes entiers',p.evaluate("[...document.querySelectorAll('.lb-acts button')].every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1)"))
        if W in (412,844): p.screenshot(path=f'vi-{W}.png')
        p.tap('.lb [data-d="1"]'); p.wait_for_timeout(200); a2=box(p,'[data-lbedit]'); T(t+'image importée : pas de Graphique, Annoter n’a pas bougé',not vis(p,'.lb [data-lbchart]') and all(abs(a[k]-a2[k])<1 for k in a),(a,a2)); T(t+'la note se lit, la photo reste visible',vis(p,'.lb p') and box(p,'img')['height']>60,box(p,'img'))
        p.tap('.lb [data-d="1"]'); p.wait_for_timeout(200); T(t+'photo très haute : entière, au-dessus des boutons',box(p,'img')['y']>=0 and box(p,'img')['y']+box(p,'img')['height']<=box(p,'[data-d="1"]')['y']+1); T(t+'aucune erreur',not e,e); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate(OPEN,[2]); p.wait_for_timeout(300)
    a=box(p,'[data-lbedit]'); g=box(p,'[data-lbchart]'); p.mouse.click((g['x']+g['width']+a['x'])/2,a['y']+20); p.wait_for_timeout(300); T('entre deux boutons, rien ne se ferme',vis(p,'.lb') and not vis(p,'.ie'))
    p.tap('.lb [data-d="1"]'); p.wait_for_timeout(200); p.tap('.lb p'); p.wait_for_timeout(200); T('toucher la note ne ferme rien',vis(p,'.lb')); p.tap('.lb [data-d="-1"]'); p.wait_for_timeout(200)
    p.tap('.lb [data-lbedit]'); p.wait_for_timeout(600); T('Annoter ouvre l’éditeur',vis(p,'.ie')); p.click('.ie [data-save]'); p.wait_for_timeout(600); T('puis retour sur la photo',vis(p,'.lb') and not vis(p,'.ie'))
    p.tap('.lb .lb-close'); p.wait_for_timeout(400); T('Fermer ferme, on reste dans l’appli',not vis(p,'.lb') and p.evaluate("curPage")=='home' and not p.evaluate("!!(history.state&&history.state.lb)"))
    # deux doigts : la photo seule grandit ; la page et les boutons ne bougent pas
    p.evaluate(OPEN,[2,0]); p.wait_for_timeout(300); c=ctx.new_cdp_session(p); Z=lambda t,*a:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(a)]}); i0=box(p,'img'); a0=box(p,'[data-lbedit]'); my=i0['y']+i0['height']/2; W=lambda:box(p,'img')['width']; same=lambda:box(p,'[data-lbedit]')==a0 and p.evaluate("visualViewport.scale")==1
    Z('touchStart',(150,my),(260,my)); Z('touchMove',(110,my),(300,my)); Z('touchMove',(80,my),(330,my)); Z('touchEnd'); p.wait_for_timeout(200); w1=W(); T('pincer agrandit la photo, pas la page',w1>i0['width']*1.8 and same(),(w1,i0,box(p,'[data-lbedit]')))
    y1=box(p,'img')['x']; p.wait_for_timeout(400); Z('touchStart',(200,my)); Z('touchMove',(240,my)); Z('touchMove',(280,my)); Z('touchEnd'); p.wait_for_timeout(150); m=box(p,'img'); T('agrandie : un doigt la déplace, sans trou au bord',m['x']>y1+20 and m['x']<=9 and vis(p,'.lb') and abs(m['width']-w1)<1,(y1,m)); p.screenshot(path='vi-zoom.png')
    p.wait_for_timeout(450); p.touchscreen.tap(200,my); p.touchscreen.tap(200,my); p.wait_for_timeout(200); T('deux touchers : vue entière',box(p,'img')==i0,box(p,'img')); p.wait_for_timeout(400); p.touchscreen.tap(200,my); p.touchscreen.tap(200,my); p.wait_for_timeout(200); T('deux touchers : zoom',W()>i0['width']*2.3 and same())
    Z('touchStart',(150,my),(330,my)); Z('touchMove',(200,my),(230,my)); Z('touchMove',(210,my),(220,my)); Z('touchEnd'); p.wait_for_timeout(500); T('pincer dans l’autre sens : entière, à sa place',box(p,'img')==i0,box(p,'img')); T('toujours ouverte',vis(p,'.lb'))
    # passer à l'annotation : l'image et le bouton de droite restent exactement au même endroit
    p.tap('.lb [data-lbedit]'); p.wait_for_timeout(700); q=p.locator('.ie-stage canvas').bounding_box(); g=p.locator('.ie [data-save]').bounding_box(); T('annoter : l’image ne bouge pas, Terminé est à la place d’Annoter',all(abs(q[k]-i0[k])<1.5 for k in q) and g==a0,(i0,q,a0,g)); p.click('.ie [data-save]'); p.wait_for_timeout(500); p.tap('.lb .lb-close'); p.wait_for_timeout(400)
    p.evaluate(OPEN,[2,1]); p.wait_for_timeout(300); T('une seule photo : pas de flèches',p.locator('.lb [data-d]').count()==0 and vis(p,'.lb [data-lbedit]')); p.go_back(); p.wait_for_timeout(400); T('le « retour » du téléphone ferme aussi',not vis(p,'.lb'))
    p.evaluate(OPEN,[2,0]); p.wait_for_timeout(300); p.tap('.lb [data-lbchart]'); p.wait_for_timeout(1900); T('Graphique ouvre le vrai graphique, bonne UT',p.evaluate("CV.on&&[CV.inst,CV.ut].join()")=='DAX,M5' and not vis(p,'.lb')); T('aucune erreur',not e,e); ctx.close(); b.close(); print(sum(R),'/',len(R))
