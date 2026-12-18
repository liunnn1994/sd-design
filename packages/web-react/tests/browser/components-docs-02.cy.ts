import { checkComponentDocs } from './docs-contract';

describe('shared React documentation 2', () => {
  for (const component of [
    'select',
    'input-tag',
    'copy',
    'secret',
    'notification',
    'input-mask',
    'verification-code',
    'slider',
    'rate',
    'checkbox',
    'radio',
    'input-number',
    'textarea',
    'input',
    'form',
    'tag',
    'switch',
  ]) {
    it(component + ': shared scenes, navigation and framework counterpart', () =>
      checkComponentDocs(component),
    );
  }

  for (const framework of ['vue', 'react']) {
    it(`${framework}: tag examples pair labels with matching icons`, () => {
      cy.visit(`${framework === 'react' ? '/react' : ''}/components/tag/`);
      cy.get('[data-example="tag/icon"]')
        .scrollIntoView()
        .within(() => {
          for (const [label, name] of [
            ['文件夹', 'folder'],
            ['通知', 'bell'],
            ['邮件', 'mail'],
            ['日历', 'calendar'],
          ] as const) {
            cy.contains('.sd-tag', label)
              .find('.kubai-icon-' + name)
              .should('be.visible');
          }
        });
    });
  }
});
