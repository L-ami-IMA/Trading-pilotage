"""Ce que les refontes ont enlevé : compare la version en service (racine, 20/12) et la bêta. Lecture seule.
   Une fonction absente n'est pas forcément une perte (elle a pu être remplacée) : chaque ligne se vérifie à l'écran."""
import re, glob, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
lire = lambda d: ''.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(d + 'js/*.js'))) + open(d + 'index.html', encoding='utf-8').read()
A, B = lire(''), lire('beta/')
fn = lambda s: set(re.findall(r'(?:^|\n)(?:async )?function (\w+)', s)) | set(re.findall(r'(?:^|\n)(?:const|let|var) (\w+) = (?:async )?(?:\([^)\n]*\)|\w+) =>', s))
ids = lambda s: set(re.findall(r'\bid="([\w-]+)"', s))
nb = lambda f, s: len(re.findall(r'(?<![\w$])' + re.escape(f) + r'(?![\w$])', s))
a, b = fn(A), fn(B)
print('FONCTIONS DISPARUES :', ' '.join(sorted(a - b)))
print('\nENCORE LÀ, MOINS UTILISÉES :', ' '.join(f'{f}({nb(f, A)}→{nb(f, B)})' for f in sorted(a & b) if nb(f, B) < nb(f, A)))
print('\nZONES D’ÉCRAN DISPARUES (hors ancien écran Exécutée) :', ' '.join(i for i in sorted(ids(A) - ids(B)) if not re.match(r'x[A-Z]', i)))
