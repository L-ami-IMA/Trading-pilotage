import sys
from base import *
tag=sys.argv[1]; only=sys.argv[2].split(',') if len(sys.argv)>2 else None
W=int(sys.argv[3]) if len(sys.argv)>3 else 412
CS=lire('traits.js')
E=[]
def snap(p,n):
    p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(450); p.screenshot(path=f'{tag}-{n}.png')
def chart(p,ut='H1'):
    p.evaluate("localStorage.cvTips=9"); p.evaluate("()=>{"+CS+"}"); p.evaluate("__FK.still=true;chartOpen()"); p.wait_for_timeout(1200); p.evaluate(f"cvSet('DAX','{ut}')"); p.wait_for_timeout(1000)
def st(p,s): p.evaluate(s); p.wait_for_timeout(500)
FILL="ordOpen({fresh:true});OT.side=1;OT.sl='24285';OT.tp='24360';OT.lot='2';ordRenderNew()"
def go(n): return not only or n in only
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    if go('chart') or go('sel') or go('t'):
        ctx,p,e=opened(b,'calme',w=W); chart(p); snap(p,'chart')
        p.evaluate("demoLines()"); p.wait_for_timeout(300); snap(p,'lines')
        p.evaluate("CV.sel='ds';cvDrChrome();cvDirty()"); snap(p,'sel')
        p.evaluate("CV.styOpen=true;cvDrChrome()"); snap(p,'style')
        p.evaluate("CV.styOpen=false;CV.sel=null;CV.tool='seg';cvDrChrome()"); snap(p,'tool')
        p.evaluate("CV.tool=null;cvDrChrome();CV.instOpen=true;cvChrome()"); snap(p,'inst'); p.evaluate("CV.instOpen=false;cvChrome()")
        st(p,"ordOpen({fresh:true})"); snap(p,'t0')
        st(p,FILL); snap(p,'tmkt')
        st(p,"OT.type='px';OT.price='24302';OT.exit={...OT.exit,m:'betrail'};OT.lot='40';ordRenderNew()"); snap(p,'tpx')
        st(p,"OT.exit={...OT.exit,m:'tp'};OT.lot='2';lnBind(OT,cvDrList().find(x=>x.id==='ds'))"); snap(p,'tln')
        st(p,"OT.ln.kind='break';ordRenderNew()"); snap(p,'tbrk')
        E+=e; ctx.close()
    if go('pos'):
        ctx,p,e=opened(b,'live',w=W); chart(p,'M15'); snap(p,'live')
        p.evaluate("""()=>{__FK.ord['7001']={orderId:7001,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:Date.now()-9e5,comment:'TP-app tpx'},orderType:2,orderStatus:1,limitPrice:24262,stopLoss:24230,takeProfit:24330};return ordReconcile()}""")
        st(p,"ordOpen({tab:'pos'})"); snap(p,'pos')
        p.evaluate("$('orPanel').scrollTop=9999"); snap(p,'pos2'); p.evaluate("$('orPanel').scrollTop=0")
        p.evaluate("ordPosAct('edit','5001')"); snap(p,'edit')
        E+=e; ctx.close()
    if go('plan'):
        ctx,p,e=opened(b,'calme',w=W); p.evaluate("()=>{"+CS+"}"); p.evaluate("__FK.still=true;go('prepare');$('tInstrument').value='DAX'"); p.evaluate("ordPlanOpen('t')"); p.wait_for_timeout(1800); snap(p,'plan0')
        st(p,"OT.price='24300';OT.sl='24270';OT.tp='24360';OT.pick='';ordPlanSide();ordRender()"); snap(p,'plan1')
        E+=e; ctx.close()
    if go('home'):
        ctx,p,e=opened(b,'calme',w=W); st(p,"__FK.still=true;"+FILL); p.wait_for_timeout(500); snap(p,'free'); E+=e; ctx.close()
    print(E[:8]); b.close()
