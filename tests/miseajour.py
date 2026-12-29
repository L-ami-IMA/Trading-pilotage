"""Mise à jour SUR PLACE de l'appli en service : l'ancienne version (dernier commit) tourne et écrit des données, puis ses fichiers sont remplacés
au même endroit par la bêta publiée. À lancer AVANT de publier. Rien n'est publié : tout se passe dans /tmp/maj.   python3 tests/miseajour.py [commit de l'ancienne version]"""
import hashlib,json,shutil,subprocess,sys,base
from base import *
OLD=sys.argv[1] if len(sys.argv)>1 else 'HEAD'; W='/tmp/maj'; R=[]
def T(n,c,x=''): R.append(bool(c)); print(('OK   ' if c else 'ECHEC ')+n,'' if c else str(x)[:900])
shutil.rmtree(W,ignore_errors=True); os.makedirs(W+'/old'); os.makedirs(W+'/new')
subprocess.check_call(f'git -C {DEPOT} archive {OLD} | tar -x -C {W}/old',shell=True)
shutil.rmtree(W+'/new'); shutil.copytree(DEPOT,W+'/new',ignore=shutil.ignore_patterns('.git')); print(subprocess.check_output(['python3','outils/publier-beta.py'],cwd=W+'/new',text=True).strip())
class H(http.server.BaseHTTPRequestHandler): # comme GitHub Pages : ETag tiré du contenu, gardé 10 minutes par le navigateur
    d='old'; protocol_version='HTTP/1.1'
    def do_GET(s):
        u=s.path.split('?')[0]; f=os.path.normpath(f'{W}/{H.d}/'+(u+'index.html' if u.endswith('/') else u).lstrip('/'))
        if not f.startswith(W) or not os.path.isfile(f): s.send_response(404); s.send_header('Content-Length','0'); s.end_headers(); return
        d=open(f,'rb').read(); e='"'+hashlib.md5(d).hexdigest()+'"'; same=s.headers.get('If-None-Match')==e; s.send_response(304 if same else 200); s.send_header('ETag',e); s.send_header('Cache-Control','max-age=600')
        s.send_header('Content-Type',{'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css','png':'image/png','webmanifest':'application/manifest+json'}.get(f.rsplit('.',1)[-1],'text/plain'))
        if not same: s.send_header('Content-Length',str(len(d)))
        s.end_headers()
        if not same: s.wfile.write(d)
    def log_message(s,*a): pass
class S(http.server.ThreadingHTTPServer): allow_reuse_address=True; daemon_threads=True
def serve(port=0): s=S(('127.0.0.1',port),H); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
ver=lambda d:open(f'{W}/{d}/sw.js').read().split("CACHE = '")[1].split("'")[0]; V0,V1=ver('old'),ver('new'); JS=len(os.listdir(W+'/new/js')); print('     ',V0,'→',V1)
srv=serve(); port=srv.server_port; URL=f'http://127.0.0.1:{port}/'
DUMP="""async()=>{const d=await new Promise((y,n)=>{const r=indexedDB.open('tradingPilotageClean');r.onsuccess=()=>y(r.result);r.onerror=n});const o={};for(const s of d.objectStoreNames)o[s]=await new Promise(y=>{const r=d.transaction(s).objectStore(s).getAll();r.onsuccess=()=>y(r.result)});d.close();return JSON.stringify(o)}"""
dump=lambda p:{k:{x['id']:x for x in v} for k,v in json.loads(p.evaluate(DUMP)).items()}
CTOFF="""async()=>{const c=await dbGet('meta','ctrader');if(c)await dbPut('meta',{...c,token:'',refresh:''})}"""
# ce que l'ancienne version a pu écrire et que les fiches de démo n'ont pas : traits, styles, réglages, brouillons, captures, idées
PLUS="""async()=>{const n=Date.now(),H=36e5,iso=t=>new Date(t).toISOString(),im='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
 await dbPut('meta',{id:'cvDraws',byInst:{DAX:[{id:'d1',type:'h',ut:'H1',at:iso(n-9e7),a:{t:n-30*H,p:24250}},{id:'d2',type:'seg',ut:'D1',at:iso(n-9e7),a:{t:n-400*H,p:24000},b:{t:n-40*H,p:24200},ext:1,col:'#ff5252',w:3,lock:true},{id:'d3',type:'arr',ut:'H3',at:iso(n-9e7),a:{t:n-20*H,p:24210},b:{t:n-15*H,p:24290}}],BTC:[{id:'d4',type:'h',ut:'H3',at:iso(n-9e7),a:{t:n-60*H,p:98500},dash:true}]}});
 await dbPut('meta',{...settings,id:'settings',exitDef:{m:'be',be:1,at:2,d:1},trailOpts:[{a:1,d:.5}],maxPos:'3',loss:'750',risk:'250'});settings=await dbGet('meta','settings');
 const t=trades.find(isClosed);await dbPut('trades',{...t,id:'img1',images:[{id:'i1',data:im,name:'Avant',when:'before',marks:[{type:'arrow',a:[.1,.1],b:[.5,.5],color:'#fff'}],ts:n-H}]});
 await dbPut('trades',{...t,id:'pas1',skip:{at:iso(n-5*H),reason:'invalid'},tEntryActual:'',tExecAt:'',close:{},closedAt:'',tExitAt:'',tExitActual:'',exitm:{},snapshot:null});
 await dbPut('trades',{...t,id:'nue',tEntryActual:'24100',images:undefined,links:undefined,events:undefined,exitm:undefined,snapshot:undefined,tSelf:undefined});
 await dbPut('analyses',{id:'anx',aDate:iso(n-60*H).slice(0,16),aInstrument:'DAX',aUT:'H4',created:iso(n-60*H),updated:iso(n-60*H),images:[{id:'i2',data:im,name:'Vue',ts:n}],aNextKind:'opp',aOppDir:'Achat',aOppEntry:'24250',aOppStop:'24200',aOppTarget:'24400',aContext:'Retour sur la zone',aStructure:'Haussière'});
 await dbPut('meta',{id:'acts',items:[{id:'ac1',date:iso(n-30*H),level:4,urge:3,triggers:[]},{id:'ac2',date:iso(n-2*H),level:6,urge:7,triggers:['Perte récente']}]});}"""
SCR={'home':'#home','prepare':'#prepare','journal':'#journal','evolution':'#evolution','backup':'#backup','activation':'#activation'}
def ouvrir(ctx,errs):
    p=ctx.new_page(); p.on('pageerror',lambda x:errs.append('PAGEERR '+str(x))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); p.goto(URL); p.wait_for_timeout(2500); return p
VER="()=>({b:document.querySelectorAll('.beta-flag').length,js:[...document.scripts].filter(s=>s.src).length,m:!!document.querySelector('link[rel=manifest]'),n:DB_NAME,t:document.title})"
def cas(b,sc,ct):
    H.d='old'; ctx=b.new_context(viewport={'width':412,'height':915},device_scale_factor=1,has_touch=True,is_mobile=True,locale='fr-FR',timezone_id=FUSEAU); horloge(ctx); errs=[]
    ctx.add_init_script("try{window.__SC=JSON.parse(localStorage.__sc||'{}')}catch(e){}\n"+FK); p=ouvrir(ctx,errs); p.evaluate(SEED)
    p.evaluate("async sc=>{const s=mkSeed(sc);localStorage.__sc=JSON.stringify({fk:s.fk});for(const t of s.T)await dbPut('trades',t);for(const a of s.A)await dbPut('analyses',a);await dbPut('meta',s.set);if(s.ct)await dbPut('meta',s.ct);}",sc); p.reload(); p.wait_for_timeout(1500); p.evaluate(PLUS)
    if not ct: p.evaluate(CTOFF)
    p.reload(); p.wait_for_timeout(3000); o=p.evaluate(VER); T(f'[{sc}{"" if ct else ", sans cTrader"}] l’ancienne version tourne, base réelle, copie hors ligne prête',o['n']=='tradingPilotageClean' and o['b']==0 and p.evaluate("caches.keys()")==[V0],(o,p.evaluate("caches.keys()")))
    # un brouillon laissé en cours dans l'ancienne version
    p.evaluate("()=>{go('prepare');$('tInstrument').value='DAX';$('tContext').value='Brouillon laissé en cours';$('tContext').dispatchEvent(new Event('input',{bubbles:true}))}"); p.wait_for_timeout(2500); p.evaluate("()=>dbPut('meta',{id:'draftA',aInstrument:'BTC',aScenario:'Ancien brouillon d’analyse'})"); A=dump(p); n0=p.evaluate("()=>({t:trades.length,s:skipped.length,a:analyses.length})"); errs0=list(errs); errs.clear(); p.close()
    H.d='new'; p=ouvrir(ctx,errs); p.reload(); p.wait_for_timeout(3000); v=p.evaluate(VER); T('un seul rechargement suffit : la nouvelle version est là, entière',v['b']==0 and v['js']==JS and v['m'] and v['n']=='tradingPilotageClean' and 'β' not in v['t'],v); p.reload(); p.wait_for_timeout(3500)
    T('ancienne copie hors ligne effacée, la nouvelle prête',p.evaluate("caches.keys()")==[V1],p.evaluate("caches.keys()")); B=dump(p); n1=p.evaluate("()=>({t:trades.length,s:skipped.length,a:analyses.length})")
    lost={s:[i for i in A[s] if i not in B[s]] for s in A}; T('aucune fiche, idée ou réglage perdu',not lost['trades'] and not lost['analyses'] and all(k in('draftA','draftT') for k in lost['meta']),lost)
    plus={s:[i for i in B[s] if i not in A[s]] for s in A if s!='meta'}; ch={s:{i:[k for k in {**A[s][i],**B[s][i]} if A[s][i].get(k)!=B[s][i].get(k)] for i in A[s] if i in B[s] and A[s][i]!=B[s][i]} for s in ('trades','analyses')}
    print('     fiches changées',ch,'| ajoutées',plus,'| comptes',n0,'→',n1); gone={i:[k for k in A['trades'][i] if A['trades'][i][k] not in ('',None,[],{}) and B['trades'][i].get(k) in ('',None,[],{})] for i in ch['trades']}
    T('rien d’effacé dans une fiche',not any(gone.values()),gone); T('traits identiques',A['meta']['cvDraws']==B['meta']['cvDraws']); sa,sb=A['meta']['settings'],B['meta']['settings']; T('réglages identiques',all(sa[k]==sb.get(k) for k in sa),{k:(sa[k],sb.get(k)) for k in sa if sa[k]!=sb.get(k)})
    if ct: ca,cb=A['meta']['ctrader'],B['meta']['ctrader']; T('clé et compte cTrader gardés',all(ca.get(k)==cb.get(k) for k in('token','refresh','cid','secret','acc','host','live','map')),{k:(ca.get(k),cb.get(k)) for k in ca if ca.get(k)!=cb.get(k) and k not in('deals','cvSyms')})
    T('la fiche « pas prise » reste à sa place',n0['s']==1 and n1['s']==1,(n0,n1)); T('l’ancien brouillon d’analyse devient une idée',any(B['analyses'][i].get('aScenario')=='Ancien brouillon d’analyse' for i in plus['analyses']) and len(plus['analyses'])==1 and n1['a']==n0['a']+1,(plus,n0,n1)); T('le brouillon en cours est retrouvé',p.evaluate("()=>{go('prepare');return $('tContext').value||document.querySelector('#prepare').innerText}").find('Brouillon laissé en cours')>=0)
    vis=[]
    for g,q in SCR.items(): p.evaluate(f"go('{g}')"); p.wait_for_timeout(450); vis.append(p.locator(q).is_visible() and len(p.inner_text(q))>60); p.screenshot(path=f'maj-{sc}-{g}.png')
    T('les six écrans s’ouvrent',all(vis),vis); T('image et fiche nue s’ouvrent',p.evaluate("()=>{for(const id of ['img1','nue','pas1'].filter(i=>trades.concat(skipped).some(t=>t.id===i)&&typeof openTrade==='function'))openTrade(id);return true}")); p.wait_for_timeout(500)
    if ct:
        p.evaluate("()=>{go('home');chartOpen()}"); p.wait_for_timeout(2500); T('le graphique s’ouvre avec ses traits',p.evaluate("CV.on&&(CV.drAll.DAX||[]).length")==3); p.screenshot(path=f'maj-{sc}-graph.png'); p.evaluate("chartClose()")
        ok=p.evaluate("()=>__FK.log.filter(l=>[2106,2108,2109,2110,2111].includes(l[0]))"); T('la mise à jour n’a envoyé, modifié ni fermé aucun ordre',ok==[],ok)
    T('aucune erreur',not errs,errs); errs.clear(); p.close()
    # hors ligne : serveur arrêté pour de vrai
    global srv; srv.shutdown(); srv.server_close(); p=ctx.new_page(); er=[]; p.on('pageerror',lambda x:er.append(str(x)))
    try: p.goto(URL); p.wait_for_timeout(2500); c=p.evaluate("()=>({t:trades.length,s:skipped.length,j:document.scripts.length,h:document.querySelector('#home').innerText.length})")
    except Exception as x: c={'x':str(x)[:200]}
    T('ouverture hors ligne : mêmes fiches',c.get('t')==n1['t'] and c.get('h',0)>60 and not er,(c,er)); p.close(); srv=serve(port); return ctx,A,B
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for sc,ct in (('plein',True),('calme',False),('stop',True)): cas(b,sc,ct)[0].close()
    # retour en arrière : si la nouvelle version pose problème, l'ancienne relit-elle les données ?
    H.d='old'; ctx,A,B=cas(b,'plein',True); H.d='old'; er=[]; p=ouvrir(ctx,er); p.reload(); p.wait_for_timeout(2500); T('retour à l’ancienne version possible : mêmes fiches, aucune erreur',p.evaluate("document.scripts.length")==len(os.listdir(W+'/old/js')) and set(dump(p)['trades'])>=set(A['trades']) and not [x for x in er if 'PAGEERR' in x],er); b.close()
print(sum(R),'/',len(R))
