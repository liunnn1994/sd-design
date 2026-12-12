import { testTableLayout } from '../../../web-core/tests/browser/table-regressions';

describe('React Table layout', () => {
  testTableLayout((name) => {
    cy.viewport(1000, 680);
    cy.visit(`/table.html?regression=${name}`);
  });
});
