import type { TableV2Props } from '../../src/table-v2/types';

const rows = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  team: `Team ${Math.floor(index / 2) + 1}`,
  name: `Row ${index + 1}`,
}));
const details = rows.slice(0, 3).map((row) => ({ ...row, team: 'Shared' }));
const sortable = [...rows.slice(0, 3)].reverse();
const names = { accessorKey: 'name', header: 'Name' } as const;
type Row = (typeof rows)[number];
type Fixture = {
  props: TableV2Props<Row>;
  width?: number;
  rtl?: boolean;
  detail?: boolean;
  controls?: boolean;
};
const base = { rowKey: 'id', pagination: false } as const;
const windowed = { ...base, scroll: { y: 164 }, virtualListProps: { itemSize: 40, overscan: 0 } };
const pinnedProps = {
  ...base,
  columnResizable: true,
  bordered: { headerCell: true },
  scroll: { x: 600 },
  data: rows.slice(0, 1),
  columns: [
    { ...names, size: 100 },
    { accessorKey: 'id', header: 'Rank', size: 100 },
    { accessorKey: 'team', header: 'Team', size: 100 },
  ],
  options: { initialState: { columnPinning: { start: ['name', 'id'], end: ['team'] } } },
} satisfies TableV2Props<Row>;
const cappedWidths = {
  ...pinnedProps,
  columns: pinnedProps.columns.map((column, index) =>
    index ? { ...column, maxSize: 200 } : column,
  ),
  options: {
    initialState: {
      ...pinnedProps.options.initialState,
      columnSizing: { name: 200, id: 200, team: 200 },
    },
  },
} satisfies TableV2Props<Row>;
const wideCappedWidths = { ...cappedWidths, scroll: { x: 1200 } };

export const tableV2RegressionFixtures = {
  details: {
    detail: true,
    props: {
      ...base,
      data: details,
      columns: [{ accessorKey: 'team', header: 'Team', spanRows: true }, names],
    },
  },
  covered: {
    props: {
      ...windowed,
      data: rows,
      columns: [{ accessorKey: 'team', header: 'Team', spanRows: true }],
    },
  },
  window: {
    props: {
      ...windowed,
      stickyHeader: false,
      data: rows,
      columns: [names],
      options: { enableCellSelection: true },
    },
  },
  options: {
    controls: true,
    props: {
      ...base,
      data: sortable,
      columns: [names, { accessorKey: 'id', header: 'Rank', enableSorting: true }],
      options: { manualSorting: true, enableCellSelection: true },
    },
  },
  minimum: {
    width: 544,
    props: {
      ...base,
      data: rows.slice(0, 1),
      columns: [
        { ...names, minSize: 400 },
        { accessorKey: 'id', header: 'Rank' },
      ],
    },
  },
  pinned: {
    width: 340,
    rtl: true,
    props: pinnedProps,
  },
  pinnedResize: { width: 500, props: pinnedProps },
  exactFitResize: {
    width: 300,
    props: { ...pinnedProps, scroll: { x: 300 } },
  },
  minSizeResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: pinnedProps.columns.map((column) => ({ ...column, minSize: 100 })),
    },
  },
  controlledWidthsResize: {
    width: 500,
    props: {
      ...pinnedProps,
      options: {
        initialState: {
          ...pinnedProps.options.initialState,
          columnSizing: { name: 200, id: 200, team: 200 },
        },
      },
    },
  },
  overflowingWidthsResize: {
    width: 500,
    props: {
      ...pinnedProps,
      scroll: { x: 500 },
      options: {
        initialState: {
          ...pinnedProps.options.initialState,
          columnSizing: { name: 200, id: 200, team: 200 },
        },
      },
    },
  },
  limitedAutomaticWidth: {
    width: 500,
    props: {
      ...base,
      scroll: { x: 600 },
      data: rows.slice(0, 1),
      columns: [
        { ...names, maxSize: 150 },
        { accessorKey: 'id', header: 'Rank', size: 100 },
        { accessorKey: 'team', header: 'Team', size: 100 },
      ],
    },
  },
  lastAutoResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: [
        names,
        { accessorKey: 'id', header: 'Rank' },
        { accessorKey: 'team', header: 'Team' },
      ],
      options: { initialState: { columnSizing: { name: 200, id: 200 } } },
    },
  },
  cappedWidthsResize: { width: 500, props: cappedWidths },
  cappedWidthsResizeRtl: { width: 500, rtl: true, props: cappedWidths },
  wideCappedWidths: { width: 500, props: wideCappedWidths },
  wideCappedWidthsRtl: { width: 500, rtl: true, props: wideCappedWidths },
  wideGroupedGap: {
    width: 500,
    props: {
      ...wideCappedWidths,
      data: rows.slice(0, 2),
      columns: [
        {
          header: 'Group',
          columns: [
            { ...names, footer: 'Total' },
            { accessorKey: 'id', header: 'Rank', footer: '2' },
            { accessorKey: 'team', header: 'Team', spanRows: true, footer: 'Team total' },
          ],
        },
      ],
    },
  },
  partiallyCappedResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: [
        { ...names, size: 200 },
        { accessorKey: 'id', header: 'Rank', size: 200, maxSize: 203 },
        { accessorKey: 'team', header: 'Team', size: 200, maxSize: 220 },
      ],
    },
  },
  pinnedResizeOnEnd: {
    width: 500,
    props: {
      ...pinnedProps,
      options: { ...pinnedProps.options, columnResizeMode: 'onEnd' },
    },
  },
  rtlSelection: {
    rtl: true,
    props: {
      ...base,
      data: rows.slice(0, 2),
      columns: [
        names,
        { accessorKey: 'id', header: 'Rank' },
        { accessorKey: 'team', header: 'Team' },
      ],
      options: { enableCellSelection: true },
    },
  },
  resize: {
    width: 500,
    props: {
      ...base,
      columnResizable: true,
      data: rows.slice(0, 1),
      columns: [
        {
          id: 'group',
          header: 'Group',
          columns: [
            { ...names, size: 100 },
            { accessorKey: 'id', header: 'Rank', size: 150 },
          ],
        },
        { accessorKey: 'team', header: 'Team' },
      ],
    },
  },
} satisfies Record<string, Fixture>;

type Case = keyof typeof tableV2RegressionFixtures;
export function getTableV2RegressionFixture(name: Case): Fixture {
  return tableV2RegressionFixtures[name];
}

export function testTableV2Regressions(open: (name: Case) => void) {
  const view = '.sd-table-v2-viewport';
  const indexed = 'tbody tr[aria-rowindex]';
  const row = (index: number) => `tbody tr[aria-rowindex="${index}"]`;
  const firstHandle = 'thead th:first-child button[aria-label="Resize column"]';
  const firstWidth = (width: number) =>
    cy
      .get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(width, 0.1);
      });

  function resizePointer(
    handle: string,
    delta: number,
    pointerType: 'mouse' | 'touch',
    during?: () => void,
    releaseDelta = delta,
  ) {
    cy.get(handle).then(([button]) => {
      const x = button!.getBoundingClientRect().left + 4;
      const event = {
        eventConstructor: 'PointerEvent',
        pointerId: 1,
        pointerType,
        isPrimary: true,
        button: 0,
        force: true,
      };
      cy.wrap(button).trigger('pointerdown', { ...event, clientX: x, buttons: 1 });
      cy.wrap(button).trigger('pointermove', { ...event, clientX: x + delta, buttons: 1 });
      during?.();
      cy.wrap(button).trigger('pointerup', { ...event, clientX: x + releaseDelta, buttons: 0 });
    });
  }

  it('breaks vertical cell spans before inserted detail rows and restores them on collapse', () => {
    open('details');
    cy.contains('td', 'Shared').should('have.attr', 'rowspan', '3');
    cy.get('tbody button[aria-label="Expand row"]').first().click();
    cy.get('tbody tr')
      .eq(1)
      .find('td')
      .should('have.attr', 'colspan', '3')
      .and('have.text', 'Detail 1');
    cy.get('tbody tr').eq(2).contains('td', 'Shared').should('have.attr', 'rowspan', '2');
    cy.get('tbody tr').first().contains('td', 'Shared').should('have.attr', 'rowspan', '1');
    cy.get('tbody button[aria-label="Collapse row"]').click();
    cy.contains('td', 'Shared').should('have.attr', 'rowspan', '3');
  });

  it('keeps fully covered rows 40px high in every virtual window', () => {
    open('covered');
    cy.get<HTMLTableRowElement>(row(3)).should(($row) => {
      expect($row[0]!.cells).to.have.length(0);
      expect($row[0]!.getBoundingClientRect().height).to.be.closeTo(40, 0.1);
    });
    cy.get(view).then(([viewport]) => {
      const height = viewport!.scrollHeight;
      cy.wrap(viewport).scrollTo(0, 513);
      cy.get(indexed).first().should('not.have.attr', 'aria-rowindex', '2');
      cy.get(view).should(([scrolled]) => expect(scrolled!.scrollHeight).to.equal(height));
      cy.get(view).scrollTo('bottom');
      cy.get(row(41)).should(([last]) =>
        expect(last!.getBoundingClientRect().height).to.be.closeTo(40, 0.1),
      );
      cy.get(view).should(([scrolled]) => expect(scrolled!.scrollHeight).to.equal(height));
    });
  });

  it('uses body coordinates and follows the end of a Shift selection across virtual windows', () => {
    open('window');
    cy.get(view).scrollTo(0, 40);
    cy.get(row(2)).should('contain.text', 'Row 1').and('be.visible');
    cy.get(view).scrollTo('top');
    cy.get(`${row(2)} td`)
      .focus()
      .type('{enter}');
    for (let index = 2; index <= 8; index++) {
      cy.focused().type('{shift}{downarrow}');
      cy.focused().should('have.text', `Row ${index}`).and('have.attr', 'aria-selected', 'true');
    }
    cy.get(view).should(([viewport]) => expect(viewport!.scrollTop).to.be.greaterThan(40));
    cy.get(view).scrollTo('top');
    cy.get(`${row(2)} td`).should('have.attr', 'aria-selected', 'true');
  });

  it('resumes client sorting when an option is removed and repairs the tab stop after hiding a column', () => {
    open('options');
    cy.contains('thead button', 'Rank').click();
    cy.get('tbody tr').first().should('contain.text', 'Row 3');
    cy.contains('button', 'Client sort').click();
    cy.get('tbody tr').first().should('contain.text', 'Row 1');
    cy.contains('tbody td', 'Row 1').focus().type('{enter}');
    cy.contains('button', 'Hide names').click();
    cy.get('td[tabindex="0"]').should('have.length', 1).and('have.text', '1');
    cy.get('td[tabindex="0"]').focus().type('{downarrow}');
    cy.focused().should('have.text', '2');
  });

  it('honors each auto column minimum', () => {
    open('minimum');
    cy.contains('th', 'Name').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.at.least(400),
    );
    cy.contains('th', 'Rank').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.at.least(144),
    );
  });

  it('pins all widened columns to the logical edges with matching RTL shadows', () => {
    open('pinned');
    cy.get(view).then(([viewport]) => {
      viewport!.scrollLeft = -110;
    });
    cy.get(view)
      .should('have.attr', 'data-scroll-left', 'true')
      .and('have.attr', 'data-scroll-right', 'true');
    cy.get('thead th').should(([name, rank, team]) => {
      const bounds = name!.closest(view)!.getBoundingClientRect();
      const first = name!.getBoundingClientRect();
      const second = rank!.getBoundingClientRect();
      expect(first.width).to.be.closeTo(200, 1);
      expect(first.right).to.be.closeTo(bounds.right, 1);
      expect(second.right).to.be.closeTo(first.left, 1);
      expect(team!.getBoundingClientRect().left).to.be.closeTo(bounds.left, 1);
      expect(getComputedStyle(rank!, '::after').boxShadow).not.to.equal('none');
      expect(getComputedStyle(team!, '::after').boxShadow).not.to.equal('none');
    });
  });

  it('resizes proportionally widened fixed columns by a single visible keyboard step', () => {
    open('pinnedResize');
    const expectWidths = (widths: number[]) => {
      cy.get('thead th').should(($headers) => {
        widths.forEach((width, index) =>
          expect($headers[index]!.getBoundingClientRect().width).to.be.closeTo(width, 0.1),
        );
      });
    };
    expectWidths([200, 200, 200]);
    const handle = 'thead th:first-child button[aria-label="Resize column"]';
    cy.get(handle).focus().type('{rightarrow}');
    expectWidths([210, 195, 195]);
    cy.get(handle).type('{rightarrow}');
    expectWidths([220, 190, 190]);
    cy.get(handle).type('{leftarrow}');
    expectWidths([210, 195, 195]);
  });

  it('tracks the pointer when resizing proportionally widened fixed columns', () => {
    open('pinnedResize');
    const expectWidth = () =>
      cy
        .get('thead th')
        .first()
        .should(([header]) => {
          expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
        });
    resizePointer(firstHandle, 50, 'mouse', expectWidth);
    expectWidth();
  });

  it('narrows an exact-fit fixed column by the full keyboard step', () => {
    open('exactFitResize');
    firstWidth(100);
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(90);
    cy.get('thead th')
      .eq(1)
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(105, 0.1);
      });
  });

  it('narrows a stretched fixed column down to its visible minimum with keys and dragging', () => {
    open('minSizeResize');
    firstWidth(200);
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(190);
    resizePointer(firstHandle, -30, 'mouse');
    firstWidth(160);
    resizePointer(firstHandle, -100, 'mouse');
    firstWidth(100);
    cy.get(firstHandle).dblclick();
    firstWidth(200);
  });

  it('keeps the requested width when all columns already have sizing state', () => {
    open('controlledWidthsResize');
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(190);
    cy.get('thead th')
      .eq(1)
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(205, 0.1);
      });
    cy.get(firstHandle).type('{rightarrow}');
    firstWidth(200);
    cy.get('table').should(([table]) => {
      expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
    });
  });

  it('widens an overflowing table without narrowing its other columns', () => {
    open('overflowingWidthsResize');
    cy.get(firstHandle).focus().type('{rightarrow}');
    cy.get('thead th').should((headers) => {
      const widths = [...headers].map((header) => Math.round(header.getBoundingClientRect().width));
      expect(widths).to.deep.equal([210, 200, 200]);
    });
    cy.get(view).should(([viewport]) => expect(viewport!.scrollWidth).to.equal(610));
  });

  it('fills scroll.x using declared-width columns after the automatic column reaches its maximum', () => {
    open('limitedAutomaticWidth');
    cy.get('thead th').should((headers) => {
      const widths = [...headers].map((header) => Math.round(header.getBoundingClientRect().width));
      expect(widths).to.deep.equal([150, 225, 225]);
    });
    cy.get('table').should(([table]) => {
      expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
    });
  });

  it('keeps the full resize step when the last automatic column becomes explicit', () => {
    open('lastAutoResize');
    cy.get('thead th')
      .last()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
      });
    cy.get('thead th:last-child button[aria-label="Resize column"]').focus().type('{leftarrow}');
    cy.get('thead th')
      .last()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(190, 0.1);
      });
    firstWidth(205);
  });

  const endCells = 'thead th:last-child, tbody td:last-child';
  const expectEndCellsAtEdge = (element: Element, cells: Iterable<Element>, rtl: boolean) => {
    const left = element.getBoundingClientRect().left + element.clientLeft;
    const edge = rtl ? left : left + element.clientWidth;
    for (const cell of cells) {
      expect(cell.getBoundingClientRect()[rtl ? 'left' : 'right']).to.be.closeTo(edge, 0.1);
    }
  };
  const expectPinnedEnd = (rtl: boolean, width: number) => {
    cy.get(view)
      .should(([viewport]) => expect(viewport!.scrollWidth).to.equal(width))
      .then(([viewport]) => {
        const max = viewport!.scrollWidth - viewport!.clientWidth;
        const middle = Math.floor(max / 2);
        const offsets = middle > 150 ? [0, 150, middle, max, 0] : [0, middle, max, 0];
        for (const offset of offsets) {
          cy.get(view).then(([element]) => {
            element!.scrollLeft = rtl ? -offset : offset;
          });
          cy.get(endCells).should((cells) => {
            expect(cells).to.have.length(2);
            const element = cells[0]!.closest(view)!;
            expect(Math.abs(element.scrollLeft)).to.equal(offset);
            expectEndCellsAtEdge(element, cells, rtl);
          });
        }
      });
  };

  for (const direction of ['ltr', 'rtl'] as const) {
    const rtl = direction === 'rtl';
    it(`keeps scroll.x and pins capped columns at the ${direction} scroll end`, () => {
      open(rtl ? 'cappedWidthsResizeRtl' : 'cappedWidthsResize');
      cy.get(firstHandle)
        .focus()
        .type(rtl ? '{rightarrow}' : '{leftarrow}');
      firstWidth(190);
      cy.get('thead th').should((headers) => {
        expect(headers[1]!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
        expect(headers[2]!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
      });
      cy.get('table').should(([table]) => {
        expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
      });
      expectPinnedEnd(rtl, 600);
    });
    it(`keeps end-pinned cells visible across large ${direction} scroll gaps`, () => {
      open(rtl ? 'wideCappedWidthsRtl' : 'wideCappedWidths');
      cy.get('thead th').should((headers) => {
        expect([...headers].map((header) => header.getBoundingClientRect().width)).to.deep.equal([
          200, 200, 200,
        ]);
      });
      expectPinnedEnd(rtl, 1200);
      cy.get(view).then(async ([element]) => {
        const viewport = element!;
        const cells = viewport.querySelectorAll(endCells);
        const win = viewport.ownerDocument.defaultView!;
        const end = viewport.scrollWidth - viewport.clientWidth;
        const deadline = performance.now() + 2000;
        viewport.scrollTo({ left: rtl ? -end : end, behavior: 'smooth' });
        let offset = 0;
        let reachedMiddle = false;
        do {
          await new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
          offset = Math.abs(viewport.scrollLeft);
          reachedMiddle ||= offset > 0 && offset < end;
          expectEndCellsAtEdge(viewport, cells, rtl);
        } while (offset < end && performance.now() < deadline);
        expect(reachedMiddle).to.equal(true);
        expect(offset).to.equal(end);
      });
    });
  }
  it('keeps grouped headers, row spans and the footer aligned around a wide gap', () => {
    open('wideGroupedGap');
    cy.contains('thead th', 'Group').should('have.attr', 'colspan', '4');
    cy.get('tbody tr').each((row) => {
      cy.wrap(row).children('td[aria-hidden="true"]').should('have.length', 1);
    });
    cy.contains('tbody td', 'Team 1').should('have.attr', 'rowspan', '2');
    cy.get(view).then(([element]) => {
      element!.scrollLeft = element!.scrollWidth;
    });
    cy.contains('tfoot td', 'Team total').should(([footer]) => {
      const view = footer!.closest('.sd-table-v2-viewport')!;
      const edge = view.getBoundingClientRect().left + view.clientLeft + view.clientWidth;
      expect(footer!.getBoundingClientRect().width).to.equal(200);
      expect(footer!.getBoundingClientRect().right).to.be.closeTo(edge, 0.1);
    });
  });

  it('passes unused width from an automatic fill column to the next column with room', () => {
    open('partiallyCappedResize');
    resizePointer(firstHandle, -10, 'mouse');
    firstWidth(190);
    cy.get('thead th').should((headers) => {
      expect(headers[1]!.getBoundingClientRect().width).to.be.closeTo(203, 0.1);
      expect(headers[2]!.getBoundingClientRect().width).to.be.closeTo(207, 0.1);
    });
  });

  it('commits touch resizing at the release position in onEnd mode', () => {
    open('pinnedResizeOnEnd');
    resizePointer(
      firstHandle,
      30,
      'touch',
      () => {
        cy.get('thead th')
          .first()
          .should('have.class', 'sd-table-th-resizing')
          .should(([header]) => {
            expect(header!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
          });
      },
      50,
    );
    cy.get('thead th')
      .first()
      .should('not.have.class', 'sd-table-th-resizing')
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
      });
  });

  it('aligns the RTL resize handle to the inner divider', () => {
    open('pinned');
    cy.get(firstHandle).should(([button]) => {
      const rect = button!.getBoundingClientRect();
      const header = button!.closest('th')!;
      const border = parseFloat(getComputedStyle(header).borderLeftWidth);
      expect(border).to.be.greaterThan(0);
      const divider = header.getBoundingClientRect().left + border / 2;
      expect(rect.left + rect.width / 2).to.be.closeTo(divider, 0.5);
    });
    resizePointer(firstHandle, -50, 'mouse');
    cy.get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
      });
    cy.get(firstHandle).focus().type('{leftarrow}');
    cy.get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(260, 0.1);
      });
  });

  it('moves and extends selection in the physical arrow direction in RTL', () => {
    open('rtlSelection');
    const middle = () => cy.get('tbody tr').first().find('td').eq(1);
    middle().focus().type('{enter}{leftarrow}');
    cy.focused().should('have.text', 'Team 1').type('{rightarrow}');
    cy.focused().should('have.text', '1');
    cy.focused().type('{shift}{leftarrow}');
    cy.focused().should('have.text', 'Team 1');
    middle().should('have.attr', 'aria-selected', 'true');
    cy.contains('tbody td', 'Row 1').should('have.attr', 'aria-selected', 'false');
    cy.focused().type('{shift}{rightarrow}');
    cy.focused().should('have.text', '1');
    cy.get('tbody [aria-selected="true"]').should('have.length', 1);
  });

  it('resizes the leaf columns of a group by keyboard and resets pointer changes', () => {
    open('resize');
    const group = 'th[scope="colgroup"]';
    const handle = `${group} button[aria-label="Resize column"]`;
    cy.get(handle).focus().type('{rightarrow}');
    cy.contains('th', 'Name').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(104, 1),
    );
    cy.contains('th', 'Rank').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(156, 1),
    );
    resizePointer(handle, 40, 'mouse');
    cy.get(group).should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(300, 1),
    );
    cy.get(handle).dblclick();
    cy.get(group).should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 1),
    );
  });
}
