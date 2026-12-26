"""Zoom d'une photo, en grand et dans la feuille où il écrit : petits pas comme un vrai doigt, le point sous les doigts reste sous les doigts, la page ne bouge jamais."""
from base import *
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
vis=lambda p,s:p.locator(s).count()>0 and p.locator(s).first.is_visible()
IM="""n=>{const v=document.createElement('canvas');v.width=824;v.height=1120;const x=v.getContext('2d');x.fillStyle='#071018';x.fillRect(0,0,824,1120);x.strokeStyle='#33506e';for(let i=0;i<=8;i++){x.strokeRect(i*103,0,1,1120);x.strokeRect(0,i*140,824,1)}x.fillStyle='#3bc78b';x.font='46px sans-serif';x.fillText(n,30,60);return {id:n,data:v.toDataURL('image/jpeg'),name:n,label:n,note:''}}"""
class Doigts:
    def __init__(s,p,sel): s.p=p; s.sel=sel; s.c=p.context.new_cdp_session(p)
    def ev(s,t,*a): s.c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(a)]})
    def geste(s,A,B,n=50,leve=True): # A, B : positions de départ et d'arrivée de chaque doigt ; n petits pas
        s.ev('touchStart',*A)
        for i in range(1,n+1): s.ev('touchMove',*[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for a,b in zip(A,B)]); s.p.wait_for_timeout(6)
        s.p.wait_for_timeout(40)
        if leve: s.ev('touchEnd'); s.p.wait_for_timeout(420)
    def b(s): return s.p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height]}",s.sel)
    def pt(s,x,y): q=s.b(); return ((x-q[0])/q[2],(y-q[1])/q[3]) # quel point de la photo est à cet endroit de l'écran
near=lambda a,b,t=.012:abs(a[0]-b[0])<t and abs(a[1]-b[1])<t
def essai(p,D,nom,cx,cy,g,boite):
    fixe=lambda:p.evaluate("[visualViewport.scale,scrollY,innerWidth]"); f0=fixe(); b0=D.b(); m=D.pt(cx,cy)
    D.geste([(cx-g/4,cy),(cx+g/4,cy)],[(cx-g,cy),(cx+g,cy)],60,False); T(f'{nom} : écarter doucement agrandit d’autant (x4)',abs(D.b()[2]/b0[2]-4)<.15,D.b()[2]/b0[2]); T(f'{nom} : le point sous les doigts y reste',near(D.pt(cx,cy),m),(D.pt(cx,cy),m)); D.ev('touchEnd'); p.wait_for_timeout(420); w=D.b(); T(f'{nom} : lâcher ne le fait pas sauter de taille',abs(w[2]/b0[2]-4)<.15); T(f'{nom} : ni la page ni les boutons n’ont bougé',fixe()==f0,(fixe(),f0))
    m=D.pt(cx,cy); D.geste([(cx-g/2,cy),(cx+g/2,cy)],[(cx-g/2+30,cy+20),(cx+g/2+30,cy+20)],30,False); T(f'{nom} : deux doigts qui glissent la déplacent sans changer le zoom',abs(D.b()[2]-w[2])<3 and near(D.pt(cx+30,cy+20),m),(D.b(),w)); D.ev('touchEnd'); p.wait_for_timeout(420)
    a=D.b(); D.geste([(cx,cy)],[(cx+45,cy)],20); c=D.b(); T(f'{nom} : un doigt la déplace',abs(c[0]-a[0]-45)<9 and abs(c[2]-a[2])<1,(a,c)); D.geste([(cx,cy)],[(cx+380,cy)],25); x=p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return r.left}",boite); T(f'{nom} : tirée trop loin, elle revient au bord',D.b()[0]<=x+1.5,(D.b(),x))
    D.geste([(cx-g,cy),(cx+g,cy)],[(cx-g/2,cy),(cx+g/2,cy)],50); T(f'{nom} : resserrer dézoome d’autant',abs(D.b()[2]/b0[2]-2)<.15,D.b()[2]/b0[2]); D.geste([(cx-g,cy),(cx+g,cy)],[(cx-g/5,cy),(cx+g/5,cy)],50); T(f'{nom} : resserrer à fond : entière, à sa place',all(abs(i-j)<.6 for i,j in zip(D.b(),b0)),(D.b(),b0))
    m=D.pt(cx,cy); p.touchscreen.tap(cx,cy); p.wait_for_timeout(90); p.touchscreen.tap(cx+3,cy+2); p.wait_for_timeout(350); T(f'{nom} : deux touchers = zoom à cet endroit',abs(D.b()[2]/b0[2]-2.6)<.1 and fixe()==f0,(D.b(),b0,fixe(),f0)); p.wait_for_timeout(300); p.touchscreen.tap(cx,cy); p.wait_for_timeout(90); p.touchscreen.tap(cx,cy); p.wait_for_timeout(350); T(f'{nom} : deux touchers encore = entière',all(abs(i-j)<.6 for i,j in zip(D.b(),b0)))
    D.ev('touchStart',(cx-g/2,cy)); D.ev('touchStart',(cx-g/2,cy),(cx+g/2,cy)); [D.ev('touchMove',(cx-g/2-i,cy),(cx+g/2+i,cy)) for i in range(1,30)]; p.wait_for_timeout(40); D.ev('touchEnd',(cx-g/2-29,cy)); p.wait_for_timeout(30); a=D.b(); D.ev('touchMove',(cx-g/2-20,cy)); p.wait_for_timeout(40); c=D.b(); T(f'{nom} : un doigt levé avant l’autre, pas de saut',abs(a[2]-c[2])<1 and abs(c[0]-a[0])<14,(a,c)); D.ev('touchEnd'); p.wait_for_timeout(420); p.touchscreen.tap(cx,cy); p.wait_for_timeout(80); p.touchscreen.tap(cx,cy); p.wait_for_timeout(350)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H in ((412,915),(360,640)):
        ctx,p,e=opened(b,'calme',W,H); p.evaluate("()=>{const I="+IM+";window.__L=[I('W1'),I('D1'),I('H3')];openLightbox(__L,0)}"); p.wait_for_timeout(300); D=Doigts(p,'.lb-img img'); q=D.b(); cx,cy=q[0]+q[2]/2,q[1]+q[3]*.45
        essai(p,D,f'En grand {W}',cx,cy,min(150,W/2-30),'.lb-img'); T(f'En grand {W} : toujours la même photo, toujours ouverte','1 / 3' in p.inner_text('.lb-label'),p.inner_text('.lb'))
        bt=p.locator('[data-lbedit]').bounding_box(); by=bt['y']+30; D.geste([(cx,cy),(cx,by)],[(cx,cy-120),(cx,by)],40); T(f'En grand {W} : un doigt sur la photo, l’autre sur les boutons : elle zoome, la page non',D.b()[2]>q[2]*1.1 and p.evaluate("visualViewport.scale")==1 and vis(p,'.lb') and not vis(p,'.ie'),D.b()); D.geste([(cx-90,cy),(cx+90,cy)],[(cx-20,cy),(cx+20,cy)],30)
        D.geste([(cx+60,cy)],[(cx+20,cy)],12,False); T(f'En grand {W} : un doigt, la photo entière le suit',D.b()[0]<q[0]-25,D.b()); D.ev('touchEnd'); p.wait_for_timeout(400); T('… trop court : elle revient','1 / 3' in p.inner_text('.lb-label') and abs(D.b()[0]-q[0])<.6); D.geste([(cx+90,cy)],[(cx-60,cy)],14); T('… assez loin : la suivante, entière','2 / 3' in p.inner_text('.lb-label') and abs(D.b()[0]-q[0])<.6,p.inner_text('.lb-label')); D.geste([(cx-90,cy)],[(cx+60,cy)],14); T('… et retour','1 / 3' in p.inner_text('.lb-label'))
        T('aucune erreur',not e,e); ctx.close()
    # la feuille où il écrit, clavier ouvert
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{const I="+IM+";newTrade();go('prepare');setPTab('uts');document.querySelector('#instChips [data-v=DAX]').click();newPUT.D1.images.push(I('D1'));renderAllPUT();utToggle('p','D1')}"); p.wait_for_timeout(500); p.locator('[data-put=D1] [data-lun]').tap(); p.set_viewport_size({'width':412,'height':560}); p.wait_for_timeout(500); p.keyboard.type('Le prix ralentit')
    D=Doigts(p,'#cvLe img'); q=D.b(); cx,cy=q[0]+q[2]/2,q[1]+q[3]*.5; t0=p.locator('#cvLe textarea').bounding_box(); essai(p,D,'En écrivant',cx,cy,120,'.le-p'); T('En écrivant : glisser sur la photo ne change pas d’écran derrière',p.evaluate('curPage')=='prepare'); T('En écrivant : le texte et « Terminé » n’ont pas bougé, le clavier reste',p.locator('#cvLe textarea').bounding_box()==t0 and p.evaluate("document.activeElement.matches('#cvLe textarea')")); ty=t0['y']+20
    D.geste([(cx,cy),(cx,ty)],[(cx,cy-90),(cx,ty)],30); T('En écrivant : un doigt posé sur le texte ne fait jamais grandir la page',p.evaluate("visualViewport.scale")==1); D.geste([(cx-30,cy),(cx+30,cy)],[(cx-100,cy),(cx+100,cy)],40); p.screenshot(path='zo-ecrire.png'); p.keyboard.type(' ici'); T('… et il continue d’écrire',p.evaluate("newPUT.D1.images[0].note")=='Le prix ralentit ici',p.evaluate("newPUT.D1.images[0].note"))
    p.set_viewport_size({'width':412,'height':915}); p.wait_for_timeout(300); k=D.b(); bx=p.locator('.le-p').bounding_box(); T('clavier fermé pendant le zoom : la photo remplit toujours son cadre',k[0]<=bx['x']+1 and k[0]+k[2]>=bx['x']+bx['width']-1,(k,bx)); p.tap('[data-le=ok]'); p.wait_for_timeout(600); T('aucune erreur',not e,e); ctx.close()
    b.close()
print(f'{sum(R)} / {len(R)}')
