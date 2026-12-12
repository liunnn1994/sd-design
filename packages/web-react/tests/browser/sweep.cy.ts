describe('Sweep lifecycle', () => {
  it('emits change and finish for a ref call with ordinary children', () => {
    cy.visit('/sweep.html');
    cy.contains('button', 'Run by ref').click();
    cy.get('[data-events]').should('have.text', 'change,finish');
  });

  it('clips the canvas and old snapshot to the parent of a layout-effect caller', () => {
    cy.visit('/sweep.html');
    cy.get<HTMLCanvasElement>('[data-sweep-band]').should(($canvas) => {
      expect($canvas[0].style.clipPath).to.match(/^inset\(/);
    });
    cy.contains('button', 'Finish work').click();
    cy.get('html').should(($html) => {
      const root = $html[0];
      const snapshot = root.ownerDocument.defaultView!.getComputedStyle(
        root,
        '::view-transition-old(root)',
      );
      expect(snapshot.maskSize).to.equal('160px 80px');
    });
    cy.get('output').should('have.text', '1');
    cy.get('output').should('have.attr', 'data-nested-sample', '1');
  });

  it('cancels work started by a child layout effect on unmount', () => {
    cy.visit('/sweep.html');
    cy.contains('Mounted').should('be.visible');
    cy.contains('button', 'Unmount').click();
    cy.contains('Mounted').should('not.exist');
    cy.contains('button', 'Finish work').click();
    cy.get('output').should('have.attr', 'data-finished', 'true');
    cy.get('output').should('have.text', '0');
  });
});
