import { moveMouse, settle } from '../../../browser-tests/icon-hover';

function appearance(svg: Element) {
  const lid = svg.querySelector<SVGGraphicsElement>('[data-l="lid"]');
  if (lid) {
    const can = svg.querySelector<SVGGraphicsElement>('[data-l="can"]')!;
    return Math.abs(can.getScreenCTM()!.inverse().multiply(lid.getScreenCTM()!).b);
  }
  const pencil = svg.querySelector<SVGGraphicsElement>('[data-l="pencil"]');
  if (pencil) {
    const box = svg.querySelector<SVGGraphicsElement>('[data-l="box"]')!;
    const { e, f } = box.getScreenCTM()!.inverse().multiply(pencil.getScreenCTM()!);
    return Math.hypot(e, f);
  }
  return JSON.stringify(
    Array.from(svg.querySelectorAll<SVGGraphicsElement>('g, path'), (shape) => {
      const { a, b, c, d, e, f } = shape.getCTM()!;
      return [a, b, c, d, e, f, getComputedStyle(shape).opacity];
    }),
  );
}

for (const framework of ['vue', 'react']) {
  for (const [example, control, icon, label] of [
    ['button/group', 'button', '.sd-icon-left', '.sd-btn-content'],
    ['button/icon', 'button', '.sd-icon-delete', '.sd-btn-content'],
    ['link/loading', 'a', '.sd-icon-edit', '.sd-link-content'],
    ['link/icon', 'a:not(.sd-link-disabled)', '.sd-icon-edit', '.sd-link-content'],
    ['steps/vertical', 'button', '.sd-icon-right', '.sd-btn-content'],
    ['tag/icon', '.sd-tag', '.sd-icon-folder', '.sd-tag-text'],
    ['icon/animation', 'button', '.kubai-icon-calendar', '.sd-btn-content'],
  ] as const) {
    it(`${framework} ${example} animates on text and padding before touching the SVG`, () => {
      cy.viewport(1280, 850);
      cy.visit(`${framework === 'react' ? '/react' : ''}/components/${example.split('/')[0]}/`);
      const preview = `[data-example="${example}"] .demo-block__preview`;
      const host = `${preview} ${control}:has(${icon})`;
      const glyph = `${host} ${icon}:visible`;
      cy.get(preview).then(([element]) =>
        element.scrollIntoView({ block: 'center', behavior: 'instant' }),
      );
      cy.get(`${preview} astro-island:not([ssr])`, { timeout: 30000 }).should('exist');
      // Nearby deferred demos resize as they hydrate.
      settle();
      cy.get(host).then(([el]) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      settle();
      moveMouse(preview, true);
      cy.get(host).should(([el]) => expect(el.matches(':hover')).to.equal(false));
      const modes = example === 'icon/animation' ? ['text', 'padding', 'off'] : ['text', 'padding'];
      for (const mode of modes) {
        const tabWhileHovered = example === 'icon/animation' && mode === 'text';
        if (tabWhileHovered) cy.get(`${preview} [role="switch"]`).focus();
        if (mode === 'off') {
          cy.get(`${preview} [role="switch"]`)
            .click({ scrollBehavior: false })
            .should('have.attr', 'aria-checked', 'false');
        }
        cy.get(glyph)
          .should('be.visible')
          .then(([svg]) => {
            const initial = appearance(svg);
            const tracked = example === 'button/icon' || example === 'link/icon';
            // One playback lifts the lid once or takes the pencil around the box twice.
            const pencil = example === 'link/icon';
            let away = false;
            let returns = 0;
            let moved = false;
            let entered = false;
            let cycles = 0;
            let dim = false;
            const dot = svg.querySelector('[data-l="d5"]');
            const observer = new MutationObserver(() => {
              if (!svg.isConnected) return;
              const current = appearance(svg);
              moved ||= current !== initial;
              if (tracked && typeof current === 'number') {
                if (current > (pencil ? 1 : 0.14)) away = true;
                if (away && current < (pencil ? 0.4 : 0.04)) {
                  returns++;
                  away = false;
                }
              }
              if (dot) {
                const next = Number(getComputedStyle(dot).opacity) < 0.5;
                if (next && !dim) cycles++;
                dim = next;
              }
            });
            observer.observe(svg, { subtree: true, attributeFilter: ['transform', 'opacity'] });
            svg.addEventListener('pointerenter', () => {
              entered = true;
            });
            moveMouse(mode === 'padding' ? host : host + ' ' + label, mode === 'padding', 2);
            const checkCycles = example === 'icon/animation' && mode !== 'off';
            if (tabWhileHovered) {
              settle(2000);
              cy.press(Cypress.Keyboard.Keys.TAB);
              cy.get(host).should('have.focus');
              settle(4000);
            } else settle(checkCycles ? 6000 : tracked ? 3300 : 750);
            cy.get(host).then(([el]) => {
              expect(el.matches(':hover'), mode).to.equal(true);
              if (tracked) {
                expect(returns, mode + ' complete excursions').to.equal(pencil ? 2 : 1);
                expect(appearance(svg), 'returned to rest').to.equal(initial);
                if (mode === 'padding') {
                  expect(el.querySelector(':hover'), 'direct padding hit').to.equal(null);
                } else {
                  const text = el.querySelector(label)!;
                  expect(text.matches(':hover'), 'hovered label').to.equal(true);
                  const range = text.ownerDocument.createRange();
                  range.selectNodeContents(text);
                  const rect = range.getBoundingClientRect();
                  const box = text.getBoundingClientRect();
                  expect(box.left + box.width / 2).to.be.within(rect.left, rect.right);
                }
              }
              expect(entered, 'touched SVG').to.equal(false);
              if (checkCycles) {
                expect(cycles, 'calendar cycles while stationary').to.equal(1);
              }
              expect(moved, mode + ' changed rendered icon').to.equal(mode !== 'off');
            });
            if (mode === 'text' && tracked) {
              cy.get(glyph)
                .should(([current]) => expect(appearance(current)).to.equal(initial))
                .then(() => {
                  moved = false;
                });
              moveMouse(glyph);
              settle();
              moveMouse(host, true, 2);
              settle();
              moveMouse(host + ' ' + label);
              settle();
              cy.then(() => {
                expect(svg.isConnected, 'same icon').to.equal(true);
                expect(entered, 'crossed SVG inside control').to.equal(true);
                expect(returns, 'no extra excursions').to.equal(pencil ? 2 : 1);
                expect(moved, 'replayed inside control').to.equal(false);
              });
            }
            cy.then(() => observer.disconnect());
            moveMouse(preview, true);
            cy.get(host).should(([el]) => expect(el.matches(':hover')).to.equal(false));
            cy.get(glyph).should(([current]) => expect(appearance(current)).to.equal(initial));
          });
      }
    });
  }
}
