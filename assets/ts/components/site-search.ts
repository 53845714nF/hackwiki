import { find, fold, SearchIndex, type SearchDoc, type SearchResult } from '../lib/search';

const SNIPPET_LENGTH = 170;

/**
 * <site-search data-index="/search.json" data-target="posts"><form>…</form>…</site-search>
 * (Markup: layouts/partials/site/search.html, nur auf der Blog-Übersicht)
 *
 * Solange etwas eingegeben ist, ersetzen die Treffer das Element mit der id data-target.
 * Die Suche steht als ?q=… in der Adresse und übersteht so "Zurück" und lässt sich verlinken.
 * "/" oder Strg/Cmd+K springt ins Feld, Pfeiltasten wechseln zwischen Feld und Treffern,
 * Enter öffnet den ersten, Escape leert die Suche.
 */
export class SiteSearch extends HTMLElement {
  #input: HTMLInputElement | null = null;
  #status: HTMLElement | null = null;
  #list: HTMLElement | null = null;
  #clear: HTMLElement | null = null;
  #index?: Promise<SearchIndex>;
  #events?: AbortController;

  connectedCallback(): void {
    this.#input = this.querySelector('input');
    this.#status = this.querySelector('[role="status"]');
    this.#list = this.querySelector('ul');
    this.#clear = this.querySelector('.site-search__clear');
    if (!this.#input) return;

    this.#events = new AbortController();
    const { signal } = this.#events;
    document.addEventListener('keydown', this.#onShortcut, { signal });
    this.addEventListener('keydown', this.#onKey, { signal });
    this.#clear?.addEventListener('click', () => this.#reset(), { signal });
    // Index schon beim Fokussieren holen; Fehler meldet erst die Eingabe
    this.#input.addEventListener('focus', () => void this.#load().catch(() => {}), { signal });
    this.#input.addEventListener('input', () => void this.#update(), { signal });
    this.querySelector('form')?.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        void this.#update().then(() => this.#links()[0]?.click());
      },
      { signal },
    );

    const query = new URLSearchParams(location.search).get('q');
    if (query) this.#input.value = query;
    if (this.#input.value) void this.#update();
  }

  disconnectedCallback(): void {
    this.#events?.abort();
  }

  #reset(): void {
    if (!this.#input) return;
    this.#input.value = '';
    this.#input.focus();
    void this.#update();
  }

  readonly #onShortcut = (e: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]')) return;
    const target = e.target as HTMLElement;
    const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
    const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing;
    const ctrlK = e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
    if (!slash && !ctrlK) return;
    e.preventDefault();
    this.#input?.focus();
    this.#input?.select();
  };

  readonly #onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.#input?.value) {
      e.preventDefault();
      this.#reset();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops: HTMLElement[] = [this.#input!, ...this.#links()];
    const current = stops.indexOf(document.activeElement as HTMLElement);
    if (current === -1) return;
    e.preventDefault();
    const next = current + (e.key === 'ArrowDown' ? 1 : -1);
    stops[Math.max(0, Math.min(next, stops.length - 1))].focus();
  };

  #links(): HTMLAnchorElement[] {
    return [...(this.#list?.querySelectorAll('a') ?? [])];
  }

  #load(): Promise<SearchIndex> {
    this.#index ??= fetch(this.dataset.index ?? '')
      .then((r) => {
        if (!r.ok) throw new Error(`Suchindex: HTTP ${r.status}`);
        return r.json() as Promise<SearchDoc[]>;
      })
      .then((docs) => new SearchIndex(docs))
      .catch((err: unknown) => {
        this.#index = undefined; // nächste Eingabe versucht es erneut
        throw err;
      });
    return this.#index;
  }

  async #update(): Promise<void> {
    if (!this.#input?.value.trim()) return this.#show('');
    try {
      const index = await this.#load();
      // Erst nach dem Laden lesen: inzwischen kann weitergetippt oder geleert worden sein
      const query = this.#input.value.trim();
      this.#show(query);
      if (query) this.#render(query, index.search(query));
    } catch (err) {
      console.error(err);
      this.#show('');
      this.#setStatus(this.dataset.error);
    }
  }

  /** Schaltet zwischen Karten und Treffern um und hält die Adresse aktuell. */
  #show(query: string): void {
    const active = query !== '';
    const target = document.getElementById(this.dataset.target ?? '');
    if (target) target.hidden = active;
    if (this.#list) this.#list.hidden = !active;
    if (this.#clear) this.#clear.hidden = !this.#input?.value;
    if (!active) {
      this.#list?.replaceChildren();
      this.#setStatus();
    }
    const url = new URL(location.href);
    if (active) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  #setStatus(text = ''): void {
    if (this.#status) this.#status.textContent = text;
  }

  #render(query: string, { docs, terms, corrected }: SearchResult): void {
    this.#list?.replaceChildren(...docs.map((d) => this.#item(d, terms)));
    if (this.#list) this.#list.hidden = !docs.length;
    if (!docs.length) return this.#setStatus(this.dataset.none?.replace('%s', () => query));
    const count = docs.length === 1 ? this.dataset.single : this.dataset.many?.replace('%d', String(docs.length));
    const similar = corrected ? `${this.dataset.similar?.replace('%s', () => terms.join(' '))} ` : '';
    this.#setStatus(similar + (count ?? ''));
  }

  #item(doc: SearchDoc, terms: string[]): HTMLLIElement {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = doc.url;
    a.className = 'site-search__result';

    const title = document.createElement('span');
    title.className = 'site-search__title';
    title.append(...highlight(doc.title, terms));

    const text = document.createElement('span');
    text.className = 'site-search__text';
    text.append(...highlight(snippet(doc, terms), terms));

    a.append(title, text);
    if (doc.tags.length) {
      const tags = document.createElement('span');
      tags.className = 'site-search__tags';
      tags.append(...highlight(doc.tags.map((t) => `#${t}`).join(' '), terms));
      a.append(tags);
    }
    li.append(a);
    return li;
  }
}

/** Textausschnitt um die erste Fundstelle; ohne Fundstelle im Text die Zusammenfassung. */
function snippet(doc: SearchDoc, terms: string[]): string {
  const summary = fold(doc.summary);
  if (doc.summary && terms.every((t) => summary.includes(t))) return doc.summary;
  const text = fold(doc.text);
  const at = terms.map((t) => find(text, t).at).find((i) => i !== -1);
  if (at === undefined) return doc.summary || doc.text.slice(0, SNIPPET_LENGTH);

  let start = Math.max(0, at - 50);
  if (start > 0) {
    const space = doc.text.indexOf(' ', start);
    if (space !== -1 && space < at) start = space + 1;
  }
  let end = Math.min(doc.text.length, start + SNIPPET_LENGTH);
  if (end < doc.text.length) {
    const space = doc.text.lastIndexOf(' ', end);
    if (space > at) end = space;
  }
  return `${start > 0 ? '… ' : ''}${doc.text.slice(start, end)}${end < doc.text.length ? ' …' : ''}`;
}

/** Zerlegt den Text in Textknoten und <mark>. Kein innerHTML: Inhalte können Code sein. */
function highlight(text: string, terms: string[]): (string | HTMLElement)[] {
  if (!terms.length) return [text];
  const folded = fold(text);
  const parts: (string | HTMLElement)[] = [];
  let pos = 0;
  while (pos < text.length) {
    let at = -1;
    let length = 0;
    for (const t of terms) {
      const i = folded.indexOf(t, pos);
      if (i !== -1 && (at === -1 || i < at || (i === at && t.length > length))) {
        at = i;
        length = t.length;
      }
    }
    if (at === -1) break;
    const mark = document.createElement('mark');
    mark.textContent = text.slice(at, at + length);
    parts.push(text.slice(pos, at), mark);
    pos = at + length;
  }
  parts.push(text.slice(pos));
  return parts;
}
