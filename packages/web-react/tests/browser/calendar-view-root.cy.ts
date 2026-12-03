describe('Calendar root view', () => {
  beforeEach(() => cy.visit('/calendar-root.html'));
  afterEach(() =>
    cy.then(() =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: { features: [] },
      }),
    ),
  );
  it('keeps the calendar surface neutral and highlights only the active view control', () => {
    cy.get('#calendar-root').should(($root) => {
      const header = $root.find('.sd-calendar__header').css('background-color');
      const grid = $root.find('.sd-calendar__scrollable-wrap').css('background-color');
      const group = $root.find('.sd-calendar__views-bar').css('background-color');
      expect(header).to.equal(grid);
      expect(group).not.to.equal(header);
      expect(
        $root.find('.sd-calendar__view-button[aria-pressed="true"]').css('background-color'),
      ).to.equal(header);
    });
    cy.contains('.sd-calendar__view-button', 'Month')
      .click()
      .should('have.attr', 'aria-pressed', 'true');
    cy.contains('.sd-calendar__view-button', 'Week').should('have.attr', 'aria-pressed', 'false');
  });
  it('switches ranges without animating the grid when reduced motion is requested', () => {
    const onTransition = Cypress.sinon.spy();
    cy.then(() =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] },
      }),
    );
    cy.window().should((win) => {
      expect(win.matchMedia('(prefers-reduced-motion: reduce)').matches).to.equal(true);
    });
    cy.get('.sd-calendar__scrollable-wrap').then(($grid) => {
      const grid = $grid[0];
      grid.addEventListener('transitionrun', (event) => {
        if ((event.target as Element).parentElement === grid) onTransition(event);
      });
    });
    cy.get('.sd-calendar__nav--next').click();
    cy.get('.sd-calendar__title').should('contain.text', 'November 9-15, 2026');
    cy.get('.sd-calendar__scrollable-wrap > [inert]').should('not.exist');
    cy.wrap(onTransition).should('not.have.been.called');
  });
  it('forwards cell listeners and date selection callbacks', () => {
    cy.get('.sd-calendar__weekday').first().click();
    cy.get('[data-testid="selected"]').should('not.have.text', '');
    cy.contains('button', 'Whole cell').click();
    cy.get('[data-testid="whole-cell"]').should('have.length', 7).first().click();
    cy.get('[data-testid="clicks"]').should('have.text', '1');
    cy.get('[data-testid="callback-payload"]').should('have.text', 'week:2:true');
    cy.get('[data-testid="hidden-count"]').should('not.exist');
    cy.get('.sd-calendar__event').should('not.exist');
  });
  it('forwards normalized event details with the native event', () => {
    cy.contains('button', 'Scroll ten').click();
    cy.get('.sd-calendar__event').click();
    cy.get('[data-testid="callback-payload"]').should('have.text', 'click:Meeting:60');
    cy.get('[data-testid="clicks"]').should('have.text', '0');
  });
  it('undoes an edit after the controlled parent keeps only business fields', () => {
    cy.contains('button', 'Edit meeting').click();
    cy.get('[data-testid="controlled-event-title"]').should('have.text', 'Edited meeting');
    cy.get('.sd-calendar__event-title').should('have.text', 'Edited meeting');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="controlled-event-title"]').should('have.text', 'Meeting');
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
  });
  it('preserves a newer title written by the controlled parent when undo is clicked', () => {
    cy.contains('button', 'Edit meeting').click();
    cy.get('[data-testid="controlled-event-title"]').should('have.text', 'Edited meeting');
    cy.contains('button', 'Replace title from parent').click();
    cy.get('.sd-calendar__event-title').should('have.text', 'Parent update');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="controlled-event-title"]').should('have.text', 'Parent update');
    cy.get('.sd-calendar__event-title').should('have.text', 'Parent update');
  });
  it('undoes a creation after onEventCreated writes back only business fields', () => {
    cy.contains('button', 'Create meeting').click();
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,new-meeting');
    cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'true');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
    cy.contains('.sd-calendar__event-title', 'New meeting').should('not.exist');
  });
  it('does not reinsert a deleted event that the parent has already restored', () => {
    cy.contains('button', 'Delete meeting').click();
    cy.get('[data-testid="controlled-event-ids"]').should('be.empty');
    cy.get('.sd-calendar__event-title').should('not.exist');
    cy.contains('button', 'Restore meeting from parent').click();
    cy.get('.sd-calendar__event-title').should('have.text', 'Restored meeting');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'false');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
    cy.get('.sd-calendar__event-title').should('have.length', 1);
  });
  it('keeps the original event when the parent rejects creation with the same ID', () => {
    cy.visit('/calendar-root.html?creation=rejected');
    cy.contains('button', 'Create meeting').click();
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'false');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
  });
  it('keeps an unrelated event when the parent replaces a rejected draft', () => {
    cy.visit('/calendar-root.html?creation=refreshed');
    cy.contains('button', 'Create meeting').click();
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,refreshed-meeting');
    cy.contains('.sd-calendar__event', 'Different agenda').should('exist');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'false');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,refreshed-meeting');
    cy.contains('.sd-calendar__event', 'Different agenda').should('exist');
  });
  it('undoes a creation when the parent assigns an ID and normalizes the title', () => {
    cy.visit('/calendar-root.html?creation=assigned');
    cy.contains('button', 'Create meeting').click();
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,saved-meeting');
    cy.contains('.sd-calendar__event-title', /^New meeting$/).should('exist');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'true');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
  });
  for (const mode of ['delayed', 'delayed-with-id']) {
    it(`keeps creation undo pending until writeback in ${mode}`, () => {
      cy.visit(`/calendar-root.html?creation=${mode}`);
      cy.contains('button', 'Create meeting').click();
      cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
      cy.contains('button', 'Undo action').click();
      cy.get('[data-testid="undo-result"]').should('have.text', 'false');
      cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
      cy.contains('button', 'Finish save').click();
      cy.contains('button', 'Undo action').click();
      cy.get('[data-testid="undo-result"]').should('have.text', 'false');
      if (mode === 'delayed-with-id') {
        cy.contains('button', 'Echo draft from parent').click();
        cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,saved-meeting');
        cy.contains('button', 'Undo action').click();
        cy.get('[data-testid="undo-result"]').should('have.text', 'false');
      }
      cy.contains('button', 'Write back save').click();
      cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,saved-meeting');
      cy.contains('button', 'Undo action').click();
      cy.get('[data-testid="undo-result"]').should('have.text', 'true');
      cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
    });
  }
  it('makes the draft removable again after a failed save', () => {
    cy.visit('/calendar-root.html?creation=delayed');
    cy.contains('button', 'Create meeting').click();
    cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
    cy.contains('button', 'Fail save').click();
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'true');
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
  });
  it('does not unlock on confirmation after an early business-only draft writeback', () => {
    cy.visit('/calendar-root.html?creation=delayed-with-id');
    cy.contains('button', 'Create meeting').click();
    cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
    cy.contains('button', 'Echo draft business fields').click();
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0,saved-meeting');
    cy.contains('button', 'Finish save').click();
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'false');
    cy.contains('button', 'Write back save').click();
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'true');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
  });
  it('unlocks when the saved record retains the draft metadata', () => {
    cy.visit('/calendar-root.html?creation=keep-meta');
    cy.contains('button', 'Create meeting').click();
    cy.contains('.sd-calendar__event-title', 'New meeting').should('exist');
    cy.contains('button', 'Finish save').click();
    cy.contains('button', 'Write back save').click();
    cy.contains('.sd-calendar__event-title', 'Saved meeting').should('exist');
    cy.contains('button', 'Undo action').click();
    cy.get('[data-testid="undo-result"]').should('have.text', 'true');
    cy.get('[data-testid="controlled-event-ids"]').should('have.text', '0');
  });
  it('mounts the complete layout and emits ready once in StrictMode', () => {
    cy.get('[data-testid="ready"]').should('have.text', '1');
    cy.get('#calendar-root')
      .should('have.class', 'sd-calendar--ready')
      .and('have.class', 'custom-root')
      .and('have.attr', 'aria-label', 'Appointments');
    cy.get('.sd-calendar__body > .sd-calendar__cell').should('have.length', 7);
    cy.get('.sd-calendar__time-cell').should('have.length', 24);
    cy.get('.sd-calendar__event-title').should('have.text', 'Meeting');
    cy.get('.sd-calendar__event').should(($event) => {
      const event = $event[0];
      const cell = event.closest('.sd-calendar__cell')!;
      expect(event.getBoundingClientRect().width).to.be.closeTo(
        cell.getBoundingClientRect().width,
        1,
      );
      expect(cell.ownerDocument.defaultView!.getComputedStyle(cell).overflow).to.equal('visible');
    });
    cy.get('#calendar-root').should(($root) => {
      expect($root[0].getBoundingClientRect().height).to.equal(400);
      expect($root.find('.sd-calendar__body')[0].getBoundingClientRect().width).to.be.greaterThan(
        500,
      );
    });
  });
  it('scrolls the actual viewport before and after a leaving panel is removed', () => {
    const viewport =
      '.sd-calendar__scrollable-wrap > div:not([inert]) [data-overlayscrollbars-viewport]';
    cy.contains('button', 'Scroll ten').click();
    cy.get(viewport).should(($el) => expect($el[0].scrollTop).to.be.greaterThan(300));
    cy.contains('button', 'API next').click();
    cy.get('.sd-calendar__scrollable-wrap > [inert]').should('not.exist');
    cy.contains('button', 'Scroll ten').click();
    cy.get(viewport).should(($el) => expect($el[0].scrollTop).to.be.greaterThan(300));
    cy.contains('button', 'Scroll top').click();
    cy.get(viewport).should(($el) => expect($el[0].scrollTop).to.equal(0));
  });
  it('navigates and exposes custom title, events and week numbers', () => {
    cy.contains('button', 'Custom').click();
    cy.get('[data-testid="title"]').should('have.text', 'week:1');
    cy.get('[data-testid="event"]').should('have.text', 'Meeting');
    cy.get('.sd-calendar__view-button').contains('Month').click();
    cy.get('[data-testid="view"]').should('have.text', 'month');
    cy.get('.sd-calendar__scrollable-wrap > [inert]').should('not.exist');
    cy.get('[data-testid="week-number"]').should('have.length', 6);
    cy.get('.sd-calendar__body > .sd-calendar__cell').should('have.length', 42);
    cy.get('.sd-calendar__time-column').should('not.exist');
  });
  it('supports DIY rendering and reconnects cleanly after unmount', () => {
    cy.contains('button', 'DIY').click();
    cy.get('.sd-calendar__header').should('not.exist');
    cy.get('[data-testid="diy"]').should('have.text', 'week').click().should('have.text', 'day');
    cy.contains('button', 'Mount').click();
    cy.get('#calendar-root').should('not.exist');
    cy.contains('button', 'Mount').click();
    cy.get('[data-testid="ready"]').should('have.text', '2');
    cy.get('[data-testid="diy"]').should('have.text', 'week');
    cy.contains('button', 'DIY').click();
    cy.get('.sd-calendar__body > .sd-calendar__cell').should('have.length', 7);
  });
});

describe('Calendar large event index', () => {
  it('refreshes rendered events above the index threshold and keeps the all-day end exclusive', () => {
    cy.visit('/calendar-root.html?index');
    const panel = '.sd-calendar__scrollable-wrap > div:not([inert])';
    const titles = `${panel} .sd-calendar__body .sd-calendar__event-title`;
    const allDayTitles = `${panel} .sd-calendar__all-day .sd-calendar__event-title`;
    cy.get(titles).should('have.text', 'Timed spanning');
    cy.get(allDayTitles).should('have.text', 'All-day spanning');
    cy.contains('button', 'Add event at the index threshold').click();
    cy.get(titles).should(($titles) => {
      expect($titles.toArray().map((title) => title.textContent)).to.have.members([
        'Timed spanning',
        'New appointment',
      ]);
    });
    cy.get(allDayTitles).should('have.text', 'All-day spanning');
    cy.contains('button', 'Next day').click();
    cy.get(allDayTitles).should('not.exist');
    cy.get(titles).should('have.text', 'Timed spanning');
  });
});

export {};
