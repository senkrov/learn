import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';

function prerenderLegalPages(): Plugin {
  return {
    name: 'learn-prerender-legal-pages',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        const index = bundle['index.html'];
        if (!index || index.type !== 'asset') {
          this.error('Cannot prerender legal pages: index.html was not generated.');
        }
        const template = String(index.source);

        const [{ createElement }, { renderToStaticMarkup }, { LegalView }, { LEGAL_DOCUMENTS }] =
          await Promise.all([
            import('react'),
            import('react-dom/server'),
            import('./src/components/layout/LegalView'),
            import('./src/data/legal'),
          ]);

        for (const kind of ['privacy', 'terms'] as const) {
          const doc = LEGAL_DOCUMENTS[kind];
          const markup = renderToStaticMarkup(
            createElement(
              'div',
              { className: 'min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--fg)]' },
              createElement(
                'header',
                { className: 'border-b border-[var(--border)]' },
                createElement(
                  'div',
                  { className: 'max-w-[1040px] mx-auto px-5 sm:px-6 h-16 flex items-center' },
                  createElement(
                    'a',
                    { href: '/', className: 'font-serif-editorial text-[23px] font-medium tracking-[-0.02em] text-[var(--fg)]' },
                    'Learn'
                  )
                )
              ),
              createElement('div', { className: 'flex-1' }, createElement(LegalView, { kind, prerender: true }))
            )
          );

          // Root-relative asset paths work with and without a trailing slash.
          const html = template
            .replace(/(src|href)="\.\/assets\//g, '$1="/assets/')
            .replace('<title>Learn</title>', () =>
              `<title>${doc.title} — Learn</title>\n    <link rel="canonical" href="https://learn.senkrov.com/${kind}" />\n    <meta name="description" content="${doc.note}" />`
            )
            .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`);

          // Cloudflare serves privacy.html at /privacy with HTTP 200.
          this.emitFile({ type: 'asset', fileName: `${kind}.html`, source: html });
        }
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [{ enforce: 'pre', ...mdx() }, react({ include: /\.(mdx|tsx?|jsx?)$/ }), tailwindcss(), prerenderLegalPages()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-dom/client'],
        },
      },
    },
  },
});
