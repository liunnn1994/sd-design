describe('RelativeTime documentation', () => {
  for (const prefix of ['', '/react']) {
    const framework = prefix ? 'React' : 'Vue';
    it('toggles the running example for ' + framework, () => {
      cy.visit(prefix + '/components/relative-time/');
      const preview = '[data-example="relative-time/animation"] .demo-block__preview';
      cy.get(preview).scrollIntoView();
      cy.get(preview).find('time[datetime] .sd-number-flow', { timeout: 20000 }).should('exist');
      cy.get(preview).find('time').should('have.attr', 'tabindex', '0');
      cy.get(preview).find('time').focus().should('not.have.attr', 'title');
      cy.get('[role="tooltip"]').should('be.visible');
      cy.get(preview).find('time').blur();
      let width = 0;
      cy.get(preview)
        .find('time')
        .then(([animated]) => {
          width = animated.getBoundingClientRect().width;
        });
      cy.get(preview).contains('button', '切换动画').click();
      cy.get(preview)
        .find('time')
        .should(([plain]) => {
          expect(plain.querySelector('.sd-number-flow')).to.equal(null);
          expect(plain.getBoundingClientRect().width).to.be.closeTo(width, 0.05);
        });
      cy.get(preview).contains('button', '切换动画').click();
      cy.get(preview).find('time .sd-number-flow').should('exist');
    });
    it('renders timestamp labels in comments and the workspace timeline for ' + framework, () => {
      cy.viewport(1440, 1000);
      cy.visit(prefix + '/components/comment/');
      cy.get('[data-example="comment/basic"] .demo-block__preview')
        .scrollIntoView()
        .find('.sd-comment-datetime time[datetime]', { timeout: 20000 })
        .should('have.attr', 'aria-label');
      const morning = new Date(2026, 5, 1, 8).getTime();
      cy.clock(morning, ['Date']);
      cy.visit(prefix + '/guides/theme-editor/');
      cy.contains('[role="tab"]', '交付动态', { timeout: 20000 }).click();
      cy.get('.sd-timeline-item-label time[datetime]')
        .should('have.length', 3)
        .each((time) => {
          expect(time.attr('tabindex')).to.equal('0');
          expect(Date.parse(time.attr('datetime')!)).to.be.at.most(morning);
        });
    });
  }
});
