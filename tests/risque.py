"""Entrée sur ligne partie loin du prix prévu (28/12) : risque, stop, échelle et R comptés depuis le stop réellement en place, jamais depuis celui de la fiche. Achat et vente, puis de bout en bout avec le faux cTrader."""
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else x)
ARM=lire('multi.py').split('ARM="""')[1].split('"""')[0]
# d : 1 achat, -1 vente ; ln : entrée sur ligne ; s1 : dernier stop
MK="""async o=>{const at=m=>new Date(Date.now()-m*6e4).toISOString(),f={tInstrument:'BTC',tDirection:o.d>0?'Achat':'Vente',tMode:'Day trading',tEntryPlan:String(o.ep),tStop:String(o.sp),tTarget:'',tLotPlan:'0.01',tRisk:'3',tExitMode:'tp'};
 if(!pvMap().BTC)settings.pv=(settings.pv||'')+'\\nBTC=1';
 const t={...f,id:o.id,source:'prep',tDate:at(120),tSelf:[],tSelfG:[],images:[],links:[],exitm:{how:'manual'},close:{pnl:'-3'},events:[],created:at(120),updated:at(5),tExecAt:at(60),tEntryActual:String(o.e),tLotActual:'0.01',stopInit:String(o.s0),tStop:String(o.s1||o.s0),...(o.ln?{stopLn:true}:{}),tExitActual:String(o.x),tExitAt:at(20),closedAt:at(20),stopLog:o.s1?[{at:at(40),from:String(o.s0),to:String(o.s1)}]:[],snapshot:{preExec:true,takenAt:at(110),fields:{...f}}};
 await dbPut('trades',t);upsert(trades,t);go('journal');showT(o.id,false,'read')}"""
txt="id=>{const t=trades.find(t=>t.id===id),d=document.createElement('div');d.innerHTML=planVsRealHtml(t);const o={};d.querySelectorAll('.cmprow').forEach(r=>{o[r.querySelector('.cl').textContent]=[...r.querySelectorAll('.cvl')].map(x=>x.lastChild.textContent).concat([...r.querySelectorAll('.dchip')].map(x=>x.textContent))});o.ech=[...new DOMParser().parseFromString(posLadder(t),'text/html').querySelectorAll('text')].map(x=>x.textContent);return o}"
nb=lambda s:s.replace('\u202f',' ').replace('\xa0',' ')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=opened(b,'calme',w=448)
    def fiche(**o): p.evaluate(MK,o); p.wait_for_timeout(500); return p.evaluate(txt,o['id'])
    # chiffres inventés
    a=fiche(id='btc',d=-1,ln=1,ep=50000,sp=50180,e=49380,s0=49560,x=49670)
    T('risque réel : 1,8 €, plus 8 €',nb(a['Risque'][1])in('1,8 €','1,80 €') and a['Risque'][2]=='dans le plan',a['Risque']); T('stop : même distance que prévu, pas « rapproché »',a['Stop'][2]=='même écart',a['Stop'])
    T('échelle : stop prévu à part, un seul vrai stop','Stop prévu' in a['ech'] and 'Stop' in a['ech'] and 'Stop final' not in a['ech'] and 'Stop initial' not in a['ech'],a['ech'])
    for o in p.query_selector_all('#tDetail details'): o.evaluate("x=>x.open=true")
    p.wait_for_timeout(300); p.locator('.cmp').first.scroll_into_view_if_needed(); p.screenshot(path='risque-btc.png')
    T('entrée à 620 points du plan : un écart, jamais « conforme »',p.evaluate("()=>{const d=document.createElement('div');d.innerHTML=planVsRealHtml(trades.find(t=>t.id==='btc'));return d.querySelector('.cmpsum').textContent.includes('1 écart')&&!!d.querySelector('.dchip.warn')}"))
    r=p.evaluate("()=>{const t=trades.find(t=>t.id==='btc');return riskR1(t)}"); T('même risque que le reste de l’appli',abs(r-1.8)<.001,r)
    # le bilan : R compté depuis le vrai stop (−1,61 R, pas −0,36 R)
    p.evaluate("()=>showT('btc',true)"); p.wait_for_timeout(700); c=nb(p.evaluate("()=>($('cRR')||{}).textContent||''")); T('bilan : −1,61 R',('1,61' in c or '1.61' in c) and '0,36' not in c and '0.36' not in c,c)
    # miroir à l'achat, stop resserré ensuite, stop plus large
    a=fiche(id='ach',d=1,ln=1,ep=48000,sp=47800,e=48600,s0=48400,x=48300); T('achat : 2 €, même distance',nb(a['Risque'][1])=='2 €' and a['Stop'][2]=='même écart',(a['Risque'],a['Stop']))
    a=fiche(id='ser',d=1,ln=1,ep=48000,sp=47800,e=48600,s0=48400,s1=48500,x=48500); T('resserré après l’entrée : « rapproché », risque de départ gardé',a['Stop'][2]=='rapproché' and nb(a['Risque'][1])=='2 €' and 'Stop final' in a['ech'],a)
    a=fiche(id='lar',d=-1,ln=1,ep=48000,sp=48200,e=47400,s0=47800,x=47700); T('stop vraiment plus large : dit, et risque > plan',a['Stop'][2]=='plus large' and a['Risque'][2]=='> plan',(a['Stop'],a['Risque']))
    a=fiche(id='nor',d=-1,ep=48000,sp=48200,e=48000,s0=48200,x=48100); T('entrée normale : inchangée',a['Stop'][2]=='tenu' and nb(a['Risque'][1])=='2 €' and 'Stop prévu' not in a['ech'],a)
    T('aucune erreur',not e,e); ctx.close()
    # de bout en bout : fiche armée sur une cassure, prix 150 points plus bas à la clôture (dans la limite)
    ctx,p,e=opened(b,'calme'); p.evaluate("()=>{__FK.still=true;__FK.path=()=>24310;__FK.wig=.5;__FK.px=24310}")
    p.evaluate("""()=>{const at=new Date(Date.now()-50*6e4).toISOString(),f={tInstrument:'DAX',tDirection:'Vente',tMode:'Day trading',tEntryPlan:'24460',tStop:'24640',tTarget:'',tLotPlan:'1',tRisk:'200',tExitMode:'tp'},t={...f,id:'fl',source:'prep',tDate:at,tSelf:[],tSelfG:[],images:[],links:[],exitm:{},close:{},events:[],stopLog:[],created:at,updated:at,stopInit:'24640',snapshot:{preExec:true,takenAt:at,fields:{...f}},ord:{app:true,cid:'a',kind:'line'},ctOrd:{kind:'line',cid:'a',orderId:'',status:'armed',at}};return dbPut('trades',t).then(()=>upsert(trades,t))}""")
    p.evaluate(ARM,[['a',24460,180,0,1,'break',-1,{'fid':'fl'}]]); p.evaluate("()=>{const A={...CT.orLines};A.a={...A.a,armT:Math.floor(Date.now()/3e5)*3e5-6e4};return ctSave({orLines:A})}")
    for _ in range(3): p.evaluate("ordC().then(()=>lnTick())"); p.wait_for_timeout(900)
    p.wait_for_timeout(4000); t=p.evaluate("()=>{const t=trades.find(t=>t.id==='fl');return [t.tEntryActual,t.stopLn,t.stopInit]}"); a=p.evaluate(txt,'fl'); T('de bout en bout : 180 € de risque, pas 330 €',t[1] is True and nb(a['Risque'][1])=='180 €' and a['Stop'][2]=='même écart',(t,a)); T('aucune erreur',not e,e); ctx.close()
    b.close(); print(sum(R),'/',len(R))
