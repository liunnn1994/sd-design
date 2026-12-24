import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import elixirHeex from 'shiki/langs/elixir-heex.mjs';

import { vueScriptLangTransform } from '../web-vue/vite-vue-script-transform.ts';
import { browserTargets } from './scripts/browser-targets.ts';
import { docsSidebar } from './src/generated/docs-sidebar.ts';
import { frameworkDocs } from './src/integrations/framework-docs.ts';
import { sdDocsLlmsIntegration } from './src/integrations/llms/index.ts';
import { reactSourcePattern, scopedReactRefresh } from './src/integrations/scoped-react-refresh.ts';

// dayjs 默认内置英文；此处仅需显式注册项目使用的非默认语言。
const dayjsLocaleDependencies = ['dayjs/locale/zh-cn'];

const themeBridgeScript = String.raw`
(() => {
  const applyTheme = () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.setAttribute('data-sd-theme', isDark ? 'dark' : 'light');

    if (isDark) {
      document.body.setAttribute('sd-theme', 'dark');
      return;
    }

    document.body.removeAttribute('sd-theme');
  };

  const start = () => {
    document.documentElement.classList.add('sd-design-system-scrollbar');
    applyTheme();

    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    return;
  }

  start();
})();
`;

const demoLazyLoadScript = String.raw`
(function () {
  function initLazyDemos() {
    var blocks = document.querySelectorAll('.demo-block[data-deferred]');
    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i];
      var tmpl = block.querySelector('.demo-block__deferred-island');
      var mount = block.querySelector('.demo-block__preview-content');
      if (!tmpl || !mount || tmpl.content.childNodes.length === 0) continue;

      (function (b, t, m) {
        var io = new IntersectionObserver(
          function (entries) {
            for (var j = 0; j < entries.length; j++) {
              if (!entries[j].isIntersecting) continue;
              io.disconnect();
              customElements.whenDefined('astro-island').then(function () {
                m.appendChild(t.content);
                b.removeAttribute('data-deferred');
                b.setAttribute('data-loaded', '');
              });
              return;
            }
          },
          { rootMargin: '300px 0px' },
        );
        io.observe(b);
      })(block, tmpl, mount);
    }
  }

  document.addEventListener('astro:after-swap', initLazyDemos);
})();
`;

export default defineConfig({
  site: 'https://sd-design.js.org/',
  // Astro v7 changed compressHTML's default to 'jsx' (JSX-style whitespace
  // stripping). Keep v6 behavior to avoid whitespace regressions in the
  // hand-written .astro components; revisit when adopting the new default.
  compressHTML: true,
  vite: {
    ssr: { external: ['@sdata/web-vue', '@sdata/web-react'] },
    server: {
      watch: { ignored: ['**/public/vendor/**'] },
      warmup: { ssrFiles: ['./src/components/home/HomeLanding.astro', './src/pages/_app.ts'] },
    },
    build: {
      target: browserTargets,
      cssTarget: browserTargets,
    },
    preview: { headers: { 'Access-Control-Allow-Origin': '*' } },
    resolve: {
      alias: [
        {
          find: /^@style\/(.*)$/,
          replacement: `${fileURLToPath(new URL('../web-vue/components/style/', import.meta.url))}$1`,
        },
        {
          find: /^@components\/(.*)$/,
          replacement: `${fileURLToPath(new URL('../web-vue/components/', import.meta.url))}$1`,
        },
      ],
    },
    optimizeDeps: {
      // pdf.js and Shiki are already ESM. Keep their lazy imports out of the optimizer so
      // pre-bundling cannot invalidate URLs retained by hydrated islands.
      exclude: ['pdfjs-dist', 'shiki'],
      // Pre-bundle lazy renderers before the first demo opens. Discovering these
      // on demand invalidates URLs already held by hydrated Vue islands.
      include: [
        // The global Vue plugin and icon barrels otherwise fan out into thousands of dev requests.
        '@sdata/web-vue',
        '@sdata/web-vue/es/icon.js',
        '@sdata/web-vue/es/icon/index.js',
        'vue/jsx-runtime',
        'livecodes',
        '@mlc-ai/web-llm',
        ...dayjsLocaleDependencies,
        '@sdata/web-vue > cropperjs',
        '@sdata/web-vue > @videojs/html/audio/player',
        '@sdata/web-vue > @videojs/html/audio/skin',
        '@sdata/web-vue > @videojs/html/audio/neutral-skin',
        '@sdata/web-vue > @videojs/html/video/player',
        '@sdata/web-vue > @videojs/html/video/skin',
        '@sdata/web-vue > @videojs/html/video/neutral-skin',
      ],
    },
    plugins: [tailwindcss(), scopedReactRefresh(), vueScriptLangTransform()],
  },
  integrations: [
    frameworkDocs(),
    sdDocsLlmsIntegration(),
    starlight({
      title: 'SD Design',
      // Shiki's Vue grammar loads Elixir, whose HEEx injection is missing from bundledLanguages.
      expressiveCode: { shiki: { langs: elixirHeex } },
      logo: { src: './public/logo-icon.png', alt: '', replacesTitle: true },
      description: 'SD Design 组件文档站。',
      favicon: '/favicon.ico',
      defaultLocale: 'root',
      locales: {
        root: {
          label: '简体中文',
          lang: 'zh-CN',
        },
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/liunnn1994/sd-design',
        },
      ],
      sidebar: docsSidebar,
      routeMiddleware: './src/framework-route-data.ts',
      components: {
        Sidebar: './src/components/starlight/Sidebar.astro',
        Search: './src/components/starlight/Search.astro',
        MarkdownContent: './src/components/starlight/MarkdownContent.astro',
        ThemeSelect: './src/components/starlight/ThemeSelect.astro',
      },
      customCss: [
        './src/styles/sd-vue.scss',
        './src/styles/site.css',
        './src/styles/starlight.scss',
        'katex/dist/katex.min.css',
      ],
      head: [
        {
          // Establish the order before the bundled stylesheets register their layers.
          tag: 'style',
          content:
            '@layer sd-design, theme, base, popover-polyfill, starlight.base, starlight.reset, markstream;',
        },
        {
          tag: 'link',
          attrs: {
            rel: 'apple-touch-icon',
            href: '/apple-touch-icon.png',
            sizes: '180x180',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            type: 'image/png',
            sizes: '32x32',
            href: '/favicon-32x32.png',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            type: 'image/png',
            sizes: '16x16',
            href: '/favicon-16x16.png',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'manifest',
            href: '/site.webmanifest',
          },
        },
        { tag: 'script', attrs: { type: 'module', src: '/vendor/sd-web-vue/dist/polyfills.js' } },
        { tag: 'script', content: themeBridgeScript },
        { tag: 'script', content: demoLazyLoadScript },
      ],
      disable404Route: true,
      lastUpdated: true,
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      pagination: true,
      credits: false,
    }),
    mdx(),
    // Vue uses SFCs; keep TSX exclusively on the React transform and dependency scanner.
    vue({ appEntrypoint: '/src/pages/_app.ts' }),
    react({ include: reactSourcePattern }),
  ],
});
