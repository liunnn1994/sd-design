import manifest from '../../../sd-vue-docs/src/generated/docs-manifest.json';

const interactions: Record<string, (() => void) | undefined> = {
  'button/icon': () => {
    cy.get('button[data-kubai-trigger] .sd-icon-delete').should('be.visible');
  },
  'link/icon': () => {
    cy.get('a[data-kubai-trigger] .sd-icon-edit').first().should('be.visible');
  },
  'rate/half': () => {
    cy.get('.sd-rate-text').should('have.text', '3.25/5');
  },
  'pagination/simple': () => {
    cy.get('.sd-pagination-item-last').click().should('have.attr', 'aria-disabled', 'true');
    cy.get('.sd-pagination-item-first').click().should('have.attr', 'aria-disabled', 'true');
  },
  'checkbox/limit': () => {
    cy.get('input').first().should('be.enabled').click({ force: true }).should('be.checked');
  },
  'input-number/precision': () => {
    cy.get('input').first().clear().type('4').blur().should('have.value', '3.60');
  },
  'select/multiple': () => {
    cy.get('.sd-select-view-multiple').first().invoke('css', 'max-width', '220px');
    cy.get('.sd-select-view-multiple').first().as('responsive').click(170, 16);
    const option = (label: string) =>
      cy
        .document()
        .its('body')
        .find('[role="option"]:visible')
        .contains(label)
        .closest('[role="option"]');
    option('广州').click();
    option('深圳').click();
    option('武汉').click();
    cy.get('@responsive').find('.sd-select-view-tag-counter:visible').should('exist');
    const moved = cy.spy().as('tagMoved');
    cy.get<JQuery<HTMLElement>>('@responsive').then(($view) => {
      $view[0].addEventListener('transitionrun', (event) => {
        if (event.propertyName === 'transform') moved();
      });
    });
    option('上海').trigger('mouseover');
    option('上海').trigger('mouseenter');
    option('上海').should('have.class', 'sd-select-option-active');
    option('广州').trigger('mouseover');
    option('广州').trigger('mouseenter');
    option('广州').should('have.class', 'sd-select-option-active');
    cy.get('@responsive').click(170, 16);
    cy.get('@tagMoved').should('not.have.been.called');
  },
  'slider/range': () => {
    const handles = () => cy.get('[role="slider"]');
    handles().first().should('have.attr', 'aria-valuenow', '5');
    handles().last().should('have.attr', 'aria-valuenow', '10');
    cy.get('.sd-slider-track')
      .scrollIntoView()
      .then(([track]) => {
        const rect = track.getBoundingClientRect();
        handles()
          .first()
          .then(([handle]) => {
            for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
              handle.dispatchEvent(
                new PointerEvent(type, {
                  bubbles: true,
                  isPrimary: true,
                  buttons: type === 'pointerup' ? 0 : 1,
                  clientX: rect.left + rect.width * (type === 'pointerdown' ? 0.05 : 0.6),
                  clientY: rect.top + rect.height / 2,
                }),
              );
            }
          });
      });
    handles().first().should('have.attr', 'aria-valuenow', '10');
    handles().last().should('have.attr', 'aria-valuenow', '10');
  },
  'slider/step': () => {
    cy.get('[role="slider"]')
      .trigger('keydown', { key: 'PageUp' })
      .should('have.attr', 'aria-valuenow', '40');
  },
  'badge/basic': () => {
    cy.get('.sd-badge-number [role="img"][aria-label="0"]').should('exist');
  },
  'rate/character': () => {
    cy.get('.sd-rate-character-full')
      .should('have.length', 1)
      .and('have.attr', 'aria-label', '2 分');
  },
  'markdown-render/basic': () => {
    cy.get('.d2-block, .d2-block-container').first().scrollIntoView();
    cy.get('.d2-svg svg', { timeout: 40000 }).should('contain.text', 'Renderer');
  },
  'message/update': () => {
    cy.contains('button', '更新提示消息').click();
    cy.document().its('body').find('.sd-message').should('contain.text', '提示消息 0');
    cy.contains('button', '更新提示消息').click();
    cy.document()
      .its('body')
      .find('.sd-message')
      .should('have.length', 1)
      .and('contain.text', '提示消息 1');
  },
  'switch/basic': () => {
    const control = () => cy.get('[role="switch"]');
    control().should('have.attr', 'aria-checked', 'false');
    control().click().should('have.attr', 'aria-checked', 'true');
    control().click().should('have.attr', 'aria-checked', 'false');
  },
  'checkbox/basic': () => {
    const input = () => cy.get('input[type="checkbox"]');
    input().should('not.be.checked');
    cy.contains('label', '选项 1').click();
    input().should('be.checked');
  },
  'tabs/basic': () => {
    cy.contains('[role="tab"]', '标签页 2').should('have.attr', 'aria-selected', 'true');
    cy.contains('[role="tab"]', '标签页 3').click();
    cy.contains('[role="tab"]', '标签页 3').should('have.attr', 'aria-selected', 'true');
    cy.contains('[role="tabpanel"]', '标签页面板内容 3').should('be.visible');
    cy.contains('[role="tab"]', '标签页 2').should('have.attr', 'aria-selected', 'false');
  },
  'pagination/basic': () => {
    cy.get('[aria-current="page"]').should('have.text', '1');
    cy.contains('.sd-pagination-item', /^2$/).click();
    cy.get('[aria-current="page"]').should('have.text', '2');
  },
  'input-number/basic': () => {
    cy.get('input').first().should('have.value', '15').clear().type('120').blur();
    cy.get('input').first().should('have.value', '100');
    cy.get('input').last().should('be.disabled').and('have.value', '500');
  },
  'transfer/basic': () => {
    const source = '.sd-transfer-view-source .sd-transfer-list-item';
    const target = '.sd-transfer-view-target .sd-transfer-list-item';
    cy.get(target).should('have.length', 3);
    cy.contains(source, '选项 2').find('label').click();
    cy.get('.sd-transfer-operations button').first().click();
    cy.contains(source, '选项 2').should('not.exist');
    cy.contains(target, '选项 2').should('be.visible');
  },
  'tree/search': () => {
    cy.get('input').type('0-0');
    cy.contains('span', /^0-0$/).should('be.visible');
    cy.contains('主干节点 0-1').should('not.exist');
  },
};

describe('all shared documentation scenarios', () => {
  const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
  const frameworks = (Cypress.expose('docsFrameworks') ?? 'react,vue').split(',');
  const selectedPages = Cypress.expose('docsPages')?.split('|');
  const selectedPage = Cypress.expose('docsPage');
  const pages = manifest.filter(
    (page) =>
      page.demos.length &&
      (!selectedPages || selectedPages.includes(page.slug)) &&
      (!selectedPage || page.slug === selectedPage),
  );
  if (!pages.length)
    throw new Error(`No documentation scenarios match ${selectedPage ?? selectedPages}`);
  for (const framework of frameworks) {
    for (const page of pages) {
      it(`${framework}: ${page.slug} (${page.demos.length} scenes)`, () => {
        cy.visit(`${origin}/${framework === 'react' ? 'react/' : ''}${page.slug}/`);
        cy.get('.demo-block').should('have.length', page.demos.length);
        for (const id of page.demos) {
          const selector = `.demo-block[data-example="${id}"]`;
          cy.get(`${selector} .demo-block__preview`, { timeout: 60000 }).should(($preview) => {
            const preview = $preview[0];
            const island = preview.querySelector('.demo-block__preview-content > astro-island');
            // Earlier demos can change height while this preview is approaching the viewport.
            if (!island) preview.scrollIntoView({ block: 'center', behavior: 'instant' });
            expect(island, `${id} mounted`).not.to.equal(null);
            expect(island?.hasAttribute('ssr'), `${id} hydrated`).to.equal(false);
            expect(island?.childNodes.length, `${id} rendered DOM`).to.be.greaterThan(0);
          });
          cy.get(selector).should('not.have.attr', 'data-deferred');
          cy.get(`${selector} .demo-editor__button`).should('exist');
          const interact = interactions[id];
          if (interact) cy.get(`${selector} .demo-block__preview-content`).within(interact);
        }
      });
    }
  }
});
