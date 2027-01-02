/* ==========================================================================
   11. SAUVEGARDE JSON & EXPORT CSV COMPLET
   ========================================================================== */
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

$('export').onclick = () => {
  exportBackup();
};
/* tout ce qui se sauvegarde, traits du graphique compris (même contenu pour la copie de sécurité faite avant une restauration) */
async function backupData() {
  let drawings, drawMeta; try { const r = (await dbGet('meta', 'cvDraws')) || {}; drawings = r.byInst; if (r.up || r.del) drawMeta = { up: r.up || {}, del: r.del || {} }; } catch {}
  return { version: 2, app: IS_BETA ? 'beta' : 'appli', exported: new Date().toISOString(), trades: [...trades, ...skipped], analyses, acts, settings, ...(drawings ? { drawings } : {}), ...(drawMeta ? { drawMeta } : {}) };
}
/* Sauvegarde en un geste : menu de partage du téléphone (Fichiers, Drive, mail…) si dispo, sinon téléchargement */
async function exportBackup() {
  const payload = await backupData();
  const name = `trading-sauvegarde-${new Date().toLocaleDateString('sv')}.json`;
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const mark = () => { patchSettings({ lastExport: new Date().toISOString() }).catch(() => {}); setTimeout(renderHome, 0); };
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Sauvegarde trading' });
      mark(); toast('Sauvegarde partagée. Prochain rappel dans 7 jours.');
      return;
    }
  } catch (err) { if (err && err.name === 'AbortError') { toast('Sauvegarde annulée.'); return; } }
  downloadBlob(blob, name);
  mark(); toast('Sauvegarde téléchargée. Prochain rappel dans 7 jours.');
}

$('csv').onclick = () => {
  const csvCols = [
    ...TF.filter(k => !/^tLn[EST]$|^tAnaOk$/.test(k)), /* lignes accrochées : dans la sauvegarde JSON, illisibles dans un tableur */
    'source', 'tExecAt', 'tExitAt', 'noMiss', 'quality', 'plan',
    'pnl', 'planRespected', 'proud', 'emo', 'anticipation', 'read', 'anticip', 'confirm', 'exec', 'snapAt', 'snapPreExec', 'compare', 'deviation', 'lesson', 'rMultiple',
    'exitHow', 'exitBE', 'exitPartial', 'exitPartialPct', 'exitPartialPrice', 'exitTrail', 'exitTrailHit', 'exitTrailPrice', 'exitTrailPctTP', 'exitPctTP', 'exitAfter', 'exitAfterPrice', 'exitVerdict', 'exitDiffR'
  ];
  const rows = [
    csvCols.join(';'),
    ...trades.map(t => {
      const risk = Number(t.tRisk);
      const pnl = Number(t.close?.pnl);
      const rMult = rReal(t) !== null ? rReal(t).toFixed(2) : '';
      const flat = {
        ...t,
        pnl: t.close?.pnl ?? '',
        planRespected: t.close?.plan ?? '',
        proud: t.close?.proud ?? '',
        emo: t.close?.emo ?? '',
        anticipation: t.close?.anticipation ?? '',
        read: t.close?.read ?? '',
        anticip: t.close?.anticip ?? '',
        confirm: t.close?.confirm ?? '',
        exec: t.close?.exec ?? '',
        snapAt: t.snapshot?.takenAt ?? '',
        snapPreExec: t.snapshot ? (t.snapshot.legacy ? 'reconstituée' : t.snapshot.preExec ? 'oui' : 'non') : '',
        compare: t.close?.compare ?? '',
        deviation: t.close?.deviation ?? '',
        lesson: t.close?.lesson ?? '',
        rMultiple: rMult,
        ...(() => {
          const em = t.exitm || {}, c = exitCalc(emCtxT(t), em), f2 = v => Number.isFinite(v) ? v.toFixed(2) : '';
          return {
            exitHow: em.how || '', exitBE: em.be || '', exitPartial: em.part || '', exitPartialPct: em.partPct || '', exitPartialPrice: em.partPrice || '',
            exitTrail: em.trail || '', exitTrailHit: em.trailHit || '', exitTrailPrice: em.trailPrice || '', exitTrailPctTP: f2(c.trailPctTP), exitPctTP: f2(c.exitPctTP),
            exitAfter: em.how === 'tp' ? em.afterT || '' : em.how === 'sl' ? em.afterS || '' : em.afterM || '',
            exitAfterPrice: em.how === 'tp' ? em.pxT || '' : em.how === 'sl' ? em.pxS || '' : em.pxM || '',
            exitVerdict: c.verdict || '', exitDiffR: f2(c.diffR)
          };
        })()
      };
      return csvCols.map(k => '"' + String(flat[k] ?? '').replace(/"/g, '""') + '"').join(';');
    })
  ];
  downloadBlob(new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }), 'journal-trading-complet.csv');
  toast('Journal CSV complet exporté.');
};

/* restaurer : un fichier choisi, ou une copie gardée par l'appli (56-entretien.js) */
function restoreAsk(data, from) {
  validateBackup(data); data = secData(data); /* 92 : un fichier n'est jamais cru sur parole */
  $('importConfirmArea').innerHTML = `
    <div class="confirm-box">
      <p><b>${esc(from)}</b><br>${plur(data.trades.length, 'fiche')} et ${plur((data.analyses || []).length, 'idée')} dedans, ${trades.length + skipped.length} et ${analyses.length} dans l’appli en ce moment. Tout sera remplacé ; une copie de ce que tu as maintenant est téléchargée avant.</p>${zrAt() ? `<p>Rien d’avant ton départ (${new Date(zrAt()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}) ne reviendra, et tes positions prises depuis restent.</p>` : ''}${data.app && data.app !== (IS_BETA ? 'beta' : 'appli') ? `<p class="tc-bad"><b>Attention : elle vient ${data.app === 'beta' ? 'de la bêta' : 'de l’appli en service'}, pas de celle-ci.</b> Les fiches faites ici seraient effacées.</p>` : ''}
      <div class="actions" style="margin-top:6px">
        <button type="button" class="danger small-btn" id="confirmImportBtn">Tout remplacer</button>
        <button type="button" class="ghost small-btn" id="cancelImportBtn">Annuler</button>
      </div>
    </div>
  `;
  $('cancelImportBtn').onclick = () => $('importConfirmArea').innerHTML = '';
  $('confirmImportBtn').onclick = async () => {
    let restLoose = 0;
    try {
      downloadBlob(new Blob([JSON.stringify(await backupData())], { type: 'application/json' }), 'sauvegarde-avant-restauration.json');
      if (data.settings) {
        const ns = { ...data.settings }, sp = ulyssesSplit(settings, ns);
        ns.dayLog = { ...(ns.dayLog || {}), ...(settings.dayLog || {}) }; /* une journée close le reste */
        ns.dayOff = { ...(ns.dayOff || {}), ...(settings.dayOff || {}) };
        ns.dayPlans = { ...(ns.dayPlans || {}), ...(settings.dayPlans || {}) };
        ns.gageLog = { ...(ns.gageLog || {}), ...(settings.gageLog || {}) };
        { const E = {}; [...(ns.envies || []), ...(settings.envies || [])].forEach(x => { E[x.at] = x; }); ns.envies = Object.values(E).sort((a, b) => toTs(a.at) - toTs(b.at)).slice(-300); ns.msgs = ns.msgs || settings.msgs || {}; if (settings.words) ns.words = { ...settings.words, ...(ns.words || {}), own: [...new Map([...((ns.words || {}).own || []), ...(settings.words.own || [])].map(x => [x.id, x])).values()] }; /* tes phrases ne se perdent pas */ }
        ns.expoStart = settings.expoStart || ns.expoStart || '';
        ns.pending = ulyssesPending(settings, sp, 'Restauration d’une sauvegarde');
        if (Object.keys(sp.loose).length) ns.settingsLog = [...(ns.settingsLog || []), { at: new Date().toISOString(), loosen: sp.loose, why: 'Restauration d’une sauvegarde' }].slice(-50);
        data = zrRestore(data, ns); data.settings = ns; restLoose = Object.keys(sp.loose).length;
      } else data = zrRestore(data);
      await bkCopy('avant').catch(() => { }); /* « revenir en arrière » d'une restauration */
      await dbRestore(data);
    } catch (err) {
      toast('Restauration annulée, tes données actuelles sont conservées : ' + err.message, true);
      return;
    }
    $('importConfirmArea').innerHTML = '';
    await loadSettings(); await zrKeep();
    await refresh();
    toast(restLoose ? `Restauration terminée. ${plur(restLoose, 'règle plus souple')} dans la sauvegarde : en attente 24 h, comme un assouplissement normal.` : 'Restauration terminée.');
  };
  $('importConfirmArea').scrollIntoView({ block: 'center', behavior: 'smooth' });
}
$('import').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    restoreAsk(JSON.parse(await f.text()), 'Fichier « ' + f.name + ' »');
  } catch (err) {
    toast('Erreur import JSON : ' + err.message, true);
  }
  e.target.value = '';
};
