/* ==========================================================================
   90 — LE FILET CONTRE LES DOUBLONS (1/1/2027, sa question : « comment être sûr, sans que tu le redises plus tard ? »)
   Plusieurs fois (24/12, 29/12, 1/1), une entrée a pu partir deux fois, chaque fois par un chemin différent. Chaque chemin a été fermé, mais en fermer un ne dit rien des autres.
   Ici on ne cherche plus la cause : on regarde CE QU'IL Y A chez cTrader. Une entrée (sur ligne ou en réserve) a un seul ordre vivant, ou une position. Le reste est en trop, et il est retiré.
   · Vu deux fois à une seconde d'écart avant d'agir : un message en route n'est pas un doublon.
   · Gardé : celui que l'appli suit, et lui seul (un ordre oublié s'en va aussi). L'entrée déjà partie sous un autre nom est notée partie, sinon l'appli en reposerait un. Deux entrées identiques armées exprès sont deux entrées : on n'y touche pas.
   · Déjà deux positions : c'est DIT, rien n'est fermé (fermer une position, c'est lui).
   · Limites : appli ouverte seulement, et un prix qui touche les deux ordres dans la même seconde passe avant. Ordre au marché ou à un prix, envoyé à la main : c'est `CT.orLost` (24) qui protège.
   ========================================================================== */
const DB2 = { seen: {}, said: {}, busy: false, pos: {} };
/* de quelle entrée vient cet ordre ? '' = pas une entrée automatique de cet appareil */
function dbKey(cid) {
  const q = cid && ((CT && CT.orSent) || {})[cid]; if (!q) return ''; if (q.rs) return 'r:' + q.rs; if (!q.ln) return '';
  const r = rsAll().find(r => r.sid === q.ln); return r ? 'r:' + r.id : 's:' + q.ln;
}
/* ce qui est en trop, maintenant : { ord : ordres à retirer, pos : positions d'une même entrée, in : lignes déjà parties sous un autre nom } */
function dbLook() {
  const O = {}, P = {}, out = { ord: [], pos: [], in: [] }; for (const [L, A] of [[OR.ord, O], [OR.pos, P]]) for (const x of Object.values(L)) { const c = ordCid(x), k = dbKey(c); if (k) (A[k] = A[k] || []).push({ x, c }); }
  for (const k in P) if (new Set(P[k].map(p => p.c)).size > 1) out.pos.push(P[k].map(p => String(p.x.positionId)));
  for (const k in P) { const s = k[0] === 's' && (CT.orLines || {})[k.slice(2)]; if (s && lnActive(s) && !P[k].some(p => [s.cid, s.rcid, s.pk].includes(p.c))) out.in.push([s, String(P[k][0].x.positionId)]); }
  for (const k in O) {
    const r = k[0] === 'r' ? rsGet(k.slice(2)) : null, s = (CT.orLines || {})[k[0] === 's' ? k.slice(2) : r && r.sid], me = [r && r.cid, r && r.pk, s && s.cid, s && s.pk].filter(Boolean), L = O[k].slice().sort((a, b) => Number(a.x.orderId) - Number(b.x.orderId)), in1 = P[k] && P[k].map(p => p.c);
    if (in1) { out.ord.push(...L.filter(o => !in1.includes(o.c)).map(o => o.x)); continue; } /* elle est partie : plus aucun autre ordre. Même nom = le reste d'un remplissage en partie, on le laisse */
    if (!s && !r) continue; const keep = L.find(o => me.includes(o.c)); out.ord.push(...L.filter(o => o !== keep).map(o => o.x));
  }
  return out;
}
async function dbTick() {
  if (DB2.busy || !CT || !dataLoaded || document.hidden || !ordOn() || !OR.c || OR.rec !== OR.gen) return; const now = Date.now(), V = dbLook(), ids = new Set(V.ord.map(o => String(o.orderId)));
  for (const k in DB2.seen) if (!ids.has(k)) delete DB2.seen[k];
  DB2.pos = {}; for (const L of V.pos) { L.forEach(i => { DB2.pos[i] = 1; }); const k = L.slice().sort().join(); if (!DB2.said[k]) { DB2.said[k] = 1; ordVib([80, 60, 80]); toast('Deux positions pour une seule entrée. Regarde « En cours » et ferme celle que tu ne veux pas.', true); ordRenderSoft(); } }
  for (const [s, id] of V.in) if (!LN.rp[s.sid] && !LN.go[s.sid]) await lnFilled(s, id).catch(() => { });
  const T = V.ord.filter(o => { const i = String(o.orderId); DB2.seen[i] = DB2.seen[i] || now; return now - DB2.seen[i] >= 900 && !ordKoWait(i); }); if (!T.length) return;
  DB2.busy = true;
  try { let n = 0; for (const o of T) { if (!OR.ord[String(o.orderId)] || !dbLook().ord.some(x => String(x.orderId) === String(o.orderId))) continue; if (await ordCutSoft(o)) n++; } if (n) { ordVib([30, 60, 30]); toast('Un ordre en trop a été retiré de cTrader. Une entrée n’en garde qu’un.'); ordRenderSoft(); } }
  catch { } finally { DB2.busy = false; }
}
setInterval(() => { dbTick().catch(() => { }); }, 1000);
