import { moveDrag, startDrag } from '../../../web-core/tests/browser/drag-sort';
import {
  checkTableDetails,
  checkTableNoVerticalOverflow,
  checkTablePinnedHeader,
  checkTableScrollTarget,
  checkTableVariableRows,
} from '../../../web-core/tests/browser/table-details';
import { checkComponentDocs } from './docs-contract';

describe('Table documentation', () => {
  it('provides the same examples and navigation in both frameworks', () => {
    checkComponentDocs('table');
  });

  it('keeps both Vue slots when compiling the interactive example in LiveCodes', () => {
    const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
    cy.visit(`${origin}/components/table/`);
    const demo = '[data-example="table/interactive"]';
    cy.get(demo).scrollIntoView();
    cy.get(`${demo} .demo-editor__button`).click();
    cy.get<HTMLIFrameElement>(`${demo} iframe.livecodes`, { timeout: 90000 }).should(([frame]) => {
      const app = frame?.contentDocument?.querySelector<HTMLIFrameElement>('iframe[name="app"]');
      const result = app?.contentDocument?.querySelector<HTMLIFrameElement>('#result iframe');
      const preview = result?.contentDocument;
      expect(preview?.querySelector('.sd-table-grid-toolbar')?.textContent).to.contain(
        '切换团队列',
      );
      expect(preview?.querySelector('tbody')?.textContent).to.contain('3 个');
      expect(Boolean(preview?.querySelector('button[aria-label="Expand row"]'))).to.equal(true);
    });
  });

  for (const framework of ['vue', 'react'] as const) {
    const visit = () => {
      const origin = Cypress.expose('docsOrigin') ?? 'http://127.0.0.1:5188';
      cy.visit(`${origin}${framework === 'react' ? '/react' : ''}/components/table/`);
    };
    const openExample = (id: string) => {
      const demo = `[data-example="table/${id}"]`;
      cy.get(demo).scrollIntoView();
      return demo;
    };

    it(`runs the ${framework} lazy tree and virtual row navigation examples`, () => {
      visit();
      openExample('details');
      checkTableDetails();
      openExample('virtual');
      checkTableScrollTarget();
      openExample('variable');
      checkTableVariableRows();
    });

    it(`fits the ${framework} project hours example on a narrow screen`, () => {
      cy.viewport(390, 844);
      visit();
      const demo = openExample('details');
      cy.get(`${demo} button[aria-label="Expand row"]`).click();
      cy.contains(`${demo} tbody td`, '上线验收').should('be.visible');
      cy.get(`${demo} .sd-table-grid-viewport`).should(([element]) => {
        expect(element!.scrollWidth).to.equal(element!.clientWidth);
      });
      cy.contains(`${demo} tfoot td`, /^18$/).should('be.visible');

      const tickets = openExample('variable');
      cy.contains(`${tickets} .sd-badge-status-wrapper`, '处理中')
        .find('.sd-badge-status-processing')
        .should('be.visible');
      cy.get(`${tickets} .sd-table-grid-viewport`).should(([viewport]) => {
        expect(viewport!.scrollWidth).to.equal(viewport!.clientWidth);
      });
    });

    it(`runs the ${framework} summary, empty tree and page selection examples`, () => {
      visit();
      const summary = openExample('summary');
      const summaryViewport = `${summary} .sd-table-grid-viewport`;
      const checkFlushWithViewport = (selector: string) => {
        cy.get(summaryViewport).should(([viewport]) => {
          const row = viewport!.querySelector(selector)!;
          expect(row.getBoundingClientRect().top).to.be.closeTo(
            viewport!.getBoundingClientRect().top,
            1,
          );
        });
      };
      checkFlushWithViewport('thead');
      cy.contains(`${summary} th`, '实际工时').should('have.attr', 'title', '各团队实际投入的工时');
      cy.contains(`${summary} tfoot td`, '本周汇总').should('have.attr', 'rowspan', '2');
      cy.contains(`${summary} tfoot td`, '104 小时').should('have.css', 'font-weight', '700');
      cy.contains(`${summary} tfoot td`, '剩余 16 小时').should('have.attr', 'colspan', '2');
      cy.get(summaryViewport).scrollTo('bottom');
      checkFlushWithViewport('thead');
      cy.contains(`${summary} button`, '隐藏表头').click();
      cy.get(`${summary} thead`).should('not.exist');
      cy.get(summaryViewport).scrollTo('top', { ensureScrollable: false });
      checkFlushWithViewport('tbody tr');
      cy.contains(`${summary} button`, '隐藏表头').click();
      checkFlushWithViewport('thead');

      const tree = openExample('tree-states');
      const frontend = `${tree} [data-table-row="frontend"]`;
      const backend = `${tree} [data-table-row="backend"]`;
      cy.get(`${frontend} button[aria-label="Expand row"]`).find('.sd-icon-right').should('exist');
      cy.get(`${frontend} button[aria-label="Expand row"]`).click();
      cy.get(`${frontend} button[aria-label="Collapse row"] .sd-icon-down`).should('exist');
      cy.get(`${tree} [data-table-row="docs"] .sd-table-operation .sd-table-cell > div`).should(
        'have.css',
        'margin-inline-start',
        '28px',
      );
      cy.get(`${backend} button[aria-label="Expand row"]`).click();
      cy.contains(`${tree} tbody tr`, '没有子任务').should('be.visible');
      cy.contains(`${tree} button`, '隐藏空子树按钮').click();
      cy.get(`${backend} button`).should('not.exist');

      const selection = openExample('page-selection');
      const parent = `${selection} [data-table-row="design"] input[type="checkbox"]`;
      const child = `${selection} [data-table-row="prototype"] input[type="checkbox"]`;
      cy.get(parent).check({ force: true });
      cy.get(child).should('be.checked');
      cy.get(child).uncheck({ force: true });
      cy.get(parent).should('not.be.checked');
      cy.get(parent).closest('tr').should('not.have.class', 'sd-table-tr-checked');
      cy.get(child).check({ force: true });
      cy.get(parent).should('be.checked');
      cy.contains(`${selection} .sd-pagination-item`, /^2$/).click();
      const pageCheckbox = `${selection} thead input[type="checkbox"]`;
      const review = `${selection} [data-table-row="review"] input[type="checkbox"]`;
      cy.get(pageCheckbox).closest('th').should('not.contain.text', '选择');
      cy.get(pageCheckbox).check({ force: true });
      cy.get(pageCheckbox).should('be.checked').and('have.prop', 'indeterminate', false);
      cy.get(review).should('be.checked');
      cy.contains(`${selection} button`, '切换本页选择').click();
      cy.get(pageCheckbox).should('not.be.checked');
      cy.get(review).should('not.be.checked');
      cy.contains(`${selection} button`, '切换本页选择').click();
      cy.get(pageCheckbox).should('be.checked');
      cy.get(review).should('be.checked');
      cy.get(pageCheckbox).uncheck({ force: true });
      cy.get(review).should('not.be.checked');
      cy.contains(`${selection} .sd-pagination-item`, /^1$/).click();
      cy.get(parent).should('not.be.checked');
      cy.get(child).should('not.be.checked');
      cy.contains(`${selection} button`, '独立选择父子行').click();
      cy.get(parent).check({ force: true });
      cy.get(child).should('not.be.checked');
      cy.get(pageCheckbox).should('not.be.checked').and('have.prop', 'indeterminate', true);
      cy.contains(`${selection} button`, '切换本页选择').click();
      cy.get(pageCheckbox).should('be.checked').and('have.prop', 'indeterminate', false);
      cy.get(child).should('be.checked');
    });

    it(`runs the ${framework} examples in the documentation`, () => {
      visit();
      cy.get('[data-example="table/basic"] tbody tr', { timeout: 20000 })
        .should('have.length', 7)
        .first()
        .should('contain.text', '王芳')
        .find('.sd-tag-purple')
        .should('have.text', '产品设计');
      cy.contains('[data-example="table/basic"] tbody tr', '张晓')
        .find('.sd-tag-blue')
        .should('have.text', '前端开发');
      const interactive = '[data-example="table/interactive"]';
      cy.get(interactive).scrollIntoView();
      cy.get(`${interactive} .sd-table-grid-toolbar`).should('have.css', 'margin-bottom', '12px');
      cy.get(`${interactive} th [title]`).should('not.exist');
      cy.contains(`${interactive} button`, '项目数量').click();
      cy.get(`${interactive} tbody tr`).first().should('contain.text', '张晓');
      cy.get(`${interactive} [aria-label="Filter 团队"]`).click();
      cy.get('[role=dialog] input[aria-label="在筛选选项中搜索"]')
        .should('be.focused')
        .type('设计');
      cy.get('[role=dialog]').contains('label', '设计').click();
      cy.get(`${interactive} tbody tr`).should('have.length', 7);
      cy.get('[role=dialog]').contains('button', '确定').click();
      cy.get(`${interactive} tbody tr`)
        .should('have.length', 2)
        .and('contain.text', '王芳')
        .and('contain.text', '陈雨');
      const controlled = '[data-example="table/controlled"]';
      cy.get(controlled).scrollIntoView();
      cy.get(`${controlled} table`).should(([table]) => {
        expect(table!.offsetWidth).to.be.at.least(table!.parentElement!.clientWidth);
      });
      cy.get(`${controlled} tfoot tr`)
        .should('have.length', 1)
        .find('td')
        .should(($cells) => {
          expect([...$cells].map((cell) => cell.textContent?.trim())).to.deep.equal([
            '全部团队',
            '84',
            '52',
          ]);
        });
      cy.get(`${controlled} .sd-pagination-options .sd-select-view`)
        .should('contain.text', '5 条/页')
        .click();
      cy.get<HTMLElement>('.sd-select-option:visible').should(($options) => {
        expect([...$options].map((option) => option.innerText.trim())).to.deep.equal([
          '5 条/页',
          '10 条/页',
          '20 条/页',
          '30 条/页',
          '40 条/页',
          '50 条/页',
        ]);
      });
      cy.get(`${controlled} .sd-pagination-options .sd-select-view`).click();
      cy.contains(`${controlled} .sd-pagination-item`, '2').click();
      cy.get(`${controlled} tbody tr`)
        .should('have.length', 5)
        .first()
        .should('contain.text', '质量保障');
      cy.get('[data-example="table/cells"]').scrollIntoView();
      cy.contains('[data-example="table/cells"] td', '设计')
        .should('have.attr', 'rowspan', '2')
        .focus()
        .type('{enter}{rightarrow}');
      cy.focused().should('have.text', '王芳').and('have.attr', 'aria-selected', 'true');
      cy.contains('[data-example="table/cells"] td', '项目合计').should(
        'have.attr',
        'colspan',
        '2',
      );
    });

    it(`applies ${framework} custom filters, row and column actions, and aggregations`, () => {
      visit();
      const filter = openExample('filter');
      cy.get(`${filter} input[aria-label="全表搜索"]`).type('研发');
      cy.get(`${filter} tbody tr`).should('have.length', 3);
      cy.get(`${filter} button[aria-label="Filter 项目数量"]`).click();
      cy.contains('[role=dialog] label', '至少 3 个项目').click();
      cy.get(`${filter} tbody tr`)
        .should('have.length', 2)
        .and('contain.text', '李明')
        .and('contain.text', '赵宁');
      cy.get('[role=dialog] input[type=checkbox]').focus().type('{esc}');
      cy.get(`${filter} input[aria-label="全表搜索"]`).clear().type('不存在');
      cy.get(`${filter} tbody`).should('contain.text', '没有匹配的成员');
      const selection = openExample('selection');
      cy.get(`${selection} input[type=radio]`).first().should('be.disabled');
      cy.contains(`${selection} tbody tr`, '李明').find('input[type=radio]').check({ force: true });
      cy.get(`${selection} [aria-live]`).should('contain.text', '李明');
      const tree = openExample('tree');
      cy.contains(`${tree} tbody tr`, '新版本交付').find('button[aria-label="Expand row"]').click();
      cy.contains(`${tree} tbody tr`, '部署预览环境')
        .find('button[aria-label="Expand row"]')
        .click();
      cy.contains(`${tree} tbody tr`, '运行上线冒烟测试').should('be.visible');
      const grouping = openExample('grouping');
      cy.get(`${grouping} tbody`).should('contain.text', '6 个项目');
      cy.contains(`${grouping} button`, '追加研发项目').click();
      cy.get(`${grouping} tbody`).should('contain.text', '7 个项目');
      cy.get(`${grouping} .sd-number-flow`).should('have.attr', 'aria-label', '21');
      cy.contains(`${grouping} tbody button`, '研发').click();
      cy.get(`${grouping} tbody`).should('contain.text', '张晓');
      const groupCheckbox = () =>
        cy.contains(`${grouping} tbody tr`, '研发').find('input[type="checkbox"]');
      cy.contains(`${grouping} tbody tr`, '张晓')
        .find('input[type="checkbox"]')
        .check({ force: true });
      groupCheckbox().should('have.prop', 'indeterminate', true);
      cy.contains(`${grouping} tbody tr`, '李明')
        .find('input[type="checkbox"]')
        .check({ force: true });
      groupCheckbox().should('be.checked');
      groupCheckbox().uncheck({ force: true });
      cy.contains(`${grouping} tbody tr`, '张晓')
        .find('input[type="checkbox"]')
        .should('not.be.checked');
      cy.contains(`${grouping} tbody tr`, '李明')
        .find('input[type="checkbox"]')
        .should('not.be.checked');
      const columns = openExample('columns');
      const name = `${columns} [data-table-drag-column="name"]`;
      const team = `${columns} [data-table-drag-column="team"]`;
      cy.get(name).then(([header]) =>
        header!.scrollIntoView({ block: 'center', behavior: 'instant' }),
      );
      startDrag(`${name} .sd-table-grid-column-drag-handle`);
      moveDrag(team, 0.5, false, 0.75);
      cy.get(team).should('have.attr', 'data-column-drop', 'after');
      moveDrag(team, 0.5, true, 0.75);
      cy.get(`${columns} th`).first().should('contain.text', '团队');
      cy.get(`${columns} tbody tr`).first().find('td').first().should('contain.text', '设计');
      cy.contains(`${columns} button`, '项目列移到首位').click();
      cy.get(`${columns} th`).first().should('contain.text', '项目数量');
      const pinned = openExample('pinning');
      cy.get(`${pinned} .sd-table-grid-viewport`)
        .should(([viewport]) => {
          expect(viewport!.scrollWidth).to.be.greaterThan(viewport!.clientWidth);
        })
        .then(($viewport) => {
          const viewport = $viewport[0]!;
          cy.wrap($viewport).scrollTo((viewport.scrollWidth - viewport.clientWidth) / 2, 0);
        });
      cy.get(`${pinned} .sd-table-grid-viewport`)
        .should('have.attr', 'data-scroll-left', 'true')
        .and('have.attr', 'data-scroll-right', 'true');
      cy.get(`${pinned} th.sd-table-col-fixed-left`)
        .should('contain.text', '编号')
        .and('be.visible');
      cy.get(`${pinned} th.sd-table-col-fixed-right`)
        .should('contain.text', '状态')
        .and('be.visible');
      const pinnedRow = openExample('row-pinning');
      cy.contains(`${pinnedRow} button`, '将李明置顶').click();
      checkTablePinnedHeader(`${pinnedRow} .sd-table-grid-viewport`);
      cy.get(`${pinnedRow} .sd-table-grid-viewport`).scrollTo('bottom');
      cy.get(`${pinnedRow} .sd-table-grid-pinned-top`)
        .should('contain.text', '李明')
        .and('be.visible');
      cy.contains(`${pinnedRow} button`, '将李明置底').click();
      cy.get(`${pinnedRow} .sd-table-grid-viewport`).scrollTo('top');
      cy.get(`${pinnedRow} .sd-table-grid-pinned-bottom`)
        .should('contain.text', '李明')
        .and('be.visible');
    });

    it(`uses ${framework} cell components, edits a row and confirms removal`, () => {
      visit();
      const components = openExample('cell-components');
      cy.get(`${components} a[aria-label="打开 Vue 文档（新标签页）"]`).should(
        'have.attr',
        'href',
        'https://vuejs.org/',
      );
      cy.get(`${components} tbody .sd-tag`).should('have.length', 7);
      cy.get(`${components} tbody [role=progressbar]`).should('have.length', 7);
      cy.contains(`${components} tbody tr`, 'Vite').within(() => {
        cy.contains('.sd-tag-red', '验收受阻').should('be.visible');
        cy.get('.sd-progress-status-danger [role=progressbar]').should(
          'have.attr',
          'aria-valuenow',
          '60',
        );
      });
      cy.get(`${components} button[aria-label="查看 Vue 验收备注"]`).click();
      cy.contains('Vue 示例已通过验收。').should('be.visible');

      const editing = openExample('editing');
      cy.get(`${editing} input[aria-label="任务 A 的名称"]`)
        .clear()
        .type('文档巡检')
        .should('have.value', '文档巡检');
      cy.get(`${editing} [role=switch][aria-label="启用任务 A"]`)
        .click()
        .should('have.attr', 'aria-checked', 'false');
      cy.get(`${editing} button[aria-label="修改任务 A 的配额"]`).click();
      cy.contains('修改工时配额').should('be.visible');
      cy.get('.sd-modal input').clear().type('24');
      cy.contains('.sd-modal button', '保存配额').click();
      cy.get(`${editing} tbody tr`)
        .first()
        .find('.sd-number-flow')
        .should('have.attr', 'aria-label', '24 小时');
      cy.get(`${editing} button[aria-label="删除任务 A"]`).click();
      cy.contains('删除「文档巡检」？').should('be.visible');
      cy.contains('button', '确认删除').click();
      cy.get(`${editing} tbody tr`).should('have.length', 5);
      cy.contains(`${editing} button`, '恢复示例数据').click();
      cy.get(`${editing} tbody tr`).should('have.length', 6);
    });

    it(`reorders rows in the ${framework} normal and virtual examples`, () => {
      visit();
      const ordinary = openExample('drag-sort');
      cy.get(`${ordinary} .sd-table-col-fixed-left .sd-table-drag-handle .sd-icon-menu`).should(
        'exist',
      );
      cy.get(`${ordinary} [data-table-drag-row="review"] .sd-table-drag-handle`)
        .focus()
        .type('{alt}{downarrow}');
      cy.get(`${ordinary} tbody tr`).eq(1).should('contain.text', '审查设计稿');
      checkTableNoVerticalOverflow(`${ordinary} .sd-table-grid-viewport`);
      const virtual = openExample('virtual');
      const viewport = `${virtual} .sd-table-grid-viewport`;
      const source = `${viewport} [data-table-drag-row="1"]`;
      const anotherParent = `${viewport} [data-table-drag-row="5"]`;
      cy.get(`${anotherParent} [aria-label="Collapse row"]`).click();
      cy.get(`${viewport} table`).should('have.attr', 'aria-rowcount', '9998');
      cy.get(`${viewport} [data-table-drag-row="2"] .sd-table-drag-handle`)
        .focus()
        .type('{alt}{downarrow}');
      cy.get(source).next().should('have.attr', 'data-table-drag-row', '3');
      cy.get(`${anotherParent} [aria-label="Expand row"]`).should('exist');
      cy.get(`${source} [aria-label="Collapse row"]`).click();
      const target = `${viewport} [data-table-drag-row="25"]`;
      startDrag(`${source} .sd-table-drag-handle`);
      cy.get(viewport).scrollTo(0, 560);
      cy.get(source).should('not.exist');
      moveDrag(target, 0.25, false);
      cy.get(target).should('have.class', 'sd-table-tr-drop-target');
      moveDrag(target, 0.25);
      cy.get(source).next().should('have.attr', 'data-table-drag-row', '25');
      cy.get(`${source} [aria-label="Expand row"]`).should('exist');
      cy.get(`${viewport} table`).should('have.attr', 'aria-rowcount', '9995');
      cy.get(`${viewport} [data-table-drag-column="id"] .sd-table-grid-column-drag-handle`)
        .focus()
        .type('{alt}{rightarrow}');
      cy.get(`${viewport} [data-table-drag-column]`)
        .first()
        .should('have.attr', 'data-table-drag-column', 'name');
      cy.get(viewport).scrollTo('bottom');
      cy.get(`${viewport} tbody tr[aria-rowindex="9995"] td`).eq(4).should('have.text', '10000');
      cy.get(viewport).scrollTo('top');
      cy.get(`${anotherParent} [aria-label="Expand row"]`).should('exist');
    });

    it(`moves a selected row from the second page of the ${framework} Transfer table`, () => {
      const base = framework === 'react' ? '/react/components' : '/components';
      cy.visit(`${base}/transfer/`);
      const demo = '[data-example="transfer/pagination"]';
      cy.get(demo).scrollIntoView();
      cy.get(`${demo} .sd-table-grid`).should('have.length', 2);
      const nextPageRow = '[data-table-row="option9"]';
      cy.get(`${demo} .sd-table-grid`).first().find('.sd-pagination-item-next').click();
      cy.get(`${demo} .sd-table-grid`).first().find(nextPageRow).find('label').click();
      cy.get(`${demo} .sd-table-grid`).first().find(nextPageRow).find('input').should('be.checked');
      cy.get(`${demo} .sd-transfer-operations button`).first().should('be.enabled').click();
      cy.get(`${demo} .sd-table-grid`)
        .last()
        .find(nextPageRow)
        .scrollIntoView()
        .should('be.visible');
      cy.get(`${demo} .sd-table-grid`).first().find(nextPageRow).should('not.exist');
    });

    it(`runs ${framework} manual queries and scrolls the 10,000-row example`, () => {
      visit();
      const manual = openExample('manual');
      cy.contains(`${manual} .sd-pagination-item`, '2').click();
      cy.get(`${manual} .sd-table-grid`).should('have.attr', 'aria-busy', 'true');
      cy.get(`${manual} tbody tr`).first().should('contain.text', '研发 · 结算页');
      cy.get(`${manual} input[aria-label="搜索任务"]`).type('设计');
      cy.get(`${manual} tbody tr`).first().should('contain.text', '设计 · 注册流程');
      cy.get(`${manual} .sd-pagination`).should('contain.text', '16');
      cy.contains(`${manual} button`, '工时').click();
      cy.get(`${manual} .sd-table-grid`).should('have.attr', 'aria-busy', 'true');
      cy.get(`${manual} .sd-table-grid`).should('have.attr', 'aria-busy', 'false');
      cy.get(`${manual} tbody tr`).first().should('contain.text', '设计 · 注册流程');
      const appearance = openExample('appearance');
      cy.get(`${appearance} .sd-table-grid-viewport`).should(([viewport]) => {
        expect(viewport!.scrollWidth).to.equal(viewport!.clientWidth);
      });
      cy.contains(`${appearance} th`, '项目成员的所属团队')
        .find('[aria-label="Resize column"]')
        .should(([handle]) => {
          const button = handle!.getBoundingClientRect();
          const header = handle!.closest('th')!;
          const border = parseFloat(getComputedStyle(header).borderRightWidth);
          expect(button.left + button.width / 2).to.be.closeTo(
            header.getBoundingClientRect().right - border / 2,
            0.5,
          );
        });
      cy.contains(`${appearance} button`, '显示加载').click();
      cy.get(`${appearance} .sd-table-grid`).should('have.attr', 'aria-busy', 'true');
      cy.get(`${appearance} .sd-spin-tip`).should('have.text', '正在读取项目成员');
      const virtual = openExample('virtual');
      cy.get(`${virtual} table`).should('have.attr', 'aria-rowcount', '10001');
      cy.contains(`${virtual} th`, '编号')
        .as('virtualHeader')
        .then(([header]) => {
          const width = header!.getBoundingClientRect().width;
          cy.get('@virtualHeader')
            .find('[aria-label="Resize column"]')
            .focus()
            .type('{rightarrow}');
          cy.get('@virtualHeader').should(([resized]) => {
            expect(resized!.getBoundingClientRect().width).to.be.closeTo(width + 10, 1);
          });
        });
      cy.get(`${virtual} tbody tr[aria-rowindex]`).should(($rows) => {
        expect($rows.length).to.be.within(6, 25);
      });
      cy.get(`${virtual} .sd-table-grid-viewport`).scrollTo('bottom');
      cy.get(`${virtual} tbody tr[aria-rowindex="10001"]`)
        .should('contain.text', '10000')
        .and('contain.text', '账单核对 · 登记结果');
    });
  }
});
