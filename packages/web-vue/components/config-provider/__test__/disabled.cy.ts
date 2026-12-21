import Button from '../../button';
import ConfigProvider from '../index';

it('scopes disabled controls', () => {
  cy.mount({
    components: { ConfigProvider, Button },
    template:
      '<ConfigProvider component-disabled><Button>Blocked</Button><ConfigProvider :component-disabled="false"><Button>Allowed</Button></ConfigProvider></ConfigProvider>',
  });
  cy.contains('button', 'Blocked').should('be.disabled');
  cy.contains('button', 'Allowed').should('be.enabled');
});
