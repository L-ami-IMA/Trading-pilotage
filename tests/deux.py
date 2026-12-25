"""Deux versions de l'appli (la bêta et celle en service, ou le téléphone et le PC) sur le MÊME compte cTrader. (25/12, avant la publication)
Celle qui n'a rien armé ne doit rien retirer de ce que l'autre a laissé au robot : ligne d'arrêt, lignes à suivre, traces."""
import re
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else str(x)[:700])
MI='\n'+open(DEPOT+'/robot/miroir-test.js').read()
ARME=re.search(r'ARME="""(.*?)"""',open(os.path.join(ICI,'ligne.py')).read(),re.S).group(1).replace("d:1,lot:1}","d:1,lot:1,kind:'limit',px:24100,sl:24070}")
CM="()=>Object.values(__FK.ord).map(o=>o.tradeData.comment||'(main)').sort()"
AUTRE="()=>ctSave({orLines:{},orSent:{},orFol:{},orFolM:{},orPil:{},arLog:null,gfMk:{},arMk:'',orDuo:null,orHx:{}})" # la même appli, sans la mémoire de ce qui a été armé : l'autre version
def go(b,sc='calme'):
    ctx,p,e=opened(b,sc,extra=MI); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}"); p.evaluate("()=>patchSettings({loss:'100'})"); p.wait_for_timeout(300)
    p.evaluate("()=>__RB.start()"); p.evaluate("ordC().then(()=>ordReconcile())"); p.wait_for_timeout(700); return ctx,p,e
has=lambda p,x:[c for c in p.evaluate(CM) if c.startswith(x)]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---------- 1. la ligne d'arrêt laissée au robot par l'autre version ----------
    ctx,p,e=go(b); p.evaluate(ARME); p.wait_for_timeout(1200); p.evaluate("()=>lnTick()"); p.wait_for_timeout(900); p.evaluate("()=>arMark()"); p.wait_for_timeout(500); L0=has(p,'TP-ligne'); C0=[c for c in has(p,'TP-app') if re.match(r'TP-app \S+ L',c)]
    T('l’autre version a armé : des entrées confiées au robot, sa ligne d’arrêt posée',len(L0)==1 and len(C0)>=1,p.evaluate(CM))
    p.evaluate("()=>{const o=Object.values(__FK.ord).find(o=>/^TP-app \\S+$/.test(o.tradeData.comment||''));if(o)delete __FK.ord[o.orderId]}") # il ne reste que ce que le robot garde, caché des listes
    p.evaluate(AUTRE); p.evaluate("()=>patchSettings({loss:'60'})"); p.evaluate("()=>{OR.ord={};return ordReconcile()}"); p.wait_for_timeout(300)
    T('ici, aucune entrée sur ligne n’est connue',p.evaluate("lnList().length")==0); p.evaluate("()=>arMark()"); p.wait_for_timeout(500); T('la consigne de l’autre reste, telle quelle',has(p,'TP-ligne')==L0,(L0,has(p,'TP-ligne')))
    p.evaluate("()=>ctSave({lineCut:false})"); p.evaluate("()=>arMark()"); p.wait_for_timeout(400); T('même réglage coupé ici',has(p,'TP-ligne')==L0,has(p,'TP-ligne')); p.evaluate("()=>ctSave({lineCut:true})")
    p.evaluate("()=>{for(const o of Object.values(__FK.ord))if(/^TP-app/.test(o.tradeData.comment||''))delete __FK.ord[o.orderId];OR.ord={};return ordReconcile()}"); p.evaluate("()=>arMark()"); p.wait_for_timeout(400); T('plus aucune entrée nulle part : la consigne oubliée est retirée',has(p,'TP-ligne')==[],p.evaluate(CM)); T('aucune erreur',not e,e); ctx.close()
    # ---------- 2. celui qui arme ici pose bien la sienne ----------
    ctx,p,e=go(b); p.evaluate(ARME); p.wait_for_timeout(900); p.evaluate("()=>arMark()"); p.wait_for_timeout(500); A=has(p,'TP-ligne'); p.evaluate("()=>patchSettings({loss:'60'})"); p.evaluate("()=>arMark()"); p.wait_for_timeout(500); B=has(p,'TP-ligne'); T('ligne changée dans la version qui a armé : la consigne suit',len(A)==1 and len(B)==1 and A!=B,(A,B)); ctx.close()
    # ---------- 3. stop et objectif qui suivent une ligne ----------
    ctx,p,e=go(b); p.evaluate("""()=>{const n=Date.now(),o=(id,c)=>__FK.ord[id]={orderId:id,orderType:2,orderStatus:1,limitPrice:12000,tradeData:{symbolId:101,volume:1,tradeSide:1,openTimestamp:n-6e5,comment:c}};
      __FK.pos['7001']={positionId:7001,tradeData:{symbolId:101,volume:100,tradeSide:1,openTimestamp:n-6e5,comment:'TP-app raaaaa'},price:24300,stopLoss:24260,takeProfit:24400,positionStatus:1};
      o(901,'TP-suit raaaaa S40/abc/5/h,24260,0/-');o(902,'TP-suit rbbbbb S40/abc/5/h,24260,0/-');o(903,'TP-suit rccccc S40/abc/5/h,24260,0/-');o(904,'TP-app rbbbbb L');return ordReconcile()}"""); p.wait_for_timeout(300)
    p.evaluate("()=>folMarks()"); p.evaluate("()=>{for(const k of Object.keys(FO.orph))FO.orph[k]-=9e4;return folMarks()}"); p.wait_for_timeout(400); S=[c.split()[1] for c in has(p,'TP-suit')]
    T('position ouverte ou entrée qui attend, armée par l’autre version : sa ligne continue d’être suivie','raaaaa' in S and 'rbbbbb' in S,S); T('ordre et position terminés : la marque oubliée est retirée','rccccc' not in S,S); T('aucune erreur (suivi)',not e,e); ctx.close()
    # ---------- 4. la trace de ce que le robot a retiré ----------
    ctx,p,e=go(b); p.evaluate("""()=>{const n=Date.now(),h=t=>Math.floor(t/6e4).toString(36),o=(id,c)=>__FK.ord[id]={orderId:id,orderType:2,orderStatus:1,limitPrice:12000,tradeData:{symbolId:101,volume:1,tradeSide:1,openTimestamp:n-6e5,comment:c}};
      o(911,'TP-coupe '+h(n-36e5)+' rzzzzz');o(912,'TP-coupe '+h(n-3*864e5)+' ryyyyy');return ordReconcile()}"""); p.wait_for_timeout(500); p.evaluate("()=>arTrace()"); p.wait_for_timeout(400); K=[c.split()[2] for c in has(p,'TP-coupe')]
    T('entrée inconnue ici : la trace attend la version qui l’a armée',K==['rzzzzz'],K); T('rien de faux n’est dit ici',p.evaluate("!arLog()&&daList().length===0")); T('aucune erreur (trace)',not e,e); ctx.close()
    b.close()
print(sum(R),'/',len(R))
