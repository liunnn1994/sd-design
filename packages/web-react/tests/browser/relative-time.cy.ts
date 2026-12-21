describe('React RelativeTime', () => {
  it('shows the complete time through Tooltip and supports disabling it', () => {
    cy.clock(Date.UTC(2026, 5, 1), ['Date']);
    cy.visit('/relative-time.html');
    cy.get('time').trigger('mouseover').should('not.have.attr', 'title');
    cy.contains('[role="tooltip"]', '2026').should('be.visible');
    cy.contains('button', '切换提示').click();
    cy.get('[role="tooltip"]:visible').should('not.exist');
    cy.get('time').trigger('mouseover').should('not.have.attr', 'tabindex');
  });
  it('switches a future monthly threshold at midnight', () => {
    cy.clock(Date.parse('2026-02-28T23:59:59Z'));
    cy.visit('/relative-time.html?future-month-threshold');
    cy.get('time').should('have.text', 'on Mar 30, 2026');
    cy.tick(1000);
    cy.get('time').should('have.text', 'in 4 weeks');
  });
  for (const [season, start, before, after] of [
    ['spring', '2026-03-07T02:59:59-05:00', 'tomorrow', 'on Mar 8, 2026'],
    ['fall', '2026-11-01T01:59:59-04:00', 'on Oct 31, 2026', 'yesterday'],
  ] as const) {
    it('refreshes a calendar threshold across the ' + season + ' offset change', () => {
      cy.clock(Date.parse(start));
      cy.visit('/relative-time.html?' + season + '-threshold');
      cy.get('time').should('have.text', before);
      cy.tick(1000);
      cy.get('time').should('have.text', after);
    });
  }
  it('returns to relative text at the end of March without changing props', () => {
    cy.clock(Date.parse('2026-03-30T23:59:59Z'));
    cy.visit('/relative-time.html?month-threshold');
    cy.get('time').should('have.text', 'on Feb 28, 2026');
    cy.tick(1000);
    cy.get('time').should('have.text', '4 weeks ago');
  });
  it('inherits from its new container after moving a static date', () => {
    cy.visit('/relative-time.html?inherited');
    cy.get('time').should('contain.text', 'Thu');
    cy.get('section[lang=fr]').then(([parent]) =>
      parent.append(parent.ownerDocument.querySelector('time')!),
    );
    cy.get('time').should('contain.text', 'jeu');
    cy.get('time').parent().invoke('attr', 'lang', 'ja');
    cy.get('time').should('contain.text', '木');
  });
  it('refreshes preferred absolute text when the future target becomes today', () => {
    cy.clock(Date.UTC(2027, 0, 1) - 1000);
    cy.visit('/relative-time.html?preferred', {
      onBeforeLoad(win) {
        win.document.documentElement.dataset.prefersAbsoluteTime = 'true';
      },
    });
    cy.get('time').should('contain.text', '2027');
    cy.tick(1000);
    cy.get('time').should('have.text', 'Today 00:01 UTC');
    cy.get('html').invoke('removeAttr', 'data-prefers-absolute-time');
    cy.get('time').should('have.text', 'in 1 minute');
  });
  it('updates an absolute date across New Year without changing props', () => {
    cy.clock(Date.parse('2026-12-31T23:59:59Z'));
    cy.visit('/relative-time.html?year-boundary');
    cy.get('time').should('have.text', 'Sat, Sep 12');
    cy.tick(1000);
    cy.get('time').should('have.text', 'Sat, Sep 12, 2026');
  });
  it('renders native time, advances digits and emits the full string with animation on or off', () => {
    cy.clock(Date.UTC(2026, 5, 1));
    cy.visit('/relative-time.html');
    cy.get('time').should('have.attr', 'datetime', '2026-05-31T23:59:48.0Z');
    cy.get('time[datetime] .sd-number-flow').should('have.attr', 'aria-label', '12');
    cy.get('output').should('have.text', '12 seconds ago');
    cy.tick(1000);
    cy.get('time').should('have.attr', 'aria-label', '13 seconds ago');
    cy.get('time .sd-number-flow-animating').should('exist');
    cy.get('output').should('have.text', '13 seconds ago');
    cy.get('time').then(([animated]) => {
      const width = animated.getBoundingClientRect().width;
      cy.contains('button', '切换动画').click();
      cy.get('time').should(([plain]) => {
        expect(plain.textContent).to.equal('13 seconds ago');
        expect(plain.getBoundingClientRect().width).to.be.closeTo(width, 0.05);
      });
    });
    cy.tick(1000);
    cy.get('time').should('have.text', '14 seconds ago');
  });

  it('keeps Arabic hours to the left of minutes in RTL with or without animation', () => {
    cy.clock(Date.UTC(2026, 5, 1, 1, 23));
    cy.visit('/relative-time.html?rtl');
    cy.get('time')
      .should('have.length', 2)
      .each((time) => {
        cy.wrap(time)
          .find('[data-relative-time-number]')
          .should(([hours, minutes]) => {
            expect(hours.dataset.numberWidth ?? hours.textContent).to.equal('٠١');
            expect(minutes.dataset.numberWidth ?? minutes.textContent).to.equal('٢٣');
            const visibleHours = hours.querySelector('.sd-number-flow') ?? hours;
            const visibleMinutes = minutes.querySelector('.sd-number-flow') ?? minutes;
            expect(visibleHours.getBoundingClientRect().right).to.be.lessThan(
              visibleMinutes.getBoundingClientRect().left,
            );
          });
      });
  });

  it('clears the previous display for an impossible date and restores the same timestamp', () => {
    cy.clock(Date.UTC(2026, 5, 1));
    cy.visit('/relative-time.html');
    cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
    cy.contains('button', '切换时间').click();
    cy.get('time').should((time) => {
      expect(time).to.have.text('待定');
      expect(time).not.to.have.attr('datetime');
      expect(time).not.to.have.attr('title');
      expect(time).not.to.have.attr('aria-label');
    });
    cy.get('output').should('have.text', '待定');
    cy.contains('button', '切换时间').click();
    cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
  });
});

it('uses a fixed Unix reference', () => {
  cy.visit('/relative-time.html?unix');
  cy.get('time')
    .should('contain.text', '20 seconds ago')
    .and('have.attr', 'datetime', '1970-01-01T00:00:10.000Z');
});
