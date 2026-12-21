import { moveDrag, startDrag } from '../../../web-core/tests/browser/drag-sort';
import {
  checkTableDetails,
  checkTableScrollTarget,
  checkTableVariableRows,
} from '../../../web-core/tests/browser/table-details';
import { testTableTreeAndSelection } from '../../../web-core/tests/browser/table-regressions';

describe('React Table regressions', () => {
  testTableTreeAndSelection((name) => {
    cy.viewport(1000, 680);
    cy.visit(`/table.html?regression=${name}`);
  });

  it('reuses the selection of a 10,000-row tree across the header and visible rows', () => {
    cy.viewport(1000, 900);
    cy.visit('/table.html?large-tree-selection');
    cy.get('thead input[type=checkbox]').should('have.prop', 'indeterminate', true);
    cy.get('[data-table-row="22"]').should('be.visible');
    cy.get('[data-table-row="2"]').should('have.class', 'sd-table-tr-checked');
    cy.get('[data-table-row="2"] input[type=checkbox]').should('be.checked');
    cy.contains('button', 'Count row eligibility checks').click();
    cy.get('output').should(([result]) => {
      expect(Number(result!.textContent)).to.be.within(10_000, 300_000);
    });
    cy.get('[data-table-row="2"] input[type=checkbox]').uncheck({ force: true });
    cy.get('[data-table-row="2"]').should('not.have.class', 'sd-table-tr-checked');
    cy.get('thead input[type=checkbox]').should('have.prop', 'indeterminate', false);
  });
});

describe('React Table', () => {
  beforeEach(() => cy.visit('/table.html'));

  it(
    'keeps loaded tasks together when paging and updates the filtered hours total',
    checkTableDetails,
  );
  it('scrolls to a virtual row by key', checkTableScrollTarget);
  it('measures variable rows and expanded details in a bounded window', checkTableVariableRows);

  it('truncates a long header with the shared table style', () => {
    cy.contains('th', '成员姓名与公开显示名称')
      .find('.sd-table-th-title.sd-ellipsis')
      .should('have.css', 'white-space', 'nowrap')
      .and('have.css', 'text-overflow', 'ellipsis')
      .then(([title]) => expect(title!.scrollWidth).to.be.greaterThan(title!.clientWidth));
  });

  it('sorts, filters, selects and expands rows through the component controls', () => {
    cy.get('table[aria-label="项目分配"]').as('table');
    cy.get('@table')
      .parent()
      .should(([viewport]) => {
        expect(viewport!.scrollWidth).to.equal(viewport!.clientWidth);
      });
    cy.get('@table')
      .contains('th', '姓名')
      .as('resizedHeader')
      .then(([header]) => {
        const { right, width } = header!.getBoundingClientRect();
        cy.get('@resizedHeader')
          .find('[aria-label="Resize column"]')
          .should(([handle]) => {
            const button = handle!.getBoundingClientRect();
            expect(button.left + button.width / 2).to.be.closeTo(right, 0.5);
          });
        cy.get('@resizedHeader').find('[aria-label="Resize column"]').focus().type('{rightarrow}');
        cy.get('@resizedHeader').should(($header) => {
          expect($header[0]!.getBoundingClientRect().width).to.be.greaterThan(width);
        });
      });
    cy.get('@table').contains('button', '项目数量').click();
    cy.get('@table').find('th[aria-sort="ascending"]').should('contain.text', '项目数量');
    cy.get('@table').find('tbody tr').first().should('contain.text', '张晓');
    cy.get('@table').find('input[aria-label="Select row 2"]').check({ force: true });
    cy.get('@table').find('tbody tr').first().should('have.class', 'sd-table-tr-checked');
    cy.get('@table').find('tbody tr').first().find('[aria-label="Expand row"]').click();
    cy.get('@table').contains('张晓负责 1 个项目。').should('be.visible');
    cy.get('@table').find('button[aria-label="Filter 团队"]').click();
    cy.get('[role=dialog] input[aria-label="在筛选选项中搜索"]').type('设计');
    cy.get('[role=dialog]').contains('label', '设计').click();
    cy.get('@table').find('tbody tr').should('have.length', 8);
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('@table').find('tbody tr').should('have.length', 2).and('contain.text', '王芳');
    cy.get('@table').find('button[aria-label="Filter 团队"]').click();
    cy.get('[role=dialog]').contains('button', '重置').click();
    cy.get('@table').find('tbody tr:not(.sd-table-tr-expand)').should('have.length', 7);
    cy.contains('button', '切换团队列').click();
    cy.get('@table').contains('th', '团队').should('not.exist');
  });

  it('keeps the first column pinned and advances a controlled page', () => {
    cy.get('table[aria-label="团队统计"]').as('table');
    cy.get('@table').find('thead [scope=colgroup]').should('contain.text', '团队统计');
    cy.get('@table').contains('th', '团队').should('have.attr', 'rowspan', '2');
    cy.get('@table').parents('.sd-table-grid').find('.sd-table-grid-viewport').scrollTo('right');
    cy.get('@table').find('tbody .sd-table-col-fixed-left').first().should('be.visible');
    cy.get('@table').parents('.sd-table-grid').contains('.sd-pagination-item', '2').click();
    cy.get('@table')
      .find('tbody tr')
      .should('have.length', 5)
      .first()
      .should('contain.text', '质量保障');
    cy.get('@table').find('tfoot tr').should('have.length', 1).and('contain.text', '全部团队');
  });

  it('selects cells with the keyboard across merged rows', () => {
    cy.get('table[aria-label="成员项目选区"]').as('grid');
    cy.get('@grid').contains('td', '设计').should('have.attr', 'rowspan', '2');
    cy.get('@grid').contains('td', '王芳').focus().type('{enter}{rightarrow}');
    cy.focused().should('have.text', '3').and('have.attr', 'aria-selected', 'true');
    cy.focused().type('{esc}');
    cy.get('@grid').find('td[aria-selected=true]').should('not.exist');
  });

  it('shows the drop position, animates the commit, and supports keyboard reordering', () => {
    const region = '[role=region][aria-label="任务排序"]';
    const source = `${region} [data-table-drag-row="review"]`;
    const target = `${region} [data-table-drag-row="docs"]`;
    cy.get(source).scrollIntoView();
    cy.window().then((win) => cy.spy(win.Element.prototype, 'animate').as('rowAnimation'));
    startDrag(`${source} .sd-table-drag-handle`);
    moveDrag(target, 0.75, false);
    cy.get(target)
      .should('have.class', 'sd-table-tr-drop-target')
      .and('have.attr', 'data-table-drop-after');
    moveDrag(target, 0.75);
    cy.get(`${region} tbody tr`).eq(2).should('contain.text', '审查设计稿');
    cy.get('@rowAnimation').should('have.been.called');
    cy.get(`${source} .sd-table-drag-handle`).focus().type('{alt}{uparrow}');
    cy.get(`${region} tbody tr`).eq(1).should('contain.text', '审查设计稿');
    cy.focused().should('have.class', 'sd-table-drag-handle');
  });

  it('renders a bounded row window and keeps the final row reachable', () => {
    cy.get('[role=region][aria-label="万行工单"]').as('viewport');
    cy.get('@viewport').find('table[role=grid]').should('have.attr', 'aria-rowcount', '10001');
    cy.get('@viewport')
      .find('tbody tr[aria-rowindex]')
      .should(($rows) => {
        expect($rows.length).to.be.within(6, 25);
        expect($rows[0]!.getBoundingClientRect().height).to.be.closeTo(40, 0.1);
      });
    cy.get('@viewport')
      .contains('td', /^订单退款 · 受理$/)
      .should('have.attr', 'colspan', '2');
    cy.get('@viewport').find('tbody td[rowspan="3"]').first().should('contain.text', '支付保障');
    cy.get('@viewport').find('button[aria-label="Collapse row"]').first().click();
    cy.get('@viewport').find('table').should('have.attr', 'aria-rowcount', '9998');
    cy.get('@viewport').find('button[aria-label="Expand row"]').first().click();
    cy.get('@viewport').find('input[aria-label="Select row 2"]').check({ force: true });
    cy.get('@viewport')
      .contains('td', /^订单退款 · 核实记录$/)
      .find('.sd-ellipsis')
      .should('have.css', 'white-space', 'nowrap')
      .closest('td')
      .focus()
      .type('{enter}{shift}{rightarrow}');
    cy.get('@viewport').find('td[aria-selected=true]').should('have.length.at.least', 2);
    cy.get('@viewport')
      .find('[data-table-drag-column="id"] .sd-table-grid-column-drag-handle')
      .focus()
      .type('{alt}{rightarrow}');
    cy.get('@viewport')
      .find('[data-table-drag-column]')
      .first()
      .should('have.attr', 'data-table-drag-column', 'name');
    cy.get('@viewport').scrollTo('bottom');
    cy.get('@viewport')
      .find('tbody tr[aria-rowindex="10001"]')
      .should('contain.text', '账单核对 · 登记结果')
      .find('td')
      .eq(4)
      .should('have.text', '10000');
    cy.get('@viewport').contains('th', '编号').should('be.visible');
  });
});

it('downloads data columns with safe CSV escaping', () => {
  cy.visit('/table.html?csv');
  cy.contains('button', 'CSV').click();
  cy.readFile(Cypress.config('downloadsFolder') + '/react-table.csv')
    .should('contain', `"Name","Value"\r\n"a,""b""",-4\r\n"'=2+2",7`)
    .and('not.contain', '"ID"');
});
