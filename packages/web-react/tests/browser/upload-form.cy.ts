describe('React Upload controlled files and Form', () => {
  it('reflects parent updates', () => {
    cy.visit('/upload-form.html');
    cy.contains('Seed').click();
    cy.contains('original.txt', { includeShadowDom: true }).should('exist');
    cy.contains('Clear external').click();
    cy.contains('original.txt', { includeShadowDom: true }).should('not.exist');
  });
  it('updates the controlled list and validates removal through Form change', () => {
    cy.visit('/upload-form.html');
    cy.get('file-pond')
      .shadow()
      .find('input[type="file"]')
      .selectFile({ contents: Cypress.Buffer.from('file'), fileName: 'form.txt' }, { force: true });
    cy.get('output').should('have.text', '1');
    cy.get('button[title="删除"]', { includeShadowDom: true }).first().click();
    cy.get('output').should('have.text', '0');
    cy.contains('Attach a file').should('be.visible');
  });
  it('inherits Form disabled state for input and remove actions', () => {
    cy.visit('/upload-form.html');
    cy.contains('button', 'Seed').click();
    cy.contains('button', 'Disable').click();
    cy.get('file-pond').shadow().find('input[type="file"]').should('be.disabled');
    cy.get('file-pond').should('have.attr', 'disabled');
  });
});
