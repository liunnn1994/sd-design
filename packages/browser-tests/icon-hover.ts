export function moveMouse(selector: string, padding = false, inset = 4) {
  cy.get(selector)
    .should(([element]) => {
      const rect = element.getBoundingClientRect();
      const hit = element.ownerDocument.elementFromPoint(
        rect.left + (padding ? inset : rect.width / 2),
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
            x: frame.left + (rect.left + (padding ? inset : rect.width / 2)) * frame.scale,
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

export function settle(ms = 750) {
  cy.window().then(
    { timeout: ms + Cypress.config('defaultCommandTimeout') },
    (win) =>
      new Cypress.Promise<void>((resolve) => {
        const end = win.performance.now() + ms;
        const frame = () =>
          win.performance.now() < end ? win.requestAnimationFrame(frame) : resolve();
        frame();
      }),
  );
}

export function checkTriggerSwitch() {
  cy.get('#stateful')
    .click()
    .should('have.text', 'parent/1')
    .then(([first]) => {
      for (const text of ['none/1', 'parent/1']) {
        cy.get('#change').click();
        cy.get('#stateful')
          .should('have.text', text)
          .should(([el]) => expect(el).to.equal(first));
      }
    });
}

export function checkCalendarUpdates() {
  cy.viewport(1200, 1000);
  moveMouse('#outside');
  moveMouse('#calendar', true);
  const dot = '#calendar [data-l="d5"]';
  cy.get(dot)
    .first()
    .should(([el]) => expect(Number(getComputedStyle(el).opacity)).to.be.lessThan(0.5));
  settle(1600);
  for (const selector of ['#change', '#outside']) {
    cy.get(dot)
      .first()
      .then(([old]) => {
        const svg = old.closest('svg')!;
        let replayed = false;
        const observer = new MutationObserver(() => {
          const current = svg.querySelector('[data-l="d5"]')!;
          replayed ||= Number(getComputedStyle(current).opacity) < 0.5;
        });
        observer.observe(svg, { childList: true, subtree: true, attributeFilter: ['opacity'] });
        // Change props without moving the pointer off the calendar.
        cy.get(selector).then(([control]) => control.click());
        cy.get(dot)
          .first()
          .should(([next]) => {
            expect(next).not.to.equal(old);
            expect(next.closest('svg')).to.equal(svg);
          });
        settle();
        cy.then(() => observer.disconnect());
        cy.get('#calendar').should(([el]) => expect(el.matches(':hover')).to.equal(true));
        cy.then(() => expect(replayed, selector).to.equal(false));
      });
  }
}

export function checkCalendar() {
  cy.viewport(1200, 1000);
  moveMouse('#outside');
  cy.get('#plus').focus();
  const dots = '#calendar [data-l="d5"]';
  const counts = [0, 0, 0];
  cy.get(dots)
    .should('have.length', 3)
    .then((elements) => {
      const observers = Array.from(elements, (dot, i) => {
        let dim = false;
        const observer = new MutationObserver(() => {
          const next = Number(getComputedStyle(dot).opacity) < 0.5;
          if (next && !dim) counts[i]++;
          dim = next;
        });
        observer.observe(dot, { attributes: true, attributeFilter: ['opacity'] });
        return observer;
      });
      moveMouse('#calendar', true);
      settle(3000);
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get('#calendar').should('have.focus');
      moveMouse('#calendar svg:first-child');
      settle(3000);
      cy.then(() => {
        expect(counts[0], 'default plays once').to.equal(1);
        expect(counts[1], 'explicit parent keeps looping').to.be.greaterThan(1);
        expect(counts[2], 'disabled stays still').to.equal(0);
      });
      moveMouse('#outside');
      moveMouse('#calendar', true);
      cy.wrap(counts).should(() => expect(counts[0]).to.equal(2));
      cy.then(() => observers.forEach((observer) => observer.disconnect()));
    });
}

export function checkLateDelete(host = '#late-delete') {
  cy.viewport(1200, 1000);
  moveMouse('#outside');
  cy.get(host + ' .kubai-icon-plus').as('plus', { type: 'static' });
  moveMouse(host + ' .sd-btn-content');
  cy.get(host + ' [data-l="lid"]').should(([lid]) => {
    const svg = lid.closest('svg')!;
    expect(svg.matches(':hover')).to.equal(false);
    const can = svg.querySelector<SVGGraphicsElement>('[data-l="can"]')!;
    const matrix = (lid as unknown as SVGGraphicsElement).getScreenCTM()!;
    expect(can.getScreenCTM()!.inverse().multiply(matrix).b).to.be.lessThan(-0.1);
  });
  if (host === '#same-delete') {
    cy.get('@plus').then(([plus]) =>
      cy.get(host + ' svg').should(([svg]) => expect(svg).to.equal(plus)),
    );
  }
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

export function checkIconButtons() {
  cy.viewport(1100, 1000);
  for (const selector of [
    '.sd-page-header-back-btn',
    '.sd-table-grid-filter-button',
    '.sd-typography-operation-copy',
  ]) {
    cy.get(selector).invoke('css', {
      padding: '12px',
      width: 'auto',
      height: 'auto',
      display: 'inline-flex',
    });
    moveMouse('#outside');
    moveMouse(selector, true);
    cy.get(selector + ' svg').should(([svg]) => expect(svg.matches(':hover')).to.equal(false));
    checkFolder(selector, true);
    moveMouse('#outside');
    checkFolder(selector, false);
  }
}

export function checkParentUpdates() {
  cy.viewport(1100, 900);
  moveMouse('#outside');
  cy.get('#dynamic .lazy.kubai-icon-folder').should('exist');
  cy.get('#single svg').then(([original]) => {
    cy.get('#change').click();
    cy.get('#single svg').should(([svg]) => expect(svg).to.equal(original));
    cy.get('#single title').should('have.text', 'new');
    moveMouse('#single', true);
    checkFolder('#single', true);
    moveMouse('#outside');
    checkFolder('#single', false);
  });
  cy.get('#dynamic .lazy.kubai-icon-bookmark').should('exist');
  moveMouse('#plus', true);
  cy.get('#plus svg path').should(([path]) =>
    expect(Math.abs((path as unknown as SVGPathElement).getCTM()!.b)).to.be.greaterThan(0.1),
  );
  moveMouse('#outside');
  cy.get('#bookmarks .normal').click();
  cy.get('#clicks').should('have.text', '1');
  cy.get('#change').click();
  cy.get('#dynamic .lazy.kubai-icon-folder').should('exist');
  moveMouse('#dynamic', true);
  checkFolder('#dynamic .lazy', true);
}

export function checkDisabledParents() {
  let clicks = 0;
  for (const [step, disabled] of [true, false, true].entries()) {
    if (step) cy.get('#parent-controls button').click();
    cy.get('#parent-controls a').should(disabled ? 'not.have.attr' : 'have.attr', 'href');
    for (const label of ['Button link', 'Text link', 'Tree node']) {
      cy.get('#parent-controls').contains('span', label).click();
      if (!disabled) clicks++;
      cy.get('#clicks').should('have.text', String(clicks));
    }
  }
}

export function checkParentEvents() {
  cy.viewport(1100, 900);
  moveMouse('#outside');
  cy.get('#change').focus();
  cy.press(Cypress.Keyboard.Keys.TAB);
  cy.get('#single').should('have.focus');
  checkFolder('#single', true);
  cy.get('#single').blur();
  checkFolder('#single', false);
  const events: string[] = [];
  cy.get('#single svg').then(([svg]) => {
    for (const type of ['pointerenter', 'pointerleave'])
      svg.addEventListener(type, (event) => events.push(event.isTrusted ? type : 'synthetic'));
  });
  moveMouse('#single', true);
  moveMouse('#single svg');
  moveMouse('#single', true);
  cy.then(() => expect(events).to.deep.equal(['pointerenter', 'pointerleave']));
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
  checkFolder('#bookmarks .local', true);
  moveMouse('#bookmarks .local');
  checkFolder('#bookmarks .local', true);
  moveMouse('#bookmarks', true);
  checkFolder('#bookmarks .local', true);
  moveMouse('#dynamic', true);
  checkFolder('#dynamic .lazy', true);
  // Kubai auto also recognizes the marked ancestor.
  checkFolder('#dynamic .auto', true);
  moveMouse('#dynamic .lazy');
  settle();
  moveMouse('#dynamic', true);
  settle();
  checkFolder('#dynamic .lazy', true);
  moveMouse('#outside');
  checkFolder('#dynamic .lazy', false);
  cy.get('#bookmarks').click(5, 10, { scrollBehavior: false });
  cy.get('#clicks').should('have.text', '1');
  cy.get('#bookmarks .normal').click({ scrollBehavior: false });
  cy.get('#clicks').should('have.text', '2');
  cy.get('#bookmarks .manual').click({ scrollBehavior: false });
  cy.get('#clicks').should('have.text', '4');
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
