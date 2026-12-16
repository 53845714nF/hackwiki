import { copyWithFeedback } from '../lib/clipboard';

const BASE_FONT_PX = 13;
const MIN_FONT_PX = 5;

/**
 * <ascii-term fit>  (Markup: layouts/shortcodes/ascii.html)
 *
 * - fit: Schriftgröße an die verfügbare Breite anpassen
 * - Kopier-Button in der Fensterleiste
 * - Effekt "type" startet erst, wenn das Terminal sichtbar wird
 */
export class AsciiTerm extends HTMLElement {
  #resize?: ResizeObserver;
  #visible?: IntersectionObserver;

  readonly #onClick = (e: MouseEvent): void => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('.ascii-term__copy');
    const pre = this.querySelector<HTMLElement>('pre.ascii-art');
    if (btn && pre) copyWithFeedback(pre.innerText.replace(/\s+$/, ''), btn, 'copied!');
  };

  connectedCallback(): void {
    this.addEventListener('click', this.#onClick);

    const screen = this.querySelector<HTMLElement>('.ascii-term__screen');
    if (this.hasAttribute('fit') && screen) {
      // Nur bei Breitenänderung neu rechnen (die Höhe ändert sich durch fit selbst)
      let lastWidth = -1;
      this.#resize = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        if (width === lastWidth) return;
        lastWidth = width;
        this.#fit();
      });
      this.#resize.observe(screen);
    }

    const term = this.querySelector('.ascii-term');
    if (term?.classList.contains('fx-type')) {
      this.#visible = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            term.classList.add('is-typing');
            this.#visible?.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      this.#visible.observe(this);
    }
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.#onClick);
    this.#resize?.disconnect();
    this.#visible?.disconnect();
  }

  #fit(): void {
    const screen = this.querySelector<HTMLElement>('.ascii-term__screen');
    const pre = this.querySelector<HTMLElement>('pre.ascii-art');
    if (!screen || !pre) return;
    pre.style.fontSize = `${BASE_FONT_PX}px`;
    const cs = getComputedStyle(screen);
    const available = screen.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const needed = pre.scrollWidth;
    if (needed > available) {
      pre.style.fontSize = `${Math.max(MIN_FONT_PX, (BASE_FONT_PX * available) / needed)}px`;
    }
  }
}
