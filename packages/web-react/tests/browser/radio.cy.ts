describe('React radio', () => {
  beforeEach(() => cy.visit('/form-controls.html'));
  it('moves a selected standalone radio to its new form owner', () => {
    const submitted = (form: string, values: string[]) =>
      cy.get<HTMLFormElement>(form).should(([element]) => {
        expect(new FormData(element).getAll('moved')).to.deep.equal(values);
      });
    submitted('#owner-a', ['a']);
    cy.contains('button', 'Move to B').click();
    submitted('#owner-a', []);
    submitted('#owner-b', ['a']);
    cy.get('#owner-a input').click({ force: true });
    submitted('#owner-a', ['b']);
    submitted('#owner-b', ['a']);
    cy.get('input[form="owner-b"]')
      .should('be.checked')
      .closest('label')
      .should('have.class', 'sd-radio-checked');
  });
  it('synchronizes independent named radio state within the same form', () => {
    const inputs = () => cy.get('[data-testid="peers"] input');
    inputs().first().should('be.checked');
    for (const value of ['b', 'a']) {
      cy.get(`[data-testid="peers"] input[value="${value}"]`).click({ force: true });
      inputs().filter(':checked').should('have.value', value);
      cy.get('[data-testid="peers"] .sd-radio-checked')
        .should('have.length', 1)
        .and('have.text', 'true');
      cy.get('[data-testid="peers"] label:not(.sd-radio-checked)').should('have.text', 'false');
      cy.get<HTMLFormElement>('[data-testid="peers"]').then(([form]) =>
        expect(new FormData(form).get('standalone')).to.equal(value),
      );
      cy.get('[data-testid="other"] input').should('be.checked');
    }
  });
  it('submits selected values with the group field name', () => {
    cy.get('[data-testid="native-choices"]').then(($form) => {
      const form = new FormData($form[0] as HTMLFormElement);
      expect(form.getAll('radio')).to.deep.equal(['b']);
    });
  });

  it('restores both controlled Radio peers on repeated rejected updates', () => {
    cy.get('[data-testid="locked-radios"] input').eq(0).should('be.checked');
    cy.get('[data-testid="locked-radios"] label').eq(1).click();
    cy.get('[data-testid="locked-radios"] input').eq(0).should('be.checked');
    cy.get('[data-testid="locked-radios"] input').eq(1).should('not.be.checked');
    cy.get('[data-testid="locked-radios"] label').eq(1).click();
    cy.get('[data-testid="locked-radios"] input').eq(0).should('be.checked');
    cy.get('[data-testid="choice-events"]').should('have.text', 'locked:b|locked:b');
  });

  it('navigates native Radio groups by keyboard and preserves values across option and type changes', () => {
    cy.get('[data-testid="radios"] input').eq(0).focus().should('be.focused');
    cy.press(Cypress.Keyboard.Keys.RIGHT);
    cy.get('[data-testid="radio-value"]').should('have.text', '1');
    cy.contains('button', 'Toggle radio type').click();
    cy.get('[data-testid="radios"] .sd-radio-button').should('have.length', 3);
    cy.contains('button', 'Replace radio options').click();
    cy.get('[data-testid="radios"] input:checked').should('not.exist');
    cy.get('[data-testid="radios"] label').eq(0).click();
    cy.get('[data-testid="radio-value"]').should('have.text', '2');
    cy.get('[data-testid="boolean-radios"] input').eq(0).should('be.checked');
    cy.get('[data-testid="boolean-radios"] label').eq(1).click();
    cy.get('[data-testid="boolean-radios"] input').eq(1).should('be.checked');
    cy.contains('button', 'Toggle choice disabled').click();
    cy.get('[data-testid="radios"] input').each((input) => cy.wrap(input).should('be.disabled'));
  });

  it('skips disabled native options and keeps peer groups isolated during keyboard navigation', () => {
    const group = () => cy.get('[data-testid="radios"]');
    const inputs = () => group().find<HTMLInputElement>('input[type="radio"]');
    group().should('have.attr', 'role', 'radiogroup');
    cy.contains('button', 'Toggle second radio option').click();
    group().contains('label', 'Unavailable second choice').find('input').should('be.disabled');
    inputs().should(($radio) => {
      const groupName = $radio[0].name;
      expect(groupName).not.to.equal('');
      expect([...$radio].every((radio) => radio.name === groupName)).to.equal(true);
      const peer = $radio[0].ownerDocument.querySelector<HTMLInputElement>(
        '[data-testid="boolean-radios"] input',
      );
      expect(peer?.name).not.to.equal(groupName);
    });
    inputs().first().focus();
    cy.press(Cypress.Keyboard.Keys.RIGHT);
    inputs().last().should('be.focused').and('be.checked');
    cy.get('[data-testid="radio-value"]').should('have.text', '2');
    cy.get('[data-testid="boolean-radios"] input').first().should('be.checked');
    cy.press(Cypress.Keyboard.Keys.RIGHT);
    inputs().first().should('be.focused').and('be.checked');
    cy.get('[data-testid="radio-value"]').should('have.text', '0');
  });

  it('keeps a standalone radio independent of the enclosing disabled group', () => {
    cy.contains('label', 'Disabled parent choice')
      .find('input')
      .should('be.disabled')
      .and('be.checked');
    const input = () => cy.get('[aria-label="Independent radio"]');
    input().should('be.enabled').and('not.be.checked');
    cy.contains('label', 'Independent radio choice').click();
    input().should('be.checked');
    cy.contains('label', 'Disabled parent choice').find('input').should('be.checked');
    cy.get('[data-testid="choice-events"]').should('have.text', 'independent:independent:click');
  });
});
