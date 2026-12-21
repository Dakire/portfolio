// Filtre instantané de la page « Outils » (views/ToolsHub.astro) : chaque ligne porte data-tool-search (nom, résumé, mots-clés et
// besoins fréquents, déjà sans accent ni casse) ; tous les mots saisis doivent s'y trouver. Les catégories vidées par le filtre et
// les besoins fréquents se masquent pendant la recherche. Sans JavaScript, le champ reste masqué et la liste complète s'affiche.
// Aucun écouteur global : seuls les éléments de la page sont visés, le script est relancé à chaque page (data-astro-rerun).
(() => {
  const box = document.querySelector('[data-tool-filter]');
  const input = box && box.querySelector('input');
  const status = box && box.querySelector('[data-tool-filter-status]');
  if (!box || !input || !status) return;

  const norm = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const rows = [...document.querySelectorAll('[data-tool-search]')].map((row) => ({
    row,
    text: row.getAttribute('data-tool-search') || '',
  }));
  const groups = [...document.querySelectorAll('[data-tool-group]')];
  const hideWhileSearching = [...document.querySelectorAll('.tool-tasks, .tool-groups-nav')];

  const apply = () => {
    const terms = norm(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { row, text } of rows) {
      const match = terms.every((t) => text.includes(t));
      row.hidden = !match;
      if (match) shown += 1;
    }
    for (const group of groups)
      group.hidden = !group.querySelector('[data-tool-search]:not([hidden])');
    for (const el of hideWhileSearching) el.hidden = terms.length > 0;
    status.textContent =
      terms.length === 0
        ? ''
        : shown === 0
          ? input.dataset.none || ''
          : shown === 1
            ? input.dataset.countOne || ''
            : (input.dataset.countMany || '').replace('{n}', String(shown));
  };

  box.hidden = false;
  // Lien partageable : /outils/?q=spam préremplit la recherche.
  const q = new URLSearchParams(location.search).get('q');
  if (q) input.value = q;
  input.addEventListener('input', apply);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      input.value = '';
      apply();
    }
  });
  apply();
})();
