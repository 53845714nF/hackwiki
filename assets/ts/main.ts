// Einstiegspunkt: wird von layouts/partials/head/scripts.html mit js.Build gebaut.
import { AsciiTerm } from './components/ascii-term';
import { CodeFile } from './components/code-file';
import { ThemeToggle } from './components/theme-toggle';
import { initTheme } from './lib/theme';

const components: Record<string, CustomElementConstructor> = {
  'theme-toggle': ThemeToggle,
  'code-file': CodeFile,
  'ascii-term': AsciiTerm,
};

for (const [name, ctor] of Object.entries(components)) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}

initTheme();
