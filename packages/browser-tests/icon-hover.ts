function moveMouse(selector: string, padding = false) {
  cy.get(selector)
    .should(([element]) => {
      const rect = element.getBoundingClientRect();
      const hit = element.ownerDocument.elementFromPoint(
        rect.left + (padding ? 4 : rect.width / 2),
        rect.top + rect.height / 2,
      );
      expect(element.contains(hit), selector).to.equal(true);
    })
    .then(([element]) => {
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

// Folder stays open until pointerleave. The line Plus finishes even while hovered.
function checkFolder(selector: string, open: boolean) {
  cy.get(selector + ' [data-n="file"]').should(
    'have.attr',
    'transform',
    open ? 'translate(7.9 9)' : 'translate(7 9)',
  );
}

function checkHost(host: string, label: string, outside = '#outside') {
  const glyph = host + ' .animated';
  moveMouse(outside);
  checkFolder(glyph, false);
  moveMouse(label);
  checkFolder(glyph, true);
  cy.get(glyph + ' [data-n="file"]').then(([file]) => {
    const transforms = new Set<string | null>();
    const changes = new MutationObserver(() => transforms.add(file.getAttribute('transform')));
    changes.observe(file, { attributes: true, attributeFilter: ['transform'] });
    moveMouse(host, true);
    cy.get(host).should(([element]) => expect(element.matches(':hover')).to.equal(true));
    moveMouse(label);
    cy.then(() => {
      expect(file.isConnected, host).to.equal(true);
      transforms.delete('translate(7.9 9)');
      expect([...transforms], host).to.deep.equal([]);
      changes.disconnect();
    });
  });
  moveMouse(outside);
  checkFolder(glyph, false);
  moveMouse(host, true);
  checkFolder(glyph, true);
}

export function checkIconHover() {
  const events: boolean[] = [];
  cy.get('.still').each((element) => {
    for (const type of ['pointerenter', 'pointerleave']) {
      element[0].addEventListener(
        type,
        (event) => {
          if (event.target === element[0]) events.push(event.isTrusted);
        },
        true,
      );
    }
  });
  for (const id of ['#button', '#link', '#tag']) {
    checkHost(id, id + ' .label');
    checkFolder(id + ' .nested', false);
    checkFolder(id + ' .controlled', false);
    checkFolder(id + ' .active', true);
    moveMouse(id + ' .controlled');
    checkFolder(id + ' .controlled', false);
    moveMouse(id + ' .still');
    moveMouse('#outside');
    checkFolder(id + ' .animated', false);
    checkFolder(id + ' .active', true);
    cy.then(() => {
      expect(events.splice(0)).to.deep.equal([true, true]);
    });
  }
  for (const open of [true, false]) {
    cy.get('#outside').click({ scrollBehavior: false });
    checkFolder('#button .controlled', open);
  }
  cy.get('[data-bloom-menu-trigger]').click({ scrollBehavior: false });
  // BloomMenu focuses the first item on open. Exercise pointer hover on the second.
  const item = 'button.sd-bloom-menu-item:last-child';
  cy.get(item).should('have.attr', 'data-kubai-trigger');
  cy.get(item + ' .sd-bloom-menu-item-content').should('have.css', 'opacity', '1');
  const outside = 'button.sd-bloom-menu-item:first-child';
  checkHost(item, item + ' .sd-bloom-menu-item-label', outside);
  moveMouse(outside);
  checkFolder(item + ' .animated', false);
}
