import base,shutil,subprocess
from base import *
"""Génère la version en service dans une COPIE (/tmp/pub) et ouvre ses écrans. Ne publie rien."""
shutil.rmtree('/tmp/pub',ignore_errors=True); shutil.copytree(DEPOT,'/tmp/pub',ignore=shutil.ignore_patterns('.git')); print(subprocess.check_output(['python3','outils/publier-beta.py'],cwd='/tmp/pub',text=True).strip())
class R(Q):
    def __init__(s,*a,**k): http.server.SimpleHTTPRequestHandler.__init__(s,*a,directory='/tmp/pub',**k)
srv2=http.server.ThreadingHTTPServer(('127.0.0.1',0),R); threading.Thread(target=srv2.serve_forever,daemon=True).start(); base.PORT=srv2.server_port
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx,p,e=base.opened(b,'plein',root='')
    for g in ('home','prepare','exec','journal','evolution','backup','analyses','activation','home'):
        p.evaluate(f"go('{g}')"); p.wait_for_timeout(300); print(g,p.locator('#'+g).is_visible(),end=' ')
    print('\nerreurs',e,p.locator('.hd').count())
