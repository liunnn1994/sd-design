export function checkNestedToolbar() {
  const link = '.sd-toolbar .sd-toolbar-expand';
  // Keep the inner actions stable so their own observer cannot undo an outer layout change.
  cy.get('.sd-toolbar .sd-toolbar-actions').invoke('css', { width: '200px', height: '32px' });
  cy.get(link).should('be.visible');
  const settle = () =>
    cy.window().then(
      (win) =>
        new Cypress.Promise<void>((resolve) => {
          win.requestAnimationFrame(() =>
            win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve())),
          );
        }),
    );
  settle();
  cy.get('.sd-toolbar-body').first().invoke('css', 'height', '28px');
  settle();
  cy.get(link).should('not.have.css', 'position', 'absolute');
}

export function checkToolbarWrapping(removeFilter: () => void, toggleLabel: () => void) {
  const resize = (width: number) =>
    cy
      .get('.sd-toolbar')
      .parent()
      .invoke('css', 'width', width + 'px');
  const checkWrapped = () => {
    resize(620);
    cy.get('.sd-toolbar-body').should('have.css', 'width', '620px');
    cy.get('.sd-toolbar-expand').should('not.be.visible');
    cy.contains('button', 'Export').click();
  };
  checkWrapped();
  cy.get('.sd-toolbar').invoke('css', '--export-width', '80px');
  cy.contains('button', 'Export').should('have.prop', 'offsetWidth', 80);
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 528);
  cy.get('.sd-toolbar-expand').should('not.exist');
  cy.get('.sd-toolbar').invoke('css', '--export-width', '360px');
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 620);
  cy.get('.sd-toolbar-expand').should('not.be.visible');
  resize(700);
  cy.get('.sd-toolbar-expand').should('be.visible');
  cy.get('.sd-toolbar-body').then(($body) => {
    const initialWidth = $body[0]!.offsetWidth;
    toggleLabel();
    cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 700);
    cy.get('.sd-toolbar-expand').should('not.be.visible');
    toggleLabel();
    cy.get('.sd-toolbar-expand').should('be.visible');
    cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', initialWidth);
  });
  resize(710);
  cy.get('.sd-toolbar-expand').click();
  cy.get('.sd-toolbar-body').should(($body) => {
    expect($body[0]!.clientHeight).to.be.greaterThan(32);
  });
  cy.get('.sd-toolbar-expand').click();
  cy.get('.sd-toolbar-body').should('have.css', 'max-height', '32px');
  cy.get('.sd-toolbar').then(($toolbar) => {
    const style = $toolbar[0]!.ownerDocument.createElement('style');
    style.textContent = '.sd-toolbar-expand { box-sizing: border-box; width: 50.375px; }';
    $toolbar[0]!.append(style);
  });
  resize(660);
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 660);
  cy.get('.sd-toolbar-expand').should('not.be.visible');
  cy.contains('button', 'Export').click();
  resize(661);
  cy.get('.sd-toolbar-expand').should('exist');
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 231);
  checkWrapped();
  resize(920);
  cy.get('.sd-toolbar-body').should('have.css', 'width', '548px');
  cy.get('.sd-toolbar-expand').should('not.exist');
  cy.get('.sd-toolbar').parent().invoke('css', 'transform', 'scale(3)');
  resize(620);
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 620);
  cy.get('.sd-toolbar-expand').should('not.be.visible');
  resize(710);
  cy.get('.sd-toolbar-expand').should('exist');
  cy.get('.sd-toolbar').parent().invoke('css', 'transform', 'scale(0.1)');
  resize(620);
  cy.get('.sd-toolbar-body').should('have.prop', 'offsetWidth', 620);
  cy.get('.sd-toolbar-expand').should('not.be.visible');
  cy.get('.sd-toolbar').parent().invoke('css', 'transform', 'none');
  removeFilter();
  cy.get('.sd-toolbar-body').should('have.css', 'width', '248px');
  cy.get('.sd-toolbar-expand').should('not.exist');
}
