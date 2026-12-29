// Einstiegspunkt: wird von layouts/partials/head/scripts.html mit js.Build gebaut.
import { AsciiTerm } from './components/ascii-term';
import { BackToTop } from './components/back-to-top';
import { BrainJar } from './components/brain-jar';
import { CodeBlock } from './components/code-block';
import { CodeFile } from './components/code-file';
import { CodeTabs } from './components/code-tabs';
import { DropDown } from './components/drop-down';
import { SiteSearch } from './components/site-search';
import { TagDrawer } from './components/tag-drawer';
import { ThemeToggle } from './components/theme-toggle';
import { YtVideo } from './components/yt-video';
import { initTheme } from './lib/theme';

const components: Record<string, CustomElementConstructor> = {
  'theme-toggle': ThemeToggle,
  'tag-drawer': TagDrawer,
  'site-search': SiteSearch,
  'drop-down': DropDown,
  'back-to-top': BackToTop,
  'code-block': CodeBlock,
  'code-tabs': CodeTabs,
  'code-file': CodeFile,
  'ascii-term': AsciiTerm,
  'brain-jar': BrainJar,
  'yt-video': YtVideo,
};

for (const [name, ctor] of Object.entries(components)) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}

initTheme();
