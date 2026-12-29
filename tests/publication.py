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
    for g in ('home','prepare','journal','evolution','backup','analyses','activation','home'):
        p.evaluate(f"go('{g}')"); p.wait_for_timeout(300); print(g,p.locator('#'+g).is_visible(),end=' ')
    print('\nerreurs',e,p.locator('.hd').count()); ctx.close()
    # la tablette tourne, le téléphone jamais : chacun sa fiche d'installation, pour la même appli
    ko=[]
    for w,h,t in ((448,998,0),(998,448,0),(412,915,0),(360,640,0),(538,1196,0),(720,1152,1),(1152,720,1),(551,720,1),(800,1280,1),(820,1180,1),(744,1133,1),(1920,1080,1)):
        c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h}); q=c.new_page(); q.goto(f'http://127.0.0.1:{base.PORT}/'); q.wait_for_timeout(250)
        m=q.evaluate("async()=>{const u=document.querySelector('link[rel=manifest]').href,j=await(await fetch(u)).json(),a=x=>new URL(x,u).href;return [document.querySelectorAll('link[rel=manifest]').length,j.orientation||'libre',a(j.start_url),a(j.scope),j.id,j.display]}"); r=c.new_cdp_session(q).send('Page.getAppManifest')
        U=f'http://127.0.0.1:{base.PORT}/'
        if m!=[1,'libre' if t else 'portrait',U,U,'./','standalone'] or r['errors'] or r['url'].endswith('tablette.webmanifest')!=bool(t): ko.append((w,h,m,r['url'],r['errors']))
        c.close()
    print('fiche d’installation : téléphone en portrait, tablette libre',ko or 'OK')
    if ko: raise SystemExit(1)
