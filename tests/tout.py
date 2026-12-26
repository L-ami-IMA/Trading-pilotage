"""Lance tous les essais l'un après l'autre et résume. Usage : python3 tests/tout.py [nom ...]   (environ 9 min)"""
import re,subprocess,sys,os
ICI=os.path.dirname(os.path.abspath(__file__)); noms=sys.argv[1:] or ['accueil','plan','preparer','idees','entretien','paroles','confrontation','comportement','journal','arret','onglets','relire','visionneuse','fiabilite','suiveur','origine','regard','mise','couleurs','historique','plein','film','memoire','evolution','ordres','editeur','photo','auto','pouce','rond','multi','plusieurs','exposition','reserve','robot6','visuel','cote','notes','deux','reprise','traces','ligne','respiration','robot4','garde','feries','pannes','calculs','reglages','robot','publication']
def rate(r,L): # un échec doit se voir : plantage, ligne « ✗ », « échecs 1 », « 97/99 »
    t=L[-1] if L else ''; a=re.search(r'échecs (\d+)',t); b=re.fullmatch(r'\s*(\d+) ?/ ?(\d+)\s*',t)
    return bool(r.returncode or not L or any('✗' in l or 'PAGEERR' in l for l in L) or (a and int(a[1])) or (b and b[1]!=b[2]))
KO=[]
for n in noms:
    r=subprocess.run([sys.executable,os.path.join(ICI,n+'.py')],capture_output=True,text=True); L=[l for l in r.stdout.splitlines() if l.strip()]; x=rate(r,L); x and KO.append(n)
    print('==',n,'' if r.returncode==0 else '(PLANTAGE)','<<< ÉCHEC' if x else ''); [print('  ',l[:200]) for l in L if any(k in l for k in ('✗','ECHEC','PAGEERR'))]; print('  ',L[-1][:200] if L else r.stderr[-400:]); r.returncode and print(r.stderr[-600:])
print('\nTOUT PASSE' if not KO else '\nÀ REGARDER : '+', '.join(KO)); sys.exit(1 if KO else 0)
