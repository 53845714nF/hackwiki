/**
 * <code-tabs>  (Markup: layouts/shortcodes/tabsCode.html)
 *   <div role="tablist"> <button role="tab" aria-controls="…">…</button> … </div>
 *   <div role="tabpanel" id="…">…</div> …
 * </code-tabs>
 *
 * Tabs nach dem ARIA-Muster: Klick oder Pfeiltasten/Pos1/Ende wechseln den Tab,
 * nur der aktive Tab ist per Tab-Taste erreichbar (roving tabindex).
 * Ohne JavaScript zeigt CSS alle Panels untereinander (code-tabs:not(:defined)).
 */
export class CodeTabs extends HTMLElement {
  get #tabs(): HTMLButtonElement[] {
    return Array.from(this.querySelectorAll<HTMLButtonElement>(':scope > [role="tablist"] > [role="tab"]'));
  }

  readonly #onClick = (e: MouseEvent): void => {
    const tab = (e.target as Element).closest<HTMLButtonElement>('[role="tab"]');
    if (tab && this.#tabs.includes(tab)) this.select(tab);
  };

  readonly #onKey = (e: KeyboardEvent): void => {
    const tabs = this.#tabs;
    const current = tabs.indexOf(e.target as HTMLButtonElement);
    if (current < 0) return;
    const next: Record<string, number> = {
      ArrowRight: (current + 1) % tabs.length,
      ArrowLeft: (current - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    const target = tabs[next[e.key]];
    this.select(target);
    target.focus();
  };

  connectedCallback(): void {
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKey);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
  }

  select(active: HTMLButtonElement): void {
    for (const tab of this.#tabs) {
      const selected = tab === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = this.querySelector<HTMLElement>(`#${CSS.escape(tab.getAttribute('aria-controls') ?? '')}`);
      if (panel) panel.hidden = !selected;
    }
  }
}
