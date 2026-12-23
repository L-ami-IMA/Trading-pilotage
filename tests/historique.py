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
        p.evaluate("u=>cvSet('DAX',u)",u); p.wait_for_timeout(900); r=fin(p); T(f'{u} : remonte jusqu’à la première bougie du broker, et le dit',r[0] is False and r[2].startswith('2020-01') and 'Début des données de ton broker' in r[3] and '2020' in r[3],r[:3]); p.screenshot(path=f'hi-{u}.png')
    p.evaluate("()=>{__FK.barT0=Date.UTC(1998,0,5);CV.bars=[];cvLoad()}"); p.wait_for_timeout(900); r=fin(p,45); T('données depuis 1998 : l’appli remonte jusque-là, aucune limite à elle',r[2].startswith('1998'),r[:3])
    p.evaluate("()=>{CV.bars=[];cvLoad()}"); p.wait_for_timeout(900); p.evaluate("()=>{__FK.barMax=400*864e5}"); n=p.evaluate("CV.bars.length"); p.evaluate("()=>{CV.off=CV.bars.length;cvDirty()}"); p.wait_for_timeout(900); T('plage refusée : plus courte, et ça continue',p.evaluate("CV.bars.length")>n and p.evaluate("CV.more"),(n,p.evaluate("[CV.bars.length,CV.more,CV.endWhy]")))
    p.evaluate("()=>{__FK.barKo=true}"); r=fin(p,4); T('tout refusé : le code s’affiche','INCORRECT_BOUNDARIES' in r[3],r); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)}/{len(R)}')
