import './real-transitions';
import Calendar from '../index';

describe('Calendar realtime lifecycle', () => {
  beforeEach(() => {
    cy.clock(new Date(2025, 0, 8, 12, 0, 30).getTime(), ['Date', 'setTimeout', 'clearTimeout']);
  });

  it('lets the user click an event where the current time line crosses it', () => {
    const onEventClick = cy.spy().as('onEventClick');
    cy.mount(Calendar, {
      attrs: { onEventClick, style: 'height: 600px' },
      props: {
        view: 'day',
        viewDate: '2025-01-08',
        timeFrom: 600,
        timeTo: 840,
        events: [{ start: '2025-01-08 11:00', end: '2025-01-08 13:00', title: 'Lunch' }],
      },
    });
    cy.get('.sd-calendar__now-line')
      .should('be.visible')
      .then(([$line]) => {
        cy.get('.sd-calendar__event').should(([$event]) => {
          const event = $event.getBoundingClientRect();
          const line = $line.getBoundingClientRect();
          const x = event.left + event.width / 2;
          const y = line.top + line.height / 2;
          expect(y).to.be.within(event.top + 1, event.bottom - 1);
          expect($event.contains($event.ownerDocument.elementFromPoint(x, y))).to.equal(true);
        });
      });
    cy.get('.sd-calendar__event').click();
    cy.get('@onEventClick').should('have.been.calledOnce');
  });

  it('stops all realtime updates when watchRealTime is disabled', () => {
    cy.mount(Calendar, { props: { viewDate: '2025-01-08', watchRealTime: true } });
    cy.get('@vue').then(async ({ wrapper }) => {
      await wrapper.setProps({ watchRealTime: false });
      cy.wrap(wrapper.vm.view.now.getTime()).as('stoppedAt');
    });
    cy.tick(90000);
    cy.get('@stoppedAt').then((stoppedAt) => {
      cy.get('@vue').should(({ wrapper }) =>
        expect(wrapper.vm.view.now.getTime()).to.equal(stoppedAt),
      );
    });
  });

  it('starts the realtime ticker when time is enabled dynamically', () => {
    cy.mount(Calendar, { props: { viewDate: '2025-01-08', watchRealTime: true, time: false } });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ time: true }));
    cy.tick(30000);
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.vm.view.now.getMinutes()).to.equal(1);
      expect(wrapper.vm.view.now.getSeconds()).to.equal(0);
    });
  });
});
