"""« Elle se retourne » (règles du 27/12) : décisif et 3 éléments toujours ; sur le niveau, W1 ou D1 et un rappel ; après un signal, H3 suffit, il dit lequel et rien ne part avant. « Contre elle » reste refusé."""
from base import *
import json,re,os
R=[]
def T(n,ok,i=''): R.append(bool(ok)); print('OK  ' if ok else 'ECHEC',n,'' if ok else i)
FILL=re.search(r'FILL="""(.*?)"""',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'confrontation.py'),encoding='utf-8').read(),re.S)[1]
DR=re.search(r'DR="""(.*?)"""',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'confrontation.py'),encoding='utf-8').read(),re.S)[1]
S="([k,v])=>{$(k).value=v;$(k).dispatchEvent(new Event('input',{bubbles:true}));$(k).dispatchEvent(new Event('change',{bubbles:true}))}"
F0={'el':['sr','canal','zone'],'srN':1,'ps':'2','re':'att','ex':'rej','ut':'D1','w':'dec'}
def deb(b,W=448,H=900,F=F0,et='Anticipation',vente=0,d1=None):
    ctx,p,e=opened(b,'calme',W,H); p.evaluate(FILL); p.wait_for_timeout(500)
    if vente: [p.evaluate(S,x) for x in (['tDirection','Vente'],['tStop','24240'],['tTarget','24080'])]
    p.evaluate("t=>{['W1','D1'].forEach(k=>newPUT[k].trend=t);renderAllPUT()}",d1 or ('up' if vente else 'down')); p.evaluate(S,['tEntryType',et]); p.evaluate(S,['tConfirm','Clôture M15 au-dessus du dernier sommet' if et=='Confirmation' else ''])
    p.evaluate("F=>{fxWrite('t',F);fxRender('t');updatePrepareStatus();CF.man=true;CF.skip=true;cfGo('fx')}",F); p.wait_for_timeout(700); return ctx,p,e
fx=lambda p:json.loads(p.evaluate("$('tFx').value")); note=lambda p:p.evaluate("$('tProba').value"); pret=lambda p:p.evaluate("!$('btnExecuted').classList.contains('off')&&$('btnExecuted').offsetParent!==null"); verdict=lambda p:p.inner_text('#workTest')
def t(p,s,w=500): p.locator(s).first.tap(); p.wait_for_timeout(w)
def tr(p,v): t(p,f'[data-cq=fx] [data-fxk=tr][data-fxv={v}]',700)
VUE="()=>{const x=$('fxTurn').getBoundingClientRect();return x.bottom<=$('prepareStickyBar').getBoundingClientRect().top+1&&[...document.querySelectorAll('[data-cq=fx] .trd,.tn-k span')].every(a=>{const r=a.getBoundingClientRect(),b=a.querySelector('b')||a;return r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1})&&document.documentElement.scrollWidth<=innerWidth}"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---------- la règle, tous les cas, comparée à sa phrase
    ctx,p,e=opened(b,'calme',412,780); bad=p.evaluate("""()=>{const E=['sr','canal','zone','psy','ext'],bad=[];let n=0;for(const et of ['Anticipation','Confirmation'])for(const k of [1,2,3,4,5])for(const w of ['dec','sec'])for(const ut of ['W1','D1','H3','H1','M15','M5'])for(const tn of ['','brk','hl']){n++;const c=fxCalc({el:E.slice(0,k),w,ut,tr:'turn',et,tn},false),fini=et==='Anticipation'||!!tn,ok=w==='dec'&&k>=3&&(et==='Anticipation'?['W1','D1']:['W1','D1','H3']).includes(ut);if(c.done!==fini||(fini&&(c.pr==='high')!==ok))bad.push([et,k,w,ut,tn,c.done,c.pr])}return [n,bad]}""")
    T(f'{bad[0]} cas : feu vert exactement quand tes conditions sont là',not bad[1] and bad[0]==360,bad[1][:5]); T('sans type d’entrée : pas noté',p.evaluate("fxCalc({el:['sr','canal','zone'],w:'dec',ut:'W1',tr:'turn'},false).done")==False)
    T('« Contre elle » : jamais le feu vert ; avec et range : comme avant',p.evaluate("""()=>{const E=['sr','canal','zone','psy','ext'],G={with:0,range:0,against:0};for(const tr in G)for(const k of [1,2,3,5])for(const w of ['dec','sec'])for(const ut of ['D1','M15'])for(const et of ['','Anticipation','Confirmation'])if(fxCalc({el:E.slice(0,k),w,ut,tr,et},false).pr==='high')G[tr]++;return [G.with/3,G.range/3,G.against].join()}""")=='7,2,0'); ctx.close()
    # ---------- sur le niveau
    for W,H in ((448,900),(412,780),(360,640),(320,568)):
        ctx,p,e=deb(b,W,H,{**F0,'ut':'H3'}); n=f'{W} : '; T(n+'quatre réponses dessinées',p.locator('[data-cq=fx] [data-fxk=tr] svg').count()==4); tr(p,'turn'); T(n+'support H3, sans signal : refusé, et la raison est dite','Ne prends pas' in verdict(p) and 'W1 ou D1' in verdict(p) and not pret(p),verdict(p)); p.evaluate("cfGo('fx')"); p.wait_for_timeout(500); p.evaluate("fxTurnSee()"); p.wait_for_timeout(600); T(n+'ce qui manque se voit : UT pas cochée, le reste oui',p.locator('.tn-k .no').all_inner_texts()==['Vu en W1 ou D1'] and p.locator('.tn-k .ok').count()==2,p.locator('.tn-k span').all_inner_texts()); T(n+'tout tient à l’écran',p.evaluate(VUE)); p.screenshot(path=f'rt-niv-{W}.png')
        t(p,'[data-fxk=ut][data-fxv=W1]',900); T(n+'vu en W1 : feu vert, avec le rappel','Feu vert' in verdict(p) and 'Rien ne prouve encore' in verdict(p) and pret(p),verdict(p)); p.screenshot(path=f'rt-vert-{W}.png'); T(n+'aucune erreur',not e,e); ctx.close()
    # ---------- après un signal
    for W,H in ((448,900),(360,640),(320,568)):
        ctx,p,e=deb(b,W,H,{**F0,'ut':'H3'},'Confirmation'); n=f'{W}, signal : '; tr(p,'turn'); T(n+'il demande lequel, à l’écran, et ne note pas encore','Ton signal, ce sera' in p.inner_text('#fxTurn') and note(p)=='' and p.evaluate(VUE)); p.screenshot(path=f'rt-sig-{W}.png'); t(p,'[data-fxk=tn][data-fxv=brk]',900); T(n+'H3 suffit : feu vert, le signal nommé','Feu vert' in verdict(p) and 'dernier sommet cassé' in verdict(p) and 'Rien ne prouve' not in verdict(p),verdict(p)); T(n+'rien ne part tant que le signal n’est pas là',not pret(p)); t(p,'[data-gosig=now]',500); T(n+'signal là : l’ordre peut partir',pret(p)); T(n+'aucune erreur',not e,e); ctx.close()
    # ---------- il change d'entrée : la règle suit
    ctx,p,e=deb(b,F={**F0,'ut':'H3'},et='Confirmation'); tr(p,'turn'); t(p,'[data-fxk=tn][data-fxv=hl]',700); T('après un signal, H3 : forte',note(p)=='high'); p.evaluate("setPTab('read',true)"); p.wait_for_timeout(300); t(p,'[data-sc=anti]',500); T('repasse « sur le niveau » : H3 ne suffit plus, l’ordre se ferme',note(p)=='mid' and fx(p).get('et')=='Anticipation' and 'tn' not in fx(p) and not pret(p),fx(p)); p.evaluate("setPTab('test',true)"); p.wait_for_timeout(400); T('… et le verdict le dit','Ne prends pas' in verdict(p)); ctx.close()
    ctx,p,e=deb(b); p.evaluate("$('tEntryType').value='';updatePrepareStatus()"); p.wait_for_timeout(300); tr(p,'turn'); T('type d’entrée pas choisi : demandé sur place','Tu entres comment' in p.inner_text('#fxTurn')); p.screenshot(path='rt-type.png'); t(p,'[data-fx-et=anti]',900); T('choisi ici = choisi dans Scénario, une seule touche',p.evaluate("$('tEntryType').value")=='Anticipation' and note(p)=='high' and p.evaluate("CF.open")!='fx'); T('aucune erreur',not e,e); ctx.close()
    # ---------- à la vente
    ctx,p,e=deb(b,vente=1,et='Confirmation'); T('à la vente : les dessins se renversent',p.locator('[data-cq=fx] [data-fxk=tr] svg.inv').count()==4); tr(p,'turn'); T('… et les mots aussi',p.locator('[data-fxk=tn] b').all_inner_texts()==['Dernier creux cassé','Sommet plus bas']); p.screenshot(path='rt-vente.png'); t(p,'[data-fxk=tn][data-fxv=hl]',800); T('… jusque dans le verdict','un sommet plus bas' in verdict(p) and 'vendre' in p.inner_text('#cfMirror'),verdict(p)); ctx.close()
    # ---------- contre elle, et retournement qui n'en est pas un
    ctx,p,e=deb(b); tr(p,'against'); T('« Contre elle » : refusé, même avec tout le reste','Ne prends pas' in verdict(p) and 'contre la tendance' in verdict(p) and not pret(p)); ctx.close()
    ctx,p,e=deb(b,d1='up'); tr(p,'turn'); p.evaluate("cfGo('fx')"); p.wait_for_timeout(400); T('il achète et D1 monte : « tu es avec elle », dit','tu es avec elle' in p.inner_text('[data-cq=fx]')); ctx.close()
    # ---------- l'appli lit ses traits : une touche pour dire « elle se retourne »
    ctx,p,e=opened(b,'calme',448,900); p.evaluate(DR); p.wait_for_timeout(1400); p.evaluate(FILL); p.evaluate("()=>{['W1','D1'].forEach(k=>newPUT[k].trend='down');renderAllPUT()}"); p.evaluate(S,['tEntryPlan','24200']); p.wait_for_timeout(1800)
    if p.locator('[data-cf-ok]').count():
        T('proposition de l’appli : « Elle se retourne » offert',p.locator('[data-cf-turn]').count()==1,p.inner_text('[data-cq=fx]')); p.locator('[data-cf-turn]').scroll_into_view_if_needed(); p.wait_for_timeout(300); p.screenshot(path='rt-prop.png'); t(p,'[data-cf-turn]',800); T('une touche : retournement noté, preuves reprises',fx(p)['tr']=='turn' and len(fx(p)['el'])>0 and fx(p)['et']=='Anticipation',fx(p))
    else: T('proposition de l’appli présente',False)
    T('aucune erreur',not e,e); ctx.close()
    # ---------- compté à part, et redit dans la fiche
    ctx,p,e=opened(b,'calme',412,780); q=p.evaluate("""()=>{const L=trades.filter(isClosed).slice(0,3),f=(et,tn)=>JSON.stringify({el:['sr','canal','zone'],srN:1,ps:'2',re:'rej',ut:'D1',w:'dec',tr:'turn',et,...(tn?{tn}:{})});L[0].tFx=f('Anticipation');L[1].tFx=f('Confirmation','brk');L[2].tFx=f('Confirmation','hl');L.forEach(t=>t.source='');const d=document.createElement('div');d.innerHTML=fxStatsHtml();return [[...d.querySelectorAll('.fx-m')].map(x=>x.innerText.replace(/\\s+/g,' ')).filter(x=>/Retournement|Contre/.test(x)),fxSumTxt(L[0]),fxSumTxt(L[1])]}""")
    T('Évolution : deux lignes séparées',len(q[0])>=2 and any('sur le niveau' in x and '1 trade' in x for x in q[0]) and any('après un signal' in x and '2 trades' in x for x in q[0]),q[0]); T('la fiche le redit','retournement sur le niveau' in q[1] and 'retournement après un signal' in q[2],q[1:]); T('aucune erreur',not e,e); ctx.close(); b.close()
print(f'{sum(R)} / {len(R)}')
