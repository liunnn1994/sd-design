import RelativeTime, { RelativeTimeUpdatedEvent } from '../index';

describe('RelativeTime', () => {
  const start = Date.UTC(2026, 5, 1);
  for (const [start, datetime, timeZone, before, after] of [
    [
      '2026-03-30T23:59:59Z',
      '2026-02-28T12:15:00Z',
      'UTC',
      '1 month, 11 hours',
      '30 days, 11 hours',
    ],
    [
      '2026-02-08T02:59:59-05:00',
      '2026-03-08T03:30:00-04:00',
      'America/New_York',
      '27 days, 23 hours',
      '1 month',
    ],
  ]) {
    it(`refreshes the month remainder at ${start}`, () => {
      cy.clock(Date.parse(start));
      cy.mount(RelativeTime, {
        props: {
          datetime,
          timeZone,
          format: 'duration',
          precision: 'hour',
          lang: 'en',
          animated: false,
        },
      });
      cy.get('time').should('have.text', before);
      cy.tick(1000);
      cy.get('time').should('have.text', after);
    });
  }
  it('refreshes a calendar month when the clock repeats an hour', () => {
    cy.clock(Date.parse('2026-11-01T01:59:59-04:00'));
    cy.mount(RelativeTime, {
      props: {
        datetime: '2026-10-01T01:30:00-04:00',
        timeZone: 'America/New_York',
        format: 'duration',
        precision: 'hour',
        lang: 'en',
        animated: false,
      },
    });
    cy.get('time').should('have.text', '1 month');
    cy.tick(1000);
    cy.get('time').should('have.text', '31 days');
  });
  it('refreshes the elapsed hour after a calendar month in Lord Howe', () => {
    cy.clock(Date.parse('2026-11-03T12:59:59+11:00'));
    cy.mount(RelativeTime, {
      props: {
        datetime: '2026-10-03T12:00:00+10:30',
        timeZone: 'Australia/Lord_Howe',
        format: 'duration',
        precision: 'hour',
        lang: 'en',
        animated: false,
      },
    });
    cy.get('time').should('have.text', '1 month');
    cy.tick(1000);
    cy.get('time').should('have.text', '1 month, 1 hour');
  });
  it('updates in both directions at the carry from 54 minutes and 55 seconds', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: { date: new Date(start - 6894000), lang: 'en', animated: false },
    }).then(({ wrapper }) => {
      cy.get('time').should('have.text', '1 hour ago');
      cy.tick(1000);
      cy.get('time').should('have.text', '2 hours ago');
      cy.then(() => wrapper.setProps({ date: new Date(start + 1000 + 6898000) }));
      cy.get('time').should('have.text', 'in 2 hours');
      cy.tick(4000);
      cy.get('time').should('have.text', 'in 1 hour');
    });
  });
  it('keeps the same width when the digit animation is turned off', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: {
        date: new Date(start - 7520000),
        lang: 'en',
        format: 'duration',
        showTooltip: false,
      },
    }).then(({ wrapper }) => {
      cy.get('time .sd-number-flow').each((digit) => {
        digit.css('letter-spacing', '1px');
      });
      cy.get('time').then(([time]) => {
        const animatedWidth = time.getBoundingClientRect().width;
        cy.then(() => wrapper.setProps({ animated: false }));
        cy.get('time').should(([plain]) => {
          expect(plain.getBoundingClientRect().width).to.be.closeTo(animatedWidth, 0.05);
        });
      });
    });
  });
  for (const animated of [true, false]) {
    it(`keeps Arabic hours to the left of minutes in RTL (animated: ${animated})`, () => {
      cy.clock(Date.UTC(2026, 5, 1, 1, 23));
      cy.mount(RelativeTime, {
        attrs: { dir: 'rtl' },
        props: {
          datetime: '2026-06-01T01:23:00Z',
          format: 'datetime',
          absoluteFormat: 'compact',
          lang: 'ar-EG-u-nu-arab',
          timeZone: 'UTC',
          hourCycle: 'h23',
          animated,
          showTooltip: false,
        },
      });
      cy.get('time [data-relative-time-number]').should(([hours, minutes]) => {
        expect(hours.dataset.numberWidth ?? hours.textContent).to.equal('٠١');
        expect(minutes.dataset.numberWidth ?? minutes.textContent).to.equal('٢٣');
        const visibleHours = hours.querySelector('.sd-number-flow') ?? hours;
        const visibleMinutes = minutes.querySelector('.sd-number-flow') ?? minutes;
        expect(visibleHours.getBoundingClientRect().right).to.be.lessThan(
          visibleMinutes.getBoundingClientRect().left,
        );
      });
    });
  }
  it('uses the same visible spacing for animated and static digits', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: { date: new Date(start - 12000), lang: 'zh-CN', showTooltip: false },
    }).then(({ wrapper }) => {
      cy.get('time [data-gap-after]')
        .should('have.css', 'margin-inline-end')
        .and('not.equal', '0px');
      cy.then(() => wrapper.setProps({ animated: false }));
      cy.get('time [data-gap-after]')
        .should('have.text', '12')
        .and('have.css', 'margin-inline-end')
        .and('not.equal', '0px');
    });
  });
  it('keeps a single fractional digit in the native datetime', () => {
    const datetime = '2026-06-01T00:00:00.1Z';
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: {
        datetime,
        format: 'duration',
        precision: 'millisecond',
        lang: 'en',
        animated: false,
      },
    });
    cy.get('time').should('have.attr', 'datetime', datetime);
    cy.get('time').should('have.text', '100 milliseconds');
  });
  it('shows localized fractional seconds in micro and refreshes them on a frame', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: {
        date: new Date(start + 123),
        format: 'micro',
        precision: 'millisecond',
        formatStyle: 'long',
        tense: 'future',
        lang: 'en',
        animated: false,
      },
    });
    cy.get('time').should('have.text', 'in 0.123 seconds');
    cy.tick(16);
    cy.get('time').should('have.text', 'in 0.107 seconds');
  });
  it('ticks using NumberFlow, emits plain localized text, and switches to static digits', () => {
    cy.clock(start);
    const updated = cy.stub().as('updated');
    cy.mount(RelativeTime, {
      props: {
        datetime: new Date(start - 12000).toISOString(),
        lang: 'en',
        onRelativeTimeUpdated: updated,
      },
    }).then(({ wrapper }) => {
      cy.get('time .sd-number-flow').should('have.attr', 'aria-label', '12');
      cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
      cy.tick(1000);
      cy.get('time .sd-number-flow-animating').should('have.attr', 'aria-label', '13');
      cy.get('@updated').should(() => {
        const event: RelativeTimeUpdatedEvent = updated.lastCall.args[0];
        expect(event).to.be.instanceOf(RelativeTimeUpdatedEvent);
        expect(event.oldText).to.equal('12 seconds ago');
        expect(event.newText).to.equal('13 seconds ago');
        expect(event.bubbles && event.composed).to.equal(true);
      });
      cy.then(() => wrapper.setProps({ animated: false }));
      cy.get('time')
        .should('have.text', '13 seconds ago')
        .find('.sd-number-flow')
        .should('not.exist');
    });
  });
  it('recomputes a changed timestamp and releases its timer on unmount', () => {
    cy.clock(start);
    const updated = cy.stub();
    cy.mount(RelativeTime, {
      props: {
        datetime: new Date(start - 12000).toISOString(),
        lang: 'en',
        animated: false,
        noTitle: true,
        onRelativeTimeUpdated: updated,
      },
    }).then(({ wrapper }) => {
      cy.get('time').should('have.text', '12 seconds ago').and('not.have.attr', 'title');
      cy.then(() => wrapper.setProps({ datetime: new Date(start + 20000).toISOString() }));
      cy.get('time').should('have.text', 'in 20 seconds');
      cy.then(() => {
        wrapper.unmount();
        updated.resetHistory();
      });
      cy.tick(60000);
      cy.then(() => expect(updated).not.to.have.been.called);
    });
  });
  it('updates the implicit year across midnight in its time zone', () => {
    cy.clock(Date.parse('2027-01-01T04:59:59Z'));
    cy.mount(RelativeTime, {
      props: {
        datetime: '2026-09-12T12:00:00Z',
        format: 'datetime',
        timeZone: 'America/New_York',
        lang: 'en-US',
        animated: false,
      },
    });
    cy.get('time').should('have.text', 'Sat, Sep 12');
    cy.tick(1000);
    cy.get('time').should('have.text', 'Sat, Sep 12, 2026');
  });
  it('keeps a same-day interval in hours and uses its exact threshold at day precision', () => {
    cy.clock(Date.UTC(2026, 5, 1));
    cy.mount(RelativeTime, {
      props: {
        datetime: '2026-06-01T23:00:00Z',
        lang: 'en-US',
        timeZone: 'UTC',
        hourCycle: 'h23',
        animated: false,
      },
    }).then(({ wrapper }) => {
      cy.get('time').should('have.text', 'in 23 hours');
      cy.then(() =>
        wrapper.setProps({ threshold: 'PT1H', precision: 'day', absoluteFormat: 'compact' }),
      );
      cy.get('time').should('contain.text', '23:00');
    });
  });
  it('observes inherited settings between timer updates', () => {
    cy.clock(start);
    cy.mount(RelativeTime, { props: { date: new Date(start - 12000) } });
    cy.get('time').parent().invoke('attr', 'lang', 'zh-CN-u-nu-hanidec');
    cy.get('time .sd-number-flow').should('have.attr', 'aria-label', '一二');
    cy.get('time').parent().invoke('attr', 'time-zone', 'Europe/Londn');
    cy.get('time').parent().invoke('attr', 'lang', 'en-US');
    cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
  });
  it('shows minutes while counting down from an hour', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: { date: new Date(start + 3600000), lang: 'en', animated: false },
    });
    cy.get('time').should('have.text', 'in 1 hour');
    cy.tick(600000);
    cy.get('time').should('have.text', 'in 50 minutes');
  });
  it('keeps fallback content and custom titles', () => {
    cy.mount(RelativeTime, { props: { title: '发布日期' }, slots: { default: '待定' } });
    cy.get('time').trigger('mouseenter').should('have.text', '待定').and('not.have.attr', 'title');
    cy.contains('[role="tooltip"]', '发布日期').should('be.visible');
  });

  it('switches a future absolute date to relative text without a prop update', () => {
    cy.clock(start);
    cy.mount(RelativeTime, {
      props: {
        datetime: new Date(start + 70000).toISOString(),
        threshold: 'PT1M',
        lang: 'en',
        timeZone: 'UTC',
        animated: false,
      },
    });
    cy.get('time').should('contain.text', 'Jun');
    cy.tick(10000);
    cy.get('time').should('contain.text', 'Jun');
    cy.tick(1);
    cy.get('time').should('have.text', 'in 1 minute');
  });

  it('restores the slot and clears stale time metadata for invalid inputs', () => {
    cy.clock(start);
    const datetime = new Date(start - 12000).toISOString();
    const updated = cy.stub();
    cy.mount(RelativeTime, {
      props: { datetime, lang: 'en', onRelativeTimeUpdated: updated },
      slots: { default: '待定' },
    }).then(({ wrapper }) => {
      for (const invalid of [
        { datetime: '' },
        { datetime: 'invalid' },
        { datetime: '2026-02-30T00:00:00Z' },
        { date: new Date(NaN) },
      ]) {
        cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
        cy.then(() => wrapper.setProps(invalid));
        cy.get('time').should((time) => {
          expect(time).to.have.text('待定');
          expect(time).not.to.have.attr('datetime');
          expect(updated.lastCall.args[0]).to.include({
            oldText: '12 seconds ago',
            newText: '待定',
            newTitle: '',
          });
          expect(time).not.to.have.attr('title');
          expect(time).not.to.have.attr('aria-label');
        });
        cy.then(() => wrapper.setProps({ date: null, datetime }));
      }
      cy.get('time').should('have.attr', 'aria-label', '12 seconds ago');
    });
  });
  it('emits effective title changes even when the text stays the same', () => {
    const updated = cy.stub();
    cy.mount(RelativeTime, {
      props: {
        datetime: '2026-01-01',
        format: 'datetime',
        title: 'A',
        onRelativeTimeUpdated: updated,
      },
    }).then(({ wrapper }) => {
      cy.then(() => wrapper.setProps({ title: 'B' }));
      cy.then(() => expect(updated.lastCall.args[0]).to.include({ oldTitle: 'A', newTitle: 'B' }));
      cy.then(() => wrapper.setProps({ title: undefined, noTitle: true }));
      cy.then(() => expect(updated.lastCall.args[0]).to.include({ oldTitle: 'B', newTitle: '' }));
      cy.then(() => wrapper.setProps({ noTitle: false }));
      cy.get('time').trigger('mouseenter');
      cy.get('[role="tooltip"]')
        .should('be.visible')
        .then((tooltip) => {
          expect(updated.lastCall.args[0]).to.include({ oldTitle: '', newTitle: tooltip.text() });
        });
      cy.then(() => wrapper.setProps({ showTooltip: false, title: '隐藏' }));
      cy.get('[role="tooltip"]:visible').should('not.exist');
      cy.get('time').trigger('mouseenter').should('not.have.attr', 'title');
      cy.then(() => expect(updated.lastCall.args[0].newTitle).to.equal(''));
    });
  });
});

it('uses a fixed Unix reference', () => {
  cy.mount(RelativeTime, {
    props: { lang: 'en', unix: true, date: 10, to: 30, format: 'relative', animated: false },
  });
  cy.get('time')
    .should('contain.text', '20 seconds ago')
    .and('have.attr', 'datetime', '1970-01-01T00:00:10.000Z');
});
