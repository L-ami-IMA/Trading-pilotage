/* Démarrage : appels qui utilisent des fonctions réparties dans les autres fichiers.
   Ils tournaient au fil du fichier unique ; ici, tout est chargé avant eux. */
clearExec();
setPTab('state');
setATab('uts');
setXTab('pos');
markXTabs();
renderAllPUT();
fxSync('t'); fxSync('x');

(async () => {
  try { history.replaceState({ page: 'home' }, ''); } catch {}
  $('sessionBar').classList.add('hide');
  setStack();
  $('aDate').value = now();
  $('tDate').value = now();
  updatePrepareStatus();
  try {
    db = await openDB();
    await loadSettings();
    await refresh();
    await ensureSnapshots();
    await migrateEntry();
    await restoreDraft();
    await restoreDraftA();
    styleTick();
    askPersist();
    ctInit().catch(() => {});
  } catch (e) {
    toast('Stockage local indisponible (mode privé ?).', true);
  }
})();
