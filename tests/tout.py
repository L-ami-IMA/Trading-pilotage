"""Lance les essais l'un après l'autre et résume. Usage : python3 tests/tout.py [nom ...]
Sans nom = tous (environ 45 min d'affilée ; GitHub les répartit et les lance à chaque envoi, voir .github/workflows/essais.yml).
grille1 … grille9 : la grille complète de coherence.py, en neuf parts (environ 10 min chacune, GitHub les fait).
ENCORE=1 : un essai raté est refait une fois ; s'il passe alors, il est dit « instable »."""
import re,subprocess,sys,os,time
ICI=os.path.dirname(os.path.abspath(__file__)); noms=sys.argv[1:] or ['accueil','horaires','plan','preparer','etapes','ecrire','retour','vie','raison','bloque','faits','niveau','tete','neutre','enchaine','large','tourne','portee','retournement','idees','matin','effacer','montrer','silhouettes','vite','suivre','entretien','paroles','confrontation','aide','comportement','journal','fil','arret','onglets','relire','visionneuse','fiabilite','vrai','vrai2','ordhasard','accord','retrouver','titre','suiveur','quisuit','origine','filmdirect','suitesuiveur','regard','risque','prixfixe','coherence','mise','couleurs','historique','ranger','longueur','biseau','fin','plein','aise','lire','marche','etatsgraph','doigts','film','memoire','evolution','ftmo','etats','cadre','depart','ordres','gains','scalp','editeur','photo','lecture','zoom','auto','pouce','rond','multi','plusieurs','exposition','reserve','robot6','robot10','robot11','visuel','coupe','cote','notes','notetrait','deux','reprise','traces','securite','ligne','respiration','robot4','garde','feries','pannes','calculs','reglages','robot','publication']
def rate(r,L): # un échec doit se voir : plantage, ligne « ✗ », « échecs 1 », « 97/99 »
    t=L[-1] if L else ''; a=re.search(r'échecs (\d+)',t); b=re.fullmatch(r'\s*(\d+) ?/ ?(\d+)\s*',t)
    return bool(r.returncode or not L or any('✗' in l or 'PAGEERR' in l for l in L) or (a and int(a[1])) or (b and b[1]!=b[2]))
def lance(n):
    t=time.time(); g=re.fullmatch(r'grille(\d)',n); r=subprocess.run([sys.executable,os.path.join(ICI,('coherence' if g else n)+'.py'),*(['grille',g[1],'9'] if g else [])],capture_output=True,text=True); L=[l for l in r.stdout.splitlines() if l.strip()]; x=rate(r,L)
    print('==',n,f'({time.time()-t:.0f} s)','' if r.returncode==0 else '(PLANTAGE)','<<< ÉCHEC' if x else ''); [print('  ',l[:200]) for l in L if any(k in l for k in ('✗','ECHEC','PAGEERR'))]; print('  ',L[-1][:200] if L else r.stderr[-400:]); r.returncode and print(r.stderr[-600:]); sys.stdout.flush()
    if x and os.environ.get('GITHUB_ACTIONS'): # le détail se lit aussi sans ouvrir le journal
        d='%0A'.join(l[:700].replace('%','%25') for l in L if any(k in l for k in ('✗','ECHEC','PAGEERR'))) or (L[-1][:300] if L else '')+' '+r.stderr[-600:].replace('%','%25').replace('\n','%0A'); print(f'::error title={n}::{d}')
    return x
KO=[]; INST=[]
for n in noms:
    if not lance(n): continue
    if os.environ.get('ENCORE')=='1' and not lance(n): INST.append(n)
    else: KO.append(n)
fin='\n'.join(filter(None,['Instable (passe au 2e essai) : '+', '.join(INST) if INST else '','TOUT PASSE' if not KO else 'À REGARDER : '+', '.join(KO)])); print('\n'+fin)
if os.environ.get('GITHUB_STEP_SUMMARY'): open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8').write(('✅ ' if not KO else '❌ ')+fin.replace('\n','  \n')+'  \n\n'+', '.join(noms)+'\n')
sys.exit(1 if KO else 0)
