"""Ce qui est rempli est vert, ce qui manque est dit : la coche d'une carte, l'étape Scénario et « Avant de passer l'ordre » suivent la même règle ; une longueur minimale se voit pendant qu'on écrit."""
from base import *
opened=sans_feuille(opened) # ici : les trois champs de la page (sans cTrader ni photo) ; la feuille face au graphique a son essai, ecrire.py
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
def deb(b,w=412,h=780,sc='conf'): ctx,p,e=opened(b,'calme',w,h); p.evaluate("()=>{newTrade();go('prepare');document.querySelector('#instChips [data-v=DAX]').click();setPTab('read')}"); p.wait_for_timeout(300); p.tap(f'[data-sc={sc}]'); p.wait_for_timeout(300); p.locator('[data-fold=tAnticip] .fold-h').tap(); p.wait_for_timeout(350); return ctx,p,e
OU="document.querySelector('.fold.open')?.dataset.fold||''"
def ecrit(p,t): p.keyboard.type(t); p.keyboard.press('Enter'); p.wait_for_timeout(450)
def scenario(p): ecrit(p,'Rebond sur la zone'); p.keyboard.press('Enter'); p.wait_for_timeout(100); p.keyboard.press('Enter'); p.wait_for_timeout(500)
ETAT="()=>{const F=[...document.querySelectorAll('[data-pp=read] .fold[data-req]:not(.hide)')];return {cartes:F.every(w=>w.classList.contains('filled')&&w.querySelector('.fold-st').textContent==='✓'),etape:$('pTabs').querySelector('[data-ptab=read]').classList.contains('full')}}"
AV="()=>{$('tRisk').value='80';fxWrite('t',{v:2,el:['sr','canal'],d:{sr:{ut:'D1',n:'3'},canal:{ut:'H1',b:'bas'}},tr:'with',play:'grand'});fxRender('t');CF.open='';setPTab('test',true);return $('workTest').innerText}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for W,H,K in ((412,780,404),(320,568,300)):
        ctx,p,e=deb(b,W,H); t=f'{W} : '; p.set_viewport_size({'width':W,'height':K}); p.wait_for_timeout(500); scenario(p); T(t+'on est sur « Pourquoi elle mérite »',p.evaluate(OU)=='tReason')
        p.keyboard.type('Bonne zone'); p.wait_for_timeout(300); m=p.inner_text('.fold.open .lg-min'); T(t+'raison courte : dite pendant qu’il écrit','Encore 5 lettres' in m,m); q=p.evaluate("()=>{const n=document.querySelector('.fold.open .fold-nav'),m=n.querySelector('.lg-min').getBoundingClientRect(),b=n.querySelector('button').getBoundingClientRect(),s=n.querySelector('.lg-min span');return {bas:innerHeight-m.bottom,cote:b.left-m.right,coupe:s.scrollWidth-s.clientWidth,ligne:s.offsetHeight,h:b.height}}"); T(t+'à côté du bouton, au-dessus du clavier, rien de coupé',q['bas']>=0 and q['cote']>=0 and q['coupe']<=1 and q['ligne']<=26 and q['h']>=44,q); p.screenshot(path=f'ra-ecrit-{W}.png')
        p.keyboard.press('Enter'); p.wait_for_timeout(450); T(t+'rien ne bloque : la question suivante s’ouvre',p.evaluate(OU)=='tConfirm'); ecrit(p,'Clôture M5 au-dessus'); p.set_viewport_size({'width':W,'height':H}); p.wait_for_timeout(700)
        c=p.inner_text('[data-fold=tReason] .fold-h'); s=p.evaluate(ETAT); T(t+'carte pas verte, étape pas verte, et on sait pourquoi',s=={'cartes':False,'etape':False} and 'encore 5 lettres' in c and '!' in c,(s,c)); T(t+'la barre du bas le dit aussi','raison trop courte' in p.inner_text('#pdMissing'),p.inner_text('#pdMissing')); p.screenshot(path=f'ra-court-{W}.png')
        a=p.evaluate(AV); p.wait_for_timeout(400); T(t+'Confrontation : « trop courte », plus « non écrite » ; le signal écrit n’est pas réclamé','Raison trop courte : encore 5 lettres' in a and 'non écrit' not in a.lower(),a); p.locator('#workTest button',has_text='Raison trop courte').tap(); p.wait_for_timeout(700); T(t+'la toucher y mène, avec ce qui manque',p.evaluate(OU)=='tReason' and 'Encore 5' in p.inner_text('.fold.open .lg-min'))
        p.keyboard.press('End'); p.keyboard.type(' D1 testée'); p.wait_for_timeout(250); T(t+'complétée : c’est bon, tout de suite','C’est bon' in p.inner_text('.fold.open .lg-min')); p.keyboard.press('Enter'); p.wait_for_timeout(700); s=p.evaluate(ETAT); T(t+'tout rempli : cartes vertes ET étape verte',s=={'cartes':True,'etape':True},s); a=p.evaluate(AV); T(t+'plus rien sur la raison ni le signal','aison' not in a and 'ignal' not in a,a); T(t+'aucune erreur',not e,e); ctx.close()
    # la coche et l'étape disent toujours la même chose
    ctx,p,e=deb(b,sc='conf'); bad=[]
    for et in ('Confirmation','Anticipation'):
        for an in ('','Scénario principal : Rebond'):
            for ra in ('','x','Bonne zone D1.','Bonne zone D1 !','Zone D1 testée trois fois'):
                for si in ('','aucun','Sur le niveau','Ggujh'):
                    s=p.evaluate("""([et,an,ra,si])=>{const s=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))};document.querySelectorAll('.fold.open').forEach(w=>toggleFold(w.dataset.fold,false));s('tEntryType',et);s('tAnticip',an);s('tReason',ra);s('tConfirm',si);refreshFolds();updatePrepareStatus();return ("""+ETAT+""")()}""",[et,an,ra,si])
                    if s['cartes']!=s['etape']: bad.append((et,an,ra,si,s))
    T('80 cas : toutes les cartes vertes = étape verte, jamais l’un sans l’autre',not bad,bad[:4]); T('même minimum dans la règle et à l’écran',p.evaluate("Number($('tReason').dataset.min)===RAISON_MIN"))
    # le pré-mortem a la même règle cachée : dite aussi
    p.evaluate("()=>{fxForce=true;updatePrepareStatus();setPTab('test');$('tAccept').value='yes';cfGo('loss');$('cfQ4').classList.remove('hide')}"); p.wait_for_timeout(600); p.tap('#tPremortem'); p.wait_for_timeout(200); T('« ce trade a mal fini » : 10 lettres au moins, dit d’avance','10 lettres au moins' in p.inner_text('#cfQ4 .lg-min')); p.keyboard.type('trop tôt'); p.wait_for_timeout(200); T('… puis ce qui manque','Encore 2 lettres' in p.inner_text('#cfQ4 .lg-min'),p.inner_text('#cfQ4 .lg-min')); p.screenshot(path='ra-mortem.png'); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
