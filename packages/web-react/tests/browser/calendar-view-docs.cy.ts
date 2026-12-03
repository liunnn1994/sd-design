import { checkComponentDocs } from './docs-contract';

describe('React Calendar documentation', () => {
  it('documents shared calendar scenes and framework navigation', () =>
    checkComponentDocs('calendar'));

  for (const framework of ['vue', 'react']) {
    it(`uses the SD Design palette for ${framework} events`, () => {
      const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
      const prefix = framework === 'react' ? '/react' : '';
      cy.visit(`${origin}${prefix}/components/calendar/`);
      cy.get('.demo-block')
        .first()
        .scrollIntoView()
        .within(() => {
          for (const hue of ['blue', 'green', 'orange']) {
            const token = `--sd-${hue}-6`;
            cy.get(`.sd-calendar__event[style*="${token}"]`, { timeout: 20000 })
              .first()
              .should(($event) => {
                const element = $event[0];
                const style = element.ownerDocument.defaultView!.getComputedStyle(element);
                const channels = style.getPropertyValue(token).trim().split(/,\s*/);
                expect(style.backgroundColor).to.equal(`rgba(${channels.join(', ')}, 0.16)`);
              });
          }
        });
    });
    it(`opens details and edits, duplicates, and deletes an event in ${framework}`, () => {
      const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
      cy.visit(`${origin}${framework === 'react' ? '/react' : ''}/components/calendar/`);
      const details = () => cy.get('[aria-label="日程详情"]:visible');
      cy.get('[data-example="calendar/basic"]')
        .scrollIntoView()
        .contains('.sd-calendar__event button', '产品需求评审', { timeout: 20000 })
        .scrollIntoView({ offset: { top: -100, left: 0 } })
        .click();
      details()
        .should('contain.text', '09:00 – 11:00')
        .contains('button', '编辑')
        .should('have.class', 'sd-btn-primary')
        .click();
      details().find('input').clear().type('日程回归');
      details().contains('button', '保存').click();
      details()
        .should('contain.text', '日程回归')
        .contains('button', '复制')
        .should('have.class', 'sd-btn-secondary')
        .click();
      cy.contains('.sd-calendar__event button', '日程回归（副本）').click({ force: true });
      details().contains('button', '删除').click();
      cy.contains('.sd-calendar__event button', '日程回归（副本）').should('not.exist');
      cy.contains('button', '撤销上一步').should('have.class', 'sd-btn-primary').click();
      cy.contains('.sd-calendar__event button', '日程回归（副本）').should('exist');
      cy.contains('button', '撤销上一步').click();
      cy.contains('[role="status"]', '没有可撤销的修改').should('be.visible');
      cy.contains('.sd-calendar__event button', '日程回归').should('exist');
    });
    it(`toggles week numbers in week, multi-day, and month views in ${framework}`, () => {
      const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
      cy.visit(`${origin}${framework === 'react' ? '/react' : ''}/components/calendar/`);
      cy.get('[data-example="calendar/view-layout"]')
        .scrollIntoView()
        .contains('label', '显示周数', { timeout: 20000 })
        .closest('section')
        .within(() => {
          cy.contains('.sd-calendar__view-button', /^周$/).click();
          cy.get('.sd-calendar__title small').should('not.exist');
          cy.contains('label', '显示周数').click();
          cy.get('.sd-calendar__title small').should('be.visible');
          cy.contains('.sd-calendar__view-button', /^多日$/).click();
          cy.get('.sd-calendar__title small').should(($title) => {
            expect($title.text()).to.match(/\d+–\d+/);
          });
          cy.contains('label', '显示周数').click();
          cy.get('.sd-calendar__title small').should('not.exist');
          cy.contains('label', '显示周数').click();
          cy.contains('.sd-calendar__view-button', /^月$/).click();
          cy.get('.sd-calendar__week-number').should('exist');
          cy.contains('label', '显示周数').click();
          cy.get('.sd-calendar__week-number').should('not.exist');
        });
    });
  }
});
