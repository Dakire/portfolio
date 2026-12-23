// Menu de navigation sur petit écran : un bouton « Menu » (aria-expanded) déplie la navigation sous l'en-tête.
// Panneau dans le flux, pas une surimpression modale : le focus n'a pas à être piégé. Échap ferme et rend le focus au bouton.
// Sans JavaScript, la navigation reste toujours dépliée (la classe « js » n'est posée que par /js/theme.js).
(() => {
  const button = document.querySelector('[data-nav-toggle]');
  const menu = button && document.getElementById(button.getAttribute('aria-controls'));
  if (!button || !menu) return;
  const wide = matchMedia('(min-width: 76rem)');
  // Navigation sans rechargement (ClientRouter, voir Base.astro) : ce script est relancé à chaque page ; ses écouteurs globaux
  // sont coupés juste avant l'échange, sinon ils s'empileraient et viseraient les éléments de l'ancienne page.
  const scope = new AbortController();
  const { signal } = scope;
  document.addEventListener('astro:before-swap', () => scope.abort(), { once: true, signal });

  // Retour en haut : flottant après deux écrans de défilement, tant que le pied de page (où il a sa place) n'est pas visible.
  // S'il a le focus, il reste en place : le masquer ferait perdre sa position à qui navigue au clavier.
  const top = document.querySelector('[data-to-top]');
  if (top) {
    const slot = top.parentElement;
    const place = () => {
      const float = scrollY > innerHeight * 2 && slot.getBoundingClientRect().top > innerHeight;
      if (float || document.activeElement !== top) top.toggleAttribute('data-float', float);
    };
    addEventListener('scroll', place, { passive: true, signal });
    addEventListener('resize', place, { signal });
    place();
  }

  const set = (open, { focusButton = false } = {}) => {
    button.setAttribute('aria-expanded', String(open));
    menu.toggleAttribute('data-open', open);
    if (!open && focusButton) button.focus();
  };

  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));

  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key === 'Escape' &&
        button.getAttribute('aria-expanded') === 'true' &&
        !wide.matches
      )
        set(false, { focusButton: menu.contains(document.activeElement) });
    },
    { signal },
  );

  // Sous-menus (« Profil », « Outils ») : un bouton (aria-expanded) les ouvre et les ferme. Petit écran : accordéon dans le flux.
  // Grand écran : la fiche s'ouvre aussi au survol (CSS) ; un clic sur le bouton la garde ouverte, et elle se ferme par Échap, un
  // clic ailleurs ou la sortie du focus. Échap ferme aussi une fiche survolée (data-closed, WCAG 1.4.13) jusqu'au prochain survol.
  const subs = [...document.querySelectorAll('.has-sub')];
  const setSub = (item, open) => {
    item.toggleAttribute('data-sub-open', open);
    item.querySelector('[data-sub-toggle]').setAttribute('aria-expanded', String(open));
  };
  const closeSubs = (except) => subs.forEach((item) => item !== except && setSub(item, false));
  subs.forEach((item) => {
    item.querySelector('[data-sub-toggle]').addEventListener('click', () => {
      const open = !item.hasAttribute('data-sub-open');
      if (wide.matches) closeSubs(item);
      setSub(item, open);
      item.toggleAttribute('data-closed', !open);
    });
    item.addEventListener('mouseenter', () => wide.matches && closeSubs(item));
    item.addEventListener('mouseleave', () => item.removeAttribute('data-closed'));
    item.addEventListener('focusout', (event) => {
      if (wide.matches && event.relatedTarget && !item.contains(event.relatedTarget))
        setSub(item, false);
    });
  });
  document.addEventListener(
    'click',
    (event) => {
      if (wide.matches) closeSubs(subs.find((item) => item.contains(event.target)));
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !wide.matches) return;
      subs.forEach((item) => {
        const open = item.hasAttribute('data-sub-open');
        if (!open && !item.matches(':hover')) return;
        setSub(item, false);
        if (item.matches(':hover')) item.setAttribute('data-closed', '');
        if (item.querySelector('.subnav').contains(document.activeElement))
          item.querySelector('[data-sub-toggle]').focus();
      });
    },
    { signal },
  );

  // Passage en grand écran : la navigation est toujours visible, l'état replié n'a plus de sens.
  wide.addEventListener(
    'change',
    () => {
      set(false);
      closeSubs();
    },
    { signal },
  );
})();
