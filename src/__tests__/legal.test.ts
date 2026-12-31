import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseHashRoute, parseLocationRoute } from '../lib/router';
import { LegalView } from '../components/layout/LegalView';

describe('legal page routing', () => {
  it.each(['privacy', 'terms'] as const)('serves %s through clean paths and hash routes', (kind) => {
    for (const path of ['/' + kind, '/' + kind + '/', '/' + kind + '.html']) {
      expect(parseLocationRoute('', path)).toEqual({ kind });
      expect(parseLocationRoute('#', path)).toEqual({ kind });
    }
    expect(parseHashRoute('#/' + kind)).toEqual({ kind });
    expect(parseLocationRoute('#/' + kind, '/')).toEqual({ kind });
  });

  it('lets an explicit hash route leave a legal page', () => {
    expect(parseLocationRoute('#/', '/privacy')).toEqual({ kind: 'home' });
    expect(parseLocationRoute('#/about', '/terms')).toEqual({ kind: 'about' });
    expect(parseLocationRoute('#/terms', '/privacy')).toEqual({ kind: 'terms' });
    expect(parseLocationRoute('', '/')).toEqual({ kind: 'home' });
    expect(parseLocationRoute('', '/privacy-other')).toEqual({ kind: 'home' });
  });

  it.each(['privacy', 'terms'] as const)('renders %s content without a browser', (kind) => {
    const html = renderToStaticMarkup(createElement(LegalView, { kind, prerender: true }));
    expect(html).toContain(kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service');
    expect(html).toContain('December 31, 2026');
    expect(html).toContain('plain-language summary');
    expect(html).not.toContain('nev@senkrov.com');
  });
});
