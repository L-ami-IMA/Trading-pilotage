"""Fenêtre « Ton droit d'exposition · les règles » : le titre reste collé tout en haut quand on fait défiler, rien ne passe au-dessus ni à travers."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f' {x}'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,923),(360,740),(320,640),(720,1081)):
        ctx,p,e=opened(b,'plein',w,h)
        p.evaluate("()=>{const x=document.createElement('button');x.dataset.exi='';document.body.append(x);x.click();x.remove()}"); p.wait_for_timeout(500)
        mal=[]; tops=set()
        for y in (0,30,250,700,99999):
            p.evaluate("y=>document.querySelector('.exi').scrollTop=y",y); p.wait_for_timeout(80)
            q=p.evaluate("""()=>{const c=document.querySelector('.exi'),h=c.querySelector('.exi-h'),a=c.getBoundingClientRect(),r=h.getBoundingClientRect(),m=[];
              for(let y=a.top+2;y<r.bottom-1;y+=3)for(const x of [.15,.5,.8]){const t=document.elementFromPoint(a.left+a.width*x,y);if(!t||!t.closest('.exi-h'))m.push([x,Math.round(y-a.top)])}
              const k=h.querySelector('button').getBoundingClientRect();return {ecart:Math.round(r.top-a.top),bouton:[Math.round(k.top-a.top),Math.round(k.height)],m,s:c.scrollTop}}""")
            tops.add(q['bouton'][0])
            if q['ecart']>1 or q['m']: mal.append(q)
            if w==448 and y in(0,250): p.screenshot(path=f"titre-{os.environ.get('PREF','')}{y}.png")
        T(f'{w} px : le titre reste tout en haut, rien au-dessus',not mal,mal[:2]); T('… et ne bouge pas quand on défile',len(tops)==1,tops)
        p.tap('[data-exi-close]'); p.wait_for_timeout(200); T('… la croix ferme, aucune erreur',p.locator('.exi').count()==0 and not e,e[:3]); ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
