import { h, ref } from 'vue';

import Trigger from '../index';

describe('Trigger resize robustness', () => {
  it('reports resizes before opening and measures the current width when fitting is enabled', () => {
    const onResize = cy.spy().as('resize');
    cy.mount(Trigger, {
      props: { onResize, trigger: 'click' },
      slots: { default: '<button style="width: 120px">Open</button>', content: '<div>Popup</div>' },
    });
    cy.get('@resize').should('have.been.called');
    cy.then(() => onResize.resetHistory());
    cy.get('button').invoke('css', 'width', '210px');
    cy.get('@resize').should('have.been.called');
    cy.get('button').click();
    cy.get('.sd-trigger-popup').should('be.visible');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ autoFitPopupWidth: true }));
    cy.get('.sd-trigger-popup').should('have.css', 'width', '210px');
  });

  for (const prop of ['autoFitPopupWidth', 'autoFitPopupMinWidth']) {
    it(`updates ${prop} when the trigger width changes`, () => {
      const width = ref(120);
      cy.mount({
        setup: () => () =>
          h(
            Trigger,
            { [prop]: true, defaultPopupVisible: true, position: 'bl', autoFitPosition: false },
            {
              default: () => h('button', { style: { width: `${width.value}px` } }, 'Open'),
              content: () => h('div', 'Popup'),
            },
          ),
      });
      const css = prop === 'autoFitPopupWidth' ? 'width' : 'min-width';
      cy.get('.sd-trigger-popup').should('have.css', css, '120px');
      cy.then(() => {
        width.value = 200;
      });
      cy.get('button').should('have.css', 'width', '200px');
      cy.get('.sd-trigger-popup').should('have.css', css, '200px');
    });
  }
});
