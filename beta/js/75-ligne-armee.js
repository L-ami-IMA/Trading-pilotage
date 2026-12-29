/* ==========================================================================
   75 — UNE LIGNE ARMÉE BOUGÉE AU DOIGT DEMANDE AVANT DE DÉPLACER L'ORDRE (28/12, son accord)
   Avant : « ligne déplacée = l'entrée suit », sans rien dire. Un pouce qui glisse sur le trait déplaçait un vrai ordre.
   · Seulement SON GESTE : le doigt qui tire, et le bouton « Inverser » (29/12). « Infini » ne la raccourcit jamais. Une oblique qui avance avec sa pente suit toujours seule, sans question : rien n'est loupé.
   · Tant qu'il n'a pas répondu, l'ordre reste où il est : la vraie ligne revient à sa place (c'est elle qui est enregistrée), la nouvelle est montrée en tirets.
     Appli fermée, graphique fermé, autre instrument, sans réponse = rien n'a bougé.
   · Pendant le glissé aussi (`CV.ed.held`, lu par `lnFind`, 25-lignes.js) : la surveillance passe toutes les 15 s, elle ne doit pas voir une ligne à moitié tirée.
   · Vaut pour une entrée armée ou en réserve, et pour un stop ou un objectif (en attente ou en position) posé sur cette ligne.
   ========================================================================== */
const MV = { q: null };
const MV_K = ['a', 'b', 'c', 'd', 'dp', 'ka', 'kb', 'ext', 't1'];
const mvBase = k => String((k && k.did) || '').split('#')[0];
const mvGeoOf = d => JSON.stringify(MV_K.map(k => d[k] ?? null));
/* ce qui dépend de ce trait : { e : entrées, p : stops ou objectifs } ; null = rien, le trait se déplace comme d'habitude */
function mvHeld(id, inst) {
  if (typeof CT === 'undefined' || !CT) return null; const up = ordUp(inst), R = { e: 0, p: 0 }, on = (...K) => K.some(k => k && mvBase(k) === id);
  const E = s => { if (!s || ordUp(s.inst) !== up) return; if (on(s)) R.e++; else if (s.lk && on(s.lk.sl, s.lk.tp)) R.p++; };
  lnList().forEach(E); rsAll().forEach(r => { if (r.st !== 'res') return; if (r.ln) E({ ...r.ln, inst: r.inst }); else if (r.lk) E({ inst: r.inst, lk: r.lk }); });
  for (const po of Object.values(OR.pos || {})) { const F = folOf(po), st = F && folSt(String(po.positionId)); if (F && ordUp(F.s.inst) === up && on(!st.slOff && F.f.sl, !st.tpOff && F.f.tp)) R.p++; }
  for (const { F } of folPend()) if (ordUp(F.s.inst) === up && on(F.f.sl, F.f.tp)) R.p++;
  return R.e || R.p ? R : null;
}
/* doigt levé : la ligne a-t-elle vraiment changé ? Si oui, elle revient et la question s'affiche */
function mvAsk(ed) {
  const d = ed.d, o = ed.orig; if (mvGeoOf(d) === mvGeoOf(o)) return false;
  const next = JSON.parse(JSON.stringify(cvNorm(d))); for (const k of Object.keys(d)) delete d[k]; Object.assign(d, JSON.parse(JSON.stringify(o)));
  MV.q = { inst: CV.inst, id: d.id, next, who: ed.held, at: Date.now() }; mvShow(); ordVib([20, 40, 20]); return true;
}
const mvPx = d => { const l = cvIsLine(d) ? d : null, v = l ? lnAt(l, Date.now(), CV.inst) : NaN; return Number.isFinite(v) ? pxTxt(+v.toFixed(v >= 1000 ? 0 : 5)) : ''; };
function mvShow() {
  let el = $('mvAsk'); if (!MV.q) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'mvAsk'; el.className = 'mv'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-labelledby', 'mvT'); $('cvWrap').appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if (b && Date.now() - MV.q?.at > 350) mvDo(b.dataset.mv === 'go'); }); }
  const Q = MV.q, d = cvDrList().find(x => x.id === Q.id), a = d ? mvPx(d) : '', b = mvPx(Q.next), w = Q.who;
  el.innerHTML = `<b id="mvT">${w.e ? 'Un ordre attend cette ligne' : 'Ton stop ou ton objectif suit cette ligne'}</b><p>${a && b && a !== b ? `<span>${a}</span><i>→</i><span>${b}</span>` : 'Tu viens de la bouger'}</p><div><button type="button" data-mv="no">Laisser en place</button><button type="button" class="go" data-mv="go">${w.e ? 'Déplacer l’ordre' : 'Déplacer aussi'}</button></div>`;
}
async function mvDo(yes) {
  const Q = MV.q; MV.q = null; mvShow(); if (!Q) return; ordVib(yes ? [10, 30, 14] : 8);
  const d = CV.inst === Q.inst && cvDrList().find(x => x.id === Q.id);
  if (yes && d) { for (const k of MV_K) if (Q.next[k] === undefined) delete d[k]; else d[k] = Q.next[k]; cvDrSet(cvDrList()); toast('Ligne déplacée : ton ordre la suit.'); lnTick().catch(() => { }); folSoon(300); rsSoon(300); }
  else toast(yes ? 'Cette ligne n’existe plus : rien n’a bougé.' : 'Rien n’a bougé.', yes);
  cvDrChrome(); cvDirty();
}
/* graphique fermé ou autre instrument sans avoir répondu : la ligne et l'ordre sont restés où ils étaient */
function mvOff() { if (!MV.q) return; MV.q = null; mvShow(); toast('Ta ligne et ton ordre n’ont pas bougé.'); }
