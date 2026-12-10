export function checkTableV2OffsetHeader(viewport: string) {
  cy.get(viewport).scrollTo('top', { ensureScrollable: false });
  cy.get(`${viewport} > table`).should(([element]) => {
    const table = element as HTMLTableElement;
    const header = table.tHead!.getBoundingClientRect();
    const firstRow = table.tBodies[0]!.rows[0]!.getBoundingClientRect();
    expect(firstRow.top, 'first row starts below the offset header').to.be.closeTo(
      header.bottom,
      1,
    );
  });
  cy.get(viewport).scrollTo('bottom');
  cy.get(viewport).then(([element]) => element!.scrollIntoView({ block: 'center' }));
  cy.get(viewport).should(([element]) => {
    const bounds = element!.getBoundingClientRect();
    const header = element!.querySelector(':scope > table > thead')!;
    const point = element!.ownerDocument.elementFromPoint(bounds.left + 24, bounds.top + 6);
    expect(element!.scrollTop, 'table has scrolled').to.be.greaterThan(0);
    expect(point?.closest('thead'), 'header covers the space above it').to.equal(header);
  });
}

export function checkTableV2NoVerticalOverflow(viewport: string) {
  cy.get(`${viewport} > table > tbody > tr:last-child > td`).invoke(
    'css',
    'border-bottom-width',
    '0',
  );
  cy.get(viewport).should(([element]) => {
    expect(element!.scrollHeight, 'table content fits vertically').to.equal(element!.clientHeight);
    expect(element!.clientWidth, 'no vertical scrollbar occupies the viewport').to.equal(
      element!.offsetWidth,
    );
  });
}

export function checkTableV2PinnedHeader(viewport: string) {
  cy.get(`${viewport} > table > thead th`).then(($cells) => {
    $cells.css('height', '60.625px');
  });
  cy.get(viewport).scrollTo(0, 120);
  cy.get(`${viewport} > table`).should(([element]) => {
    const table = element as HTMLTableElement;
    const header = table.tHead!.getBoundingClientRect();
    const pinned = table.querySelector(':scope > tbody[data-table-v2-section="top"]')!;
    expect(header.height % 1, 'fractional header height').to.be.greaterThan(0);
    expect(pinned.getBoundingClientRect().top, 'top pinned row meets the header').to.be.closeTo(
      header.bottom,
      0.02,
    );
  });
}

export function checkTableV2Details() {
  const table = 'table[aria-label="项目工时"]';
  const pager = '.sd-table-v2:has(table[aria-label="项目工时"]) .sd-table-pagination';
  const total = `${table} tfoot td:last-child`;
  const child = (name: string) => cy.contains(`${table} tbody td`, name);

  cy.get(total).should('have.text', '13');
  cy.get(table).find('button[aria-label="Expand row"]').should('have.length', 1).click();
  child('页面设计').should('be.visible');
  child('上线验收').should('be.visible');
  cy.get(pager).find('.sd-pagination-item-active').should('have.text', '1');
  cy.get(total).should('have.text', '18');

  cy.get(pager).contains('.sd-pagination-item', /^2$/).click();
  child('发布复盘').should('be.visible');
  child('页面设计').should('not.exist');
  cy.get(total).should('have.text', '18');
  cy.get(pager).contains('.sd-pagination-item', /^1$/).click();
  child('上线验收').should('be.visible');
  cy.get(table).find('button[aria-label="Collapse row"]').click();
  child('页面设计').should('not.exist');

  cy.get(table).find('button[aria-label="Filter 任务"]').click();
  cy.get('[role="dialog"][aria-label="Filter 任务"]').within(() => {
    cy.contains('label', '网站改版').click();
    cy.press(Cypress.Keyboard.Keys.DOWN);
    cy.contains('label', '内容巡检').find('input').should('be.checked');
    cy.get('input[type=radio]:checked').should('have.length', 1);
    cy.contains('button', '确定').click();
  });
  cy.get(table)
    .find('[data-table-v2-row]')
    .should('have.length', 1)
    .and('contain.text', '内容巡检');
  cy.get(total).should('have.text', '2');
}

export function checkTableV2ScrollTarget() {
  const row = 'table[aria-label="万行工单"] [data-table-v2-row="8000"]';
  cy.get(row).should('not.exist');
  cy.contains('button', '跳至工单 8000').click();
  cy.get(row).should('be.visible');
  cy.get(row).should(([element]) => {
    const bounds = element!.getBoundingClientRect();
    const viewport = element!.closest('.sd-table-v2-viewport')!.getBoundingClientRect();
    expect(bounds.top).to.be.greaterThan(viewport.top);
    expect(bounds.bottom).to.be.lessThan(viewport.bottom);
  });
}

export function checkTableV2VariableRows() {
  const region = '[role=region][aria-label="可变行高工单"]';
  const rows = `${region} [data-table-v2-row]`;
  cy.get(region).parent().find('.os-scrollbar-vertical').should('exist');
  cy.get(region).find('tbody[data-custom-body]').should('exist');
  cy.get(rows).should('have.length.lessThan', 30).and('have.length.greaterThan', 2);
  cy.get(rows).first().should('contain.text', '优惠券和积分同时使用时无法提交订单');
  cy.get(rows).eq(1).should('contain.text', '补开发票');
  cy.get(rows).first().find('button[aria-label="Expand row"]').click();
  cy.contains(`${region} [data-table-v2-detail]`, '工单 1 的详情')
    .should('be.visible')
    .and('have.attr', 'aria-rowindex', '3')
    .and('contain.text', '处理人 · 李明')
    .and('contain.text', '复现组合优惠后核对订单校验结果。');
  cy.get(`${region} table`).should('have.attr', 'aria-rowcount', '202');
  cy.get(rows).then(([first, second]) => {
    expect(first!.getBoundingClientRect().height).to.be.greaterThan(
      second!.getBoundingClientRect().height,
    );
  });
  cy.get(region).scrollTo('bottom', { ensureScrollable: true });
  cy.get(rows).last().should('have.attr', 'data-table-v2-row', '200').and('be.visible');
  cy.get(rows).should('have.length.lessThan', 30);
}
