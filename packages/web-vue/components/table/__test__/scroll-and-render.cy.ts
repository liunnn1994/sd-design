import { h } from 'vue';

import Table from '../index';

describe('Table scroll and element rendering', () => {
  // Cypress Author, 2026-12-04
  it('tabs into the actual scroll viewport and removes the tab stop when overflow ends', () => {
    cy.mount(Table, {
      attrs: { style: { width: '280px' } },
      props: {
        pagination: false,
        scrollbar: { scrollRegionLabel: 'Keyboard table' },
        columns: [{ dataIndex: 'name', title: 'Name', width: 600 }],
        data: [{ key: 1, name: 'First row' }],
      },
    });
    const viewport = '[role="region"][aria-label="Keyboard table"]';
    cy.get(viewport).should(($viewport) => {
      expect($viewport).to.have.attr('data-overlayscrollbars-viewport');
      expect($viewport).to.have.attr('tabindex', '0');
    });
    cy.get('body').click('bottomRight');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('match', viewport);
    cy.get('@vue').then(({ wrapper }) =>
      wrapper.setProps({
        columns: [{ dataIndex: 'name', title: 'Name', width: 120 }],
      }),
    );
    cy.get(viewport).should('not.exist');
  });

  // Cypress Author, 2026-12-03
  it('scrolls by default and truncates a narrow header unless wrapping is enabled', () => {
    cy.mount(Table, {
      attrs: { style: { width: '280px' } },
      props: {
        pagination: false,
        scrollbar: false,
        stickyHeader: true,
        columns: [
          { dataIndex: 'task', title: '任务配置名称', sortable: { sortDirections: ['ascend'] } },
          { dataIndex: 'start', title: '任务开始时间', width: 72 },
          { dataIndex: 'end', title: '任务结束时间', width: 72, headerWrap: true },
          { dataIndex: 'owner', title: '负责人' },
        ],
        data: [{ key: 1, task: '交易归集', start: '11:00', end: '12:00', owner: '操作员' }],
      },
    });
    cy.contains('.sd-table-th-title', '任务配置名称').should(([$title]) => {
      expect($title.scrollWidth).to.be.at.most($title.clientWidth + 1);
      expect(getComputedStyle($title).whiteSpace).to.equal('nowrap');
    });
    cy.contains('.sd-table-th-title', '任务开始时间').should(([$title]) => {
      expect(getComputedStyle($title).textOverflow).to.equal('ellipsis');
      expect($title.scrollWidth).to.be.greaterThan($title.clientWidth);
    });
    cy.contains('.sd-table-th-title', '任务结束时间').should('have.css', 'white-space', 'normal');
    cy.contains('[role="button"]', '任务配置名称').click();
    cy.contains('[role="columnheader"]', '任务配置名称').should(
      'have.attr',
      'aria-sort',
      'ascending',
    );
    cy.get('.sd-table-body').scrollTo('right');
    cy.get('.sd-table-header').should(([$header]) =>
      expect($header.scrollLeft).to.be.greaterThan(0),
    );
  });

  it('scrolls a virtual table to a row key', () => {
    cy.mount(Table, {
      props: {
        pagination: false,
        columns: [{ dataIndex: 'name' }],
        data: Array.from({ length: 100 }, (_, i) => ({ key: `row-${i}`, name: `Row ${i}` })),
        virtualListProps: { height: 200, itemSize: 40 },
      },
    });
    cy.get('.sd-virtual-list-scroller').should('exist');
    cy.get('@vue').then(({ wrapper }) =>
      wrapper.vm.scrollIntoView({ key: 'row-80', align: 'top' }),
    );
    cy.get('.sd-virtual-list-scroller').should(($scroller) => {
      expect($scroller[0].scrollTop).to.be.greaterThan(1000);
    });
    cy.get('.sd-table-tbody, .sd-table-body').should('contain.text', 'Row 80');
  });

  it('renders custom row and cell elements and continues updating', () => {
    cy.mount(Table, {
      props: {
        pagination: false,
        columns: [{ dataIndex: 'name' }],
        data: [{ key: 'a', name: 'A' }],
      },
      slots: {
        tr: () => h('section', { class: 'custom-row' }),
        td: () => h('article', { class: 'custom-cell' }),
      },
    });
    cy.get('section.custom-row article.custom-cell').should('contain.text', 'A');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ data: [{ key: 'a', name: 'B' }] }));
    cy.get('section.custom-row article.custom-cell').should('contain.text', 'B');
  });

  it('stops resizing when columnResizable is disabled during a drag', () => {
    const resize = cy.spy().as('resize');
    cy.mount(Table, {
      props: {
        pagination: false,
        columns: [{ dataIndex: 'name' }, { dataIndex: 'age' }],
        data: [{ key: 'a', name: 'A' }],
        columnResizable: true,
        onColumnResize: resize,
      },
    });
    cy.get('.sd-table-column-handle')
      .as('resizeHandle', { type: 'static' })
      .trigger('pointerdown', { isPrimary: true, eventConstructor: 'PointerEvent' });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ columnResizable: false }));
    cy.get<JQuery<HTMLElement>>('@resizeHandle').then(([handle]) => {
      handle.dispatchEvent(new PointerEvent('pointermove', { clientX: 100 }));
    });
    cy.get('@resize').should('not.have.been.called');
    cy.get<JQuery<HTMLElement>>('@resizeHandle').then(([handle]) => {
      handle.dispatchEvent(new PointerEvent('pointerup'));
    });
  });
});
