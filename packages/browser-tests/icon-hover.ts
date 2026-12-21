function moveMouse(selector: string, padding = false) {
  cy.get(selector).then(([element]) => {
    const rect = element.getBoundingClientRect();
    return Cypress.automation('remote:debugger:protocol', {
      command: 'Runtime.evaluate',
      params: {
        expression:
          "(() => { const frame = document.querySelector('iframe.aut-iframe'); const rect = frame.getBoundingClientRect(); return { left: rect.left, top: rect.top, scale: rect.width / frame.clientWidth }; })()",
        returnByValue: true,
      },
    }).then(({ result: { value: frame } }) =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Input.dispatchMouseEvent',
        params: {
          type: 'mouseMoved',
          x: frame.left + (rect.left + (padding ? 4 : rect.width / 2)) * frame.scale,
          y: frame.top + (rect.top + rect.height / 2) * frame.scale,
        },
      }),
    );
  });
}

function checkRotation(selector: string, rotated: boolean) {
  cy.get(selector + ' path').should(([path]) => {
    const matrix = (path as unknown as SVGGraphicsElement).getCTM()!;
    expect(Math.abs(matrix.b) > 0.01, selector).to.equal(rotated);
  });
}

export function checkIconHover() {
  moveMouse('#outside');
  for (const id of ['#button', '#link', '#tag']) {
    const glyph = id + ' .animated';
    for (const padding of [false, true]) {
      moveMouse(padding ? id : id + ' .label', padding);
      checkRotation(glyph, true);
      checkRotation(id + ' .still', false);
      checkRotation(id + ' .nested', false);
      moveMouse('#outside');
      checkRotation(glyph, false);
    }
  }
}
