"""Horaires des marchés (91, 01/01/2027) : sa photo de cTrader rejouée (BTC, vendredi 1er janvier, 22 h 45, maintenance le 2 de 7 h à 12 h), DAX et DJ à côté. Ce que l'Accueil dit, la feuille, chaque jour, l'heure d'été, une séance à cheval sur la semaine, sans horaires, sans réseau."""
import os,sys
os.environ.setdefault('QUAND','2027-01-01T22:45')
from base import *
R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n+('' if c else f' {x}'))
nb=lambda s:' '.join((s or '').replace('\u00a0',' ').replace('\u202f',' ').split())
# heure d'Athènes = Paris + 1 h ; BTC : 0 h 05 → 23 h 55 chaque jour. DAX : lundi à vendredi 2 h 05 → 23 h. DJ : 1 h 05 → 23 h 55
SCH="""const D=86400,at=(k,h,m)=>k*D+h*3600+m*60,jours=(L,a,b)=>L.map(k=>({startSecond:at(k,...a),endSecond:at(k,...b)})),wk=[1,2,3,4,5],jr=(y,m,d)=>Date.UTC(y,m-1,d)/864e5,TZ='Europe/Athens';
const F=[{holidayId:1,name:"New Year's Day",holidayDate:jr(2027,1,1),scheduleTimeZone:TZ,isRecurring:true}];
window.__FK.sch={101:{schedule:jours(wk,[2,5],[23,0]),scheduleTimeZone:TZ,holiday:F},102:{schedule:jours(wk,[1,5],[23,55]),scheduleTimeZone:TZ,holiday:[...F,{holidayId:3,name:'Martin Luther King Day',holidayDate:jr(2027,1,18),startSecond:20*3600,endSecond:86400,scheduleTimeZone:TZ}]},
 103:{schedule:jours([0,1,2,3,4,5,6],[0,5],[23,55]),scheduleTimeZone:TZ,holiday:[{holidayId:2,name:'Maintenance 2/1/2027 Crypto I CFD / Crypto II CFD',holidayDate:jr(2027,1,2),startSecond:8*3600,endSecond:13*3600,scheduleTimeZone:TZ}]}};"""
SCH0="(()=>{"+SCH+"})();"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((412,892),(360,740),(320,640)):
        ctx,p,e=opened(b,'calme',w,h,"\n"+SCH0); p.evaluate("go('home')"); p.evaluate("ordC().then(()=>mkLoad())"); p.wait_for_timeout(900); s=nb(p.inner_text('#hMkt'))
        T(f'{w} px, Accueil : DAX et DJ fermés jusqu’à lundi, BTC en pause dans 10 min',s=='DAX ouvre lun. 1 h 05 DJ ouvre lun. 0 h 05 BTC pause 22 h 55',s)
        T('… tout tient, rien n’est coupé',p.evaluate("[...document.querySelectorAll('#hMkt small')].every(x=>{const r=document.createRange();r.selectNodeContents(x);return r.getBoundingClientRect().right<=x.parentElement.getBoundingClientRect().right+.5})&&document.documentElement.scrollWidth<=innerWidth"))
        p.screenshot(path=f'horaires-accueil-{w}.png'); p.tap('[data-mk]'); p.wait_for_timeout(600); s=nb(p.inner_text('.mk')); L=p.evaluate("[...document.querySelectorAll('.mk-r')].map(x=>x.innerText)"); L=[nb(x) for x in L]
        T('feuille, aujourd’hui : BTC comme sur sa photo','Ouvert, pause à 22 h 55 (dans 10 min)' in L[2] and '0 h → 22 h 55' in L[2] and '23 h 05 → minuit' in L[2],L); T('… DAX fermé pour le Nouvel an, et la reprise','Fermé toute la journée Nouvel an' in L[0] and 'ouvre lun. 1 h 05' in L[0],L)
        T('… la maintenance de demain, BTC seulement','sam. 2 janv. 7 h → 12 h BTC Maintenance' in s,s); T('… une fermeture à moitié : DJ le 18 janvier, dès 19 h','lun. 18 janv. 19 h → 22 h 55 DJ Martin Luther King' in s,s)
        T('… ce qui dure déjà toute la journée n’est pas redit','1er janv.' not in s,s)
        T('… touches de 40 px au moins, rien ne dépasse',p.evaluate("[...document.querySelectorAll('.mks button')].every(x=>x.getBoundingClientRect().height>=38)&&document.querySelector('.mks .nx-p').scrollWidth<=innerWidth")); p.screenshot(path=f'horaires-feuille-{w}.png')
        Y="Math.round(document.querySelector('.mk-d').getBoundingClientRect().top)"; y=p.evaluate(Y); p.tap('[data-mk-d="1"]'); p.wait_for_timeout(250); T('changer de jour : rien ne bouge sous le doigt',p.evaluate(Y)==y,(y,p.evaluate(Y))); L=[nb(x) for x in p.evaluate("[...document.querySelectorAll('.mk-r')].map(x=>x.innerText)")]; T('demain : BTC coupé de 7 h à 12 h','0 h → 7 h 12 h → 22 h 55 23 h 05 → minuit Maintenance' in L[2] and L[0]=='DAX Fermé toute la journée',L); p.screenshot(path=f'horaires-demain-{w}.png')
        p.tap('[data-mk-d="3"]'); p.wait_for_timeout(250); L=[nb(x) for x in p.evaluate("[...document.querySelectorAll('.mk-r')].map(x=>x.innerText)")]; T('lundi : les heures de chacun',L[0]=='DAX 1 h 05 → 22 h' and L[1]=='DJ 0 h 05 → 22 h 55',L)
        p.go_back(); p.wait_for_timeout(500); T('geste « retour » : la feuille se ferme, on reste sur l’Accueil',p.evaluate("!document.querySelector('.nxs')&&curPage==='home'")); T('aucune erreur',not e,e)
        if w==412:
            N=lambda t,i='BTC':p.evaluate("([i,t])=>{const s=mkNow(mkGet(i),new Date(t).getTime());return [s.on,s.t?new Date(s.t).toLocaleString('sv').slice(0,16):null,s.why,!!s.pause]}",[i,t])
            T('BTC à 21 h : la maintenance de demain compte, pas la pause',N('2027-01-01T21:00')==[True,'2027-01-02 07:00','Maintenance',False],N('2027-01-01T21:00')); T('… pendant la pause',N('2027-01-01T23:00')==[False,'2027-01-01 23:05','',False],N('2027-01-01T23:00')); T('… pendant la maintenance',N('2027-01-02T09:00')==[False,'2027-01-02 12:00','Maintenance',False],N('2027-01-02T09:00')); T('… un jour normal : ouvert, rien à dire',N('2027-01-05T12:00')==[True,None,'',False],N('2027-01-05T12:00'))
            T('à la seconde près, ouverture et fermeture du DAX',[N(x,'DAX')[0] for x in('2027-01-04T01:04:59','2027-01-04T01:05:00','2027-01-04T21:59:59','2027-01-04T22:00:00')]==[False,True,True,False])
            a=p.evaluate("()=>{const x=mkGet('DAX'),y={...x,tz:'America/New_York',H:[],S:x.S.map(([a,b])=>[a-7*3600,b-7*3600])},f=(z,d)=>{const t=new Date(d+'T00:00').getTime();return mkOpen(z,t,t+864e5).map(q=>q.map(u=>mkHM(u)).join('-')).join()};return [f(y,'2027-03-10'),f(y,'2027-03-16'),f(y,'2027-03-30')]}"); T('changement d’heure : un fuseau américain glisse d’une heure entre le 14 et le 28 mars, puis revient',nb(a[0])==nb(a[2]) and nb(a[1])!=nb(a[0]),a)
            a=p.evaluate("()=>{const x=mkGet('BTC'),y={...x,tz:'UTC',S:[0,1,2,3,4,5,6].map(k=>[((k+6)%7)*86400+22*3600+300,k*86400+21*3600+3300])},t=new Date('2027-01-01T00:00').getTime();const J=z=>JSON.stringify(mkOpen({...z,H:[]},t,t+14*864e5));return J(x)===J(y)}"); T('séance à cheval sur la fin de la semaine : mêmes heures',a)
            a=p.evaluate("()=>{const t=new Date('2027-01-01T00:00').getTime(),s=lnSym('BTC');let n=0;for(let i=0;i<14*24*4;i++){const u=t+i*9e5,o=mkSched(mkGet('BTC'),u,u+9e5).reduce((a,[x,y])=>a+y-x,0);if(Math.abs(o-lnSchedMs(u,u+9e5,'BTC'))>1)n++}return [n,!!(s&&s.sched)]}"); T('mêmes heures que celles du graphique et des ordres, quart d’heure par quart d’heure',a==[0,True],a)
            p.evaluate("()=>{const r=ordC;ordC=async()=>{throw Error('coupé')};CT.mkH.at=Date.now()-3*36e5;mkShow()}"); p.wait_for_timeout(500); s=nb(p.inner_text('.mk')); T('réseau coupé : les derniers horaires restent, et c’est dit','cTrader ne répond pas : horaires lus à 19 h 45' in s and '0 h → 22 h 55' in s,s[-200:])
        ctx.close()
    ctx,p,e=opened(b,'calme',412,892,"\n"+SCH0); p.evaluate("ordC().then(()=>mkLoad())"); p.wait_for_timeout(700); a=p.evaluate("CT_PER.includes('mkH')&&Object.keys(CT.mkH.L).join()"); T('gardés par compte, les trois marchés',a=='DAX,DJ,BTC',a); ctx.close()
    ctx,p,e=opened(b,'calme'); p.evaluate("go('home')"); p.evaluate("ordC().then(()=>mkLoad())"); p.wait_for_timeout(900); T('courtier sans horaires : rien sur l’Accueil',p.evaluate("$('hMkt').innerHTML===''&&$('hMkt').offsetHeight===0")); T('aucune erreur (sans horaires)',not e,e); ctx.close()
    b.close()
print(sum(R),'/',len(R)); sys.exit(0 if all(R) else 1)
