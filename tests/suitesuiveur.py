"""Position au suiveur fermée à la main (31/12, sa question : « il va simuler le stop suiveur ? ») : après la sortie, le suiveur continue tout seul dans le film. Une seule réponse, la même dans la carte « Écart au plan ».
Avant : le film figeait le stop à son dernier niveau, la carte le faisait suivre depuis l'entrée, et « Entre +2,6 R et +2,6 R », « ni ton objectif » alors qu'il n'y en avait pas."""
from base import *
import re
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
nb=lambda s:' '.join(s.replace('\u00a0',' ').replace('\u202f',' ').split())
RACINE=os.environ.get('RACINE','beta/')
# 1 R = 40 points, entrée 24 300. pts = [minutes depuis l'entrée, prix]. plan : betrail 1 / 2 sauf o.mode ; man = suiveur réglé à la main, en points
MK="""async o=>{const m0=Math.floor(Date.now()/6e4)-o.ago,K=o.pts,d=o.d,F=__FK;F.wig=o.wig??0;
 F.path=t=>{const x=t-m0;let i=0;while(i<K.length-1&&K[i+1][0]<=x)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],f=b[0]>a[0]?Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))):0;return a[1]+(b[1]-a[1])*f};
 const at=m=>new Date((m0+m)*6e4).toISOString(),t={...trades.filter(isClosed)[0],id:o.id||'sv1',tInstrument:'DAX',tDirection:d>0?'Achat':'Vente',tMode:'',tEntryActual:'24300',tExitActual:String(o.x),stopInit:String(24300-d*40),tStop:String(o.s1),tTarget:o.tp?String(o.tp):'',tExitMode:o.mode||'betrail',tBeR:'1',tTrailAt:'2',tTrailD:o.D?String(o.D):'',trailMan:o.man?{D:o.man}:null,tLotActual:'1',source:'prep',ct:null,film:o.film||null,snapshot:null,updated:new Date().toISOString(),tExecAt:at(0),tExitAt:at(o.dur),closedAt:at(o.dur),
  exitm:{how:o.how||'manual'},close:{pnl:'50',plan:'no'},events:[],stopLog:(o.log||[]).map(([m,a,b])=>({at:at(m),from:String(a),to:String(b)}))};
 delete FM.D[t.id];await dbPut('meta',{id:'film-'+t.id,sig:'x'});await dbPut('trades',t);upsert(trades,t);if(!o.muet){go('journal');showT(t.id,false,'read')}}"""
# vente : meilleur prix 24 180 (+3 R) à 200 min, stop alors à 24 260 (+1 R), fermée à la main à 24 200 (+2,5 R) à 240 min
V=dict(d=-1,x=24200,s1=24260,dur=240,ago=1200,log=[[100,24340,24300],[150,24300,24280],[200,24280,24260]])
AV=[[-60,24290],[0,24300],[100,24255],[150,24210],[200,24180],[240,24200]]
def run(p,o,att=2200):
    p.evaluate(MK,o); p.wait_for_timeout(att); i=o.get('id','sv1'); return p.evaluate("i=>{const t=trades.find(t=>t.id===i);return {f:t.film,c:t.exitm.trailCmp||null,F:(FM.D[i]||{}).F||null}}",i),nb(p.inner_text('#fmBox')) if p.locator('#fmBox').count() else '',nb(' '.join(p.locator('#tDetail .ctw').all_inner_texts()))
def photo(p,n): p.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())"); p.wait_for_timeout(300); p.screenshot(path=f'ss-{n}.png',full_page=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'calme',448,923,root=RACINE)
    # 1. le prix continue, puis revient sur le suiveur : +5 R au mieux, sorti à +3 R (stop à 24 180), et pas « pas encore tranché »
    o=dict(V,pts=AV+[[400,24100],[600,24190],[1200,24230]]); r,s,c=run(p,o); f=r['f']
    T('le suiveur descend avec le prix, puis le sort à +3 R',f['k']=='trail' and abs(f['kr']-3)<.03 and f['done'],f); T('c’est dit, avec l’heure','Garder rapportait plus' in s and 'Ton suiveur t’aurait sorti' in s and '+3 R au lieu de +2,5 R' in s,s)
    T('la carte et le film : un seul chiffre',r['c'] and abs(r['c']['sim']-f['kr'])<1e-6 and r['c']['final'] and 'sous le graphique' in c and ' R,' not in c,(r['c'],c)); T('l’escalier continue après la sortie, plus pâle',p.evaluate("(q=>q&&(q.getAttribute('d').match(/V/g)||[]).length)(document.querySelector('#fmSvg .st.o'))")>=4)
    T('l’étiquette du stop dit son niveau','stop +1 R' in s and 'stop déplacé' not in s,s); T('historique : une seule ligne, le bon chiffre',p.evaluate("trades.find(t=>t.id==='sv1').events.filter(x=>/Plan prévu/.test(x.label)).map(x=>x.label)")and '+3 R' in nb(' '.join(p.evaluate("trades.find(t=>t.id==='sv1').events.filter(x=>/Plan prévu/.test(x.label)).map(x=>x.label)"))),''); photo(p,'continue')
    p.evaluate("ctSync(false)"); p.wait_for_timeout(3500); T('la synchro ne remet pas l’autre calcul',p.evaluate("(t=>t.exitm.trailCmp.v===2&&Math.abs(t.exitm.trailCmp.sim-t.film.kr)<1e-6&&t.events.filter(x=>/Plan prévu/.test(x.label)).length===1)(trades.find(t=>t.id==='sv1'))"),p.evaluate("trades.find(t=>t.id==='sv1').exitm"))
    # 2. il revient tout de suite : le stop du moment de la sortie, comme avant
    r,s,c=run(p,dict(V,pts=AV+[[300,24290],[1200,24300]])); T('revient tout de suite : sorti à +1 R, bien fait de fermer',r['f']['k']=='trail' and abs(r['f']['kr']-1)<.03 and 'Tu as bien fait de fermer' in s and '+1 R au lieu de +2,5 R' in s,(r['f'],s)); T('… l’écart au plan reste dit','Écart au plan' in c and 'écart au plan plus juste' in s,(c,s)); photo(p,'revient')
    # 3. son cas : fermée depuis trois minutes
    r,s,c=run(p,dict(V,ago=243,pts=AV+[[243,24200]])); T('fermée depuis 3 min : où le suiveur le sortirait','Ton suiveur court encore' in s and 'Si le prix remonte à 24 260, il sort à +1 R. Toi : +2,5 R.' in s and 'Il te bat seulement sous 24 120.' in s and 'te sortirait' not in s,s); T('… ni « entre +2,5 et +2,5 », ni objectif inventé','Entre' not in s and 'objectif' not in s,s); T('… et la carte ne dit pas autre chose','synchro' not in c and 'sous le graphique' in c,c); T('… l’étiquette du meilleur moment ne couvre plus son point',p.evaluate("(()=>{const c=document.querySelector('#fmSvg .mf').getBoundingClientRect();return [...document.querySelectorAll('#fmSvg .mk')].every(x=>{const r=x.getBoundingClientRect();return r.top>=c.bottom-3||r.bottom<=c.top+3||r.right<c.left||r.left>c.right})})()")); photo(p,'vient')
    # 3 bis (01/01, sa question : « bug ? »). Le prix va un peu plus loin sans toucher le suiveur : pas de « coupé trop tôt » avant la réponse, ni contre elle
    r,s,c=run(p,dict(V,ago=900,pts=AV+[[400,24165],[700,24198],[900,24199]])); T('suiveur en route : le rebond est dit, sans « coupé trop tôt »','Rebond de 135 pts, tu en as pris 100 pts.' in s and 'Coupé trop tôt' not in s and 'Ton suiveur court encore' in s and 'remonte à 24 245' in s,s); photo(p,'court')
    r,s,c=run(p,dict(V,pts=AV+[[400,24140],[700,24290],[1200,24300]])); T('sorti moins bien que toi : pas de « coupé trop tôt » non plus','Tu as bien fait de fermer' in s and 'Coupé trop tôt' not in s and 'Rebond de 160 pts' in s,s)
    r,s,c=run(p,dict(V,pts=AV+[[400,24100],[600,24190],[1200,24230]])); T('sorti mieux que toi : là, c’est dit','Coupé trop tôt.' in s and 'Garder rapportait plus' in s,s)
    r,s,c=run(p,dict(d=1,x=24400,s1=24340,dur=240,ago=300,pts=[[-60,24310],[0,24300],[200,24420],[240,24400],[300,24405]])); T('achat : « redescend », « au-dessus de »','Si le prix redescend à 24 340, il sort à +1 R' in s and 'Il te bat seulement au-dessus de 24 480.' in s,s)
    # 3 ter. Évolution, « Tes rebonds » : le suiveur tranche (01/01, son « Oui »)
    def tk(o): return run(p,o) and p.evaluate("(tkOf(trades.find(t=>t.id==='sv1'))||{}).k")
    att={'att':dict(V,ago=900,pts=AV+[[400,24165],[700,24198],[900,24199]]),'mieux':dict(V,pts=AV+[[400,24140],[700,24290],[1200,24300]]),'tot':dict(V,pts=AV+[[400,24100],[600,24190],[1200,24230]]),'pareil':dict(V,pts=AV+[[400,24120],[700,24230],[1200,24290]]),'libre':dict(V,ago=1900,pts=AV+[[400,24150],[1900,24155]]),'ok':dict(V,pts=AV+[[400,24175],[700,24290],[1200,24300]]),'heure':dict(V,how='time',pts=AV+[[400,24140],[700,24290],[1200,24300]])}
    q={k:tk(o) for k,o in att.items()}; T('sept fins, chacune sa case',all(k==v for k,v in q.items()),q); T('son stop déjà au-delà de ta sortie : « trop tôt », sans attendre',tk(dict(V,ago=900,pts=AV+[[400,24050],[900,24060]]))=='tot')
    for i,(k,o) in enumerate(att.items()): run(p,dict(o,id=f'tk{i}',muet=1),150); p.evaluate("async i=>{const t=trades.find(t=>t.id===i);await filmMake(await rdConn(),t)}",f'tk{i}')
    h=p.evaluate("tkStatsHtml(trades.filter(t=>/^tk\\d/.test(t.id)))"); x=nb(re.sub(r'<[^>]*>',' ',h)); T('le tableau : les nouvelles lignes, et celles qui attendent à part','Mieux que ton suiveur' in x and 'Pareil que ton suiveur' in x and 'Pas comptées : 1 position où ton suiveur court encore, 1 position où il n’a pas été touché en 24 h.' in x and '5 positions : encore peu' in x,x)
    x=nb(re.sub(r'<[^>]*>',' ',p.evaluate("tkStatsHtml(trades.filter(t=>t.id==='tk0'))"))); T('une seule, en attente : dit, sans case vide','Pas comptée : 1 position où ton suiveur court encore.' in x and 'NaN' not in x and '%' not in x,x)
    p.evaluate("go('evolution')"); p.wait_for_timeout(500); p.tap('[data-etab=stats]'); p.wait_for_timeout(300); p.tap('[data-days="0"]'); p.wait_for_timeout(600)
    for w in (448,360,320): p.set_viewport_size({'width':w,'height':923}); p.wait_for_timeout(250); T(f'Évolution, {w} : les mots longs tiennent',p.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#evPt *')].every(x=>x.getBoundingClientRect().right<=innerWidth+1)") and 'Mieux que ton suiveur' in p.inner_text('#evPt')); p.locator('#evPt .ev-s').first.screenshot(path=f'ss-rebonds-{w}.png')
    p.set_viewport_size({'width':448,'height':923})
    # le seuil annoncé, vérifié par le film lui-même : un point avant il ne bat pas, un point après il bat
    q=p.evaluate("""()=>{const bad=[];for(const d of [1,-1])for(const [xr,s1r,mfe] of [[2.5,1,3],[1.2,0,1.5],[.5,-1,.6],[-.5,-1,.3],[2.6,1.16,3.16],[2,1.5,2.4]])for(const tpr of [NaN,4.2])for(const tr of [{be:1,act:2,dist:2},{act:1,dist:1},{D:60}]){
      const P=v=>24300+d*v*40,I={d,e:24300,x:P(xr),a:0,b:6e4,s0:P(-1),s1:P(s1r),tp:tpr===tpr?P(tpr):NaN,R:40,how:'manual',tr},q=(t,a,b)=>({t:t*6e4,m:6e4,lo:Math.min(a,b),hi:Math.max(a,b),c:b}),B0=[q(0,I.x,P(mfe))],F=fmCalc(I,B0,6e4);if(d*(F.sp-I.x)>=0)continue;const v=fmBeat(I,F.D);
      for(const k of [-1,1]){const pic=v+d*k,G=fmCalc(I,[...B0,q(1,pic,pic),q(2,pic,P(-9))],1e13),win=G.kr>F.xr+1e-9;if(win!==(k>0))bad.push([d,xr,tr,tpr,k,v,G.kr,F.xr])}}return bad}"""); T('le prix annoncé est le bon : juste avant il ne bat pas, juste après il bat',not q,q[:4])
    # 4. 24 h sans le toucher : on dit où il en serait, on ne conclut pas
    r,s,c=run(p,dict(V,ago=1900,pts=AV+[[1000,24120],[1900,24060]])); T('24 h sans le toucher : dit, sans conclure',r['f']['k']=='none' and r['f']['done'] and 'n’a pas été touché' in s and 'Garder rapportait' not in s and 'bien fait' not in s,(r['f'],s)); photo(p,'pas-touche')
    # 5. achat ; suiveur réglé à la main, en points ; suiveur simple ; fermée avant le break even ; l'heure
    r,s,c=run(p,dict(d=1,x=24400,s1=24340,dur=240,ago=1200,pts=[[-60,24310],[0,24300],[200,24420],[240,24400],[400,24500],[600,24410],[1200,24380]])); T('achat : le même, à l’endroit',r['f']['k']=='trail' and abs(r['f']['kr']-3)<.03,r['f'])
    r,s,c=run(p,dict(V,mode='tp',man=60,s1=24240,pts=AV+[[400,24100],[600,24190]])); T('réglé à la main à 60 pts : suivi à 60 pts (sorti à 24 160)',r['f']['k']=='trail' and abs(r['f']['kr']-3.5)<.03,(r['f'],s))
    r,s,c=run(p,dict(V,mode='tp',man=60,s1=24240,tp=24110,pts=AV+[[400,24100],[600,24190]])); T('… avec un objectif : il est touché d’abord',r['f']['k']=='tp' and abs(r['f']['kr']-4.75)<.03,r['f'])
    r,s,c=run(p,dict(V,mode='trail',D=1,s1=24220,pts=AV+[[400,24100],[600,24190]])); T('suiveur 1 R : sorti à 24 140',r['f']['k']=='trail' and abs(r['f']['kr']-4)<.03,r['f'])
    r,s,c=run(p,dict(d=-1,x=24280,s1=24340,dur=60,ago=900,pts=[[-60,24290],[0,24300],[60,24280],[150,24255],[300,24310],[900,24320]])); T('fermée avant +1 R : le break even se serait posé, puis touché',r['f']['k']=='be' and r['f']['kr']==0 and 'Ton stop à l’entrée t’aurait sorti' in s,(r['f'],s))
    r,s,c=run(p,dict(d=-1,x=24280,s1=24340,dur=60,ago=900,pts=[[-60,24290],[0,24300],[60,24280],[200,24350],[900,24320]])); T('… ou le stop de départ',r['f']['k']=='sl' and r['f']['kr']==-1 and 'Ton stop t’aurait sorti' in s,(r['f'],s))
    r,s,c=run(p,dict(V,how='time',pts=AV+[[400,24100],[600,24190]])); T('fermée par l’heure : pas un écart, suiveur quand même dit','Ton suiveur allait plus loin que l’heure' in s and 'Écart au plan' not in c,(s,c))
    # 6. rapproché à la main avant de fermer : cTrader suit alors de plus près
    r,s,c=run(p,dict(V,s1=24210,pts=AV+[[400,24100],[600,24190]])); T('stop rapproché à 30 pts : suivi à 30 pts',r['f']['k']=='trail' and abs(r['f']['kr']-(24300-24130)/40)<.05,r['f'])
    # 7. prudence : dans une même minute, le stop d'abord
    I="{d:-1,e:24300,x:24200,a:0,b:24e4,s0:24340,s1:24260,tp:NaN,R:40,how:'manual',tr:{be:1,act:2,dist:2}}"; q=p.evaluate(f"()=>fmCalc({I},[{{t:6e4,m:6e4,lo:24180,hi:24250,c:24200}},{{t:24e4,m:6e4,lo:24000,hi:24265,c:24010}}],1e12)"); T('même minute : le stop compte avant le meilleur prix',q['k']=='trail' and q['kr']==1,q)
    # contre-calcul indépendant : 300 trajets au hasard, refait en clair ici
    import random; random.seed(7); bad=[]
    for n in range(300):
        d=random.choice((1,-1)); px=24300.0; B=[]; 
        for m in range(160): o_=px; hi=o_+random.random()*9; lo=o_-random.random()*9; px=random.uniform(lo,hi); B.append(dict(t=m*60000,m=60000,lo=round(lo,2),hi=round(hi,2),c=round(px,2)))
        ex=60; best=24300.0
        for q in B[:ex]: best=max(best,q['hi']) if d>0 else min(best,q['lo'])
        x=B[ex-1]['c']; mfe=max(0,round(d*(best-24300)/40,3),round(d*(x-24300)/40,3)); best=24300+d*mfe*40; st=24300-d*40
        def step(st,best):
            g=d*(best-24300)/40
            if g>=1: st=max(st*d,24300*d)*d
            if g>=2: st=max(st*d,(best-d*80)*d)*d
            return st
        st=step(st,best); s1=st; k=None
        for q in B[ex:]:
            adv,fav=(q['lo'],q['hi']) if d>0 else (q['hi'],q['lo'])
            if d*(adv-st)<=0: k=round(d*(st-24300)/40,2); break
            if d*(fav-best)>0: best=fav; st=step(st,best)
        g=p.evaluate("([I,B])=>{I.tp=NaN;const F=fmCalc(I,B,1e13);return F.kr}",[dict(d=d,e=24300,x=x,a=0,b=ex*60000,s0=24300-d*40,s1=s1,R=40,how='manual',tr=dict(be=1,act=2,dist=2)),B])
        if (k is None)!=(g is None) or (k is not None and abs(k-g)>.011): bad.append((n,k,g))
    T('300 trajets au hasard : le même résultat qu’un calcul refait à part',not bad,bad[:5])
    # 8. anciennes fiches : la moyenne les attend, puis elles se refont seules
    old={'k':'sl','mfe':3,'mae':0,'xr':2.5,'kr':1,'last':0,'best':3,'worst':1,'done':True,'r':True}; run(p,dict(V,id='vieux',film=old,muet=1,pts=AV+[[400,24100],[600,24190],[1200,24230]]),400); T('ancienne fiche au suiveur : à refaire, hors de la moyenne',p.evaluate("fmOld(trades.find(t=>t.id==='vieux'))")); p.evaluate("ctSync(false)"); p.wait_for_timeout(5000); T('… refaite seule à la synchro',p.evaluate("(t=>!fmOld(t)&&Math.abs(t.film.kr-3)<.03)(trades.find(t=>t.id==='vieux'))"),p.evaluate("trades.find(t=>t.id==='vieux').film"))
    # 9. rien ne change sans suiveur ; sans objectif, il n'est plus inventé
    r,s,c=run(p,dict(V,mode='tp',s1=24340,log=[],pts=AV+[[400,24100],[600,24190]])); T('sans suiveur ni objectif : stop seul, dit juste',r['f']['k']=='wait' and 'tv' not in r['f'] and 'Ton stop n’est pas touché' in s and 'objectif' not in s,(r['f'],s))
    r,s,c=run(p,dict(V,mode='tp',how='trail',x=24260,s1=24260,dur=260,ago=500,pts=AV+[[260,24260],[500,24250]])); T('sortie par le suiveur : comparée au stop de départ','Ton stop de départ n’est pas touché' in s,s)
    T('aucune erreur',not e,e); ctx.close()
    for w,h in ((360,740),(320,640)):
        ctx,p,e=opened(b,'calme',w,h,root=RACINE); run(p,dict(V,pts=AV+[[400,24100],[600,24190],[1200,24230]])); T(f'{w} : rien ne déborde',p.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#fmBox *')].every(x=>x.getBoundingClientRect().right<=innerWidth+1)") and not e,e); photo(p,str(w)); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
