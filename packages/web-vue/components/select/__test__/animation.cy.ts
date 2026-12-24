import { h } from 'vue';

import Select from '../index';

describe('Select popup animation', () => {
  it('keeps responsive tags still when hovering options with an overflow counter', () => {
    const options = [
      '双换行 (\\n\\n)',
      '单换行 (\\n)',
      '中文句号 (。)',
      '感叹号 (！)',
      '问号 (？)',
      '中文分号 (；)',
      '英文分号 (;)',
    ];
    cy.mount(
      {
        components: { Select },
        setup: () => ({ options }),
        template: `<div style="display:grid;grid-template-columns:300px 444px;align-items:center">
        <div style="height:48px">Separators</div>
        <Select multiple allow-search allow-clear allow-create :options="options" :default-value="options" />
      </div>`,
      },
      {
        global: { stubs: { 'transition': false, 'transition-group': false } },
      },
    );
    cy.get('.sd-select-view').click();
    cy.get('.sd-select-view-tag-counter:visible').should('exist');
    const moved = cy.spy().as('moved');
    cy.get('.sd-select-view').then(($view) => {
      $view[0].addEventListener('transitionrun', (event) => {
        if (event.propertyName === 'transform') moved();
      });
    });
    for (const label of ['中文句号', '单换行', '问号']) {
      cy.contains('[role=option]', label)
        .trigger('mouseenter')
        .should('have.class', 'sd-select-option-active');
    }
    cy.get('@moved').should('not.have.been.called');
  });
  it('visibly animates opening and closing, including reopening', () => {
    cy.mount(
      { setup: () => () => h(Select, { options: ['Alpha', 'Beta'] }) },
      { global: { stubs: { transition: false } } },
    );
    for (const opening of [true, false, true, false]) {
      cy.get('.sd-select-view').then(($trigger) => {
        const doc = $trigger[0].ownerDocument;
        const win = doc.defaultView!;
        return new Cypress.Promise<void>((resolve) => {
          let intermediate = false;
          const start = win.performance.now();
          if (opening) $trigger[0].click();
          else {
            doc.body.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true }));
            doc.body.dispatchEvent(new win.MouseEvent('mousedown', { bubbles: true }));
            doc.body.click();
          }
          const sample = () => {
            const wrapper = doc
              .querySelector('.sd-select-dropdown')
              ?.closest<HTMLElement>('.sd-trigger-popup-wrapper');
            if (wrapper) {
              const opacity = Number(win.getComputedStyle(wrapper).opacity);
              const visible = win.getComputedStyle(wrapper.parentElement!).visibility !== 'hidden';
              if (visible && opacity > 0 && opacity < 1) intermediate = true;
            }
            if (win.performance.now() - start < 500) win.requestAnimationFrame(sample);
            else {
              expect(
                intermediate,
                opening ? 'visible enter frames' : 'visible leave frames',
              ).to.equal(true);
              resolve();
            }
          };
          win.requestAnimationFrame(sample);
        });
      });
      if (opening) cy.get('.sd-select-dropdown').should('be.visible');
      else cy.get('.sd-select-dropdown').should('not.be.visible');
    }
  });
});
