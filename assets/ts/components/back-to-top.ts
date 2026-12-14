/**
 * <back-to-top><a href="#">…</a></back-to-top>
 *
 * Wird ab einer Scrollhöhe sichtbar (Attribut "visible", CSS übernimmt den Rest).
 * Ohne JavaScript bleibt er versteckt; der Link auf "#" würde trotzdem funktionieren.
 * Weiches Scrollen kommt aus CSS (scroll-behavior), inkl. prefers-reduced-motion.
 */
const SHOW_AFTER_PX = 600;

export class BackToTop extends HTMLElement {
  #ticking = false;

  readonly #onScroll = (): void => {
    if (this.#ticking) return;
    this.#ticking = true;
    requestAnimationFrame(() => {
      this.toggleAttribute('visible', window.scrollY >= SHOW_AFTER_PX);
      this.#ticking = false;
    });
  };

  readonly #onClick = (e: MouseEvent): void => {
    if (!(e.target as Element).closest('a')) return;
    e.preventDefault();
    window.scrollTo({ top: 0 });
    document.getElementById('main')?.focus({ preventScroll: true });
    history.replaceState(null, '', location.pathname + location.search);
  };

  connectedCallback(): void {
    window.addEventListener('scroll', this.#onScroll, { passive: true });
    this.addEventListener('click', this.#onClick);
    this.#onScroll();
  }

  disconnectedCallback(): void {
    window.removeEventListener('scroll', this.#onScroll);
    this.removeEventListener('click', this.#onClick);
  }
}
