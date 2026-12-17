import { checkUploadStartHover } from '../../../web-vue/cypress/support/upload';
import { checkComponentDocs } from './docs-contract';

describe('React Upload documentation', () => {
  for (const prefix of ['', '/react']) {
    it(`${prefix || 'Vue'} 手动上传的开始按钮悬停时保持主题色`, () => {
      cy.visit(`${prefix}/components/upload/`);
      cy.get('[data-example="upload/submit"]')
        .scrollIntoView()
        .within(() => {
          cy.get('input[type=file]')
            .first()
            .selectFile(
              { contents: Cypress.Buffer.from('file'), fileName: 'manual.txt' },
              { force: true },
            );
          checkUploadStartHover();
        });
    });
  }

  it('documents shared upload scenes and framework navigation', () => checkComponentDocs('upload'));
});
