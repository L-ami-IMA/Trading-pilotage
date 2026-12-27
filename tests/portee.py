"""Ton objectif, après coup (73-portee.js) : calcul vérifié sur des bougies connues, jamais montré avant l'entrée, rangé dans Évolution."""
from base import *
import re
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f'   -> {x}'))
C=lire('confrontation.py'); FILL=re.search(r'FILL="""(.*?)"""',C,re.S)[1]; RICH=lire('donnees-riches.js')
# des creux à 1000, revenus toucher, puis rebond de hauteur connue
SERIE="""(hs,H,d=1)=>{const B=[];let t=0;const p=(lo,hi)=>B.push({t:t++*9e5,l:d>0?lo:-hi,h:d>0?hi:-lo,o:0,c:0});let base=1000;hs.forEach(h=>{for(let i=8;i>0;i--)p(base+i*5,base+i*5+2);p(base,base+2);for(let i=1;i<=8;i++)p(base+i*5,base+i*5+2);for(let i=6;i>0;i--)p(base+i*5+1,base+i*5+3);p(base-1,base+1);const n=H+2;for(let i=1;i<=n;i++)p(base+3+h*.5,i===3?base+h:base+3+h*.5+1);base+=1000});return B}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'plein',448,900)
    q=p.evaluate("""()=>{const S=%s,h=Array.from({length:30},(_,i)=>40+10*i),L=[...h].sort((a,b)=>b-a);return {a:ptCalc(S(h,20),1,20),v:ptCalc(S(h,20,-1),-1,20),att:L[9],peu:ptCalc(S(h.slice(0,12),20),1,20),vide:ptCalc([],1,20)}}"""%SERIE)
    T('portée = distance atteinte au moins 1 fois sur 3',q['a']['m']==q['att'] and q['a']['n']>=30,q); T('à la vente : pareil, en miroir',q['v']==q['a'],q); T('moins de 20 cas : pas de chiffre',q['peu']['m'] is None and q['vide']=={'n':0,'m':None},q)
    # rien du futur : les bougies d'après l'entrée ne sont jamais demandées
    q=p.evaluate("""async()=>{const t=trades.filter(isClosed).find(t=>ptIn(t)),I=ptIn(t),f=cvFetch,k=ctSymOf;let vu=null,maxi=0;cvFetch=async(c,s,ut,to,n)=>{vu={ut,to,n};const P=cvPer(ut);return Array.from({length:n+40},(_,i)=>({t:to-(n-i)*P,l:100+Math.sin(i/7)*9+(i%%5),h:103+Math.sin(i/7)*9+(i%%5)}))};const g=ptCalc;ptCalc=(B,d,H)=>{maxi=Math.max(...B.map(b=>b.t+cvPer(vu.ut)));return g(B,d,H)};ctSymOf=()=>101;await ptMake({},t);const u=trades.find(x=>x.id===t.id);cvFetch=f;ctSymOf=k;ptCalc=g;return {ok:maxi<=I.a,to:vu.to===I.a,r:u.reach,rest:Object.keys(t).every(x=>x==='reach'||JSON.stringify(t[x])===JSON.stringify(u[x])),db:(await dbGet('trades',t.id)).reach}}""".replace('%%','%'))
    T('seulement les bougies closes avant l’entrée',q['ok'] and q['to'],q); T('gardé dans la fiche, le reste intact',q['rest'] and q['db']==q['r'] and q['r']['n']>0,q)
    T('durée du mode : bougies adaptées',p.evaluate("[60,720,7200].map(ptUt).join()")=='M5,M15,H1',p.evaluate("[60,720,7200].map(ptUt).join()"))
    # Évolution
    p.evaluate(RICH); p.evaluate("()=>{let i=0;trades.filter(isClosed).forEach(t=>{const I=ptIn(t);if(I&&I.rv>0)t.reach={v:1,m:i++%2?I.dist*2:I.dist*.6,n:40,sig:ptSig(I)}});go('evolution')}"); p.wait_for_timeout(500); p.tap('[data-etab=stats]'); p.wait_for_timeout(300); p.tap('[data-days="0"]'); p.wait_for_timeout(400)
    x=p.inner_text('#evPt'); T('Évolution : R visé, touché, résultat, portée',all(k in x for k in ('Ton objectif','touché','par position','Dans la portée du marché','Plus loin que la portée')) and 'NaN' not in x and 'undefined' not in x,x)
    q=p.evaluate("(()=>{const D=trades.filter(isClosed).filter(t=>{const I=ptIn(t);return I&&Number.isFinite(I.rv)&&Number.isFinite(jR(t))}),n=PT_B.reduce((a,[k,l,x,y])=>a+D.filter(t=>{const r=ptIn(t).rv;return r>=x&&r<y}).length,0);return [D.length,n]})()"); T('chaque position comptée une seule fois',q[0]==q[1] and q[0]>0,q)
    r=p.locator('#evPt [data-ev-open^=pt]').first; r.scroll_into_view_if_needed(); r.tap(); p.wait_for_timeout(400); T('toucher une ligne montre ses positions',p.locator('#evPt .er-w.open .jr').count()>0)
    for w in (448,360,320): p.set_viewport_size({'width':w,'height':900}); p.wait_for_timeout(200); T(f'{w} px : rien ne dépasse',p.evaluate('document.documentElement.scrollWidth<=innerWidth')); p.locator('#evPt .ev-s').last.screenshot(path=f'po-{w}.png')
    T('aucune erreur',not e,e); ctx.close()
    # avant l'entrée : rien
    ctx,p,e=opened(b,'calme',448,900); p.evaluate(FILL); p.wait_for_timeout(900); p.evaluate("()=>{fxWrite('t',{v:2,el:['sr'],d:{sr:{ut:'D1',n:'1'}},tr:'with',play:'court'});fxRender('t');updatePrepareStatus()}"); p.wait_for_timeout(500)
    x=' '.join(p.evaluate("k=>{setPTab(k,true);return $('prepare').innerText}",k) for k in ('uts','read','levels','test')); T('Préparer : jamais un mot de la portée',not re.search('[Pp]ortée|mouvement moyen',x)); T('une position ouverte n’est pas calculée',p.evaluate("ptIn({tDirection:'Achat',tEntryActual:'100',tStop:'90',tTarget:'130'})") is None); T('aucune erreur',not e,e); ctx.close()
    # jamais dans la synchro (elle retardait la lecture des positions) ; seulement Évolution ouverte sur Résultats
    PT1="""async()=>{__FK.path=t=>24000+60*Math.sin(t/140)+25*Math.sin(t/37)+90*Math.sin(t/900);const t0=trades.filter(isClosed)[0],n=Date.now();for(const k of [1,2,3]){const t={...t0,id:'pt'+k,tInstrument:'DAX',tMode:'Day trading',snapshot:null,ct:null,film:null,tDirection:'Achat',tEntryActual:'24000',tExitActual:'24050',tStop:'23960',stopInit:'23960',tTarget:'24080',stopLog:[],exitm:{how:'manual'},tExecAt:new Date(n-(5+k*9)*36e5).toISOString(),tExitAt:new Date(n-(3+k*9)*36e5).toISOString(),closedAt:new Date(n-(3+k*9)*36e5).toISOString()};delete t.reach;await dbPut('trades',t);upsert(trades,t)}}"""
    faits="trades.filter(t=>/^pt\\d/.test(t.id)&&t.reach).length"
    ctx,p,e=opened(b,'plein',448,900); p.evaluate(PT1); p.evaluate("ctSync(false)"); p.wait_for_timeout(5000); T('la synchro ne calcule rien',p.evaluate(faits)==0,p.evaluate(faits)); p.evaluate("go('evolution')"); p.wait_for_timeout(1500); T('Évolution, autre onglet : rien non plus',p.evaluate(faits)==0)
    p.tap('[data-etab=stats]'); p.wait_for_timeout(100); p.evaluate("()=>{window._y=0;addEventListener('scroll',()=>window._y++)}")
    for _ in range(40):
        p.wait_for_timeout(500)
        if p.evaluate(faits)==3 and not p.evaluate('PT.busy'): break
    q=p.evaluate("trades.find(t=>t.id==='pt1').reach"); T('Résultats ouverts : calculé, gardé, affiché',p.evaluate(faits)==3 and q['n']>=20 and 20<q['m']<400 and 'portée' in p.inner_text('#evPt'),(q,p.inner_text('#evPt'))); T('l’écran ne saute pas',p.evaluate('_y')==0)
    n=p.evaluate("__FK.log.length"); p.evaluate("renderEvolution()"); p.wait_for_timeout(1200); T('une seule fois',p.evaluate("PT.busy")==False and p.evaluate("PT.L.filter(t=>t.id.startsWith('pt')&&!t.reach).length")==0); T('aucune erreur',not e,e); ctx.close()
    # il quitte l'écran : on s'arrête ; cTrader ne répond pas : l'écran marche quand même
    ctx,p,e=opened(b,'plein',448,900); p.evaluate(PT1); p.evaluate("()=>{const f=cvFetch;window._n=0;cvFetch=async(...a)=>{if(a[4]===1500)_n++;await new Promise(r=>setTimeout(r,900));return f(...a)};go('evolution')}"); p.wait_for_timeout(300); p.tap('[data-etab=stats]'); p.wait_for_timeout(600); n=p.evaluate("(go('home'),_n)"); p.wait_for_timeout(3500); T('parti ailleurs : plus de demande',p.evaluate('_n')==n and n>0 and not p.evaluate('PT.busy'),p.evaluate('_n'))
    p.evaluate("()=>{PT.at=0;cvFetch=async()=>{throw new Error('coupé')};go('evolution');setETab('stats')}"); p.wait_for_timeout(1500); T('cTrader muet : les ratios restent lisibles',not p.evaluate('PT.busy') and 'Ton objectif' in p.inner_text('#evPt')); T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
