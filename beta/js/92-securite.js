/* ==========================================================================
   92. SÉCURITÉ (02/01/2027, sa demande : « que personne ne puisse s'infiltrer et contrôler quoi que ce soit à la place »)
   Trois portes fermées. Le pourquoi : notes/donnees.md, « SÉCURITÉ ».
   · UN FICHIER N'EST JAMAIS CRU SUR PAROLE (`secData`) : sauvegarde restaurée, reprise de la bêta. Numéros, noms de champs, photos et mots sont contrôlés avant d'entrer.
     Ses textes restent les siens : seul un « < » collé à une lettre, qui pourrait devenir du code, est remplacé par « ‹ ».
   · LA PAGE N'EXÉCUTE QUE SES PROPRES FICHIERS et ne parle qu'à cTrader : « Content-Security-Policy », en tête de index.html.
     Donc jamais d'attribut onclick="…" : un bouton porte data-do="…", rangé dans SEC_DO.
   · « OUBLIER » LA CLÉ coupe aussi les connexions ouvertes, et dit si l'autre version en garde une.
   ========================================================================== */
const SEC_KEY = /^[^<>"'`&]{1,120}$/, SEC_ID = /^[^<>"'`&\s]{1,120}$/, SEC_IMG = /^data:image\/(?:png|jpe?g|webp|gif|avif|hei[cf]|bmp);base64,[A-Za-z0-9+/=]*$/;
const SEC_IDS = /^(?:id|posId|fid|sid|rid|did|tid|cid|pid|gid)$/, SEC_PIC = /^(?:data|orig|src|thumb)$/, SEC_RAW = /^(?:trend|level|urge|k|type|ut|how|at|date|created|updated|takenAt|closedAt|col|w|dash|dir|mode|source|phase|tDate|tExecAt|tExitAt|tDirection)$/;
function secTxt(s, k) {
  if (s.startsWith('data:')) return SEC_IMG.test(s) ? s : '';
  if (SEC_PIC.test(k)) return s.replace(/[<>"'`]/g, '');
  if (/^\s*[[{]/.test(s)) { let o; try { o = JSON.parse(s); } catch { } if (o && typeof o === 'object') { const c = JSON.stringify(secDeep(o, '')); return c === JSON.stringify(o) ? s : c; } } /* champs rangés en texte (lectures des UT) : contrôlés dedans */
  if (SEC_IDS.test(k)) return s.replace(/[<>"'`&\s]/g, '');
  if (SEC_RAW.test(k)) return s.replace(/[<>"'`]/g, '');
  return s.replace(/<(?=[a-z!/?])/gi, '‹');
}
function secDeep(v, k) {
  if (typeof v === 'string') return secTxt(v, k);
  if (Array.isArray(v)) return v.map(x => secDeep(x, k));
  if (!v || typeof v !== 'object') return v;
  const o = {}; for (const [n, x] of Object.entries(v)) if (SEC_KEY.test(n) && n !== '__proto__') o[n] = secDeep(x, n); return o;
}
/* une fiche dont le numéro est trafiqué : ce n'est plus une sauvegarde de l'appli, rien n'entre */
function secData(d) {
  for (const L of [d.trades, d.analyses]) for (const x of L || []) if (!x || !SEC_ID.test(String(x.id))) throw new Error('fichier refusé : il a été modifié en dehors de l’appli');
  return secDeep(d, '');
}

/* ---------- les boutons écrits dans la page ---------- */
const SEC_DO = { reglages: () => go('backup'), accueil: () => go('home'), fiche: () => newTrade(), enregistrer: () => saveTrade(), regle: () => goCommit() };
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'), f = b && SEC_DO[b.dataset.do]; if (f) f(); });
document.addEventListener('input', e => { if (e.target.matches('[data-cmpx]')) e.target.parentNode.style.setProperty('--x', e.target.value + '%'); });

/* ---------- les clés qui restent ---------- */
try { localStorage.removeItem('ctraderTest'); } catch { } /* l'ancienne page d'essai de l'API pouvait y garder la clé */
/* la clé gardée par l'autre version, sur ce téléphone. Depuis la bêta, on le dit seulement : effacer celle de la vraie appli couperait ses ordres */
const secOther = () => !KE.o || !KE.o.tok ? '' : IS_BETA ? '<p class="st-n">L’appli en service garde aussi une clé cTrader : elle s’oublie depuis ses propres réglages.</p>'
  : '<div class="sr" id="secOth"><span><b>La bêta garde aussi une clé</b><small>Si tu n’ouvres plus la bêta, efface-la. Ici, rien ne change</small></span><button type="button" class="st-m" data-sec-oth>Oublier</button></div>';
function secCut() { ordDisconnect(); cvDisconnect(); rdIdle(0); } /* une prise déjà ouverte reste autorisée tant qu'on ne la ferme pas */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sec-oth]'); if (!b || b.disabled) return; ordVib(8);
  if (!armOnce(b)) { b.textContent = 'Confirmer'; toast('Touche à nouveau pour effacer la clé gardée par la bêta.'); return; }
  b.disabled = true; await keGive({ cid: '', csec: '', tok: '', rtok: '', tokAt: '' }); await keOther(); ctRender();
  toast(KE.o ? 'Pas effacée : ferme la bêta, puis réessaie.' : 'Clé de la bêta effacée.', !!KE.o);
});
