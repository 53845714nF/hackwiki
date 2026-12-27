/**
 * Volltextsuche über den von Hugo erzeugten Index, ohne DOM.
 * Teilwörter zählen mit ("sicherheit" findet "IT-Sicherheit"), alle Begriffe
 * müssen vorkommen. Ohne Treffer wird nach ähnlichen Wörtern gesucht (Tippfehler).
 */
export interface SearchDoc {
  title: string;
  url: string;
  tags: string[];
  summary: string;
  text: string;
}

interface Entry {
  doc: SearchDoc;
  title: string;
  tags: string;
  summary: string;
  text: string;
}

export interface SearchResult {
  docs: SearchDoc[];
  /** Tatsächlich gesuchte Begriffe (nach Tippfehler-Korrektur), normalisiert */
  terms: string[];
  corrected: boolean;
}

/** Kleinschreibung ohne Akzente. Behält die Länge bei, damit Fundstellen auf den Originaltext passen. */
export function fold(s: string): string {
  return s.replace(/[\u00c0-\u024f]/g, (c) => c.normalize('NFD')[0]).toLowerCase();
}

const isWordChar = (c: string | undefined): boolean => c !== undefined && /[\p{L}\p{N}]/u.test(c);

/** Fundstelle, bevorzugt am Wortanfang; -1 ohne Treffer. */
export function find(text: string, term: string): { at: number; wordStart: boolean } {
  const first = text.indexOf(term);
  for (let i = first; i !== -1; i = text.indexOf(term, i + 1)) {
    if (!isWordChar(text[i - 1])) return { at: i, wordStart: true };
  }
  return { at: first, wordStart: false };
}

/** Editierdistanz mit Vertauschung benachbarter Zeichen; bricht über max ab. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], prev2[j - 2] + 1);
      }
    }
    if (Math.min(...row) > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

export class SearchIndex {
  readonly #entries: Entry[];
  #words?: Map<string, number>;

  constructor(docs: SearchDoc[]) {
    this.#entries = docs.map((doc) => ({
      doc,
      title: fold(doc.title),
      tags: fold(doc.tags.join(' ')),
      summary: fold(doc.summary),
      text: fold(doc.text),
    }));
  }

  search(query: string): SearchResult {
    const terms = [...new Set(fold(query.normalize('NFC')).split(/\s+/).filter(Boolean))];
    if (!terms.length) return { docs: [], terms, corrected: false };

    const docs = this.#match(terms);
    if (docs.length) return { docs, terms, corrected: false };

    const similar = terms.map((t) => (this.#known(t) ? t : this.#closest(t)));
    if (similar.every((t, i) => t === terms[i])) return { docs, terms, corrected: false };
    const found = this.#match(similar);
    return found.length ? { docs: found, terms: similar, corrected: true } : { docs, terms, corrected: false };
  }

  #match(terms: string[]): SearchDoc[] {
    const hits: { doc: SearchDoc; score: number }[] = [];
    for (const e of this.#entries) {
      let score = 0;
      for (const term of terms) {
        const s = this.#score(e, term);
        if (!s) {
          score = 0;
          break;
        }
        score += s;
      }
      if (score) hits.push({ doc: e.doc, score });
    }
    // Bei Gleichstand bleibt die Reihenfolge des Index: neueste zuerst
    return hits.sort((a, b) => b.score - a.score).map((h) => h.doc);
  }

  #score(e: Entry, term: string): number {
    const field = (text: string, weight: number): number => {
      const hit = find(text, term);
      return hit.at === -1 ? 0 : hit.wordStart ? weight : weight / 2;
    };
    // Häufigkeit im Text zählt, aber gedeckelt: lange Artikel sollen nicht immer gewinnen
    const count = e.text.split(term).length - 1;
    return (
      field(e.title, 100) + field(e.tags, 40) + field(e.summary, 20) + field(e.text, 5) + Math.min(count, 15)
    );
  }

  #known(term: string): boolean {
    return this.#entries.some((e) => this.#score(e, term) > 0);
  }

  #closest(term: string): string {
    const max = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
    if (!max) return term;
    let best = term;
    let bestDistance = max + 1;
    let bestCount = 0;
    for (const [word, count] of this.#vocabulary()) {
      const d = distance(term, word, max);
      if (d < bestDistance || (d === bestDistance && d <= max && count > bestCount)) {
        best = word;
        bestDistance = d;
        bestCount = count;
      }
    }
    return best;
  }

  #vocabulary(): Map<string, number> {
    if (!this.#words) {
      this.#words = new Map();
      for (const e of this.#entries) {
        for (const w of `${e.title} ${e.tags} ${e.summary} ${e.text}`.match(/[\p{L}\p{N}]{3,}/gu) ?? []) {
          this.#words.set(w, (this.#words.get(w) ?? 0) + 1);
        }
      }
    }
    return this.#words;
  }
}
