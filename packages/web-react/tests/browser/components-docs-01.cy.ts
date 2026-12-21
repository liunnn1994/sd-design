import { checkComponentDocs } from './docs-contract';

describe('shared React documentation 1', () => {
  for (const component of [
    'watermark',
    'tag-group',
    'progress',
    'statistic',
    'collapse',
    'timeline',
    'steps',
    'breadcrumb',
    'dropdown',
    'layout',
    'drawer',
    'grid',
    'descriptions',
    'page-header',
    'result',
    'skeleton',
    'card',
    'alert',
    'popconfirm',
    'popover',
    'avatar',
    'link',
    'ellipsis',
    'clamp',
    'tooltip',
    'scrollbar',
    'menu',
    'affix',
    'tabs',
    'anchor',
    'back-top',
    'qr-code',
    'selectable-card',
    'mention',
    'carousel',
    'list',
    'modal',
    'auto-complete',
    'pagination',
    'trigger',
    'number-flow',
    'badge',
    'message',
  ]) {
    it(component + ': shared scenes, navigation and framework counterpart', () =>
      checkComponentDocs(component),
    );
  }
});

it('keeps both Avatar loading strategies in the API type cell', () => {
  const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
  for (const prefix of ['', '/react']) {
    cy.visit(origin + prefix + '/components/avatar/');
    cy.contains('td', '图片加载策略')
      .parent()
      .find('td')
      .should('have.length', 5)
      .eq(2)
      .should('contain.text', 'lazy')
      .and('contain.text', 'eager');
  }
});
