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
} from '../../../../browser-tests/icon-hover';
import IconLoading from '../icon-loading';
import IconPlus from '../icon-plus';
import SDVueIcon from '../index';
import Hover from './hover.vue';

describe('Icon', () => {
  it('preserves icon state across trigger changes', () => {
    cy.viewport(1100, 900);
    cy.mount(Hover);
    checkTriggerSwitch();
  });
  it('does not replay Calendar when its title or stroke changes', () => {
    cy.mount(Hover);
    checkCalendarUpdates();
  });
  it('plays Delete when DynamicIcon reuses the hovered host’s SVG', () => {
    cy.mount(Hover);
    checkLateDelete('#same-delete');
  });
  it('plays Delete when it replaces an icon under a stationary pointer', () => {
    cy.mount(Hover);
    checkLateDelete();
  });
  it('plays default Calendar once per entry', () => {
    cy.mount(Hover);
    checkCalendar();
  });
  it('only toggles parent bookmarks while the host is enabled', () => {
    cy.mount(Hover);
    checkDisabledParents();
  });
  it('tracks the parent through markup and dynamic icon changes', () => {
    cy.mount(Hover);
    checkParentUpdates();
  });
  it('keeps SVG pointer events and follows parent keyboard focus', () => {
    cy.mount(Hover);
    checkParentEvents();
    cy.get('#pointer-events').should('have.text', 'enter,leave');
  });
  it('uses the back, filter and copy buttons as icon hosts', () => {
    cy.mount(Hover);
    checkIconButtons();
  });
  it('keeps single icons open without replay', () => {
    cy.mount(Hover);
    checkSingleIcon();
  });
  it('does not pass a previous glyph’s hover state to its replacement', () => {
    cy.mount(Hover);
    cy.viewport(1100, 760);
    moveMouse('#replace', true);
    cy.get('#replace [data-n="file"]').should('have.attr', 'transform', 'translate(7.9 9)');
    cy.get('#replace').click(4, 10, { scrollBehavior: false });
    cy.get('#replace .wrapped').should('exist');
    moveMouse('#outside');
    cy.get('#replace [data-n="file"]').should('have.attr', 'transform', 'translate(7 9)');
  });
  it('binds async icons after resolution', () => {
    cy.mount(Hover);
    cy.viewport(1100, 760);
    cy.get('#async svg').should('exist');
    cy.get('#outside').click();
    cy.get('#swap svg').should('exist');
    moveMouse('#swap', true);
    cy.get('#swap [data-n="file"]').should('have.attr', 'transform', 'translate(7.9 9)');
    moveMouse('#async', true);
    cy.get('#async [data-n="file"]').should('have.attr', 'transform', 'translate(7.9 9)');
  });
  it('animates only enabled slot icons over labels and padding', () => {
    cy.mount(Hover);
    cy.get('body > #teleported-icon').should('exist');
    checkIconHover();
  });
  it('should render an svg with sd-icon and icon-specific classes', () => {
    cy.mount(IconPlus);
    cy.get('svg').should('have.class', 'sd-icon').and('have.class', 'sd-icon-plus');
  });

  it('should render the default viewBox and stroke attributes', () => {
    cy.mount(IconPlus);
    cy.get('svg.sd-icon')
      .should('have.attr', 'viewBox', '0 0 24 24')
      .and('have.class', 'kubai-icon-plus');
    cy.get('svg.sd-icon path').should('have.attr', 'stroke', 'currentColor');
  });

  it('should support strokeWidth, strokeLinecap and strokeLinejoin props', () => {
    cy.mount(IconLoading, {
      props: { strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
    });
    cy.get('svg.sd-icon')
      .should('have.attr', 'stroke-linecap', 'round')
      .and('have.attr', 'stroke-linejoin', 'round');
    cy.get('svg.sd-icon [stroke-width]').first().should('have.attr', 'stroke-width', '1.5');
  });

  it('should apply numeric size as font-size and derive width from it', () => {
    cy.mount(IconPlus, { props: { size: 32 } });
    cy.get('svg.sd-icon')
      .should('have.css', 'font-size', '32px')
      .and('have.css', 'width', '32px')
      .and('have.css', 'height', '32px');
  });

  it('should apply string size verbatim', () => {
    cy.mount(IconPlus, { props: { size: '1.5rem' } });
    cy.get('svg.sd-icon').should('have.attr', 'style', 'font-size: 1.5rem;');
  });

  it('should apply the rotate prop as a transform', () => {
    cy.mount(IconPlus, { props: { rotate: 90 } });
    cy.get('svg.sd-icon').should('have.css', 'transform', 'matrix(0, 1, -1, 0, 0, 0)');
  });

  it('should emit --icon-rotate so the spin animation composes with the rotate prop', () => {
    cy.mount(IconPlus, { props: { rotate: 90, spin: true } });
    // spin 动画以 --icon-rotate 为基准合成（90deg + [0, 360deg)），
    // 而不是把静态 rotate 覆盖回 0
    cy.get('svg.sd-icon').should('have.attr', 'style').and('contain', '--icon-rotate: 90deg');
  });

  it('should add the spin class when spin is true and not otherwise', () => {
    cy.mount(IconLoading, { props: { spin: true } });
    cy.get('svg.sd-icon').should('have.class', 'sd-icon-spin');

    cy.mount(IconLoading);
    cy.get('svg.sd-icon').should('not.have.class', 'sd-icon-spin');
  });

  it('should inherit color from the parent element', () => {
    cy.mount({
      template: '<span style="color: rgb(255, 0, 0)"><icon-plus /></span>',
      components: { IconPlus },
    });
    cy.get('svg.sd-icon').should('have.css', 'color', 'rgb(255, 0, 0)');
  });

  it('should emit click event', () => {
    cy.mount(IconPlus);
    cy.get('svg.sd-icon').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('click')).to.have.length(1);
    });
  });

  it('should register icons globally via the plugin install with default options', () => {
    // The mount helper installs the icon plugin bundle (no iconPrefix), so
    // components are resolvable by their PascalCase names in any template.
    cy.mount({ template: '<icon-loading />' });
    cy.get('svg.sd-icon-loading').should('exist');
  });

  it('should register icons with a custom iconPrefix via install options', () => {
    cy.mount(
      { template: '<FooIconPlus />' },
      { global: { plugins: [[IconPlus, { iconPrefix: 'Foo' }]] } },
    );
    cy.get('svg.sd-icon-plus').should('exist');
  });

  it('should re-export individual icons and the install bundle from the index', () => {
    expect(SDVueIcon.IconPlus).to.equal(IconPlus);
    expect(SDVueIcon.IconLoading).to.equal(IconLoading);
    expect(typeof SDVueIcon.install).to.equal('function');
  });
});
