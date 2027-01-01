"""Rien de coupé (30/12, sa capture : le bouton de synchro d'« À relier à une fiche », rogné en haut). Tous les écrans, tout déplié : aucune touche ne sort d'un bloc qui coupe ce qui dépasse, aucun mot mangé dans une touche.
Et ce bouton : même taille pendant la vérification, jamais bloqué, même sans réseau."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
CLOS="""()=>{const n=Date.now();__FK.deals.push({dealId:801,orderId:80,positionId:88,executionPrice:24300,volume:1,filledVolume:1,tradeSide:2,symbolId:101,executionTimestamp:n-60*6e4,dealStatus:2},{dealId:802,orderId:81,positionId:88,executionPrice:24280,volume:1,filledVolume:1,tradeSide:1,symbolId:101,executionTimestamp:n-30*6e4,dealStatus:2,closePositionDetail:{grossProfit:20,swap:0,commission:0,moneyDigits:2}});}"""
# une touche coupée : elle dépasse d'un ancêtre qui cache (overflow hidden ou clip) ; ce qui défile ne compte pas
COUPE="""()=>{const out=[],nom=e=>(e.className&&e.className.baseVal===undefined?e.tagName+'.'+e.className:e.tagName).slice(0,40)+' « '+(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,30)+' »';
 for(const e of document.querySelectorAll('button,select,input:not([type=hidden]),textarea,[role=button],summary')){const r=e.getBoundingClientRect();if(!e.offsetParent||r.width<8||r.height<8||e.closest('.sr,[aria-hidden=true]')||getComputedStyle(e).opacity==='0')continue;
  if(e.tagName==='BUTTON'){const s=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+1&&s.textOverflow!=='ellipsis')out.push('mot : '+nom(e))}
  for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p),q=p.getBoundingClientRect(),f=/auto|scroll/;if(f.test(s.overflowX)||f.test(s.overflowY))break;if(!/hidden|clip/.test(s.overflowX+s.overflowY))continue;if(q.height<4||q.width<4)break;
   const d=[q.left-r.left,q.top-r.top,r.right-q.right,r.bottom-q.bottom].map(Math.round);if(Math.max(...d)>1)out.push('coupé '+d+' : '+nom(e)+' dans '+nom(p).split(' «')[0])}}
 return [...new Set(out)]}"""
OUVRE="()=>{document.querySelectorAll('.page.active details:not([open])').forEach(x=>x.open=true);document.querySelectorAll('.page.active .hl:not(.open) .hl-h[aria-expanded]').forEach(x=>x.click())}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((412,915),(320,640),(720,1081)):
        for sc in (('plein','calme','stop','perte','matin','vide') if w==412 else ('plein','stop')):
            ctx,p,e=opened(b,sc,w,h); p.evaluate(CLOS); p.evaluate("ctSyncNow(false)"); p.wait_for_timeout(1300); mal={}
            def vu(n):
                p.wait_for_timeout(450); p.evaluate(OUVRE); p.wait_for_timeout(550); x=p.evaluate(COUPE)
                if x: mal[n]=x
            for g in ('home','journal','analyses','backup','activation'): p.evaluate("g=>go(g)",g); vu(g)
            for k in ('live','wait','idea','done'): p.evaluate("k=>{go('journal');try{jGo(k)}catch(e){}}",k); vu('journal '+k)
            for k in ('week','disc','stats','mind'): p.evaluate("k=>{go('evolution');document.querySelector(`#eTabs [data-etab=\"${k}\"]`).click()}",k); vu('évolution '+k)
            p.evaluate("go('prepare')"); p.wait_for_timeout(300)
            for n in range(p.locator('#pTabs button').count()): p.evaluate("n=>document.querySelectorAll('#pTabs button')[n].click()",n); vu(f'préparer {n}')
            for i in p.evaluate("trades.slice(0,3).map(t=>t.id)"): p.evaluate("i=>{go('journal');showT(i)}",i); vu('fiche '+i)
            T(f'{w}, {sc} : rien de coupé',not mal,mal); T(f'{w}, {sc} : aucune erreur',not e,e[:2]); ctx.close()
    # ---------- le bouton de synchro
    for w in (412,320):
        ctx,p,e=opened(b,'calme',w,915); p.evaluate(CLOS); p.evaluate("ctSyncNow(false)"); p.wait_for_timeout(1500); p.evaluate("hmGo('ct')"); p.wait_for_timeout(900)
        q=lambda:p.evaluate("()=>{const l=document.querySelector('#lane-ct .ctl-h'),x=l.querySelector('.ct-now'),r=x.getBoundingClientRect();return {t:l.innerText.trim(),y:Math.round(r.top+scrollY),w:Math.round(r.width),h:Math.round(r.height),off:x.disabled,busy:l.classList.contains('busy')}}")
        a=q(); T(f'{w} : touche de 40 px au moins',a['w']>=40 and a['h']>=40,a)
        p.locator('#lane-ct .ct-now').tap(); p.wait_for_timeout(60); c=q(); T(f'{w} : pendant, elle ne change ni de taille ni de place, et le dit à gauche',c['busy'] and c['off'] and 'Vérification' in c['t'] and (c['w'],c['h'],c['y'])==(a['w'],a['h'],a['y']),(a,c)); p.screenshot(path=f'coupe-{w}.png')
        p.evaluate("renderHome()"); p.wait_for_timeout(2500); c=q(); T(f'{w} : après, prête à resservir',not c['busy'] and not c['off'] and 'Synchro' in c['t'],c)
        ctx.set_offline(True); p.locator('#lane-ct .ct-now').tap(); p.wait_for_timeout(1500); c=q(); T(f'{w} : sans réseau, elle n’est pas restée bloquée',not c['busy'] and not c['off'] and 'Synchro' in c['t'],c); ctx.close()
    # ---------- pause : « 0/2 conformes » sous « tes 4 derniers trades » se lisait comme une erreur
    ctx,p,e=opened(b,'matin'); p.tap('[data-hm-act=state]'); p.wait_for_timeout(200); p.tap('#hState [data-l="8"]'); p.wait_for_timeout(1000); W=lambda n,sc,ok:p.evaluate("([n,sc,ok])=>{window.tiltCost=()=>({n,sc,ok,r:-1.23});const d=document.createElement('div');d.innerHTML=pauseSasHtml();const x=d.querySelector('.sas-cost');return [x.querySelector('b').textContent,x.classList.contains('bad')]}",[n,sc,ok])
    for x,r in (((4,2,0),['aucune sur 2 jugées dans tes règles',True]),((4,2,2),['2 sur 2 jugées dans tes règles',False]),((4,1,1),['1 sur 1 jugée dans tes règles',False]),((4,4,3),['3 sur 4 dans tes règles',True]),((4,0,0),['Pas encore jugées',False])): T(f'pause : {r[0]}, rouge = {r[1]}',W(*x)==r,W(*x))
    p.evaluate("()=>{tiltCost=()=>({n:4,sc:2,ok:0,r:-1.23});document.querySelector('#pauseSasH').innerHTML=pauseSasHtml()}"); p.wait_for_timeout(300)
    for w in (412,320): p.set_viewport_size({'width':w,'height':915}); p.wait_for_timeout(200); q=p.locator('.sas-cost'); q.scroll_into_view_if_needed(); q.screenshot(path=f'coupe-pause{w}.png')
    ctx.close()
    b.close(); print(sum(R),'/',len(R)); sys.exit(0 if all(R) else 1)
