import { copyWithFeedback } from '../lib/clipboard';

/**
 * <code-file class="code-file" [open]>  (Markup: layouts/shortcodes/codeFile.html)
 *
 * - Ein-/Ausklappen über .code-file__toggle
 * - Kopieren über .code-file__copy (ohne Zeilennummern)
 *
 * Der Code steht schon im HTML. Ohne JavaScript zeigt CSS ihn ausgeklappt
 * und blendet die Buttons aus (code-file:not(:defined) in shortcodes.css).
 */
export class CodeFile extends HTMLElement {
  static observedAttributes = ['open'];

  get open(): boolean {
    return this.hasAttribute('open');
  }

  set open(value: boolean) {
    this.toggleAttribute('open', value);
  }

  readonly #onClick = (e: MouseEvent): void => {
    const target = e.target as Element;
    if (target.closest('.code-file__toggle')) {
      this.open = !this.open;
    } else {
      const btn = target.closest<HTMLButtonElement>('.code-file__copy');
      if (btn) this.#copy(btn);
    }
  };

  connectedCallback(): void {
    this.addEventListener('click', this.#onClick);
    this.#render();
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.#onClick);
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #render(): void {
    const open = this.open;
    this.classList.toggle('is-open', open);
    this.querySelectorAll('.code-file__toggle').forEach((t) => {
      t.setAttribute('aria-expanded', String(open));
      const label = t.querySelector<HTMLElement>('span');
      const text = open ? label?.dataset.hide : label?.dataset.show;
      if (label && text) label.textContent = text;
    });
  }

  #copy(btn: HTMLButtonElement): void {
    const code = this.querySelector('pre code');
    const label = btn.querySelector<HTMLElement>('span');
    if (!code || !label) return;
    copyWithFeedback(codeText(code), label, btn.dataset.copied ?? 'Copied!');
  }
}

/** Text eines Code-Blocks, ohne die Spalte von highlightjs-line-numbers. */
export function codeText(code: Element): string {
  const rows = code.querySelectorAll<HTMLElement>('.hljs-ln-code');
  if (rows.length === 0) return (code as HTMLElement).innerText;
  return Array.from(rows, (r) => r.innerText.replace(/\n$/, '')).join('\n');
}
