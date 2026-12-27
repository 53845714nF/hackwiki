import { currentTheme, THEME_CHANGE } from '../lib/theme';

interface BrainJarScene {
  resize(): void;
  start(): void;
  stop(): void;
  setPointer(x: number, y: number): void;
  poke(x: number): void;
  setDark(dark: boolean): void;
  dispose(): void;
}

/**
 * <brain-jar data-module="…" data-model="…" data-banner="…">
 *   <img …>
 * </brain-jar>
 *
 * Das Bild ist Platzhalter und Fallback (kein WebGL, Ladefehler, Datensparmodus).
 * three.js und das Modell werden erst nachgeladen, wenn das Element sichtbar ist.
 * Bei prefers-reduced-motion gibt es ein Standbild.
 */
export class BrainJar extends HTMLElement {
  #scene?: BrainJarScene;
  #canvas?: HTMLCanvasElement;
  #visible?: IntersectionObserver;
  #resize?: ResizeObserver;
  #loading = false;
  #onScreen = false;

  readonly #onTheme = (): void => this.#scene?.setDark(currentTheme() === 'dark');
  readonly #onPlay = (): void => {
    if (this.#onScreen && !document.hidden) this.#scene?.start();
    else this.#scene?.stop();
  };
  readonly #onPointer = (e: PointerEvent): void => {
    const r = this.getBoundingClientRect();
    this.#scene?.setPointer(
      (e.clientX - r.left - r.width / 2) / (innerWidth * 0.5),
      -(e.clientY - r.top - r.height / 2) / (innerHeight * 0.5),
    );
  };
  readonly #onLeave = (): void => this.#scene?.setPointer(0, 0);
  readonly #onClick = (e: MouseEvent): void => {
    const r = this.getBoundingClientRect();
    this.#scene?.poke(r.left + r.width / 2 - e.clientX);
  };

  connectedCallback(): void {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData) return;
    this.#visible = new IntersectionObserver(([entry]) => {
      this.#onScreen = entry.isIntersecting;
      if (this.#onScreen && !this.#loading) void this.#load();
      this.#onPlay();
    });
    this.#visible.observe(this);
  }

  disconnectedCallback(): void {
    this.#visible?.disconnect();
    this.#resize?.disconnect();
    document.removeEventListener(THEME_CHANGE, this.#onTheme);
    document.removeEventListener('visibilitychange', this.#onPlay);
    document.documentElement.removeEventListener('pointerleave', this.#onLeave);
    window.removeEventListener('pointermove', this.#onPointer);
    this.removeEventListener('click', this.#onClick);
    this.#scene?.dispose();
    this.#scene = undefined;
    this.#canvas?.remove();
    this.classList.remove('is-ready');
    this.#loading = false;
  }

  async #load(): Promise<void> {
    this.#loading = true;
    const { module, model, banner } = this.dataset;
    if (!module || !model || !banner) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'brain-jar__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    this.append(canvas);
    this.#canvas = canvas;
    try {
      const { createBrainJar } = await import(module);
      const scene: BrainJarScene = await createBrainJar(canvas, {
        model,
        banner,
        dark: currentTheme() === 'dark',
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
      if (!this.isConnected || this.#canvas !== canvas) {
        scene.dispose();
        return;
      }
      this.#scene = scene;
    } catch (err) {
      console.warn('brain-jar: 3D nicht verfügbar, Bild bleibt', err);
      canvas.remove();
      return;
    }
    this.#resize = new ResizeObserver(() => this.#scene?.resize());
    this.#resize.observe(canvas);
    document.addEventListener(THEME_CHANGE, this.#onTheme);
    document.addEventListener('visibilitychange', this.#onPlay);
    document.documentElement.addEventListener('pointerleave', this.#onLeave);
    window.addEventListener('pointermove', this.#onPointer, { passive: true });
    this.addEventListener('click', this.#onClick);
    this.#onTheme();
    this.#onPlay();
    this.classList.add('is-ready');
  }
}
