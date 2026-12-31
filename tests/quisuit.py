"""« BE puis suiveur » en cours : la carte et l'Accueil disent ce qui est fait, et QUI fait la suite (cTrader, le robot, l'appli ouverte).
Le 31/12, sur son vrai suiveur BTC : « Le stop n'a pas encore bougé » alors qu'il avait avancé, « Appliqué par l'appli, tant qu'elle est ouverte » alors que cTrader le tenait, le prix du suiveur écrit sous le rond du prix."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
nb=lambda s:' '.join(s.replace('\u00a0',' ').replace('\u202f',' ').split())
RACINE=os.environ.get('RACINE','beta/'); PRE=os.environ.get('PRE','qs')
# vente à 24 300, 1 R = 40 points, « BE +1 R puis suiveur +2 R ». sl = stop en place, tr = suiveur allumé, plan = écrit dans l'ordre (le robot le lit), pil = étape du pilote de l'appli, hb = robot en marche
POSE="""async o=>{const n=Date.now(),d=o.buy?1:-1,F=__FK;F.still=true;F.wig=0;F.path=()=>o.px;F.px=o.px;
 F.pos['5001']={positionId:5001,tradeData:{symbolId:101,volume:200,tradeSide:o.buy?1:2,openTimestamp:n-50*6e4,comment:'TP-app abc'+(o.plan?' x=b,1,2,1,40':'')},price:24300,stopLoss:o.sl,trailingStopLoss:!!o.tr,positionStatus:1};
 F.deals.forEach(x=>{if(x.positionId===5001){x.tradeSide=o.buy?1:2;x.executionPrice=24300}});
 delete F.ord['900'];if(o.hb)F.ord['900']={orderId:900,orderType:2,orderStatus:1,limitPrice:12000,expirationTimestamp:n+28*6e4,tradeData:{symbolId:101,volume:1,tradeSide:1,comment:'TP-robot coeur v10',label:'TP-robot'}};
 if(o.off)F.ord['901']={orderId:901,orderType:2,orderStatus:1,limitPrice:12000,tradeData:{symbolId:101,volume:1,tradeSide:1,comment:'TP-stop 5001'}};
 const t={...trades.find(t=>t.id==='live1'),tDirection:o.buy?'Achat':'Vente',tEntryActual:'24300',tEntryPlan:'24300',stopInit:String(24300-d*40),tStop:String(o.sl),tTarget:'',tExitMode:'betrail',tBeR:'1',tTrailAt:'2',snapshot:null};await dbPut('trades',t);upsert(trades,t);
 await ctSave({robotSeen:o.hb?new Date().toISOString():'',orTrl:{},orPil:o.pil===undefined?{}:{5001:{m:'betrail',d:1,be:1,at:2,dir:d,e:24300,sl0:24300-d*40,fid:'live1',sym:101,step:o.pil,alert:'',tries:0}}});
 ordDisconnect();if(!o.sans){await ordConnect();await ordReconcile()}renderAll()}"""
def go(b,o,w=448,h=923):
    ctx,p,e=opened(b,'live',w,h,root=RACINE); p.evaluate(POSE,o); p.wait_for_timeout(1500); return ctx,p,e
def carte(p):
    p.evaluate("ordOpen({tab:'pos'})"); p.wait_for_timeout(1300); return nb(p.inner_text('[data-opos="5001"]'))
def accueil(p): return nb(p.locator('.lv-trail').first.inner_text()) if p.locator('.lv-trail').count() else ''
def photo(p,n,s): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(300); q=p.locator(s).first; q.scroll_into_view_if_needed(); q.screenshot(path=f'{PRE}-{n}.png')
CAS=dict(suiveur=dict(px=24208,sl=24285,tr=1,plan=1,pil=2,hb=1),be=dict(px=24250,sl=24300,plan=1,pil=1,hb=1),avant=dict(px=24285,sl=24340,plan=1,pil=0,hb=1),sansrobot=dict(px=24285,sl=24340,plan=1,pil=0),apres=dict(px=24285,sl=24340,pil=0,hb=1),robotseul=dict(px=24285,sl=24340,plan=1,hb=1),main=dict(px=24285,sl=24340,plan=1,hb=1,off=1),personne=dict(px=24285,sl=24340,hb=1))
S='[data-opos="5001"]'
# étiquettes sous la barre : dans l'ordre, jamais l'une sur l'autre, la dernière au bout, celle du milieu près de son trait
LAB="""()=>{const C=document.querySelector('[data-rule="5001"]'),L=[...C.querySelectorAll('.or-facts span')].map(x=>{const r=x.getBoundingClientRect();return {t:x.querySelector('small').textContent,l:r.left,r:r.right}}),B=C.getBoundingClientRect();return {t:L.map(x=>x.t),ok:L.every((x,i)=>x.l>=B.left-1&&x.r<=B.right+1&&(!i||x.l>=L[i-1].r+4))}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. son cas : suiveur allumé par la sortie prévue
    for buy in (0,1):
        o=dict(CAS['suiveur'],buy=buy); q='achat' if buy else 'vente'
        if buy: o.update(px=24392,sl=24315)
        ctx,p,e=go(b,o); a=accueil(p); photo(p,q+'-accueil','.lv-card'); c=carte(p); photo(p,q+'-carte',S); l=p.evaluate(LAB)
        T(f'{q}, suiveur en marche : le stop a avancé, et c’est dit','avancé de 15 pts depuis l’entrée' in c and '+0,38 R protégé' in c and 'pas encore bougé' not in c,c)
        T('… cTrader le tient : ni l’appli ni le robot n’est demandé','cTrader le fait suivre à 80 pts' in c and 'tant qu’elle est ouverte' not in c+a and 'cTrader le fait suivre à 80 pts' in a and 'même appli fermée' in a,(a,c))
        T('… les deux étapes cochées, aux deux endroits',p.locator(f'{S} .or-st.on').count()==2 and p.evaluate("document.querySelectorAll('.lv-trail .or-st.on').length")==2,(a,c))
        T('… le prix a son étiquette, le suiveur n’est plus sous le rond',l['t']==['entrée','suiveur','prix'] and l['ok'],l)
        T('… une seule façon de l’arrêter (« Régler »)',p.locator(f'{S} [data-p-act=unpilot]').count()==0 and p.locator(f'{S} .or-trl [data-p-act=trail]').count()==1); p.evaluate("ordPosAct('trail','5001')"); p.wait_for_timeout(400); T('… et « Régler » montre « Arrêter le suiveur »',p.locator('[data-p-act=troff]').count()==1)
        T('regarder n’envoie rien',not p.evaluate("__FK.log.filter(x=>[2106,2108,2110,2111].includes(x[0])).length"),p.evaluate("__FK.log.map(x=>x[0])")); T('aucune erreur',not e,e); ctx.close()
    # 2. qui fait la suite, situation par situation, la même réponse aux deux endroits
    DIT=dict(be=('Appliqué par le robot, même appli fermée',1),avant=('Appliqué par le robot, même appli fermée',0),sansrobot=('Robot arrêté : garde l’appli ouverte',0),apres=('le robot ne connaît pas cette sortie',0),robotseul=('Appliqué par le robot, même appli fermée',0),main=('Tu as repris la main',0))
    for k,(mot,n) in DIT.items():
        ctx,p,e=go(b,CAS[k]); a=accueil(p); c=carte(p); T(f'{k} : « {mot} », {n} étape faite',mot in a and mot in c and p.locator(f'{S} .or-st.on').count()==n and 'ersonne ne l’applique' not in a+c,(a,c)); T('aucune erreur',not e,e)
        if k=='main': p.evaluate("ordClose()"); p.wait_for_timeout(500); p.locator('.lv-trail [data-lv-act=repilot]').first.tap(); p.wait_for_timeout(1500); a=accueil(p); T('« Reprendre » sur l’Accueil : la marque part, le robot reprend',not p.evaluate("!!__FK.ord['901']") and 'Appliqué par le robot' in a,a)
        ctx.close()
    ctx,p,e=go(b,CAS['personne']); a=accueil(p); T('vraiment personne : dit, avec le bouton','Personne ne l’applique' in a and p.locator('.lv-trail [data-lv-act=pilot]').count()>0,a); p.locator('.lv-trail [data-lv-act=pilot]').first.tap(); p.wait_for_timeout(1500); a=accueil(p); T('« Appliquer mon plan » : l’appli s’en charge, et le dit','Garde l’appli ouverte' in a,a); ctx.close()
    ctx,p,e=go(b,dict(CAS['robotseul'],hb=0)); a=accueil(p); T('robot arrêté et pas de pilote : personne, et on peut l’appliquer','Robot arrêté : personne ne l’applique' in a and p.locator('.lv-trail [data-lv-act=pilot]').count()>0,a); ctx.close()
    # 3. sans relecture de cTrader, on ne conclut rien
    ctx,p,e=go(b,CAS['avant']); p.evaluate("()=>{ordDisconnect();ordConnect=async()=>{};renderAll()}"); p.wait_for_timeout(500); a=accueil(p); T('cTrader coupé : « Je relis cTrader », jamais « robot arrêté »','Je relis cTrader' in a and 'arrêté' not in a,a); ctx.close()
    # 4. en direct, Accueil ouvert : le suiveur s'allume, le cadre suit sans attendre
    ctx,p,e=go(b,CAS['be']); p.evaluate("()=>{const q=__FK.pos['5001']={...__FK.pos['5001'],stopLoss:24290,trailingStopLoss:true};__FK.still=false;__FK.socks.forEach(s=>s.out(2126,{executionType:4,position:q}))}"); p.wait_for_timeout(2500); a=accueil(p); T('le suiveur s’allume : l’Accueil le dit seul','cTrader le fait suivre' in a and p.evaluate("document.querySelectorAll('.lv-trail .or-st.on').length")==2,a); ctx.close()
    # 5. suiveur parti sans rien protéger, et stop pile à l'entrée
    ctx,p,e=go(b,dict(CAS['suiveur'],sl=24300,px=24222)); c=carte(p); T('stop pile à l’entrée : ni « pas bougé » ni chiffre inventé','Stop à ton entrée' in c and 'protégé.' not in c,c); ctx.close()
    ctx,p,e=go(b,dict(CAS['suiveur'],sl=24340,px=24290)); c=carte(p); T('stop encore au départ : « pas encore bougé », et c’est vrai','n’a pas encore bougé' in c,c); ctx.close()
    # 6. petits écrans et barre serrée : étiquettes jamais l'une sur l'autre
    for w,h in ((448,923),(360,740),(320,640)):
        for px,sl,tr in ((24208,24285,1),(24299,24340,0),(24250,24300,0),(24120,24200,1),(24209,24212,1)):
            ctx,p,e=go(b,dict(CAS['suiveur'],px=px,sl=sl,tr=tr,pil=2 if tr else 0),w,h); carte(p); l=p.evaluate(LAB); ok=p.evaluate("document.documentElement.scrollWidth<=innerWidth"); T(f'{w} px, prix {px}, stop {sl} : étiquettes lisibles',l['ok'] and ok and not e,(l,ok,e)); photo(p,f'{w}-{px}',S) if w==320 else 0; ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
