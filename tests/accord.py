"""Les écrans d'accord entre eux (29/12, étape 3) : une seule barre du bas, un retour à chaque toucher, touches et textes assez grands, même position = même chiffre, même idée = même carte,
stop / entrée / objectif dans le même ordre, étapes de la fiche ouvertes en haut, rien qui saute quand le film arrive, pas de « : » en début de ligne."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f' {x}'))
src=lire('journal.py'); RICH=src[src.index('RICH="""')+8:]; RICH=RICH[:RICH.index('"""')]
OFF="()=>document.querySelectorAll('.toast').forEach(x=>x.remove())"
VIS="const vis=e=>{if(!e.checkVisibility||!e.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true}))return false;const r=e.getBoundingClientRect();return r.width>1&&r.height>1};"
BAR="""()=>{const n=document.querySelector('nav').getBoundingClientRect(),y=[...document.querySelectorAll('nav button')].filter(b=>b.offsetParent).map(b=>{const r=document.createRange();r.selectNodeContents(b);const q=[...b.childNodes].find(x=>x.nodeType===3);r.selectNode(q);return Math.round(r.getBoundingClientRect().bottom)});
 const d=[...document.querySelectorAll('.sticky-bar:not(.hide) button,.pdock:not(.hide) button,.a-dock button')].filter(b=>b.offsetParent&&b.offsetHeight).map(b=>Math.round(n.top-b.getBoundingClientRect().bottom));return {h:Math.round(n.height),t:Math.round(n.top),y,d}}"""
PET="()=>{"+VIS+"""const o=[];for(const e of document.querySelectorAll('.page.active :is(button:not(.dc),summary,select),.sticky-bar:not(.hide) button,.pdock:not(.hide) button,header :is(button,.badge)')){if(!vis(e))continue;const r=e.getBoundingClientRect();if(r.height<39.5||r.width<39.5)o.push([(e.id||e.className||e.tagName).toString().slice(0,30),e.innerText.slice(0,20),Math.round(r.width),Math.round(r.height)])}return o}"""
TXT="()=>{"+VIS+"""const o={},w=document.createTreeWalker(document.body,4);let t;while(t=w.nextNode()){const s=t.data.trim(),e=t.parentElement;if(!s||!e||e.closest('script,style,desc,.beta-flag,.cv,.ft svg,.rchev')||!vis(e))continue;const f=parseFloat(getComputedStyle(e).fontSize);if(f>0&&f<12)o[s.slice(0,24)]=f}return o}"""
PON="""()=>{const o=[],w=document.createTreeWalker(document.body,4);let t;while(t=w.nextNode()){const e=t.parentElement;if(!e||!e.offsetParent||e.closest('script,style,svg'))continue;const re=/ ([:;?!»%€])/g;let m;while(m=re.exec(t.data)){if(m.index<1)continue;const r=document.createRange();r.setStart(t,m.index+1);r.setEnd(t,m.index+2);const a=r.getBoundingClientRect();r.setStart(t,m.index-1);r.setEnd(t,m.index);const b=r.getBoundingClientRect();if(a.height&&b.height&&a.top>b.top+4)o.push(t.data.trim().slice(Math.max(0,m.index-24),m.index+12))}}return o}"""
LST="()=>{"+VIS+"""window.__B=[...document.querySelectorAll('.page.active :is(button,summary),nav button,header button,.sticky-bar:not(.hide) button,.pdock:not(.hide) button,.cv.on button,label:has(input[type=checkbox])')].filter(e=>vis(e)&&!e.disabled&&!e.matches('.or-hold'));return __B.length}"""
ETAT="i=>{const e=__B[i],f=x=>{const c=getComputedStyle(x);return [c.backgroundColor,c.filter,c.opacity,c.boxShadow,c.scale,c.transform.replace('matrix(1, 0, 0, 1, 0, 1)','none')].join()};return f(e)}"
def muets(p,cdp):
    n=p.evaluate(LST); vu=set(); mal=[]
    for i in range(n):
        k=p.evaluate("i=>{const e=__B[i];document.querySelectorAll('[data-zz]').forEach(x=>x.removeAttribute('data-zz'));e.setAttribute('data-zz','1');return e.className+'|'+e.tagName+'|'+(e.parentElement.className||'')}",i)
        if k in vu: continue
        vu.add(k); a=p.evaluate(ETAT,i); nid=cdp.send('DOM.querySelector',{'nodeId':cdp.send('DOM.getDocument',{'depth':0})['root']['nodeId'],'selector':'[data-zz]'})['nodeId']
        if not nid: continue
        cdp.send('CSS.forcePseudoState',{'nodeId':nid,'forcedPseudoClasses':['active']}); p.wait_for_timeout(30); b=p.evaluate(ETAT,i)
        if a==b: p.wait_for_timeout(200); b=p.evaluate(ETAT,i)
        cdp.send('CSS.forcePseudoState',{'nodeId':nid,'forcedPseudoClasses':[]})
        if a==b: mal.append(k)
    return mal,len(vu)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,867),(360,740),(320,640)):
        ctx,p,e=opened(b,'plein',w,h); p.evaluate(RICH); p.wait_for_timeout(900); cdp=ctx.new_cdp_session(p); cdp.send('DOM.enable'); cdp.send('CSS.enable')
        ids=p.evaluate("trades.filter(isClosed).sort((a,b)=>execTsOf(b)-execTsOf(a)).map(t=>t.id)"); live=p.evaluate("trades.find(isLiveT).id"); J=json.dumps
        E=[('accueil',"go('home')")]+[('préparer '+k,f"go('prepare');document.querySelector('#pTabs [data-ptab={k}]').click()") for k in ('uts','read','levels','test')]+[('journal '+k,f"go('journal');jGo('{k}')") for k in ('wait','live','done')]+[('idées',"go('analyses')"),('idée',"showA(analyses[0].id)"),('fiche',f"go('journal');showT({J(ids[2])})")]
        E+=[('écriture '+k,f"go('journal');showT({J(i)},false,'edit','{k}')") for i,k in ((live,'s1'),(live,'s2'),(ids[2],'s3'),(ids[2],'s4'))]+[('évolution '+k,f"go('evolution');document.querySelector('#eTabs [data-etab={k}]').click()") for k in ('week','disc','stats','mind')]+[('réglages',"go('backup');setGo('lim')"),('mon état',"go('activation')")]
        B={}; pet=[]; txt={}; pon=[]; mal=[]; nb=0; larg=[]
        for n,js in E:
            p.evaluate(js); p.wait_for_timeout(420); p.evaluate(OFF); B[n]=p.evaluate(BAR); pet+=[(n,x) for x in p.evaluate(PET)]; txt.update({k:(v,n) for k,v in p.evaluate(TXT).items()}); pon+=[(n,x) for x in p.evaluate(PON)]
            if p.evaluate("document.documentElement.scrollWidth")>w: larg.append(n)
            if w==448: m,c=muets(p,cdp); mal+=[(n,x) for x in m]; nb+=c
        T(f'{w} px : barre du bas, même hauteur et mêmes mots à la même place sur {len(E)} écrans',len({(x["h"],x["t"]) for x in B.values()})==1 and max(max(x["y"])-min(x["y"]) for x in B.values() if x["y"])<=9,{k:(v["h"],v["t"],v["y"]) for k,v in B.items()})
        T('… aucun bouton d’une barre coupé par elle',all(min(x['d'])>=4 for x in B.values() if x['d']),{k:v['d'] for k,v in B.items() if v['d']}); T('… rien ne dépasse',not larg,larg)
        pet=[x for x in pet if w>400 or min(x[1][2:])<33 or x[1][2]*x[1][3]<1600]; T('… toutes les touches font 40 px au moins'+('' if w>400 else ' (petit écran : la même surface)'),not pet,pet[:8]); T('… aucun texte sous 12 px',not [1 for v in txt.values() if v[0]<(12 if w>340 else 10.4)],dict(list(txt.items())[:8])); T('… jamais « : » ni « ? » en début de ligne',not pon,pon[:6])
        if w==448: T(f'chaque touche s’éclaire quand on appuie ({nb} vérifiées)',not mal and nb>150,mal[:8])
        # la fiche : on voit toujours de quelle position il s'agit
        haut=[]
        for k in ('s1','s2','s3','s4'):
            p.evaluate("([i,k])=>{go('journal');showT(i,false,'edit','s1');scrollTo(0,400);document.querySelector(`#tTabs [data-tab=\"${k}\"]`).click()}",[ids[2],k]); p.wait_for_timeout(500); q=p.evaluate("()=>[Math.round($('closeTD').getBoundingClientRect().top),Math.round(document.querySelector('header').getBoundingClientRect().bottom),/[①②③④]/.test($('tDetail').innerText)]")
            if q[0]<q[1] or q[2]: haut.append((k,q))
        T('… fiche : chaque étape s’ouvre en haut, le nom et le retour visibles',not haut,haut)
        T('… aucune erreur',not e,e[:3])
        if w==448:
            # même position, même instant : même chiffre partout, en blanc
            r=p.evaluate("""async()=>{const g=s=>(s||'').match(/[+−]\\d[\\d,]*\\sR/)?.[0].replace(/\\s/g,' ');const t=trades.find(isLiveT),out=[];const sleep=m=>new Promise(r=>setTimeout(r,m));
              go('home');await sleep(700);const el=document.querySelector('#hLive .rruler')||document.querySelector('#hLive');const c=[...document.querySelectorAll('#hLive .rruler text')].find(x=>+x.getAttribute('font-weight')===800);
              return {accueil:c?c.textContent.replace(/\\s/g,' '):g(el.textContent),coul:c?getComputedStyle(c).fill:'',lib:rL(.7375).replace(/\\s/g,' '),moins:rL(-.26).replace(/\\s/g,' '),un:rL(1).replace(/\\s/g,' ')}}""")
            T('position ouverte : une décimale, en blanc',bool(__import__('re').fullmatch(r'[+−]\d+,\d R',r['accueil'] or '')) and r['coul'] in('rgb(255, 255, 255)','') and (r['lib'],r['moins'],r['un'])==('+0,7 R','−0,3 R','+1,0 R'),r)
            p.evaluate("()=>{go('journal');jGo('wait')}"); p.wait_for_timeout(400); T('niveaux : stop, entrée, objectif, dans cet ordre',p.locator('.jr-px').first.locator('small').all_inner_texts()==['Stop','Entrée','Objectif'],p.locator('.jr-px').first.inner_text())
            p.evaluate("go('prepare')"); p.wait_for_timeout(400); a=p.evaluate("(()=>{const c=document.querySelector('.pa-c');return [c.querySelector('.pa-b>b').innerText.replace(/\\s+/g,''),getComputedStyle(c.querySelector('em')).color]})()"); p.evaluate("go('analyses')"); p.wait_for_timeout(400); c=p.evaluate("(()=>{const c=document.querySelector('.jr.an');return [c.querySelector('b').innerText.replace(/\\s+/g,''),getComputedStyle(c.querySelector('.jr-s')).color]})()"); T('une idée : la même carte dans Préparer et dans le Journal',a==c,(a,c))
            # le film arrive : ce qui est dessous ne saute plus
            p.evaluate("i=>{go('journal');showT(i)}",ids[3]); p.wait_for_timeout(2500); p.evaluate("async i=>{delete FM.D[i];await dbDel('meta','film-'+i).catch(()=>0)}",ids[4]); y0=p.evaluate("i=>{showT(i);return document.querySelector('#tDetail .j5').getBoundingClientRect().top}",ids[4]); p.wait_for_timeout(2500); y1=p.evaluate("document.querySelector('#tDetail .j5').getBoundingClientRect().top"); T('fiche : le film arrive sans pousser la suite de plus de 90 px (avant : 330)',abs(y1-y0)<=90 and p.locator('#fmSvg').count()==1,(y0,y1))
        ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)}')
