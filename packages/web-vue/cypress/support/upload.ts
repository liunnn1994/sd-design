export function checkUploadStartHover() {
  cy.get('.sd-upload-list-item-init').then(([$item]) =>
    Promise.all($item.getAnimations().map((animation) => animation.finished)),
  );
  cy.get('.sd-upload-icon-start')
    .should('be.visible')
    .then(($start) => {
      $start[0].scrollIntoView({ block: 'center', behavior: 'instant' });
      const rect = $start[0].getBoundingClientRect();
      return Cypress.automation('remote:debugger:protocol', {
        command: 'Runtime.evaluate',
        params: {
          expression: `(() => { const frame = document.querySelector('iframe.aut-iframe'); const rect = frame.getBoundingClientRect(); return { left: rect.left, top: rect.top, scale: rect.width / frame.clientWidth }; })()`,
          returnByValue: true,
        },
      }).then(({ result: { value: frame } }) =>
        Cypress.automation('remote:debugger:protocol', {
          command: 'Input.dispatchMouseEvent',
          params: {
            type: 'mouseMoved',
            x: frame.left + (rect.left + rect.width / 2) * frame.scale,
            y: frame.top + (rect.top + rect.height / 2) * frame.scale,
          },
        }),
      );
    });
  cy.get('.sd-upload-progress').should(([$progress]) => {
    expect($progress.matches(':hover')).to.equal(true);
    const background = $progress.querySelector('.sd-progress-circle-bg')!;
    const bar = $progress.querySelector('.sd-progress-circle-bar')!;
    expect(getComputedStyle(background).stroke).to.equal(getComputedStyle(bar).stroke);
  });
}
