import {
  checkCalendar,
  checkCalendarUpdates,
  checkLateDelete,
  checkDisabledParents,
  checkParentEvents,
  checkParentUpdates,
  checkIconButtons,
  checkIconHover,
  checkSingleIcon,
  checkTriggerSwitch,
  moveMouse,
} from '../../../browser-tests/icon-hover';
describe('React icon library', () => {
  const generated = '[data-testid="icon-generated"]';
  const generic = '[data-testid="icon-generic"]';
  /** @param {JQuery<HTMLElement>} element */
  const geometry = (element: JQuery<HTMLElement>) =>
    (element[0] as unknown as SVGGraphicsElement).getBBox();
  const action = (name = '') => cy.get(`[data-testid="icon-${name}"]`).click();
  beforeEach(() => {
    cy.visit('/icon.html');
    cy.get('[data-testid="icon-fixture"]').scrollIntoView();
  });
  it('only toggles parent bookmarks while the host is enabled', () => {
    checkDisabledParents();
  });
  it('tracks the parent through markup and dynamic icon changes', () => {
    checkParentUpdates();
  });
  it('keeps SVG pointer events and follows parent keyboard focus', () => {
    checkParentEvents();
  });
  it('uses the back, filter and copy buttons as icon hosts', () => {
    checkIconButtons();
  });
  it('keeps single icons open without replay', checkSingleIcon);
  it('preserves icon state across trigger changes', checkTriggerSwitch);
  it('plays default Calendar once per entry', checkCalendar);
  it('does not replay Calendar when its title or stroke changes', checkCalendarUpdates);
  it('plays Delete when it replaces an icon under a stationary pointer', () => checkLateDelete());
  it('plays Delete when DynamicIcon reuses the hovered host’s SVG', () =>
    checkLateDelete('#same-delete'));
  it('preserves imperative handles and forwards only connected nodes at layout and replacement', () => {
    cy.visit('/icon.html?handles');
    cy.get('#swap').should('have.text', 'function/svg').click();
    // This fixture runs in development StrictMode, which reattaches new refs once.
    cy.get('#received').should('have.text', 'svg:true,svg:true');
  });
  for (const example of ['probe', 'delete']) {
    it(`keeps the ${example} ref stable after StrictMode remount and cleans up on removal`, () => {
      cy.visit('/icon.html?' + example);
      cy.get('#balance').should('have.text', '2/1');
      cy.get('#probe').scrollIntoView();
      moveMouse('#probe');
      cy.get('#probe').should(([el]) => expect(el.matches(':hover')).to.equal(true));
      cy.get('#balance').should('have.text', '2/1');
      cy.get('#probe').click();
      cy.get('#balance').should('have.text', '2/2');
    });
  }
  it('animates only enabled slot icons over labels and padding', checkIconHover);
  it('releases hover listeners on icon replacement and removal', () => {
    const listeners = new Set<EventListenerOrEventListenerObject>();
    cy.visit('/icon.html', {
      onBeforeLoad(win) {
        const proto = win.EventTarget.prototype;
        for (const method of ['addEventListener', 'removeEventListener'] as const) {
          const original = proto[method];
          cy.stub(proto, method).callsFake(function (
            this: HTMLElement,
            ...args: Parameters<EventTarget['addEventListener']>
          ) {
            const [type, listener] = args;
            if (this.id === 'single' && type === 'pointerenter' && listener) {
              if (method === 'addEventListener') listeners.add(listener);
              else listeners.delete(listener);
            }
            return original.apply(this, args);
          });
        }
      },
    });
    const checkListeners = (expected: number) =>
      cy.get('#single').should(() => expect(listeners.size).to.equal(expected));
    checkListeners(1);
    for (let i = 0; i < 3; i++) {
      moveMouse('#single', true);
      moveMouse('#outside');
    }
    checkListeners(1);
    action('prefix');
    checkListeners(1);
    action('unmount');
    checkListeners(0);
  });
  it('preserves ordinary forwarded refs and applies the slot trigger', () => {
    cy.get('#refs').click();
    cy.get('[data-testid="icon-ref"]').should('have.text', 'SPAN/svg');
    action('unmount');
    cy.get('#refs').click();
    cy.get('[data-testid="icon-ref"]').should('have.text', 'SPAN/');
    cy.get('#bookmarks .badge').should('have.text', 'parentparent');
  });
  it('updates inherited paint colors', () => {
    const fixture = '[data-testid="icon-fixture"]';
    for (const color of ['rgb(12, 34, 56)', 'rgb(98, 76, 54)']) {
      cy.get(fixture).invoke('css', 'color', color);
      cy.get(generated).should('have.css', 'stroke', color);
      cy.get(generic).should('have.css', 'fill', color);
    }
  });
  it('renders generated paths with SVG defaults, native events, stroke options and refs', () => {
    cy.get(generated)
      .should('have.class', 'sd-icon-plus')
      .and('have.attr', 'viewBox', '0 0 24 24')
      .and('have.class', 'kubai-icon-plus');
    cy.get(`${generated} path`).should('have.attr', 'd');
    cy.get(generated).click();
    cy.get('[data-testid="icon-events"]').should('have.text', 'generated');
    action('stroke');
    cy.get(generated)
      .should('have.class', 'kubai-line')
      .and('have.attr', 'stroke-linecap', 'round')
      .and('have.attr', 'stroke-linejoin', 'bevel');
    cy.get(`${generated} path`).should('have.attr', 'stroke-width', '1.5');
    action('read-ref');
    cy.get('[data-testid="icon-ref"]').should('have.text', 'svg');
    action('unmount');
    action('read-ref');
    cy.get('[data-testid="icon-ref"]').should('have.text', 'none');
  });
  it('preserves zero sizes and restores inherited and relative sizes on all icon variants', () => {
    action('zero');
    for (const selector of [generated, generic])
      cy.get(selector).should('have.css', 'width', '0px');
    action('inherit');
    for (const selector of [generated, generic])
      cy.get(selector).should('have.css', 'width', '16px');
    action('em');
    for (const selector of [generated, generic])
      cy.get(selector).should('have.css', 'width', '32px');
  });
  it('composes rotation with actual spin animations and clears animation and rotation styles', () => {
    action('spin');
    for (const selector of [generated, generic]) {
      cy.get(selector).then(($svg) => {
        const animation = $svg[0].getAnimations()[0];
        expect(animation).not.to.equal(undefined);
        animation.pause();
        animation.currentTime = 0;
      });
      cy.get(selector).should('have.css', 'transform', 'matrix(0, 1, -1, 0, 0, 0)');
    }
    cy.get(generated).should('have.class', 'sd-icon-spin');
    cy.get(generic).should('have.class', 'sd-icon-loading');
    action('stop');
    for (const selector of [generated, generic])
      cy.get(selector).should('have.css', 'transform', 'matrix(-1, 0, 0, -1, 0, 0)');
    action('clear-rotate');
    for (const selector of [generated, generic])
      cy.get(selector)
        .should(($svg) => {
          expect($svg[0].style.getPropertyValue('--icon-rotate')).to.equal('');
          expect($svg[0].getAnimations()).to.have.length(0);
        })
        .and('have.css', 'transform', 'none');
  });
  it('updates generated and generic class prefixes without retaining prior classes', () => {
    action('prefix');
    cy.get(generated).should('have.class', 'custom-icon-plus').and('not.have.class', 'sd-icon');
    cy.get(generic).should('have.class', 'custom-icon').and('have.class', 'inline-shape');
  });
  it('renders every catalog entry with measurable geometry', () => {
    action('gallery');
    cy.get('[data-testid="icon-gallery-grid"] > svg')
      .should('have.length.greaterThan', 0)
      .each(($svg) => {
        const box = geometry($svg);
        expect(box.width + box.height, $svg.attr('aria-label')).to.be.greaterThan(0);
      });
  });
});
