"""Base commune des essais : sert le dépôt, ouvre la bêta dans un Chrome sans tête (tactile, 412 x 915) avec le faux cTrader et des données inventées.
Les images produites vont dans SORTIE (/tmp/essais), jamais dans le dépôt."""
import sys,json,os,time
ICI=os.path.dirname(os.path.abspath(__file__)); DEPOT=os.path.dirname(ICI); SORTIE='/tmp/essais'
os.makedirs(SORTIE,exist_ok=True); os.chdir(SORTIE)
lire=lambda n:open(os.path.join(ICI,n),encoding='utf-8').read()
from playwright.sync_api import sync_playwright, Page, Error as PWErr, TimeoutError as PWTard
# La page n'exécute que ses fichiers (92-securite.js) : l'attente de Playwright fabrique du code dans la page, elle y est refusée. Même attente, par evaluate ; jamais bypass_csp, qui cacherait une vraie panne.
def _attend(p,f,*,arg=None,timeout=30000,polling=None):
    fin=time.monotonic()+(timeout or 1e9)/1000
    while True:
        try: v=p.evaluate(f,arg)
        except PWErr as x:
            if 'context was destroyed' not in str(x) and 'navigat' not in str(x): raise
            v=None
        if v: return v
        if time.monotonic()>fin: raise PWTard(f'attendu {timeout} ms : {f}')
        p.wait_for_timeout(30)
Page.wait_for_function=_attend
import http.server,threading
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=DEPOT,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); PORT=srv.server_port
threading.Thread(target=srv.serve_forever,daemon=True).start()
FK=lire('faux-ctrader.js'); SEED=lire('donnees.js')
# L'HEURE DES ESSAIS EST FIXE : un mercredi à 15 h 10, marché ouvert. Avant, les prix inventés et les horaires suivaient l'heure réelle : échecs la nuit et le week-end, sans défaut dans l'appli.
# QUAND=maintenant : la vraie heure (utile pour chercher un défaut lié à l'heure). QUAND=2026-12-24T23:50 : ce moment-là, heure de Paris. DECAL=-10 : la vraie heure moins 10 h.
import datetime,zoneinfo
PARIS=zoneinfo.ZoneInfo('Europe/Paris'); FIXE='2026-12-16T15:10'
_ici=datetime.datetime.now(PARIS); DECAL=float(os.environ.get('DECAL') or 0); QUAND=os.environ.get('QUAND') or ('maintenant' if DECAL else FIXE)
ECART=int(DECAL*36e5) if QUAND=='maintenant' else round((datetime.datetime.fromisoformat(QUAND).replace(tzinfo=PARIS).timestamp()-_ici.timestamp())*1000)
# juste après minuit, « il y a 40 min » tombe la veille et fausse les essais : on se place alors en fin d'après-midi
FUSEAU='America/New_York' if (_ici+datetime.timedelta(milliseconds=ECART)).astimezone(PARIS).hour<6 else 'Europe/Paris'
def horloge(ctx): # à poser sur tout contexte ouvert sans opened() : toutes ses pages ont la même heure
    if ECART: ctx.add_init_script("(()=>{const D=Date,k=%d;class F extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+k)}static now(){return D.now()+k}}window.Date=F})()"%ECART)
    return ctx
# TAILLE=720x1081 : les essais écrits pour le téléphone (412 x 915) rejoués à la taille de sa tablette. Un échec n'est pas forcément un défaut : certains visent un point de l'écran du téléphone.
TAILLE=tuple(map(int,(os.environ.get('TAILLE') or '412x915').split('x')))
def opened(b,sc,w=412,h=915,extra='',root='beta/'):
    if (w,h)==(412,915): w,h=TAILLE
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,service_workers='block',locale='fr-FR',timezone_id=FUSEAU,permissions=[])
    horloge(ctx); p=ctx.new_page(); errs=[]
    p.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); p.on('console',lambda m:errs.append(m.text) if m.type in('error',) else None)
    url=f'http://127.0.0.1:{PORT}/{root}'
    p.add_init_script("try{window.__SC=JSON.parse(sessionStorage.__sc||'{}')}catch(e){}\n"+FK+extra)
    p.goto(url); p.wait_for_timeout(500)
    p.evaluate(SEED)
    p.evaluate("""async sc=>{const s=mkSeed(sc);sessionStorage.__sc=JSON.stringify({fk:s.fk});for(const t of s.T)await dbPut('trades',t);for(const a of s.A)await dbPut('analyses',a);await dbPut('meta',s.set);if(s.ct)await dbPut('meta',s.ct);}""",sc)
    p.reload(); p.wait_for_timeout(1800)
    return ctx,p,errs
def sans_feuille(f): # « Ton scénario » s'écrit dans la page, même quand cTrader est là
    return lambda b,sc,w=412,h=915,extra='',root='beta/': f(b,sc,w,h,extra+"\naddEventListener('DOMContentLoaded',()=>{if(typeof EG!=='undefined')EG.no=true});",root)
# ticket sans fiche : les trois touches (essayées pour de vrai dans comportement.py) sont remplies d'avance ailleurs
def trois(p): p.evaluate("()=>{if(typeof OT!=='undefined'&&OT&&sfNext(OT)){OT.sf={pl:'sr',re:'rej',me:'chart'};ordCalc()}}"); p.wait_for_timeout(60)
def fld(p,col,rang): # palette : toucher la case (colonne, rang) du champ de couleurs
    q=p.locator('#cvsFld').bounding_box(); n=p.evaluate("c=>document.querySelectorAll('#cvsFld span')[c].children.length",col); p.touchscreen.tap(q['x']+q['width']*(col+.5)/12,q['y']+q['height']*(rang+.5)/n); p.wait_for_timeout(80)
def outil(p,k): # le crayon d'abord (il reprend le dernier outil), puis l'outil voulu
    if p.locator('[data-cvdraw]').is_visible(): p.tap('[data-cvdraw]') if p.evaluate("'ontouchstart' in window") else p.click('[data-cvdraw]')
    b=p.locator(f'[data-cvtool={k}]'); b.tap() if p.evaluate("'ontouchstart' in window") else b.click()

