/**
 * Übergang: Tab-Umschaltung für die Theme-Shortcodes tabs/tabsCode
 * (ersetzt den jQuery-Teil aus refresh.js).
 *
 * Markup: .tabs > ul > li[data-target] – jeder Tab zeigt das Element mit dieser id
 * und blendet die der Geschwister-Tabs per .hide aus.
 *
 * Wird in Schritt 4 durch eine eigene <code-tabs>-Component ersetzt.
 */
export function initLegacyTabs(): void {
  document.addEventListener('click', (e) => {
    const tab = (e.target as Element).closest<HTMLLIElement>('.tabs li[data-target]');
    if (!tab?.parentElement) return;
    for (const sibling of tab.parentElement.children) {
      sibling.classList.remove('is-active');
      const id = (sibling as HTMLElement).dataset.target;
      if (id) document.getElementById(id)?.classList.add('hide');
    }
    tab.classList.add('is-active');
    const id = tab.dataset.target;
    if (id) document.getElementById(id)?.classList.remove('hide');
  });
}
