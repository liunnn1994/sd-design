import Arrow from '../../carousel/carousel-arrow.vue';
import PageHeader from '../index';

describe('Shared keyboard activation adapters', () => {
  it('preserves the native keyboard event for PageHeader back and skips Spacebar/Escape', () => {
    cy.mount(PageHeader);
    cy.get('[role="button"]')
      .trigger('keydown', { key: 'Enter' })
      .trigger('keydown', { key: ' ' })
      .trigger('keydown', { key: 'Spacebar' })
      .trigger('keydown', { key: 'Escape' });
    cy.get('@vue').should(({ wrapper }) => {
      const events = wrapper.emitted('back')!;
      expect(events).to.have.length(2);
      expect(
        events.every(
          (event) => event.length === 1 && (event[0] as KeyboardEvent).type === 'keydown',
        ),
      ).to.equal(true);
    });
  });
  it('routes Carousel keyboard activation once to the matching event', () => {
    cy.mount(Arrow);
    cy.get('[role="button"]').first().trigger('keydown', { key: ' ' });
    cy.get('[role="button"]')
      .last()
      .trigger('keydown', { key: 'Enter' })
      .trigger('keydown', { key: 'Escape' });
    cy.get('@vue').should(({ wrapper }) => {
      for (const name of ['previousClick', 'nextClick']) {
        const events = wrapper.emitted(name)!;
        expect(events).to.have.length(1);
        expect((events[0]![0] as Event).type).to.equal('keydown');
        expect(events[0]).to.have.length(1);
      }
    });
  });
});
