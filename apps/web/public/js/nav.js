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

  // Menu au survol : Échap le ferme sans bouger le pointeur (WCAG 1.4.13) ; il se rouvre au prochain survol ou focus.
  document.querySelectorAll('.has-sub').forEach((item) => {
    const reopen = () => item.removeAttribute('data-closed');
    item.addEventListener('mouseleave', reopen);
    item.addEventListener('focusout', (event) => {
      if (!item.contains(event.relatedTarget)) reopen();
    });
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || !wide.matches) return;
      document.querySelectorAll('.has-sub').forEach((item) => {
        if (!item.matches(':hover, :focus-within')) return;
        item.setAttribute('data-closed', '');
        if (item.contains(document.activeElement)) item.querySelector(':scope > a').focus();
      });
    },
    { signal },
  );

  // Petit écran : « Outils » se déplie en accordéon (chaque outil par catégorie), comme le sous-menu au survol sur grand écran.
  const closeSubs = () =>
    document.querySelectorAll('[data-sub-toggle]').forEach((toggle) => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.closest('.has-sub')?.removeAttribute('data-sub-open');
    });
  document.querySelectorAll('[data-sub-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.closest('.has-sub')?.toggleAttribute('data-sub-open', open);
    });
  });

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
