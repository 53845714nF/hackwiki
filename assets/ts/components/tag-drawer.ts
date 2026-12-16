/**
 * <tag-drawer><dialog id="…">…</dialog></tag-drawer>
 * (Markup: layouts/partials/site/tag-drawer.html)
 *
 * Öffnet den Dialog über Links mit data-drawer="<dialog-id>".
 * Fokusfalle, Escape und Hintergrund-Sperre liefert <dialog> selbst;
 * hier kommt nur Schließen per Klick auf den Hintergrund dazu.
 * Ohne JavaScript bleiben die Auslöser normale Links (auf /tags/).
 */
export class TagDrawer extends HTMLElement {
  #dialog: HTMLDialogElement | null = null;

  readonly #onTrigger = (e: MouseEvent): void => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const trigger = (e.target as Element).closest<HTMLElement>('[data-drawer]');
    if (!trigger || trigger.dataset.drawer !== this.#dialog?.id) return;
    e.preventDefault();
    this.open();
  };

  readonly #onDialogClick = (e: MouseEvent): void => {
    // Klick direkt auf das <dialog>-Element = Klick auf den Hintergrund (::backdrop)
    if (e.target === this.#dialog) this.close();
  };

  readonly #onClose = (): void => this.#setExpanded(false);

  connectedCallback(): void {
    this.#dialog = this.querySelector('dialog');
    if (!this.#dialog) return;
    document.addEventListener('click', this.#onTrigger);
    this.#dialog.addEventListener('click', this.#onDialogClick);
    this.#dialog.addEventListener('close', this.#onClose);
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this.#onTrigger);
    this.#dialog?.removeEventListener('click', this.#onDialogClick);
    this.#dialog?.removeEventListener('close', this.#onClose);
  }

  open(): void {
    if (!this.#dialog || this.#dialog.open) return;
    this.#dialog.showModal();
    this.#setExpanded(true);
  }

  close(): void {
    this.#dialog?.close();
  }

  #setExpanded(open: boolean): void {
    const id = this.#dialog?.id;
    if (!id) return;
    document
      .querySelectorAll(`[data-drawer="${CSS.escape(id)}"]`)
      .forEach((t) => t.setAttribute('aria-expanded', String(open)));
  }
}
