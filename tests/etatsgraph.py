"""Tous les états du graphique, neuf tailles d'écran : chaque bouton visible est à l'écran, reçoit vraiment le toucher, et n'en recouvre pas un autre.
Usage : python3 tests/etatsgraph.py [tout | 448 360 …]   (sans rien : cinq tailles, environ 9 min ; 720 x 1081 = sa tablette)"""
from base import *
R=[]; vus=set()
def T(n,c,x=''): R.append(bool(c)); (c or print('ECHEC '+n,x,flush=True))
CHK="""()=>{const o=[],S='button,[role=button],textarea,input:not([type=hidden]),select';
 const V=[...document.querySelectorAll('#cv '+S.split(',').join(',#cv ')+',#orSheet button,#toastBox button')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05});
 const nm=e=>(e.id||e.getAttribute('aria-label')||e.innerText||e.className||'').replace(/\\s+/g,' ').trim().slice(0,34);
 const clip=e=>{let r=e.getBoundingClientRect(),b={l:r.left,t:r.top,r:r.right,b:r.bottom};for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(s.overflow+s.overflowX+s.overflowY)){const q=p.getBoundingClientRect();b={l:Math.max(b.l,q.left),t:Math.max(b.t,q.top),r:Math.min(b.r,q.right),b:Math.min(b.b,q.bottom)}}}return b};
 const G=[];for(const e of V){const r=e.getBoundingClientRect(),b=clip(e);if(b.r-b.l<4||b.b-b.t<4)continue; /* défile dans sa liste */ const scr=b.l>r.left+2||b.t>r.top+2||b.r<r.right-2||b.b<r.bottom-2;
  if(!scr&&(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)){o.push('HORS ÉCRAN '+nm(e)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));continue}
  const x=(b.l+b.r)/2,y=(b.t+b.b)/2,t=document.elementFromPoint(x,y);if(!t||!(e.contains(t)||t.contains(e)&&t.tagName==='LABEL')){if(e.disabled||getComputedStyle(e).pointerEvents==='none')continue;if(t&&t.closest('.cv-selz,.cv-nt,#mvAsk')&&e.closest('.cv-base,.cv-go,.vt-bar,.cv-tools')||t&&t.closest('.cv-nt')||t&&t.closest('.cv-ipop')&&e.closest('.cv-sr,.cv-mi,.cv-un')||t&&t.closest('.cv-ro'))continue; /* un panneau qui remplace exprès une rangée, une liste ouverte */ o.push('RECOUVERT '+nm(e)+' par '+(t?nm(t)||t.tagName:'rien')+' '+[x,y].map(Math.round))}
  if(!scr&&e.tagName==='BUTTON'&&e.innerText.trim()){const g=document.createRange();g.selectNodeContents(e);const q=[...g.getClientRects()].filter(q=>q.width>1&&q.height>1),L=Math.min(...q.map(q=>q.left)),D=Math.max(...q.map(q=>q.right));if(L<r.left-1.5||D>r.right+1.5)o.push('MOT COUPÉ '+nm(e)+' '+Math.round(L-r.left)+' '+Math.round(D-r.right))}G.push([e,r])}
 return o}"""
SET="""()=>{CV.sel=null;CV.tool=null;CV.ym=null;CV.off=0;CV.cross=null;CV.styOpen=false;cvDraw();const B=CV.bars,m=CV.yMap,n=B.length,at=new Date().toISOString(),y=f=>m.lo+(m.hi-m.lo)*f,t=i=>B[n-i].t;
 cvDrSet([{id:'h',ut:'H1',at,type:'h',a:{t:t(30),p:y(.42)}},{id:'hb',ut:'H1',at,type:'h',a:{t:t(30),p:y(.62)},t1:t(8)},{id:'s',ut:'H1',at,type:'seg',ext:0,a:{t:t(30),p:y(.9)},b:{t:t(8),p:y(.8)}},{id:'c',ut:'H1',at,type:'chan',ext:1,a:{t:t(30),p:y(.3)},b:{t:t(8),p:y(.24)},dp:-(m.hi-m.lo)*.08},{id:'t',ut:'H1',at,type:'tri',a:{t:t(34),p:y(.75)},b:{t:t(12),p:y(.7)},c:{t:t(34),p:y(.55)},d:{t:t(12),p:y(.6)}},{id:'z',ut:'H1',at,type:'box',a:{t:t(28),p:y(.5)},b:{t:t(10),p:y(.46)}},{id:'f',ut:'H1',at,type:'arr',a:{t:t(20),p:y(.2)},b:{t:t(10),p:y(.35)}},{id:'x',ut:'H1',at,type:'txt',a:{t:t(16),p:y(.7)},s:'Rejet net ici',ox:12,oy:-40},{id:'b1',ut:'H1',at,type:'h',st:'b',a:{t:t(20),p:y(.12)}},{id:'an',ut:'D1',at,type:'h',st:'a',a:{t:t(60),p:y(1.6)}}]);unClear();cvDrChrome();cvDirty()}"""
TAILLES=((448,923),(412,915),(360,640),(320,568),(915,412),(720,1081),(1152,648),(820,1180),(1180,820)); garde=sys.argv[1:]
if garde!=['tout']: TAILLES=[t for t in TAILLES if str(t[0]) in (garde or ["448","360","915","720","1180"])]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in TAILLES:
        for cas in ('calme','plein'):
            ctx,p,e=opened(b,cas,w,h); J=p.evaluate; J("()=>{localStorage.cvTips=9;__FK.still=true;CV.drAll=null;return dbPut('meta',{id:'cvDraws',byInst:{}})}"); J("()=>{chartOpen();cvSet('DAX','H1')}"); p.wait_for_timeout(1500)
            def base_():
                J("()=>{document.querySelectorAll('.toast').forEach(x=>x.remove());if(NT.d)ntEnd(false);if(WT.on&&typeof wtOff==='function')wtOff();if(OR.sheet)ordClose();if(PHO.mode){chartClose();}if(!CV.on)chartOpen();CV.instOpen=false;CV.toolsOpen=false;delete SV.on[srKey()];cvChrome();roClose();msClear();cvFull(false);ID.sel='';ML.s='';miPut({on:false})}"); p.wait_for_timeout(450); J("()=>{if(CV.inst!=='DAX'||CV.ut!=='H1')cvSet('DAX','H1')}"); p.wait_for_timeout(250); J(SET); p.wait_for_timeout(150)
            def etat(nom,f,ms=350):
                base_()
                try: J(f)
                except Exception as x: T(f'{w} {cas} « {nom} »',False,str(x)[:200]); return
                p.wait_for_timeout(ms); r=J(CHK); T(f'{w}x{h} {cas} « {nom} »',not r,r[:6])
                if r and nom not in vus: vus.add(nom); p.screenshot(path=f'eg-{w}-{cas}-{len(vus)}.png')
            ouvre="miPut({on:true});"
            for v,o in (('',''),(' + petite vue',ouvre)):
                etat('au repos'+v,"()=>{"+o+"}",700); etat('réticule'+v,"()=>{"+o+"CV.cross={x:cvPW()/2,y:cvPH()/2};cvDirty()}"); etat('réticule en haut'+v,"()=>{"+o+"CV.cross={x:cvPW()/2,y:30};cvDirty()}"); etat('échelle à la main'+v,"()=>{"+o+"CV.ym={mid:(CV.yMap.lo+CV.yMap.hi)/2,span:(CV.yMap.hi-CV.yMap.lo)*1.5};cvDirty()}"); etat('annuler'+v,"()=>{"+o+"const L=cvDrList();L[0].w=4;cvDrSet(L)}"); etat('annuler, échelle à la main'+v,"()=>{"+o+"CV.ym={mid:(CV.yMap.lo+CV.yMap.hi)/2,span:(CV.yMap.hi-CV.yMap.lo)*1.5};const L=cvDrList();L[0].w=4;cvDrSet(L);cvDirty()}")
                etat('liste des marchés'+v,"()=>{"+o+"CV.instOpen=true;cvChrome()}"); etat('mesurer'+v,"()=>{"+o+"msStart()}"); etat('outil zone'+v,"()=>{"+o+"cvToolSet('box')}"); etat('en grand'+v,"()=>{"+o+"cvFull(true)}"); etat('en grand, mesurer'+v,"()=>{"+o+"cvFull(true);msStart()}"); etat('en grand, réticule'+v,"()=>{"+o+"cvFull(true);CV.cross={x:cvPW()/2,y:cvPH()/2};cvDirty()}")
                for i in ('h','hb','s','c','t','z','f','x'):
                    etat(f'choisi {i}'+v,"()=>{"+o+f"CV.sel='{i}';CV.selEdge=0;cvDrChrome();cvDirty()}}")
                    if not v: etat(f'style {i}',f"()=>{{CV.sel='{i}';CV.styOpen=true;cvDrChrome();cvDirty()}}"); etat(f'roue {i}',f"()=>{{cvFull(true);CV.sel='{i}';CV.selEdge=0;roOpen(cvPW()*.5,CV.h*.45)}}"); etat(f'roue au bord {i}',f"()=>{{cvFull(true);CV.sel='{i}';CV.selEdge=0;roOpen(4,CV.h-4)}}")
                etat('choisi, puis annuler'+v,"()=>{"+o+"const L=cvDrList();L[0].w=4;cvDrSet(L);CV.sel='h';cvDrChrome();cvDirty()}"); etat('écrire une note'+v,"()=>{"+o+"CV.sel='h';cvDrChrome();ntEdit(cvDrList()[0],false,true)}",500)
                etat('ticket'+v,"()=>{"+o+"ordOpen({inst:'DAX',from:'chart'})}",700); etat('ticket, achat'+v,"()=>{"+o+"ordOpen({inst:'DAX',from:'chart'});OT.side=1;OT.pick='sl';ordRenderNew();cvDirty()}",700)
            etat('ticket, outils ouverts',"()=>{ordOpen({inst:'DAX',from:'chart'});CV.toolsOpen=true;cvDrChrome()}",700); J("CV.toolsOpen=false"); etat('ticket, liste des marchés',"()=>{ordOpen({inst:'DAX',from:'chart'});CV.instOpen=true;cvChrome()}",700); etat('ticket, trait choisi',"()=>{ordOpen({inst:'DAX',from:'chart'});CV.sel='h';cvDrChrome();cvDirty()}",700)
            etat('en cours',"()=>{ordOpen({tab:'pos',fresh:false})}",700); etat('photo pour une fiche',"()=>{chartClose();go('prepare');$('tInstrument').value='DAX';phOpen({sc:'p',ut:'H1'})}",1300); etat('photo, outil en main',"()=>{chartClose();go('prepare');$('tInstrument').value='DAX';phOpen({sc:'p',ut:'H1'});cvToolSet('seg')}",1300); etat('second regard',"()=>{SV.on[srKey()]=1;srChrome()}"); T(f'{w} {cas} aucune erreur',not e,e[:3]); ctx.close()
    b.close()
print(f'{sum(R)}/{len(R)}')
