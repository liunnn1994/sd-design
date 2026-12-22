import { h } from 'vue';

import { moveMouseAway, moveMouseTo } from '../../../../web-core/tests/browser/hover-intent';
import { PerformantEllipsis } from '../../ellipsis';
import Link from '../index';

describe('Link', () => {
  it('underlines link text', () => {
    cy.mount(Link, { props: { underline: 'always' }, slots: { default: 'Info' } });
    cy.get('.sd-link').should('have.css', 'text-decoration-line', 'underline');
  });
  it('removes the href attribute when disabled', () => {
    cy.mount(Link, { props: { disabled: true } });
    cy.get('a').should('not.have.attr', 'href');
  });

  it('enables performant ellipsis by default and forwards ellipsis props', () => {
    cy.mount(Link, {
      props: { ellipsisLineClamp: 2, ellipsisTooltip: false },
      slots: { default: 'A very long link content that should be truncated.' },
    });
    cy.get('@vue').should(({ wrapper }) => {
      const ellipsis = wrapper.findComponent(PerformantEllipsis);
      expect(ellipsis.exists()).to.equal(true);
      expect(ellipsis.props('lineClamp')).to.equal(2);
      expect(ellipsis.props('tooltip')).to.equal(false);
    });
  });

  it('renders plain content when ellipsis is disabled', () => {
    cy.mount(Link, {
      props: { ellipsis: false },
      slots: { default: 'Plain link content' },
    });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.findComponent(PerformantEllipsis).exists()).to.equal(false);
    });
    cy.get('.sd-link-content').should('have.text', 'Plain link content');
  });

  it('disables hoverable style for icon-only links by default', () => {
    cy.mount(Link, { props: { icon: true } });
    cy.get('.sd-link')
      .should('have.class', 'sd-link-hoverless')
      .and('have.class', 'sd-link-icon-only');
  });

  it('wraps the icon with a tooltip when iconTooltip is provided', () => {
    cy.mount(Link, { props: { icon: true, iconTooltip: '打开链接' } });
    cy.get('@vue').should(({ wrapper }) => {
      const tooltip = wrapper.findComponent({ name: 'Tooltip' });
      expect(tooltip.exists()).to.equal(true);
      expect(tooltip.props('content')).to.equal('打开链接');
    });
  });

  it('shows the icon tooltip for a custom icon', () => {
    cy.mount(Link, { props: { iconTooltip: '打开链接' }, slots: { icon: '<span>↗</span>' } });
    cy.get('.sd-link-icon').trigger('mouseenter');
    cy.get('.sd-tooltip-content').should('contain.text', '打开链接');
  });

  it('renders the href attribute when not disabled', () => {
    cy.mount(Link, { props: { href: '/home' } });
    cy.get('a').should('have.attr', 'href', '/home');
  });

  it('applies the status class', () => {
    cy.mount(Link, { props: { status: 'danger' } });
    cy.get('.sd-link').should('have.class', 'sd-link-status-danger');
  });

  it('emits click when enabled and clicked', () => {
    cy.mount(Link, { props: { ellipsis: false }, slots: { default: 'Link text' } });
    cy.get('.sd-link').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('click')).to.have.length(1);
    });
  });

  // 回归：两位数字/字母等内容宽度的小数部分会超过 clientWidth 取整后的测量副本，
  // 副本自身的 text-overflow: ellipsis 会虚增 scrollWidth，导致未截断的链接误弹 tooltip。
  it('does not show the ellipsis tooltip for content that fits its shrink-to-fit width', () => {
    cy.mount(Link, { slots: { default: () => '10' } });
    moveMouseTo('.sd-link-content');
    // 等 PerformantEllipsis 惰性激活并完成首次 clamp 测量
    cy.get('[data-ellipsis-measure]').should('exist');
    cy.wait(200);
    cy.get('body').then(($body) => {
      expect($body.find('[role="tooltip"]').length).to.equal(0);
    });
    moveMouseAway();
  });

  it('does not emit click when disabled', () => {
    cy.mount(Link, {
      props: { disabled: true, ellipsis: false },
      slots: { default: 'Link text' },
    });
    cy.get('.sd-link').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('click')).to.equal(undefined);
    });
  });

  it('does not emit click while loading and shows the loading icon', () => {
    cy.mount(Link, {
      props: { loading: true, ellipsis: false },
      slots: { default: 'Link text' },
    });
    cy.get('.sd-link').should('have.class', 'sd-link-loading');
    cy.get('.sd-link .sd-icon-loading').should('exist');
    cy.get('.sd-link').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('click')).to.equal(undefined);
    });
  });

  it('renders a custom icon slot instead of the default icon', () => {
    cy.mount(Link, {
      props: { icon: true },
      slots: { icon: () => h('span', { class: 'custom-icon' }) },
    });
    cy.get('.sd-link .custom-icon').should('exist');
    cy.get('.sd-link .sd-icon-link').should('not.exist');
  });

  it('keeps the hoverless class off an icon-only link when hoverable is explicit', () => {
    cy.mount(Link, { props: { icon: true, hoverable: true } });
    cy.get('.sd-link').should('not.have.class', 'sd-link-hoverless');
  });

  it('makes content links hoverable by default and allows opting out', () => {
    cy.mount(Link, { slots: { default: 'Link text' } });
    cy.get('.sd-link').should('not.have.class', 'sd-link-hoverless');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ hoverable: false }));
    cy.get('.sd-link').should('have.class', 'sd-link-hoverless');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ hoverable: undefined }));
    cy.get('.sd-link').should('not.have.class', 'sd-link-hoverless');
  });
});
