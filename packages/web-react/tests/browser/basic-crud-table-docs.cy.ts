import { checkComponentDocs } from './docs-contract';

describe('React BasicCrudTable documentation', () => {
  it('documents shared basic-crud-table scenes and framework navigation', () =>
    checkComponentDocs('basic-crud-table'));

  for (const framework of ['vue', 'react']) {
    it(`keeps the ${framework} toolbar searchable when its actions wrap`, () => {
      const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
      cy.viewport(1000, 680);
      cy.visit(`${origin}${framework === 'react' ? '/react' : ''}/components/basic-crud-table/`);
      const demo = '[data-example="basic-crud-table/toolbar"]';
      cy.get(demo).scrollIntoView();
      cy.get(`${demo} tbody`).should('contain.text', '边缘节点 B');
      cy.get(`${demo} .sd-toolbar-actions`).should(($actions) => {
        const actions = $actions[0]!;
        const body = actions.previousElementSibling!;
        expect(actions.getBoundingClientRect().top).to.be.at.least(
          body.getBoundingClientRect().bottom,
        );
      });
      cy.get(`${demo} .sd-toolbar input[placeholder="设备名称"]`).type('A');
      cy.contains(`${demo} .sd-toolbar button`, '查询').click();
      cy.get(`${demo} tbody`)
        .should('contain.text', '边缘节点 A')
        .and('not.contain.text', '边缘节点 B');
    });
  }
});
