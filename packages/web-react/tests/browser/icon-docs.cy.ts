import { checkComponentDocs } from './docs-contract';

describe('React icon documentation', () => {
  it('documents shared icon scenes and framework navigation', () => checkComponentDocs('icon'));

  for (const framework of ['vue', 'react']) {
    it(`${framework}: keeps controls and labels aligned in wide and narrow previews`, () => {
      cy.visit(`${framework === 'react' ? '/react' : ''}/components/icon/`);
      for (const width of [1200, 375]) {
        cy.viewport(width, 800);
        for (const name of ['imports', 'animation', 'catalog']) {
          const preview = `[data-example="icon/${name}"] .demo-block__preview-content`;
          cy.get(preview).scrollIntoView();
          cy.get(preview).find('button[data-kubai-trigger] .kubai-icon').should('be.visible');
          cy.get(preview).should(([root]) => {
            const button = root.querySelector('button[data-kubai-trigger]')!;
            const glyph = button.querySelector('svg')!.getBoundingClientRect();
            const label = button.querySelector('span:last-child')!.getBoundingClientRect();
            const first = root.querySelector('[role="switch"], svg')!.getBoundingClientRect();
            expect(label.left).to.be.greaterThan(glyph.right);
            for (const rect of [first, label]) {
              expect(rect.top + rect.height / 2).to.be.closeTo(glyph.top + glyph.height / 2, 3);
            }
            expect(root.scrollWidth).to.be.at.most(root.clientWidth);
          });
        }
      }
    });

    it(`${framework}: loads visible icons, inherits text color, and searches all three styles`, () => {
      cy.viewport(1100, 720);
      cy.intercept('GET', '**/yoga-mat.*.js').as('yoga');
      cy.visit(`${framework === 'react' ? '/react' : ''}/components/icon/`);
      const gallery = '[data-testid="icon-demo-gallery"]';
      const first = `${gallery} [data-icon="abacus"]`;
      const last = `${gallery} [data-icon="yoga-mat"]`;
      cy.get(first).scrollIntoView();
      cy.get(`${first} svg.kubai-icon-abacus`, { timeout: 20000 }).should('be.visible');
      cy.get(last).should('not.exist');
      cy.get('@yoga.all').should('have.length', 0);
      cy.get('[data-testid="icon-demo-import"]').should('not.exist');
      cy.get('.icon-gallery .variant')
        .trigger('mouseenter')
        .find('.sd-select-view-clear-btn')
        .should('not.exist');
      cy.get('.icon-gallery .filters .sd-select-view')
        .trigger('mouseenter')
        .find('.sd-select-view-clear-btn')
        .should('not.exist');
      const motion = '.icon-gallery [role="switch"]';
      cy.get(motion).should('have.attr', 'aria-checked', 'true');
      cy.get(motion).click().should('have.attr', 'aria-checked', 'false');
      const bead = `${first} [data-n="b01"]`;
      cy.get(bead)
        .invoke('attr', 'transform')
        .then((initial) => {
          cy.get(first).trigger('pointerenter', { pointerType: 'mouse' });
          cy.window().then(
            (win) =>
              new Cypress.Promise<void>((resolve) => {
                win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve()));
              }),
          );
          cy.get(bead).should('have.attr', 'transform', initial);
          cy.get(first).trigger('pointerleave', { pointerType: 'mouse' });
          cy.get(motion).click().should('have.attr', 'aria-checked', 'true');
          cy.get(first).trigger('pointerenter', { pointerType: 'mouse' });
          cy.get(bead).should('not.have.attr', 'transform', initial);
          cy.get(first).trigger('pointerleave', { pointerType: 'mouse' });
          cy.get(bead).should('have.attr', 'transform', initial);
        });
      cy.get('.icon-gallery').invoke('css', 'color', 'rgb(131, 60, 33)');
      cy.get(`${first} svg`).should('not.have.css', 'color', 'rgb(131, 60, 33)');
      cy.contains('.icon-gallery label', '单色').click();
      cy.get(`${first} svg`).should('have.css', 'color', 'rgb(131, 60, 33)');
      cy.get('.icon-gallery .variant').invoke('width').should('be.lessThan', 150);
      cy.get('[data-testid="icon-demo-count"]').should('contain', '3,168 个图标');
      cy.get('.icon-gallery .sd-color-picker-trigger-input input')
        .clear()
        .type('#238451{enter}{esc}');
      cy.get(`${first} svg`).should('have.css', 'color', 'rgb(35, 132, 81)');
      cy.get(gallery).scrollIntoView().scrollTo('bottom');
      cy.wait('@yoga');
      cy.get(first).should('not.exist');
      cy.get(`${last} .kubai-icon-yoga-mat`).should('be.visible');
      cy.get(last).click();
      cy.get('[data-testid="icon-demo-import"]').should(
        'contain',
        `import { YogaMat } from '@sdata/web-${framework}/icons'`,
      );
      cy.get('input[aria-label="搜索图标"]').type('joystick');
      cy.get(`${gallery} [data-icon="arcade-machine"]`).should('exist');
      cy.get(first).should('not.exist');
      cy.get('input[aria-label="搜索图标"]').clear().type('calendar');
      for (const [label, style] of [
        ['双色', 'duotone'],
        ['线性', 'line'],
      ] as const) {
        cy.contains('.icon-gallery label', label).click();
        cy.get(`${gallery} [data-icon="calendar"]`).scrollIntoView().click();
        cy.get(`${gallery} .kubai-icon-calendar.kubai-${style}`).should('be.visible');
        cy.get('[data-testid="icon-demo-import"]').should(
          'contain',
          `@sdata/web-${framework}/icons/${style}`,
        );
      }
      cy.get('.icon-gallery .variant')
        .trigger('mouseenter')
        .find('.sd-select-view-clear-btn')
        .should('not.exist');
      cy.contains('h2', '配置样式与动画').should('exist');
      cy.get('[data-example="icon/imports"]')
        .scrollIntoView()
        .find('.kubai-icon-folder.kubai-duotone')
        .should('be.visible');
      cy.get('[data-example="icon/animation"]')
        .scrollIntoView()
        .within(() => {
          cy.get('.kubai-icon-calendar')
            .should('be.visible')
            .and('have.css', 'color', 'rgb(20, 153, 131)');
          cy.get('[role="switch"]').click().should('have.attr', 'aria-checked', 'false');
        });
      cy.get('[data-example="icon/catalog"]').scrollIntoView();
      cy.get('[data-example="icon/catalog"] .kubai-icon-bookmark')
        .closest('button')
        .click()
        .should('have.attr', 'aria-pressed', 'true');
      cy.get('[data-example="icon/catalog"] .kubai-icon-bookmark [data-n="ribF"]').should(
        'have.attr',
        'opacity',
        '1',
      );
    });
  }
});
