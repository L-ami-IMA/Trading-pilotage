"""Remonter dans l'historique : jusqu'où, et pourquoi ça s'arrête."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
TXT="""()=>{window.X=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){X.push(t);if(X.length>900)X.splice(0,400);return f.call(this,t,...a)}}"""
def fin(p,n=14):
    for _ in range(n): p.evaluate("()=>{CV.off=CV.bars.length;cvDirty()}"); p.wait_for_timeout(260)
    p.evaluate("()=>{X.length=0;cvDirty()}"); p.wait_for_timeout(250); return p.evaluate("[CV.more,CV.endWhy,new Date(CV.bars[0].t).toISOString().slice(0,10),X.join(' | ')]")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'calme'); p.evaluate(TXT); p.evaluate("()=>{localStorage.cvTips=9;__FK.barT0=Date.UTC(2020,0,6);chartOpen()}"); p.wait_for_timeout(1200)
    for u in ('W1','D1'):
        p.evaluate("u=>cvSet('DAX',u)",u); p.wait_for_timeout(900); r=fin(p); T(f'{u} : remonte jusqu’à la première bougie du courtier, et le dit',r[0] is False and r[2].startswith('2020-01') and 'Début des données de ton courtier' in r[3] and '2020' in r[3],r[:3]); p.screenshot(path=f'hi-{u}.png')
    p.evaluate("()=>{__FK.barT0=Date.UTC(1998,0,5);CV.bars=[];cvLoad()}"); p.wait_for_timeout(900); r=fin(p,45); T('données depuis 1998 : l’appli remonte jusque-là, aucune limite à elle',r[2].startswith('1998'),r[:3])
    p.evaluate("()=>{CV.bars=[];cvLoad()}"); p.wait_for_timeout(900); p.evaluate("()=>{__FK.barMax=400*864e5}"); n=p.evaluate("CV.bars.length"); p.evaluate("()=>{CV.off=CV.bars.length;cvDirty()}"); p.wait_for_timeout(900); T('plage refusée : plus courte, et ça continue',p.evaluate("CV.bars.length")>n and p.evaluate("CV.more"),(n,p.evaluate("[CV.bars.length,CV.more,CV.endWhy]")))
    # un trait ancien reste à sa place pendant que l'historique arrive, et passe là où les ordres le lisent
    p.evaluate("()=>{delete __FK.barMax;__FK.barT0=Date.UTC(2015,0,5);const n=Date.now();CV.drAll={DAX:[{id:'vx',type:'chan',ut:'W1',ext:1,dp:900,at:new Date(n).toISOString(),a:{t:n-1500*864e5,p:20000},b:{t:n-20*864e5,p:24300}}]}}")
    PO="()=>{const d=CV.drAll.DAX[0],l=cvEdges(d)[0],g=cvSegPx(l);return [5,60,200,380].map(k=>{const b=CV.bars[CV.bars.length-1-k],x=cvX(CV.bars.length-1-k);return [b.t,cvPy(g.ay+(g.by-g.ay)*(x-g.ax)/(g.bx-g.ax)),lnAt(l,b.t,'DAX')]})}"
    for u in ('D1','H1'):
        p.evaluate("u=>{CV.bars=[];CV.ut='';return cvSet('DAX',u)}",u); p.wait_for_timeout(1000); n0=p.evaluate("CV.bars.length"); a=p.evaluate(PO)
        for _ in range(3): p.evaluate("cvMore()"); p.wait_for_timeout(350)
        c=p.evaluate(PO); n1=p.evaluate("CV.bars.length"); mv=max(abs(x[1]-y[1]) for x,y in zip(a,c)); ec=max(abs(x[1]-x[2]) for x in a+c); T(f'{u} : charger l’historique ne déplace pas un vieux trait',n1>n0 and mv<12,(n0,n1,mv,a,c)); T(f'{u} : dessiné là où les ordres le lisent',ec<12,(ec,a,c))
    T('aller-retour temps / position dans le passé',p.evaluate("[-1,-7.5,-300].every(i=>Math.abs(cvIdxT(cvTIdx(i))-i)<.01)"),p.evaluate("[-1,-7.5,-300].map(i=>cvIdxT(cvTIdx(i)))"))
    p.evaluate("()=>{__FK.barKo=true}"); r=fin(p,4); T('tout refusé : le code s’affiche','INCORRECT_BOUNDARIES' in r[3],r); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)}/{len(R)}')
