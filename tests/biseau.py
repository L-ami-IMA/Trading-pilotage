"""Un ordre sur le bord d'un biseau RACCOURCI (29/12, 20 h 11, « ça ne faisait pas un bug avec le passage d'ordre ? »).
Le même marché rejoué minute par minute (`marche.js`) : biseau entier, coupé AVANT le prix d'aujourd'hui, coupé PENDANT l'attente. Appli seule, appli + robot, robot seul puis appli rouverte : même entrée, même stop, même sortie.
Puis la vraie fin d'une ligne : la pointe (ou le bout d'une oblique) passe pendant qu'on attend, ou pendant la position."""
import os
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'coherence.py'),encoding='utf-8').read().split("if __name__!='__main__'")[0]; exec(_s); R.clear()
# arme par le vrai ticket, avec les vraies fonctions du doigt : bord touché = entrée (lnBind), autre bord touché = stop (lkSet)
ARMT="""async o=>{const L=SIM.L0,d=o.dir,H=36e5,n=Date.now(),D=o.D||40,sa=o.sa||0,sb=o.sb===undefined?sa+4:o.sb,at=new Date(n-9*H).toISOString(),q=(h,s,g)=>({t:n-h*H,p:L-d*(g+h*s)});
 ordOpen({inst:'DAX',fresh:true});for(let i=0;i<40&&!(OT&&OT.spec&&ordQuote(OT.spec.id).ask>0);i++){SIM.push();await SIM.sleep(25)}
 CV.inst='DAX';await cvDrLoad();const t=o.seg?{id:'bz',type:'seg',ut:'H1',at,ext:0,kb:o.seg,a:q(6,sa,0),b:q(3,sa,0)}:{id:'bz',type:'tri',ut:'H1',at,a:q(6,sa,0),b:q(3,sa,0),c:q(6,sb,D),d:q(3,sb,D)};if(o.cut!==undefined)t.t1=n+o.cut*6e4;if(o.st)t.st=o.st;cvDrSet([...cvDrList(),t,...(o.hz?[{id:'hz',type:'h',ut:'H1',at,a:{t:n-6*H,p:L}}]:[])]);
 const T=OT;T.side=d;T.lot='1';T.exit=o.exit||{m:'tp',d:1,be:1,at:2};T.sf={pl:'tri',re:'rej',me:'chart'};
 if(o.k==='px'){T.type='px';T.price=String(L);T.tp=String(L+d*80)}else lnBind(T,lnFind(o.hz?'hz':o.seg?'bz':'bz#0',cvDrList(),'DAX'));T.side=d;if(T.ln){T.ln.kind=o.k;T.ln.me=1;T.ln.ut='M5';T.ln.slD=String(D);T.ln.tpD='80'}
 if(!o.seg&&!o.nosl&&!lkSet(T,'sl',lnFind('bz#1',cvDrList(),'DAX')))return {miss:['stop refusé']};
 const X=ordState(T);if(X.miss.length)return {miss:X.miss};await ordSend();for(let i=0;i<60&&OT&&OT.state==='sending';i++)await SIM.sleep(25);const r={st:OT&&OT.state,err:OT&&OT.errMsg};try{ordClose()}catch(e){}await SIM.sleep(60);return r}"""
CON=[[0,30],[12,0],[14,-3],[40,60],[60,90],[70,90]]; PRO=[[0,-30],[6,-30],[7,12],[20,12],[26,-3],[60,95],[70,95]]; PER=[[0,30],[12,0],[14,-3],[30,20],[50,20],[60,-70],[66,-70]]
CAS=[('contact',{'k':'touch','pts':CON}),('contact, puis le stop',{'k':'touch','pts':PER}),('cassure',{'k':'break','pts':PRO}),('retour',{'k':'retest','pts':PRO}),('prix fixe, stop sur le bord',{'k':'px','pts':CON}),('contact, BE puis suiveur',{'k':'touch','pts':CON+[[84,-10],[88,-10]],'exit':{'m':'betrail','d':1,'be':1,'at':1.5}})]
if __name__!='__main__': raise SystemExit
PART=[int(x) for x in sys.argv[1:3]] if len(sys.argv)>2 else [1,1]; TOUT=len(sys.argv)>2 # `biseau.py 1 6` … `6 6` : tout, en six parts ; sans rien : un sens sur deux, coupé avant seulement (10 min)
SEUL=os.environ.get("SEUL")
# la ligne finit pour de vrai : pointe du biseau (deux bords qui se croisent) ou bout d'une oblique, 20 min après l'armement ; le prix n'arrive qu'après
TARD=[[0,30],[28,30],[34,-3],[45,60],[55,90]]; AVT=[[0,30],[12,0],[14,-3],[30,30],[55,40],[60,95],[66,95]]
D1=('Ton biseau est fini : entrée désactivée','Ton triangle est fini : entrée désactivée') # deux bords d'inclinaison très différente = triangle
FIN=[('pointe passée pendant l’attente',{'k':'touch','nosl':1,'sa':3,'sb':123,'pts':TARD},D1),('entrée ailleurs, stop sur le biseau fini',{'k':'touch','hz':1,'sa':3,'sb':123,'pts':TARD},D1),('prix fixe, stop sur le biseau fini',{'k':'px','sa':3,'sb':123,'pts':TARD},''),
 ('entrée ailleurs, stop sur un biseau qui finit dans 1 h 20',{'k':'touch','hz':1,'sa':3,'sb':33,'pts':[[0,30],[82,30],[88,-3],[100,90],[105,90]]},D1),
 ('stop sur un biseau, le prix arrive 10 min avant sa fin',{'k':'touch','hz':1,'sa':3,'sb':33,'pts':[[0,30],[66,30],[70,-3],[90,90],[95,90]],'back':85},'IN'),('robot v9, stop sur un biseau qui finit dans 1 h 20',{'k':'touch','hz':1,'sa':3,'sb':33,'js':'window.__RB_V9=1;','pts':[[0,30],[66,30],[70,-3],[90,90],[95,90]],'back':85},D1),
 ('oblique courte, le prix arrive après son bout',{'k':'touch','seg':2+20/180,'sa':3,'pts':TARD},'IN'),('oblique courte, cassure après son bout',{'k':'break','seg':2+10/180,'sa':3,'pts':[[0,-30],[14,-30],[17,12],[40,12],[55,95]]},'IN'),
 ('pointe passée en position',{'k':'touch','sa':3,'sb':59,'pts':AVT},'POS'),('pointe passée en position, suiveur',{'k':'touch','sa':3,'sb':59,'pts':AVT[:4]+[[45,60],[60,120],[75,60],[80,60]],'exit':{'m':'betrail','d':1,'be':1,'at':1.5}},'TR')] # sb 59 : pointe à + 43 min
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); J=[]
    for nom,o in CAS:
        for d in ((1,-1) if TOUT else (1-2*(CAS.index((nom,o))%2),)):
            for ex in ('a','ra','rf'): J.append((nom,o,d,ex,0))
    for k,(nom,o,att) in enumerate(FIN):
        for d in ((1,-1) if TOUT else (1-2*(k%2),)):
            for ex in (('ra','rf') if 'js' in o else ('a','ra','rf')+(('f',) if o['k']=='px' else ())): J.append((nom,o,d,ex,att)) # f : ni appli ni robot, c'est cTrader qui retire
    if SEUL: J=[j for j in J if SEUL in j[0]]
    for i,(nom,o,d,ex,fin) in enumerate(J):
        if i%PART[1]!=PART[0]-1: continue
        N=f"{nom} ({'achat' if d>0 else 'vente'}, {ex})"
        if fin==0:
            V={c:joue(b,{**o,'dir':d,'sa':3,'sb':9,'back':45,**({} if c=='entier' else {'cut':-120 if c=='avant' else 8})},ex) for c in (('entier','avant','pendant') if TOUT else ('entier','avant'))}; E=V['entier']['ev']
            T(f'{N} : raccourci ou non, pareil',E and E[0][0]=='IN' and E[-1][0]=='OUT' and all(v['ev']==E or pareil(v['ev'],E) for v in V.values()) and all(v['arm'].get('st')=='done' and not v['err'] and not v['ord'] for v in V.values()),{k:(v['ev'],v['arm'],v['st'],v['err'],v['ord']) for k,v in V.items()}); continue
        cuts=(None,) if o.get('seg') else (None,-120); V=[joue(b,{'back':45,**o,'dir':d,**({} if c is None else {'cut':c})},ex) for c in cuts]
        for c,r in zip(cuts,V):
            M=N+('' if c is None else ', raccourci'); E=r['ev']
            S=[x[2] for x in E if x[0]=='SL' and x[2] is not None]
            if fin=='POS': T(M+' : le stop reste au dernier endroit de sa ligne, la position vit jusqu’à son objectif',E and E[0][0]=='IN' and E[-1][0]=='OUT' and E[-1][3]=='tp' and S==sorted(S) and all(x[1]<=46 for x in E if x[0]=='SL') and not r['err'] and not r['ord'],r)
            elif fin=='TR': T(M+' : le suiveur continue après la pointe',E and E[0][0]=='IN' and E[-1][0]=='OUT' and E[-1][2]>60 and S==sorted(S) and any(x[-1]=='tr' for x in E if x[0]=='SL') and not r['err'] and not r['ord'],r)
            elif fin=='IN': T(M+' : elle continue, l’ordre part sur sa ligne',E and E[0][0]=='IN' and E[0][1]>20-5*(o['k']=='break') and E[-1][0]=='OUT' and E[-1][3]=='tp' and not r['err'] and not r['ord'],r)
            else: T(M+' : désactivée, rien ne part, et c’est dit',E==[] and (not fin or r['st'] and r['st'][0][0]=='expired' and r['st'][0][1] in fin) and not r['ord'] and not r['err'],r)
    b.close()
print(sum(R),'/',len(R))
