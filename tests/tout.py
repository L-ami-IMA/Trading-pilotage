"""Lance tous les essais l'un après l'autre et résume. Usage : python3 tests/tout.py [nom ...]   (environ 9 min)"""
import subprocess,sys,os
ICI=os.path.dirname(os.path.abspath(__file__)); noms=sys.argv[1:] or ['accueil','plan','preparer','idees','entretien','paroles','confrontation','comportement','journal','arret','onglets','fiabilite','suiveur','origine','regard','mise','couleurs','historique','plein','film','memoire','evolution','ordres','editeur','photo','auto','pouce','rond','multi','deux','reprise','traces','ligne','respiration','robot4','garde','feries','pannes','calculs','reglages','robot','publication']
for n in noms:
    r=subprocess.run([sys.executable,os.path.join(ICI,n+'.py')],capture_output=True,text=True); L=[l for l in r.stdout.splitlines() if l.strip()]
    print('==',n,'' if r.returncode==0 else '(PLANTAGE)'); [print('  ',l[:200]) for l in L if any(k in l for k in ('✗','ECHEC','PAGEERR'))]; print('  ',L[-1][:200] if L else r.stderr[-400:]); r.returncode and print(r.stderr[-600:])
