import { copyCode } from '../lib/code';

/**
 * <code-block class="code-block">  (Markup: layouts/partials/code-block.html)
 *   <button class="code-copy">…</button>
 *   <pre><code>…</code></pre>
 * </code-block>
 *
 * Kopier-Button für codeWide, code und tabsCode.
 * Ohne JavaScript blendet CSS den Button aus (code-block:not(:defined)).
 */
export class CodeBlock extends HTMLElement {
  readonly #onClick = (e: MouseEvent): void => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('.code-copy');
    if (btn && this.contains(btn)) copyCode(this, btn);
  };

  connectedCallback(): void {
    this.addEventListener('click', this.#onClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.#onClick);
  }
}
