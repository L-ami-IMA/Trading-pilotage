/* Démarrage : appels qui utilisent des fonctions réparties dans les autres fichiers.
   Ils tournaient au fil du fichier unique ; ici, tout est chargé avant eux. */
setPTab('state');
renderAllPUT();
fxSync('t');

(async () => {
  const was = history.state; /* non vide seulement si la page vient de se recharger */
  try { history.replaceState({ page: 'home' }, ''); } catch {}
  $('sessionBar').classList.add('hide');
  setStack();
  $('tDate').value = now();
  updatePrepareStatus();
  try {
    db = await openDB();
    await loadSettings(); await zrKeep().catch(() => {});
    await refresh();
    fwOpen(); mnSeen(); if (mnOpen()) renderHome(); /* le point du matin, dès l'ouverture */
    await ensureSnapshots();
    await migrateEntry();
    await restoreDraft();
    await fuOldDraft();
    luBack(was);
    styleTick();
    askPersist();
    xtInit();
    ctInit().catch(() => {});
    enInit();
  } catch (e) {
    toast('Stockage local indisponible (mode privé ?).', true);
  }
})();
txScan(document.body); /* ce qui est écrit dans la page elle-même */
