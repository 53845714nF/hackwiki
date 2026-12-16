import { currentTheme, THEME_CHANGE, toggleTheme } from '../lib/theme';

/**
 * <theme-toggle>
 *   <button type="button">…</button>
 * </theme-toggle>
 *
 * Das Markup (Switch mit Sonne/Mond) kommt aus layouts/partials/theme-toggle.html.
 * Die Component schaltet nur um und hält aria-pressed aktuell,
 * auch wenn mehrere Schalter auf der Seite sind.
 */
export class ThemeToggle extends HTMLElement {
  #button: HTMLButtonElement | null = null;
  readonly #sync = (): void => {
    this.#button?.setAttribute('aria-pressed', String(currentTheme() === 'dark'));
  };
  readonly #onClick = (e: Event): void => {
    e.preventDefault();
    e.stopPropagation();
    toggleTheme();
  };

  connectedCallback(): void {
    this.#button = this.querySelector('button');
    this.#button?.addEventListener('click', this.#onClick);
    document.addEventListener(THEME_CHANGE, this.#sync);
    this.#sync();
  }

  disconnectedCallback(): void {
    this.#button?.removeEventListener('click', this.#onClick);
    document.removeEventListener(THEME_CHANGE, this.#sync);
  }
}
