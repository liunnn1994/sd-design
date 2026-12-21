describe('React Tree root composition', () => {
  it('collapses sibling branches in accordion mode', () => {
    cy.visit('/tree-root.html?accordion&noanimation');
    cy.get('[data-key="0"] .sd-tree-node-switcher-icon').click();
    cy.get('[data-key="0"]').should('have.attr', 'aria-expanded', 'true');
    cy.contains('button', 'Expand leaf').click();
    cy.get('[data-key="0"]').should('have.attr', 'aria-expanded', 'true');
    cy.get('[data-key="1"] .sd-tree-node-switcher-icon').click();
    cy.get('[data-key="1"]').should('have.attr', 'aria-expanded', 'true');
    cy.get('[data-key="0"]').should('have.attr', 'aria-expanded', 'false');
  });
  it('checks siblings in order and clears their linked parent through the ref', () => {
    cy.visit('/tree-root.html?defaults');
    cy.contains('button', 'Check siblings').click();
    cy.get('output').first().should('have.text', '["two","one",0]');
    cy.get('[data-key="0"] input').should('be.checked');
    cy.contains('button', 'Clear siblings').click();
    cy.get('output').first().should('have.text', '[]');
    cy.get('[role="treeitem"] input:checked').should('not.exist');
  });

  it('keeps generated keys and selection for repeated keyless data after a presentation change', () => {
    cy.visit('/tree-root.html?keyless');
    const rows = () => cy.get('[role="treeitem"]');
    rows()
      .should('have.length', 2)
      .then(($rows) => {
        const keys = $rows.toArray().map((row) => row.getAttribute('data-key'));
        expect(new Set(keys).size).to.equal(2);
        rows().eq(1).find('.sd-tree-node-title').click();
        rows().eq(1).should('have.attr', 'aria-selected', 'true');
        cy.contains('button', 'Show tree lines').click();
        rows().should(($next) => {
          expect($next.toArray().map((row) => row.getAttribute('data-key'))).to.deep.equal(keys);
        });
        rows().eq(0).should('have.attr', 'aria-selected', 'false');
        rows().eq(1).should('have.attr', 'aria-selected', 'true');
      });
  });

  it('combines node expansion, keyboard checking and ref operations', () => {
    cy.visit('/tree-root.html');
    cy.get('[role="tree"]').should('have.attr', 'aria-label', 'Files');
    cy.get('[role="treeitem"]')
      .focus()
      .trigger('keydown', { eventConstructor: 'KeyboardEvent', key: 'ArrowRight' });
    cy.get('[role="treeitem"]').should('have.length', 3);
    cy.contains('button', 'Check one').click();
    cy.get('output').first().should('have.text', '["one"]');
    cy.get('[data-key="one"] input').should('be.checked');
    cy.get('[data-key="0"] .sd-checkbox-indeterminate').should('exist');
    cy.contains('button', 'Check siblings').click();
    cy.get('[data-key="0"] .sd-checkbox-indeterminate').should('not.exist');
    cy.get('[data-key="0"] input').should('be.checked');
  });
  it('scrolls a real virtual list to its last item through the public ref', () => {
    cy.visit('/tree-root.html?virtual');
    cy.get('[role="treeitem"]').should('have.length.lessThan', 200);
    cy.contains('button', 'Scroll last').click();
    cy.get('[data-key="199"]').should('be.visible');
  });
});
