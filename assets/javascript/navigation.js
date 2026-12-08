/* Accessible, dependency-free navigation for narrow screens. */
'use strict';

(() => {
  const navigationToggle = document.getElementById('site-navigation-toggle');
  const primaryNavigation = document.getElementById('site-primary-navigation');
  const navigationToggleLabel = document.getElementById('site-navigation-toggle-label');

  if (!navigationToggle || !primaryNavigation) return;

  document.documentElement.classList.add('javascript-enabled');

  function closeNavigation() {
    primaryNavigation.classList.remove('navigation-open');
    navigationToggle.setAttribute('aria-expanded', 'false');
    navigationToggle.setAttribute('aria-label', 'Open navigation menu');
    if (navigationToggleLabel) navigationToggleLabel.textContent = 'Menu';
  }

  navigationToggle.addEventListener('click', () => {
    const isOpen = navigationToggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) {
      closeNavigation();
    } else {
      primaryNavigation.classList.add('navigation-open');
      navigationToggle.setAttribute('aria-expanded', 'true');
      navigationToggle.setAttribute('aria-label', 'Close navigation menu');
      if (navigationToggleLabel) navigationToggleLabel.textContent = 'Close';
    }
  });

  primaryNavigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeNavigation();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navigationToggle.getAttribute('aria-expanded') === 'true') {
      closeNavigation();
      navigationToggle.focus();
    }
  });

  window.matchMedia('(min-width: 901px)').addEventListener('change', (event) => {
    if (event.matches) closeNavigation();
  });
})();
