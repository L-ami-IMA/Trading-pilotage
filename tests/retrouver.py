"""Cohérence du 01/01 : revenir là d'où l'on vient en un seul retour, des réponses pas enregistrées jamais perdues, une fiche pas encore prise sans « bilan », une barre qui ne dépasse pas,
les mêmes mots et les mêmes chiffres d'un écran à l'autre."""
from base import *
import re,json
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
src=lire('journal.py'); RICH=src[src.index('RICH="""')+8:]; RICH=RICH[:RICH.index('"""')]
OU="()=>[curPage,!$('tDetail').classList.contains('hide')?'fiche':!$('aDetail').classList.contains('hide')?'idée':'liste',Math.round(scrollY)]"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((448,867),(360,740)):
        ctx,p,e=opened(b,'plein',w,h); p.evaluate(RICH); p.wait_for_timeout(900); ou=lambda:p.evaluate(OU); J=lambda s:(p.evaluate(s),p.wait_for_timeout(600))[0]
        tap=lambda s:(p.locator(s).first.scroll_into_view_if_needed(),p.locator(s).first.tap(),p.wait_for_timeout(700))
        # ---- revenir d'où l'on vient
        for nom,ret in (('« ‹ »',lambda:tap('#closeTD')),('le retour du téléphone',lambda:(p.evaluate('history.back()'),p.wait_for_timeout(700)))):
            J("go('home')"); tap('#hLive button:has-text("Voir la fiche")'); a=ou(); ret(); c=ou(); T(f'{w} : Accueil → fiche → {nom} : Accueil',a[:2]==['journal','fiche'] and c[0]=='home',(a,c))
        J("go('evolution');document.querySelector('#eTabs [data-etab=week]').click()"); tap('#evolution button:has-text("Voir ces")'); p.locator('#evolution .jr:visible').first.scroll_into_view_if_needed(); p.wait_for_timeout(300); y=ou()[2]; p.locator('#evolution .jr:visible').first.tap(); p.wait_for_timeout(700)
        T(f'{w} : depuis Évolution, le bouton dit « Retour »',p.inner_text('#bilanStickyBack')=='Retour' and ou()[1]=='fiche',p.inner_text('#bilanStickyBack'))
        tap('#tDetail [data-jgo]:not([disabled])'); tap('#bilanStickyBack'); c=ou(); T(f'{w} : Évolution → fiche → voisine → Retour : Évolution, même hauteur',c[0]=='evolution' and abs(c[2]-y)<4,(y,c))
        J("go('journal');jGo('done')"); J("showT(trades.filter(isClosed)[3].id)"); T(f'{w} : depuis le Journal, toujours « Liste »',p.inner_text('#bilanStickyBack')=='Liste'); tap('#bilanStickyBack'); c=ou(); T(f'{w} : Journal → fiche → Liste : Journal',c[:2]==['journal','liste'],c)
        J("go('home');go('journal');showT(trades.find(isLiveT).id)"); tap('nav [data-page=journal]'); c=ou(); T(f'{w} : fiche ouverte depuis l’Accueil, onglet Journal : la liste du Journal',c[:2]==['journal','liste'],c); J('history.back()'); c=ou(); T(f'{w} : … puis retour : Accueil',c[0]=='home',c)
        J("go('home');go('analyses');showA(analyses[0].id)"); T(f'{w} : idée ouverte d’ailleurs : « Retour »','Retour' in p.inner_text('#closeAD')); tap('#closeAD'); c=ou(); T(f'{w} : … ramène à l’Accueil',c[0]=='home',c)
        n=p.evaluate('history.length'); J("go('journal');showT(trades[0].id)"); n=p.evaluate('history.length'); J("showT($('tDetail').dataset.tid)"); T(f'{w} : fiche redessinée : pas un retour de plus',p.evaluate('history.length')==n)
        # ---- réponses pas enregistrées
        i=p.evaluate("(()=>{const t=trades.filter(isClosed)[2];return t.id})()"); ouvre=lambda s:J(f"go('journal');showT('{i}',false,'edit','{s}')")
        ouvre('s4'); p.fill('#cLesson','Attendre la clôture.'); p.locator('.seg[data-for=cPlan] button:visible, #tDetail .bq-sum:visible').first.tap(); p.wait_for_timeout(200)
        s=p.evaluate("(()=>{const g=document.querySelector('#tDetail .seg[data-for=cPlan]');g.querySelector('[data-v=partial]').click();return $('cPlan').value})()");
        J("document.querySelector('#tTabs [data-tab=s3]').click()"); p.locator('#tDetail .eseg[data-emk=pol] button').nth(1).tap(); p.wait_for_timeout(200); tap('#closeTD'); av=p.evaluate(f"JSON.stringify([trades.find(x=>x.id==='{i}').close.lesson||'',trades.find(x=>x.id==='{i}').close.plan])")
        T(f'{w} : fiche quittée : elle le dit, et la fiche n’a pas changé','Pas enregistré' in ' '.join(p.locator('.toast').all_inner_texts()) and 'Attendre' not in av,av)
        p.reload(); p.wait_for_timeout(1800); p.evaluate("1"); ouvre('s4'); q=p.evaluate("[$('cLesson').value,$('cPlan').value,EMS.c.st.pol,document.querySelector('#tDetail .seg[data-for=cPlan] .on')?.dataset.v,document.querySelector('#tDetail .eseg[data-emk=pol] .on')?.dataset.v]")
        T(f'{w} : rouverte, même après avoir fermé l’appli : tout est revenu',q==['Attendre la clôture.','partial','yes','partial','yes'],q)
        tap('#bilanStickySave'); q=p.evaluate(f"(()=>{{const t=trades.find(x=>x.id==='{i}');return [t.close.lesson,t.close.plan,t.exitm.pol,localStorage.getItem(FD_K)]}})()"); T(f'{w} : enregistrée, rien ne reste de côté',q==['Attendre la clôture.','partial','yes',None],q)
        ouvre('s4'); p.fill('#cLesson','Autre'); tap('#closeTD'); p.evaluate(f"(async()=>{{const t=trades.find(x=>x.id==='{i}');const u={{...t,close:{{...t.close,lesson:'Écrit ailleurs'}}}};await dbPut('trades',u);upsert(trades,u)}})()"); p.wait_for_timeout(200); ouvre('s4'); T(f'{w} : la fiche a changé entre-temps : c’est elle qui gagne',p.input_value('#cLesson')=='Écrit ailleurs',p.input_value('#cLesson'))
        ouvre('s1'); tap('#closeTD'); T(f'{w} : rien touché, rien dit','Pas enregistré' not in ' '.join(p.locator('.toast').all_inner_texts()))
        # ---- pas encore prise
        J("(()=>{const t=trades.find(t=>!isExec(t)&&!isClosed(t)&&t.tDirection);window.__w=t.id;go('journal');showT(t.id)})()"); x=p.inner_text('#bilanStickySave'); T(f'{w} : pas encore prise : « Modifier la préparation », aucun bilan','Modifier la préparation' in x and not p.locator('.bl-more').is_visible() and 'Compléter le bilan' not in p.inner_text('#tDetail'),x)
        tap('#bilanStickySave'); T(f'{w} : … et ça l’ouvre dans Préparer',p.evaluate("curPage==='prepare'&&$('tId').value===__w"))
        # ---- la barre de Préparer tient dans l'écran
        mal=[]
        for k in ('uts','read','levels','test'):
            J(f"document.querySelector('#pTabs [data-ptab={k}]').click()"); m=p.evaluate("Math.max(...[...document.querySelectorAll('.pp-r button')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect().right))"); m>w-6 and mal.append((k,m))
        T(f'{w} : fiche rouverte : la barre tient dans l’écran à chaque étape',not mal,mal)
        J("document.querySelector('#pTabs [data-ptab=levels]').click()"); T(f'{w} : étape Trade : pas de consigne sur des tendances qui n’y sont pas','Touche une tendance' not in p.inner_text('[data-pp=levels]'))
        # ---- mêmes chiffres, mêmes mots
        J("go('backup')"); L="[dayLineTxt().replace(/\\s/g,' '),$('setDraw').innerText.replace(/\\s/g,' ')]"; q=p.evaluate(L); T(f'{w} : Réglages dit aussi la ligne d’arrêt d’aujourd’hui, montée avec ses gains',q[0][0]=='+' and q[0] in q[1],q)
        q=p.evaluate("()=>{const v=settings.pg;settings.pg='0';setSync();const r=%s;settings.pg=v;setSync();return r}"%L); T(f'{w} : … et sans protection, celle de son droit',q[0][0]=='−' and q[0] in q[1],q)
        J("go('activation')"); mal=p.evaluate("""()=>{const o=[];for(let v=0;v<=10;v++){const i=$('actRange'),u=$('actUrgeRange');i.value=v;u.value=0;i.dispatchEvent(new Event('input',{bubbles:true}));const s=document.querySelector('[data-en=actRange] .en-k .on'),w=$('actWord').textContent;const k={Calme:'calme',Froid:'froid',Tendu:'tendu',Chaud:'hors de moi'}[w];if(!s||s.textContent!==k)o.push([v,w,s&&s.textContent])}return o}"""); T(f'{w} : Mon état : le mot allumé est celui du titre, de 0 à 10',not mal,mal)
        # ---- compter sans mentir (sa capture du 01/01 : une perte propre, et « 0/1 position gagnante »)
        idee=lambda L:J("(()=>{const a=analyses.find(a=>a.aOppEntry),c=trades.filter(isClosed);trades.forEach(t=>{t.links=(t.links||[]).filter(x=>x!==a.id)});%s.forEach(i=>{c[i].links=[a.id]});go('analyses');showA(a.id)})()"%json.dumps(L))
        P=p.evaluate("trades.filter(isClosed).map((t,i)=>[i,jUp(t)]).filter(x=>x[1]<0).map(x=>x[0])"); G=p.evaluate("trades.filter(isClosed).map((t,i)=>[i,jUp(t)]).filter(x=>x[1]>0).map(x=>x[0])")
        idee(P[:1]); x=p.inner_text('#aDetail'); T(f'{w} : une seule position, perdante : jamais « gagnante », et la ligne suffit','gagnante' not in x and not p.locator('#aDetail .rmkt').count(),x[-400:])
        T(f'{w} : l’idée a donné une position : elle le dit, et le bouton aussi','Devenue une position' in x and 'Préparer une autre position' in x and 'Niveaux posés' not in x and 'maintenant' not in x,x)
        idee(P[:2]); x=p.inner_text('#aDetail .rmkt'); T(f'{w} : deux perdantes : « Aucune gagnante sur 2 »',x.startswith('Aucune gagnante sur 2'),x)
        idee([P[0],G[0]]); x=p.inner_text('#aDetail .rmkt'); T(f'{w} : une de chaque : « 1 gagnante sur 2 »',x.startswith('1 gagnante sur 2'),x)
        T(f'{w} : 0, 1, plusieurs : les mots justes',p.evaluate("[winTxt(0,1),winTxt(1,1),winTxt(0,1,0),winTxt(0,3),winTxt(1,3),winTxt(2,3)]")==['perdante','gagnante','nulle','aucune gagnante sur 3','1 gagnante sur 3','2 gagnantes sur 3'])
        T(f'{w} : « 1er janvier », et pas de secondes dans l’historique',p.evaluate("[new Date(2027,0,1,9).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}),new Date(2027,0,11,9).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}),/:\\d\\d:/.test(evWhen(new Date()))]")==['1er janvier','11 janvier',False])
        J("go('journal')"); tx=''
        for g in ("go('home')","go('journal');jGo('done')","go('evolution');document.querySelector('#eTabs [data-etab=stats]').click();document.querySelectorAll('#evolution details').forEach(x=>x.open=true)","go('evolution');document.querySelector('#eTabs [data-etab=disc]').click()"): J(g); tx+=p.evaluate("document.querySelector('.page.active').innerText")+'\n'
        mal=re.findall(r'.{0,20}(?:\b0/\d+ \w+|\b0 (?:position|gagnante|conforme)s?\b|(?<![\w−])-\d|\(s\)|Invalid|undefined|NaN|\d trades?\b).{0,20}',tx); T(f'{w} : Accueil, Journal, Évolution : ni « 0 gagnante », ni tiret pour moins, ni « (s) »',not mal,mal[:6])
        # une règle pas encore jugée n'est ni tenue ni cassée
        J("(()=>{trades.forEach(t=>{if(isClosed(t))t.close={...t.close,plan:''}});dataRev++;renderAll();go('evolution');document.querySelector('#eTabs [data-etab=disc]').click()})()"); q=p.evaluate("[document.querySelector('#evRTop').innerText,document.querySelectorAll('#evRTop .er-b.nul').length]"); T(f'{w} : bilans pas faits : pas « Tes 5 règles tiennent », barre neutre','Tes 5 règles tiennent' not in q[0] and q[1]==1,q)
        T(f'{w} : aucune erreur',not e,e[:3]); ctx.close()
    b.close(); print(sum(R),'/',len(R)); sys.exit(0 if all(R) else 1)
