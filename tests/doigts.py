"""Le graphique manipulé au hasard, comme un vrai doigt, avec des règles vérifiées après CHAQUE geste.
Usage : python3 tests/doigts.py [graine] [gestes] [largeur x hauteur]
Règles : un trait dont dépend un ordre ne change jamais sans « Déplacer » ; jamais plus d'ordres que d'envois voulus ; rien d'abîmé dans un trait ; ce qui est en mémoire est ce qui est enregistré ;
« Annuler » jusqu'au bout rend exactement le départ ; aucun geste ne reste accroché ; la vue reste lisible (échelle, zoom, position)."""
import random
from base import *
A=sys.argv[1:]; seed=int(A[0]) if A else 1; N=int(A[1]) if len(A)>1 else 220; W,H=map(int,(A[2] if len(A)>2 else '448x923').split('x'))
R=[]; rnd=random.Random(seed); hist=[]
def T(n,c,x=''):
    R.append(bool(c)); (c or print('ECHEC '+n,x,'\n      après',hist[-6:],flush=True))
REG="""()=>{const o=[],B=CV.bars,D=CV.drAll||{};
 for(const [i,L] of Object.entries(D)){const ids=new Set();for(const d of L){if(ids.has(d.id))o.push('id double '+d.id);ids.add(d.id);
  for(const k of ['a','b','c','d'])if(d[k]&&!(Number.isFinite(d[k].t)&&Number.isFinite(d[k].p)))o.push('point abîmé '+d.id+k);
  if(!['h','seg','chan','tri','arr','txt','box'].includes(d.type))o.push('sorte inconnue '+d.type);if(d.type==='chan'&&!Number.isFinite(d.dp))o.push('canal sans largeur '+d.id);if(d.type==='box'&&(d.a.p===d.b.p||d.a.t===d.b.t))o.push('zone écrasée '+d.id);
  if(d.t1!==undefined&&!(d.t1>d.a.t))o.push('horizontale à l’envers '+d.id);if(d.type==='tri'&&(!d.c||!d.d))o.push('triangle à moitié '+d.id);if((d.kb!==undefined&&!(d.kb>=1))||(d.ka!==undefined&&!(d.ka<=0)))o.push('longueur abîmée '+d.id)}}
 if(CV.ed)o.push('geste resté accroché '+CV.ed.mode);if(CV.drag)o.push('défilement resté accroché');if(RO.on&&!CV.full)o.push('roue hors du grand écran');if(RO.on&&!roSel())o.push('roue sans trait');if(CV.lenMode&&!CV.sel)o.push('allonger sans trait');
 if(MS.d&&CV.tool!=='mes')o.push('mesure sans outil');if(CV.tool==='mes'&&CV.el.querySelector('.cv-tools').offsetHeight&&!OR.sheet)o.push('outils visibles pendant la mesure');
 if(CV.sel&&!cvDrList().some(d=>d.id===CV.sel))o.push('trait choisi disparu');if(!(CV.bw>=1.1&&CV.bw<=48.5))o.push('zoom '+CV.bw);if(!Number.isFinite(CV.off))o.push('position '+CV.off);if(CV.yMap&&!(CV.yMap.hi>CV.yMap.lo&&Number.isFinite(CV.yMap.hi)))o.push('échelle '+JSON.stringify(CV.yMap));
 if(B.length&&(B.inst!==CV.inst||B.ut!==CV.ut))o.push('bougies d’un autre graphique');for(let i=1;i<B.length;i++)if(B[i].t<=B[i-1].t){o.push('bougies en désordre');break}
 const J=cvDrPhoto(CV.drAll);for(const [id,[j]] of J)if(!CV.drJ.has(id)||CV.drJ.get(id)[0]!==j)o.push('trait changé sans être enregistré '+id+' '+j.slice(0,90));if(J.size!==CV.drJ.size)o.push('traits perdus de vue');
 return o}"""
BASE="()=>JSON.stringify(Object.fromEntries(Object.entries(CV.drAll||{}).filter(([,L])=>L.length).map(([i,L])=>[i,L.slice().sort((a,b)=>a.id<b.id?-1:1)])))"
SUR="async()=>{await new Promise(r=>setTimeout(r,120));const r=await dbGet('meta','cvDraws');return JSON.stringify(Object.fromEntries(Object.entries((r||{}).byInst||{}).filter(([,L])=>L.length).map(([i,L])=>[i,L.slice().sort((a,b)=>a.id<b.id?-1:1)])))===("+BASE+")()}"
GEO="()=>Object.fromEntries(cvDrList().filter(d=>mvHeld(d.id,CV.inst)).map(d=>[CV.inst+d.id,mvGeoOf(d)]))"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx,p,e=opened(b,'calme',W,H,extra="\naddEventListener('unhandledrejection',e=>console.error('REJET '+(e.reason&&e.reason.stack||e.reason)));"); J=p.evaluate
    J("()=>{localStorage.cvTips=9;__FK.still=true;CV.drAll=null;return dbPut('meta',{id:'cvDraws',byInst:{}})}"); J("()=>{chartOpen();cvSet('DAX','H1')}"); p.wait_for_timeout(1500); c=ctx.new_cdp_session(p)
    ev=lambda k,*P:c.send('Input.dispatchTouchEvent',{'type':'touch'+k,'touchPoints':[{'x':q[0],'y':q[1],'id':i} for i,q in enumerate(P)]})
    cadre=lambda:J("()=>{const r=CV.cv.getBoundingClientRect();return [r.x,r.y,cvPW(),cvPH(),r.width]}")
    def pt(): r=cadre(); return [r[0]+rnd.uniform(.03,.97)*r[2],r[1]+rnd.uniform(.03,.95)*r[3]]
    def glisse(a,b_,n=7,fin='End',tenu=0):
        ev('Start',a); tenu and p.wait_for_timeout(tenu)
        for i in range(1,n+1): ev('Move',[a[0]+(b_[0]-a[0])*i/n,a[1]+(b_[1]-a[1])*i/n]); p.wait_for_timeout(8)
        ev(fin)
    def tape(a): ev('Start',a); ev('End')
    def dans_canevas(a): return J("([x,y])=>{const t=document.elementFromPoint(x,y);return t===CV.cv}",a)
    def sur_trait():
        q=J("r=>{const L=cvDrVis();if(!L.length)return null;const d=L[Math.floor(r*L.length)],b=CV.cv.getBoundingClientRect(),P=d.type==='h'?[cvPW()*.4,cvYp(d.a.p)]:d.type==='box'?bxKnob(d):d.b?[(cvX(cvIdxT(d.a.t))+cvX(cvIdxT(d.b.t)))/2,cvYp((d.a.p+d.b.p)/2)]:[cvX(cvIdxT(d.a.t)),cvYp(d.a.p)];return [b.x+P[0],b.y+P[1]]}",rnd.random()); r=cadre()
        return q if q and r[0]<q[0]<r[0]+r[2] and r[1]<q[1]<r[1]+r[3] else None
    def clic(sel):
        q=J("s=>{const L=[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();if(r.width<4||e.disabled)return false;const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return t&&e.contains(t)});if(!L.length)return null;const r=L[0].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",sel)
        if q: tape(q)
        return bool(q)
    # un ordre réel sur une ligne, un stop suivi sur une autre : ils doivent tenir jusqu'au bout
    J("()=>{const B=CV.bars,n=B.length,at=new Date().toISOString();cvDrSet([{id:'arme',ut:'H1',at,type:'h',a:{t:B[n-30].t,p:CV.last-110}},{id:'stop',ut:'H1',at,type:'box',a:{t:B[n-30].t,p:CV.last-150},b:{t:B[n-10].t,p:CV.last-165}}]);ordOpen({inst:'DAX',fresh:true});lnBind(OT,cvDrList()[0]);OT.side=1;OT.lot='1';OT.ln.kind='touch';OT.ln.slD='40';OT.ln.tpD='80';OT.lk={...OT.lk,sl:lkRefOf(cvEdges(cvDrList()[1])[1])};ordRenderNew()}"); trois(p); p.wait_for_timeout(400); J("ordSend()"); p.wait_for_timeout(3000); J("()=>{ordClose();unClear()}"); p.wait_for_timeout(500)
    env=lambda:J("__FK.log.filter(m=>m[0]===2106).length"); n0=env(); T('départ : une entrée armée, une seule demande partie',n0==1 and len(J(GEO))==2,(n0,J(GEO))); G=J(GEO); suite=0; depart=J(BASE)
    for i in range(N):
        a=rnd.random(); k=''
        try:
            if a<.16: k='glisser '; q=pt(); z=pt(); dans_canevas(q) and glisse(q,z,rnd.choice([3,7,12]),rnd.choice(['End']*6+['Cancel']))
            elif a<.28: k='tirer un trait'; q=sur_trait(); q and dans_canevas(q) and (tape(q),p.wait_for_timeout(rnd.choice([60,300,420])),glisse(q,[q[0]+rnd.uniform(-90,90),q[1]+rnd.uniform(-90,90)],7,rnd.choice(['End']*6+['Cancel'])))
            elif a<.36: k='toucher un trait'; q=sur_trait(); q and dans_canevas(q) and tape(q)
            elif a<.41: k='toucher'; q=pt(); dans_canevas(q) and tape(q)
            elif a<.46:
                k='deux doigts'; q=pt(); z=[min(q[0]+rnd.uniform(30,160),cadre()[0]+cadre()[2]-4),q[1]+rnd.uniform(-60,60)]
                if dans_canevas(q) and dans_canevas(z):
                    ev('Start',q); p.wait_for_timeout(rnd.choice([0,60,200,500])); ev('Start',q,z); s=rnd.uniform(-7,9)
                    for j in range(1,8): ev('Move',[q[0]-j*s,q[1]],[z[0]+j*s,z[1]+j*2]); p.wait_for_timeout(8)
                    ev('End')
            elif a<.50: k='appui long'; q=pt(); dans_canevas(q) and glisse(q,[q[0]+rnd.choice([0,0,60]),q[1]],4,'End',430)
            elif a<.62: t=rnd.choice(['h','seg','chan','tri','box','arr']); k='outil '+t; J("()=>{if(!OR.sheet&&!NT.d)0}"); (clic('[data-cvdraw]') or 1) and clic(f'[data-cvtool={t}]') and p.wait_for_timeout(40); q=pt(); z=pt(); dans_canevas(q) and glisse(q,z); rnd.random()<.4 and clic('[data-cvfin]')
            elif a<.66: k='annuler'; clic('#cvUn')
            elif a<.76: t=rnd.choice(['dup','inv','inf','len','mid','lock','lock','sty','del','pass','end']); k='bouton '+t; clic(f'[data-cvact={t}]')
            elif a<.80: k='roue'; t=rnd.choice(['dup','inf','len','lock','del','more','st:a','st:']); clic(f'[data-ro="{t}"]')
            elif a<.84: t=rnd.choice(['W1','D1','H3','H1','M15','M5','M2']); k='UT '+t; clic(f'[data-cvut="{t}"]')
            elif a<.87:
                k='glisser le marché'; q=J("()=>{const r=document.querySelector('#cvIb').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return r.width&&t&&t.closest('#cvIb')?[x,y]:null}"); q and glisse(q,[q[0]+rnd.choice([-90,-46,46,90]),q[1]+rnd.choice([0,0,0,-140])],6,rnd.choice(['End']*5+['Cancel']))
            elif a<.90: k='petite vue'; clic(rnd.choice(['.mi-o','.mi-b','.mi-u']))
            elif a<.93: k='mesurer'; clic(rnd.choice(['#cvMsB','#cvMsP','[data-cvfin]']))
            elif a<.95: k='ticket'; clic('.cv-ord') or J("()=>{if(OR.sheet)ordClose()}")
            elif a<.97: k='échelle auto'; clic('#cvAuto')
            else: k='état'; clic(rnd.choice(['[data-vt=b]','[data-vt=""]','[data-vt=a]','[data-vtb=in]','[data-vtb=out]']))
        except Exception as x: T('geste possible',False,(k,str(x)[:200]))
        hist.append(k); p.wait_for_timeout(rnd.choice([10,60,260,420]))
        if J("()=>!!document.querySelector('#mvAsk')"): p.wait_for_timeout(380); clic('[data-mv=no]'); hist.append('laisser en place'); p.wait_for_timeout(60)
        r=J(REG); T('règles du graphique',not r,r[:4])
        if J("CV.inst")=='DAX':
            g=J(GEO); bad=[x for x in G if x in g and g[x]!=G[x]]; T('les traits de l’ordre n’ont pas bougé',not bad,(bad,G,g)); perdu=[x for x in G if not J("id=>cvDrList().some(d=>d.id===id)",x[3:])]
            if perdu and 'bouton del' not in hist and 'roue' not in hist: T('un trait d’ordre a disparu',False,perdu)
            for x in perdu: G.pop(x)
        if i%12==0: T('enregistré = affiché',J(SUR)); T('aucun ordre parti tout seul',env()==n0,env())
        if r: break
        if len(e)>suite: T('aucune erreur',False,e[suite:suite+2]); suite=len(e)
    # annuler jusqu'au bout, sur un graphique neuf
    J("()=>{if(OR.sheet)ordClose();CV.tool=null;msClear();CV.sel=null;roClose();cvFull(false);cvSet('BTC','H1')}"); p.wait_for_timeout(1300); J("()=>{cvDrSet([]);unClear()}"); s0=J("JSON.stringify(cvDrList())")
    for t in ('h','seg','chan','box','arr','tri'):
        J("t=>{CV.sel=null;cvToolSet(t)}",t); r=cadre(); glisse([r[0]+r[2]*.3,r[1]+r[3]*rnd.uniform(.25,.5)],[r[0]+r[2]*.75,r[1]+r[3]*rnd.uniform(.3,.6)]); p.wait_for_timeout(40); t=='tri' and glisse([r[0]+r[2]*.3,r[1]+r[3]*.7],[r[0]+r[2]*.7,r[1]+r[3]*.62]); p.wait_for_timeout(60)
        for u in rnd.sample(['dup','inv','inf','mid'],2): J("k=>{const b=document.querySelector(`#cvSelBar [data-cvact=${k}]`);if(CV.sel&&b&&!b.classList.contains('hide'))b.click()}",u)
    n=J("cvDrList().length"); q=J("UN.S.length"); T('beaucoup de gestes, tous retenus',n>=6 and q>=8,(n,q)); J("()=>{while(UN.S.length)unDo()}"); T('« Annuler » jusqu’au bout : exactement le départ',J("JSON.stringify(cvDrList())")==s0,J("JSON.stringify(cvDrList())")[:300]); T('et c’est enregistré',J(SUR)); T('aucune erreur',not e,e[:3])
    ctx.close(); b.close()
print(f'graine {seed}, {W}x{H} : {sum(R)}/{len(R)}')
