import type { Plugin } from 'vite';

import { transformWithOxc } from 'vite';

export function vueScriptLangTransform(): Plugin {
  return {
    name: 'sd:vue-script-lang-transform',
    enforce: 'pre',
    transform(code, id) {
      // Vite infers the language from the extension, so it needs the virtual SFC block's language explicitly.
      if (!id.includes('?vue&type=script')) return;
      const lang = id.match(/[?&]lang\.(ts|tsx|js|jsx)(?:&|$)/)?.[1] as
        | 'ts'
        | 'tsx'
        | 'js'
        | 'jsx'
        | undefined;
      if (!lang) return;
      return transformWithOxc(code, id, {
        lang,
        jsx: { runtime: 'automatic', importSource: 'vue' },
        target: 'esnext',
      });
    },
  };
}
