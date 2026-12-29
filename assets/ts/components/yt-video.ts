/**
 * <yt-video data-id="…" data-start="…" data-title="…">Hinweis mit Button</yt-video>
 *
 * Zwei-Klick-Lösung: Der YouTube-Player wird erst nach Klick auf den Button geladen.
 * Die Einwilligung gilt nur für dieses eine Video und wird nicht gespeichert.
 * Ohne JavaScript ist der Button per CSS versteckt, der Link zum Video bleibt.
 */
export class YtVideo extends HTMLElement {
  readonly #onClick = (e: MouseEvent): void => {
    if ((e.target as Element).closest('.video__load')) this.#load();
  };

  connectedCallback(): void {
    this.addEventListener('click', this.#onClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this.#onClick);
  }

  #load(): void {
    const { id, start, title } = this.dataset;
    if (!id) return;
    const url = new URL(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`);
    url.searchParams.set('autoplay', '1');
    if (start) url.searchParams.set('start', start);

    const frame = document.createElement('iframe');
    frame.title = title ?? 'YouTube';
    frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    frame.src = url.href;
    this.replaceChildren(frame);
    frame.focus();
  }
}
