"""« Passer l'ordre » éteint : aucun pavé rouge, l'écran montre l'endroit qui bloque, et rien ne part."""
from base import *
import re,os
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
FILL=re.search(r'FILL="""(.*?)"""',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'confrontation.py'),encoding='utf-8').read(),re.S)[1]
S="([k,v])=>{$(k).value=v;$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))}"
FX="F=>{fxWrite('t',F);fxRender('t');CF.open='';CF.skip=true;updatePrepareStatus()}"
FORT={'v':2,'el':['sr','canal'],'d':{'sr':{'ut':'D1','n':'3'},'canal':{'ut':'H1','b':'bas'}},'tr':'with','play':'grand'}; CASINO={'v':2,'el':['tri'],'d':{'tri':{'ut':'M15','b':'mid'}},'tr':'against','to':'far','play':'court'}
def deb(b,F,signal=0,W=412,H=780):
    ctx,p,e=opened(b,'calme',W,H); p.evaluate(FILL); p.wait_for_timeout(500)
    if signal: p.evaluate(S,['tEntryType','Confirmation']); p.evaluate(S,['tConfirm','Clôture M5 au-dessus de la mèche'])
    p.evaluate(FX,F); p.wait_for_timeout(600); return ctx,p,e
VU="s=>{const x=document.querySelector(s);if(!x||!x.offsetParent)return null;const r=x.getBoundingClientRect();return {haut:Math.round(r.top-kbTop()),bas:Math.round($('prepareStickyBar').getBoundingClientRect().top-r.bottom),eclaire:x.classList.contains('hflash')}}"
def tape(p): p.locator('#btnExecuted').tap(); p.wait_for_timeout(700)
def rien(p): return p.locator('.toast.err').count()==0 and p.locator('.or-sheet.on').count()==0 and p.evaluate("$('btnExecuted').classList.contains('off')")
ok=lambda q:q and q['eclaire'] and q['haut']>=0 and q['bas']>=0
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H in ((448,900),(412,780),(360,640)): # 448 = son Pixel 8 Pro
        ctx,p,e=deb(b,CASINO,1,W,H); t=f'{W}, refus : '; p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(200); tape(p); q=p.evaluate(VU,'#workTest .vdt.bad'); T(t+'le verdict s’éclaire, en entier, sans message par-dessus',(ok(q) or W==360 and q['eclaire'] and q['haut']>=0 and p.evaluate("document.querySelector('[data-cf-skip]').getBoundingClientRect().bottom<$('prepareStickyBar').getBoundingClientRect().top")) and rien(p),(q,p.locator('.toast').all_inner_texts())); T(t+'la pastille rouge tient dans son cadre',p.evaluate("()=>{const a=$('stickyGuardStatus').getBoundingClientRect();return [...$('stickyGuardStatus').querySelectorAll('svg,b')].every(x=>{const r=x.getBoundingClientRect();return r.top>=a.top-1&&r.bottom<=a.bottom+1&&r.left>=a.left-1&&r.right<=a.right+1})}")); p.screenshot(path=f'bl-refus-{W}.png'); T(t+'aucune erreur',not e,e); ctx.close()
    ctx,p,e=deb(b,FORT,0); p.evaluate(S,['tReason','Zone']); p.wait_for_timeout(300); p.evaluate("scrollTo(0,0)"); tape(p); q=p.evaluate(VU,'#workTest .vdt.warn'); T('raison trop courte : la liste « Avant de passer l’ordre »',ok(q) and 'Raison trop courte' in p.inner_text('#workTest') and rien(p),(q,p.inner_text('#workTest'))); p.screenshot(path='bl-manque.png'); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=deb(b,FORT,1); p.evaluate("scrollTo(0,0)"); tape(p); q=p.evaluate(VU,'#gates .go-sig'); T('plus que le signal : ses deux boutons s’éclairent',ok(q) and rien(p),q); p.screenshot(path='bl-signal.png'); p.locator('[data-gosig=now]').tap(); p.wait_for_timeout(400); T('signal là : le bouton s’allume',p.evaluate("!$('btnExecuted').classList.contains('off')")); T('aucune erreur',not e,e); ctx.close()
    ctx,p,e=deb(b,FORT,1); p.evaluate("setPTab('levels',true)"); p.wait_for_timeout(400)
    if p.locator('#btnExecuted').is_visible(): tape(p); T('depuis une autre étape : il y est emmené',p.evaluate('pTab')=='test' and ok(p.evaluate(VU,'#gates .go-sig')) and rien(p),p.evaluate(VU,'#gates .go-sig'))
    T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
