/** Kopiert Text und zeigt kurz eine Bestätigung im Label an. */
export async function copyWithFeedback(text: string, label: HTMLElement, done: string, ms = 1500): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    return; // kein Clipboard-Zugriff (z. B. http ohne TLS): still ignorieren
  }
  const original = label.dataset.label ?? label.textContent ?? '';
  label.dataset.label = original;
  label.textContent = done;
  window.setTimeout(() => {
    label.textContent = original;
  }, ms);
}
