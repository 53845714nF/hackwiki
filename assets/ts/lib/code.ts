import { copyWithFeedback } from './clipboard';

/** Text eines Code-Blocks, ohne die Spalte von highlightjs-line-numbers. */
export function codeText(code: Element): string {
  const rows = code.querySelectorAll<HTMLElement>('.hljs-ln-code');
  if (rows.length === 0) return (code as HTMLElement).innerText;
  return Array.from(rows, (r) => r.innerText.replace(/\n$/, '')).join('\n');
}

/** Kopiert den Code unter `root` und zeigt die Bestätigung im <span> des Buttons. */
export function copyCode(root: Element, button: HTMLElement): void {
  const code = root.querySelector('pre code');
  const label = button.querySelector<HTMLElement>('span') ?? button;
  if (code) copyWithFeedback(codeText(code), label, button.dataset.copied ?? 'Copied!');
}
