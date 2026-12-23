from base import *
CS=lire('traits.js'); MI=open(DEPOT+'/robot/miroir-test.js').read()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=opened(b,'calme',extra='\n'+MI); p.evaluate("()=>{localStorage.cvTips=9;"+CS+"}"); p.evaluate("__FK.still=true;chartOpen()"); p.wait_for_timeout(1000); p.evaluate("cvSet('DAX','H1')"); p.wait_for_timeout(900)
    p.evaluate("__RB.start?__RB.start():__RB.on=true"); p.wait_for_timeout(2500); print('robot vu',p.evaluate("ordRobotAlive()"),p.evaluate("ordRobotFol()"))
    p.evaluate("demoLines()"); p.evaluate("ordOpen({fresh:true});lnBind(OT,cvDrList()[1]);OT.lot='1';OT.ln.kind='touch';ordRenderNew()"); p.wait_for_timeout(600); p.screenshot(path='rb1.png'); print(p.inner_text('.ln-opts'),'|',p.inner_text('#orWarn'))
    trois(p); p.evaluate("ordSend()"); p.wait_for_timeout(3000); p.evaluate("OR.tab='pos';ordRender()"); p.wait_for_timeout(4000); p.screenshot(path='rb2.png'); print(p.evaluate("JSON.stringify(Object.values(__FK.ord).map(o=>[o.tradeData.comment,o.limitPrice,o.stopLoss]))"),p.evaluate("__RB.log.slice(-5).join(' / ')"),e)
