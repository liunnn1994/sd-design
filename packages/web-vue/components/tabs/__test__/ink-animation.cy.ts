import { h } from 'vue';

import Tabs, { TabPane } from '../index';

describe('Tabs ink animation', () => {
  for (const position of ['top', 'left'] as const) {
    it(`respects animation for the ${position} indicator`, () => {
      cy.mount(Tabs, {
        props: { position },
        slots: {
          default: () =>
            [1, 2].map((key) => h(TabPane, { key, title: `Tab ${key}` }, () => `Panel ${key}`)),
        },
      });
      cy.get('.sd-tabs-nav-ink').should('have.css', 'transition-duration', '0.2s, 0.2s');
      cy.get('.sd-tabs-content-item-active').should('have.css', 'transition-duration', '0.2s');
      cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ animation: false }));
      cy.get('.sd-tabs-nav-ink').should('have.css', 'transition-duration', '0s');
      cy.get('.sd-tabs-content-item-active').should('have.css', 'transition-duration', '0s');
    });
  }
});
