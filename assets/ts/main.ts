// Einstiegspunkt: wird von layouts/partials/head/scripts.html mit js.Build gebaut.
import { AsciiTerm } from './components/ascii-term';
import { BackToTop } from './components/back-to-top';
import { CodeFile } from './components/code-file';
import { DropDown } from './components/drop-down';
import { TagDrawer } from './components/tag-drawer';
import { ThemeToggle } from './components/theme-toggle';
import { initLegacyTabs } from './legacy/tabs';
import { initTheme } from './lib/theme';

const components: Record<string, CustomElementConstructor> = {
  'theme-toggle': ThemeToggle,
  'tag-drawer': TagDrawer,
  'drop-down': DropDown,
  'back-to-top': BackToTop,
  'code-file': CodeFile,
  'ascii-term': AsciiTerm,
};

for (const [name, ctor] of Object.entries(components)) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}

initTheme();
initLegacyTabs();
