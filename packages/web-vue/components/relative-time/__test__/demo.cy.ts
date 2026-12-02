import type { Component } from 'vue';

import { runDemoTests } from '../../../cypress/support/demo-test';

const demos = import.meta.glob<{ default: Component }>(
  '../../../../sd-vue-docs/src/components/generated/relative-time/*.vue',
);

runDemoTests('relative-time', demos, (demo) => {
  if (demo === 'fallback') cy.get('time').should('have.text', '等待时间戳');
  else cy.get('time .sd-number-flow').should('exist');
  if (demo === 'animation') {
    cy.contains('button', '切换动画').click();
    cy.get('time .sd-number-flow').should('not.exist');
  }
});
