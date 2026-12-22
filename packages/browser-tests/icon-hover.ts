export function moveMouse(selector: string, padding = false) {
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
  cy.get(selector + ' [data-n="file"]').should(([file]) => {
    expect(file.getAttribute('transform'), selector).to.equal(
      open ? 'translate(7.9 9)' : 'translate(7 9)',
    );
  });
}

function settle() {
  cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve) => {
        const end = win.performance.now() + 750;
        const frame = () =>
          win.performance.now() < end ? win.requestAnimationFrame(frame) : resolve();
        frame();
      }),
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
    moveMouse(glyph);
    settle();
    moveMouse(label);
    settle();
    checkFolder(glyph, true);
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

export function checkSingleIcon() {
  cy.viewport(1100, 760);
  checkHost('#single', '#single .label');
  moveMouse('#outside');
  moveMouse('#fixed', true);
  settle();
  checkFolder('#fixed .wrapped', false);
  moveMouse('#outside');
  moveMouse('#plus', true);
  cy.get('#plus svg path').should(([path]) =>
    expect(Math.abs((path as unknown as SVGPathElement).getCTM()!.b)).to.be.greaterThan(0.1),
  );
  cy.get('#plus svg path').should(([path]) =>
    expect((path as unknown as SVGPathElement).getCTM()!.b).to.equal(0),
  );
  cy.get('#plus svg').then(([svg]) => {
    const angles: number[] = [];
    const observer = new MutationObserver(() =>
      angles.push((svg.querySelector('path') as SVGPathElement).getCTM()!.b),
    );
    observer.observe(svg, { subtree: true, attributes: true, attributeFilter: ['transform'] });
    moveMouse('#plus svg');
    settle();
    moveMouse('#plus', true);
    settle();
    cy.then(() => {
      observer.disconnect();
      expect(
        angles.some((angle) => Math.abs(angle) > 0.1),
        'no replay inside button',
      ).to.equal(false);
    });
  });
}

export function checkIconHover() {
  cy.viewport(1100, 760);
  // The fixture puts multiple glyphs into each single-icon slot.
  cy.get('.sd-btn-icon, .sd-link-icon, .sd-tag-icon').invoke('css', {
    display: 'inline-flex',
    width: 'auto',
  });
  const events: boolean[] = [];
  const animated = new Set<Node>();
  const observer = new MutationObserver((records) => {
    for (const record of records) animated.add(record.target);
  });
  cy.get('.still, .generated-static')
    .should('have.length', 4)
    .each(([icon]) => {
      observer.observe(icon, {
        subtree: true,
        attributes: true,
        attributeFilter: ['transform', 'style'],
      });
    });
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
  moveMouse('#outside');
  moveMouse('#bookmarks', true);
  cy.get('#bookmarks .sd-btn-icon').should(([slot]) =>
    expect(slot.matches(':hover')).to.equal(false),
  );
  cy.get('#dynamic .lazy.kubai-icon').should('exist');
  checkFolder('#bookmarks .parent', false);
  moveMouse('#dynamic', true);
  checkFolder('#dynamic .lazy', true);
  checkFolder('#dynamic .auto', false);
  moveMouse('#dynamic .lazy');
  settle();
  moveMouse('#dynamic', true);
  settle();
  checkFolder('#dynamic .lazy', true);
  moveMouse('#outside');
  checkFolder('#dynamic .lazy', false);
  cy.get('#bookmarks').click(5, 10, { scrollBehavior: false });
  cy.get('#clicks').should('have.text', '0');
  cy.get('#bookmarks .normal').click({ scrollBehavior: false });
  cy.get('#clicks').should('have.text', '1');
  cy.get('#bookmarks .manual').click({ scrollBehavior: false });
  cy.get('#clicks').should('have.text', '2');
  cy.then(() => {
    observer.disconnect();
    expect([...animated], 'disabled icons stay still').to.deep.equal([]);
  });
  cy.get('[data-bloom-menu-trigger]').click({ scrollBehavior: false });
  // BloomMenu focuses the first item on open. Exercise pointer hover on the second.
  const item = 'button.sd-bloom-menu-item:last-child';
  cy.get(item + ' .animated').should('exist');
  cy.get(item + ' .sd-bloom-menu-item-content').should('have.css', 'opacity', '1');
  const outside = 'button.sd-bloom-menu-item:first-child';
  checkHost(item, item + ' .sd-bloom-menu-item-label', outside);
  moveMouse(outside);
  checkFolder(item + ' .animated', false);
}
