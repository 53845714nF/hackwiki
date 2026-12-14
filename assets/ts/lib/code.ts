import { copyWithFeedback } from './clipboard';

/** Text eines Code-Blocks ohne Chromas Zeilennummern (.ln). */
export function codeText(code: Element): string {
  const lines = code.querySelectorAll<HTMLElement>('.line .cl');
  if (lines.length === 0) return code.textContent ?? '';
  return Array.from(lines, (l) => l.textContent ?? '').join('').replace(/\n$/, '');
}

/** Kopiert den Code unter `root` und zeigt die Bestätigung im <span> des Buttons. */
export function copyCode(root: Element, button: HTMLElement): void {
  const code = root.querySelector('pre code');
  const label = button.querySelector<HTMLElement>('span') ?? button;
  if (code) copyWithFeedback(codeText(code), label, button.dataset.copied ?? 'Copied!');
}
