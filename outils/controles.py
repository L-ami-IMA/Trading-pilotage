#!/usr/bin/env python3
"""Contrôles rapides (moins de 2 min), lancés par GitHub à chaque envoi et à la main : python3 outils/controles.py
Code lisible par le navigateur, fichiers bien branchés, version en service complète, aucune clé dans le dépôt public."""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
lire = lambda f: open(f, encoding='utf-8').read()
KO = []

def T(nom, defauts):
    defauts = [d for d in defauts if d]
    print(('OK     ' if not defauts else 'ECHEC  ') + nom); [print('       ', str(d)[:300]) for d in defauts[:8]]
    if defauts: KO.append(nom)

def syntaxe(dossier):
    for f in sorted(os.listdir(dossier)):
        if f.endswith('.js'):
            r = subprocess.run(['node', '--check', os.path.join(dossier, f)], capture_output=True, text=True)
            if r.returncode: yield f'{dossier}/{f} : ' + ' '.join(r.stderr.split()[:30])

def branches(html, dossier):
    """chaque fichier js a sa ligne dans la page, une seule fois, dans l'ordre des numéros"""
    vus = [os.path.basename(s.split('?')[0]) for s in re.findall(r'<script[^>]+src="([^"]*js/[^"]+)"', lire(html))]
    la = sorted(f for f in os.listdir(dossier) if f.endswith('.js'))
    yield from (f'{f} : pas dans {html}' for f in la if f not in vus)
    yield from (f'{f} : dans {html}, mais le fichier manque' for f in vus if f not in la)
    if sorted(vus) != vus: yield f'{html} : fichiers pas dans l’ordre'
    if len(set(vus)) != len(vus): yield f'{html} : un fichier chargé deux fois'

def en_service():
    """la version en service se suffit : tout ce que sw.js garde pour le hors-ligne existe, et rien n'y manque"""
    m = re.search(r'const FILES = (\[.*?\]);', lire('sw.js'), re.S)
    if not m: yield 'sw.js : liste des fichiers introuvable'; return
    L = [x for x in re.findall(r"'([^']+)'", m[1])]
    yield from (f'sw.js cite {x}, absent' for x in L if x != './' and not os.path.exists(x))
    yield from (f'js/{f} : oublié dans sw.js' for f in os.listdir('js') if f'./js/{f}' not in L)
    if os.path.isdir('guide'): yield from (f'{d}/{f} : oublié dans sw.js' for d, _, F in os.walk('guide') for f in F if f'./{d}/{f}' not in L)
    try: M = json.loads(lire('manifest.webmanifest'))
    except ValueError as e: yield f'manifeste illisible : {e}'; return
    if M.get('orientation') != 'portrait': yield 'manifest.webmanifest : le téléphone doit rester en portrait'
    if os.path.exists('manifest-tablette.webmanifest') and json.loads(lire('manifest-tablette.webmanifest')) != {k: v for k, v in M.items() if k != 'orientation'}: yield 'manifest-tablette.webmanifest : autre chose que « orientation » diffère (republier)'
    yield from (f'icône absente : {i["src"]}' for i in M.get('icons', []) if not os.path.exists(i['src'].lstrip('./')))

CLE = re.compile(r'''(?i)["']?\b(tok|rtok|csec|access_?token|refresh_?token|client_?secret|secret|password|api_?key)["']?\s*[:=]\s*["']([\w\-./+]{24,})["']''')
CONNUES = re.compile(r'gh[pousr]_\w{30,}|github_pat_\w{30,}|sk-[\w-]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY')
def cles():
    for f in subprocess.check_output(['git', 'ls-files', '-z'], text=True).split('\0'):
        if not f or not os.path.exists(f) or f.endswith(('.png', '.jpg')): continue
        for n, l in enumerate(lire(f).split('\n'), 1):
            if CLE.search(l) or CONNUES.search(l): yield f'{f}, ligne {n}' # jamais la clé elle-même : ce journal est public

def barriere(page, js, css=None):
    """la page n'exécute que ses fichiers (92-securite.js) : un onclick="…" y serait muet, et la protection ne doit jamais disparaître sans bruit"""
    h = lire(page)
    if not re.search(r"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self'[^;]*; ", h) or re.search(r"script-src[^;]*unsafe", h): yield f'{page} : protection absente ou affaiblie'
    for f in [page] + [f'{js}/{x}' for x in sorted(os.listdir(js))]:
        for n, l in enumerate(lire(f).split('\n'), 1):
            if re.search(r'<[a-z][^>]*\son[a-z]+=\\?["\']', l): yield f'{f}, ligne {n} : attribut on…="", mettre data-do'

def fusion():
    """une fusion à moitié faite : node ne lit pas les feuilles de style, elles passaient avec les deux versions dedans (29/12)"""
    for f in subprocess.check_output(['git', 'ls-files', '-z'], text=True).split('\0'):
        if not f or not os.path.exists(f) or f.endswith(('.png', '.jpg')): continue
        for n, l in enumerate(lire(f).split('\n'), 1):
            if re.match(r'(<{7}|>{7}) |={7}$', l): yield f'{f}, ligne {n}'

def accolades(*F):
    for f in F:
        c = re.sub(r'"[^"\n]*"|\'[^\'\n]*\'', '', re.sub(r'/\*.*?\*/', '', lire(f), flags=re.S)); o, k = c.count('{'), c.count('}')
        if o != k: yield f'{f} : {o} accolades ouvertes, {k} fermées'

def node(f):
    r = subprocess.run(['node', f], capture_output=True, text=True)
    return [' / '.join((r.stdout + r.stderr).strip().split('\n')[-3:])] if r.returncode or 'ECHEC' in r.stdout else []

T('code de la bêta lisible', syntaxe('beta/js')); T('code en service lisible', syntaxe('js')); T('robot imité lisible', syntaxe('robot'))
T('bêta : tous les fichiers branchés', branches('beta/index.html', 'beta/js')); T('en service : tous les fichiers branchés', branches('index.html', 'js'))
T('version en service complète', en_service()); T('aucune clé dans le dépôt', cles()); T('bêta : rien d’autre que ses fichiers ne s’exécute', barriere('beta/index.html', 'beta/js')); T('en service : rien d’autre que ses fichiers ne s’exécute', barriere('index.html', 'js'))
T('aucune fusion à moitié faite', fusion()); T('feuilles de style bien fermées', accolades(*[d + f for d in ('beta/css/', 'css/') for f in sorted(os.listdir(d)) if f.endswith('.css')]))
T('aucun nom déclaré deux fois', node('tests/noms.js')); T('second regard : calcul', node('tests/zones.js'))
T('CLAUDE.md sous 200 lignes', [f'{n} lignes' for n in [lire('CLAUDE.md').count('\n')] if n >= 200])
print('\nTOUT PASSE' if not KO else '\nÀ REGARDER : ' + ', '.join(KO)); sys.exit(1 if KO else 0)
