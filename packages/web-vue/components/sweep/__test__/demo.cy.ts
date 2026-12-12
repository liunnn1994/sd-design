import type { Component } from 'vue';

import { runDemoTests } from '../../../cypress/support/demo-test';

const demos = import.meta.glob<{ default: Component }>(
  '../../../../sd-vue-docs/src/components/generated/sweep/*.vue',
);

runDemoTests('sweep', demos, (name) => {
  if (name.includes('options')) {
    cy.get('[aria-label="扫带方向"] input[type="radio"]').should('have.length', 5);
    cy.get('[aria-label="配色预设"] input[type="radio"]').should('have.length', 6);
    cy.get('[aria-label="从波尾至波前的颜色"] button').should('have.length', 4);
    cy.contains('[aria-label="扫带方向"] label', '左').click();
    cy.contains('[aria-label="配色预设"] label', '默认').click();
    cy.get('code').should('contain.text', "'left'").and('contain.text', 'colors: null');
    cy.get('button[aria-label="颜色 1"]').click();
    cy.get('.sd-color-picker-format-input input:visible').first().clear().type('123456{enter}');
    cy.get('code').should('contain.text', '#123456');
    cy.get('[aria-label="配色预设"] input:checked').should('not.exist');
    cy.contains('[aria-label="扫带方向"] label', '左').click();
    cy.contains('button', '播放扫带').click();
    cy.get('[data-sweep-band]').should('exist');
    cy.get('[data-sweep-band]', { timeout: 10000 }).should('not.exist');
    cy.contains('button', '播放扫带').should('be.visible');
    return;
  }
  if (name.includes('slide')) {
    cy.get('.sd-card .sd-list-item').should('have.length', 3);
    cy.get('.sd-card')
      .contains('button', '长按确认')
      .as('hold')
      .trigger('pointerdown', { eventConstructor: 'PointerEvent', button: 0, isPrimary: true });
    cy.get('@hold')
      .should('have.class', 'sd-btn-outline')
      .find('[data-hold-fill]')
      .should(($fill) => {
        const style = $fill[0].ownerDocument.defaultView!.getComputedStyle($fill[0]);
        const remaining = Number(style.clipPath.match(/([\d.]+)%/)?.[1]);
        expect(remaining).to.be.greaterThan(0).and.lessThan(100);
      });
    cy.get('@hold').trigger('pointerup', { eventConstructor: 'PointerEvent', isPrimary: true });
    cy.get('@hold').should(($button) => {
      expect($button[0].getAnimations({ subtree: true })).to.have.length(0);
    });
    cy.get('@hold').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.contains('.sd-card button', '正在打开…').should('be.disabled');
    cy.contains('p', '工作区已打开', { timeout: 10000 }).should('exist');
    cy.get('.sd-card').contains('button', '返回起点').should('have.class', 'sd-btn-status-success');
    return;
  }
  cy.contains('button', '立即支付').click();
  cy.contains('button', '支付中').should('exist');
  cy.contains('p', '已支付', { timeout: 10000 }).should('exist');
});
