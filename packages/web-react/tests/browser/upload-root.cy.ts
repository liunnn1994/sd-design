describe('React Upload', () => {
  it('configures native directory and camera pickers', () => {
    cy.visit('/upload-root.html?directory');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .should('have.attr', 'webkitdirectory');
    cy.visit('/upload-root.html?camera');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .should('not.have.attr', 'webkitdirectory');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .should('have.attr', 'capture', 'environment');
  });
  it('selects files, waits for submit and clears the queue', () => {
    cy.visit('/upload-root.html?manual&submitOnMount', {
      onBeforeLoad(win) {
        Reflect.deleteProperty(win.Array.prototype, 'toSpliced');
      },
    });
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .selectFile(
        { contents: Cypress.Buffer.from('abc'), fileName: 'a.txt', mimeType: 'text/plain' },
        { force: true },
      );
    cy.get('output').should('have.text', 'a.txt');
    cy.contains('Submit').click();
    cy.get('output').should('have.text', 'success:a.txt');
    cy.contains('Clear').click();
    cy.get('output').should('be.empty');
  });
  it('keeps the controlled batch through validation and accepts an explicit clear', () => {
    cy.visit('/upload-root.html?controlled');
    cy.get('output').should('contain.text', 'success:');
    cy.get('[data-files]').should('have.text', 'one.txt,two.txt');
    cy.get('file-pond').its('0.currentEntries').should('have.length', 2);
    cy.contains('one.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .find('button[title="删除"]')
      .click();
    cy.get('[data-files]').should('have.text', 'two.txt');
    cy.get('file-pond').its('0.currentEntries').should('have.length', 1);
    cy.contains('Clear').click();
    cy.get('[data-files]').should('be.empty');
    cy.get('file-pond').its('0.currentEntries').should('have.length', 0);
  });
  it('rejects oversized files before processing', () => {
    cy.visit('/upload-root.html');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .selectFile(
        { contents: Cypress.Buffer.alloc(2048), fileName: 'large.txt', mimeType: 'text/plain' },
        { force: true },
      );
    cy.get('output').should('have.text', 'error:large.txt');
  });
});
