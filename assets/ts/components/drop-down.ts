/**
 * <drop-down><details><summary>…</summary>…</details></drop-down>
 *
 * Auf- und Zuklappen macht <details> selbst (auch ohne JavaScript).
 * Die Component schließt das Menü bei Klick daneben und mit Escape.
 */
export class DropDown extends HTMLElement {
  #details: HTMLDetailsElement | null = null;

  readonly #onDocClick = (e: MouseEvent): void => {
    if (this.#details?.open && !this.contains(e.target as Node)) this.#details.open = false;
  };

  readonly #onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.#details?.open) return;
    this.#details.open = false;
    this.#details.querySelector('summary')?.focus();
  };

  connectedCallback(): void {
    this.#details = this.querySelector('details');
    document.addEventListener('click', this.#onDocClick);
    this.addEventListener('keydown', this.#onKey);
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this.#onDocClick);
    this.removeEventListener('keydown', this.#onKey);
  }
}
