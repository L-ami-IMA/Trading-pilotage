"""Doigt au hasard : des centaines de touchers sur tous les écrans, saisies absurdes, retours. Cherche erreurs, « NaN », « undefined », débordements, id en double.
Usage : python3 tests/hasard.py [graine] [cas,cas] [gestes] [largeur x hauteur]   (environ 1 min 30 par cas ; pas dans tout.py)"""
import random
from base import *
A=sys.argv[1:]+['1','plein,live','300','412x915'][len(sys.argv)-1:]; seed=int(A[0]); cas=A[1].split(','); N=int(A[2]); LW,LH=map(int,A[3].split('x'))
PICK="""r=>{const vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(b.width<4||b.height<4||s.visibility==='hidden'||s.display==='none'||e.disabled)return false;const x=b.left+b.width/2,y=b.top+b.height/2;if(x<0||x>innerWidth||y<0||y>innerHeight)return false;const t=document.elementFromPoint(x,y);return t&&(e.contains(t)||t.contains(e))};
 const all=[...document.querySelectorAll('button,summary,[role=button],select,input,textarea,.chip,[data-open],label')].filter(vis);if(!all.length)return null;const e=all[Math.floor(r*all.length)],b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,tag:e.tagName,type:e.type||'',mode:e.inputMode||'',cls:e.className&&e.className.baseVal===undefined?String(e.className).slice(0,40):'',id:e.id,t:(e.innerText||e.getAttribute('aria-label')||'').replace(/\\s+/g,' ').slice(0,40),d:JSON.stringify(e.dataset).slice(0,80)}}"""
CHK="""()=>{const o=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.data;if(!/\\b(undefined|NaN|null|Infinity|\\[object)/.test(s))continue;const p=n.parentElement;if(!p||/SCRIPT|STYLE/.test(p.tagName)||!p.getClientRects().length)continue;o.push(s.trim().slice(0,100))}if(Math.max(document.documentElement.scrollWidth,innerWidth)>screen.width+1)o.push('DEBORDE '+document.documentElement.scrollWidth+' / '+innerWidth);const d={};document.querySelectorAll('[id]').forEach(e=>d[e.id]=(d[e.id]||0)+1);for(const k in d)if(d[k]>1)o.push('ID DOUBLE '+k);return o}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for sc in cas:
        rnd=random.Random(f'{seed}{sc}'); ctx,p,e=opened(b,sc,LW,LH,extra="\naddEventListener('unhandledrejection',e=>console.error('REJET '+(e.reason&&e.reason.stack||e.reason)));")
        p.on('dialog',lambda d:d.accept()); hist=[]; seen=set(); ne=0
        for i in range(N):
            if i%40==0:
                try: p.evaluate("g=>{if(g==='chart')chartOpen();else{if(CV.on)chartClose();go(g)}}",rnd.choice(['home','prepare','journal','evolution','backup','chart','prepare']))
                except Exception as x: print(sc,'go',str(x)[:200])
                p.wait_for_timeout(250)
            try:
                a=rnd.random()
                if a<.08: p.mouse.move(200,500); p.evaluate("y=>scrollBy(0,y)",rnd.randint(-900,1500)); continue
                if a<.13 and p.evaluate("CV.on"): x,y=rnd.randint(20,330),rnd.randint(90,700); p.touchscreen.tap(x,y); hist.append(f'graph {x},{y}'); p.wait_for_timeout(60); continue
                if a<.15: p.evaluate("history.back()"); hist.append('retour'); p.wait_for_timeout(120)
                h=p.evaluate(PICK,rnd.random())
                if not h or h['type'] in('file',) or 'index.html' in h['d']: continue
                hist.append(f"{h['tag']} {h['t'] or h['cls']} {h['id']} {h['d']}")
                if h['tag'] in('INPUT','TEXTAREA') and h['type'] not in('checkbox','radio','range','date','time','datetime-local','color'):
                    p.touchscreen.tap(h['x'],h['y']); v=rnd.choice(['24300','0,5','-3','abc','','24 310,5','1','1e9']); p.keyboard.type(v); p.evaluate("document.activeElement&&document.activeElement.blur()")
                elif rnd.random()<.12 and 'hold' in h['d']:
                    p.mouse.move(h['x'],h['y']); p.mouse.down(); p.wait_for_timeout(2300); p.mouse.up()
                else: p.touchscreen.tap(h['x'],h['y'])
                p.wait_for_timeout(70)
                if i%6==0:
                    for m in p.evaluate(CHK):
                        if m not in seen: seen.add(m); print(sc,'TEXTE',m,'| après',hist[-4:]); p.screenshot(path=f'{sc}-{len(seen)}.png')
            except Exception as x: print(sc,'ACTION',str(x)[:160],hist[-2:]); 
            if p.url.count('127.0.0.1')==0: # « retour » depuis l'écran de départ : on quitte l'appli, comme sur le téléphone ; on la rouvre
                p.goto(f'http://127.0.0.1:{PORT}/beta/'); p.wait_for_timeout(1500); hist.append('rouverte')
            for m in e[ne:]:
                k=m[:160]
                if k not in seen: seen.add(k); print(sc,'ERREUR',m[:500],'\n    après',hist[-5:])
            ne=len(e)
        print(sc,'fini',N,'gestes',len(e),'erreurs'); sys.stdout.flush(); ctx.close()
