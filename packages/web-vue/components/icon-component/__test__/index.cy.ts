import { h } from 'vue';

import Plus from 'kubai-icons-vue/line/icons/plus';

import Icon from '../icon.vue';

describe('Icon', () => {
  it('renders a Kubai component using the requested size and color', () => {
    cy.mount(Icon, { props: { component: Plus, size: 18 }, attrs: { color: 'tomato' } });
    cy.get('svg.kubai-icon-plus').should('have.css', 'width', '18px');
    cy.get('svg.kubai-icon-plus path').should('have.css', 'stroke', 'rgb(255, 99, 71)');
  });

  it('applies the type as a class on the svg', () => {
    cy.mount(Icon, { props: { type: 'my-custom-icon' } });

    cy.get('svg').should('have.class', 'sd-icon').and('have.class', 'my-custom-icon');
  });

  it('applies numeric size as px font-size', () => {
    cy.mount(Icon, { props: { size: 32 } });

    cy.get('svg').should('have.css', 'font-size', '32px');
  });

  it('applies rotate as a rotation transform', () => {
    cy.mount(Icon, { props: { rotate: 45 } });

    cy.get('svg').should('have.attr', 'style').and('contain', 'rotate(45deg)');
  });

  it('does not apply a transform when rotate is 0', () => {
    cy.mount(Icon, { props: { rotate: 0 } });

    cy.get('svg').should('have.css', 'transform', 'none');
  });

  it('applies the loading class when spin is true and not when false', () => {
    cy.mount(Icon, { props: { spin: true } });
    cy.get('svg').should('have.class', 'sd-icon-loading');

    cy.mount(Icon, { props: { spin: false } });
    cy.get('svg').should('not.have.class', 'sd-icon-loading');
  });

  it('renders default slot content inside the svg', () => {
    cy.mount(() => h(Icon, null, () => h('title', 'Inline icon')));

    cy.get('svg title').should('have.text', 'Inline icon');
    cy.get('use').should('not.exist');
  });
});
