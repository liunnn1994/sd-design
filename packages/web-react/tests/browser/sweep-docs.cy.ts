describe('Sweep documentation', () => {
  it('updates the React homepage preview without changing the site theme', () => {
    cy.visit('/react/');
    cy.get('#theme').scrollIntoView();
    cy.get('.theme-preview-panel.is-default', { timeout: 60000 }).should('exist');
    cy.get<HTMLButtonElement>('.theme-preview__option').then(($buttons) => {
      $buttons[1].click();
      $buttons[0].click();
    });
    cy.get('[data-sweep-band]').should('not.exist');
    cy.get('.theme-preview__option').eq(0).should('have.attr', 'aria-pressed', 'true');
    cy.get('.theme-preview-panel.is-dark').should('not.exist');
    cy.get('html')
      .invoke('attr', 'data-theme')
      .then((mode) => {
        cy.contains('.theme-preview__option', '暗色').click();
        cy.get('.theme-preview-panel.is-dark').should('exist');
        cy.get('html').should('have.attr', 'data-theme', mode);
      });
  });

  it('plays the original payment and interactive palette scenarios', () => {
    cy.viewport(1440, 950);
    cy.visit('/react/components/sweep/');
    const payment = '[data-example="sweep/basic"]';
    cy.get(payment).scrollIntoView();
    let waveSeen!: Promise<boolean>;
    cy.document().then((doc) => {
      // Record the mounted layer even if its entire lifetime fits between Cypress queries.
      waveSeen = new Promise((resolve) => {
        const observer = new MutationObserver((records) => {
          for (const { addedNodes } of records) {
            for (const node of addedNodes) {
              if (node.nodeName !== 'CANVAS') continue;
              const canvas = node as HTMLCanvasElement;
              if (!canvas.hasAttribute('data-sweep-band')) continue;
              observer.disconnect();
              resolve(canvas.getContext('webgl2') !== null);
              return;
            }
          }
        });
        observer.observe(doc.body, { childList: true });
      });
    });
    cy.get(payment).contains('button', '立即支付', { timeout: 30000 }).click();
    cy.then({ timeout: 20000 }, () => waveSeen).should('eq', true);
    cy.get(payment).contains('p', '已支付', { timeout: 10000 }).should('exist');
    cy.get('[data-sweep-band]', { timeout: 10000 }).should('not.exist');

    const options = '[data-example="sweep/options"]';
    cy.get(options).scrollIntoView();
    cy.get(options).contains('label', '左', { timeout: 30000 }).click();
    cy.get(options).contains('label', '默认').click();
    cy.get(options)
      .find('code')
      .should('contain.text', "'left'")
      .and('contain.text', 'colors: null');
    cy.get(options).find('[aria-label="从波尾至波前的颜色"] button').should('have.length', 4);
    cy.get(options).find('button[aria-label="颜色 1"]').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.get('[role="dialog"][aria-labelledby]:visible')
      .find('.sd-color-picker-format-input input')
      .first()
      .should('have.focus');
    const format = '[role="dialog"]:visible input[role="combobox"]';
    cy.get(format).focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get(format).should('have.attr', 'aria-expanded', 'true');
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.get(format).should('be.focused').and('have.attr', 'aria-expanded', 'false');
    cy.get(format).should('not.have.attr', 'aria-activedescendant');
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.focused().should('have.attr', 'aria-label', '颜色 1');
    cy.get(options).find('button[aria-label="颜色 1"]').click();
    cy.get('.sd-color-picker-format-input input:visible').first().clear().type('123456{enter}');
    cy.get(options).find('code').should('contain.text', '#123456');
    cy.get(options).find('[aria-label="配色预设"] input:checked').should('not.exist');
    cy.get(options).find('[aria-label="扫带方向"] label').first().click();
    cy.get(options).contains('button', '播放扫带').click();
    cy.get('[data-sweep-band]').should('exist');
    cy.get('[data-sweep-band]', { timeout: 10000 }).should('not.exist');

    const slide = '[data-example="sweep/slide"]';
    cy.get(slide)
      .contains('button', '长按确认')
      .then(($button) => {
        $button[0].closest('.sd-sweep')!.scrollIntoView({ block: 'center' });
      });
    cy.get(slide).contains('button', '长按确认').trigger('pointerdown', {
      eventConstructor: 'PointerEvent',
      button: 0,
      isPrimary: true,
      scrollBehavior: false,
    });
    cy.get(slide).contains('button', '正在打开…').should('be.disabled');
    cy.get<HTMLCanvasElement>('[data-sweep-band]').should(($layer) => {
      const layer = $layer[0];
      const doc = layer.ownerDocument;
      const scope = doc.querySelector(`${slide} .sd-sweep`)!.getBoundingClientRect();
      const canvas = layer.getBoundingClientRect();
      const inset = /^inset\((.+)\)$/.exec(layer.style.clipPath);
      expect(inset, '局部扫带裁剪').not.to.equal(null);
      // Expand the CSS shorthand before comparing its four visible edges to the example.
      const sides = doc.createElement('div').style;
      sides.margin = inset![1];
      expect(canvas.left + parseFloat(sides.marginLeft)).to.be.closeTo(scope.left, 1);
      expect(canvas.top + parseFloat(sides.marginTop)).to.be.closeTo(scope.top, 1);
      expect(canvas.right - parseFloat(sides.marginRight)).to.be.closeTo(scope.right, 1);
      expect(canvas.bottom - parseFloat(sides.marginBottom)).to.be.closeTo(scope.bottom, 1);
    });
    cy.get(slide).contains('p', '工作区已打开').should('exist');
    cy.get(slide)
      .contains('button', '返回起点')
      .should('be.enabled')
      .and('have.class', 'sd-btn-status-success');
    cy.get('[data-sweep-band]').should('exist');
    cy.get(slide).contains('button', '返回起点').click({ scrollBehavior: false });
    cy.get(slide).contains('button', '长按确认').should('be.enabled');
    cy.get('[data-sweep-band]').should('exist');
    cy.get('[data-sweep-band], [data-glass-gather]', { timeout: 10000 }).should('not.exist');
  });

  it('支持普通激活并在触点移出时取消长按', () => {
    const slide = '[data-example="sweep/slide"]';
    cy.visit('/react/components/sweep/', {
      onBeforeLoad(win) {
        const queryMedia = win.matchMedia.bind(win);
        cy.stub(win, 'matchMedia').callsFake((query: string) => {
          const media = queryMedia(query);
          if (query === '(prefers-reduced-motion: reduce)')
            Object.defineProperty(media, 'matches', { value: true });
          return media;
        });
      },
    });
    cy.get(slide).scrollIntoView();
    cy.get(slide).find('.demo-block__preview astro-island').should('not.have.attr', 'ssr');
    cy.get(slide).contains('button', '长按确认').click();
    cy.focused().should('contain.text', '长按确认');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('contain.text', '返回起点');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('contain.text', '长按确认');
    cy.focused().then(($button) => ($button[0] as HTMLElement).click());
    cy.focused().should('contain.text', '返回起点');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('contain.text', '长按确认');

    // Under implicit touch capture, the move is still delivered to the button after leaving it.
    cy.focused().trigger('pointerdown', {
      eventConstructor: 'PointerEvent',
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      button: 0,
    });
    for (const type of ['pointerdown', 'pointerup', 'pointerleave', 'pointercancel']) {
      cy.focused().trigger(type, {
        eventConstructor: 'PointerEvent',
        pointerId: 2,
        pointerType: 'touch',
        isPrimary: false,
        button: 0,
        scrollBehavior: false,
      });
    }
    cy.focused()
      .should('have.class', 'sd-btn-outline')
      .find('[data-hold-fill]')
      .should(($fill) => {
        const style = $fill[0].ownerDocument.defaultView!.getComputedStyle($fill[0]);
        const remaining = Number(style.clipPath.match(/([\d.]+)%/)?.[1]);
        expect(remaining).to.be.greaterThan(0).and.lessThan(100);
        expect(style.color).to.equal('rgb(255, 255, 255)');
        const [red, green, blue] = style.backgroundColor
          .match(/\d+/g)!
          .map(Number)
          .map((channel) => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
        const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        expect(1.05 / (luminance + 0.05), '白字与进度背景的对比度').to.be.at.least(4.5);
      });
    cy.focused().then(($button) => {
      const bounds = $button[0].getBoundingClientRect();
      cy.wrap($button).trigger('pointermove', {
        eventConstructor: 'PointerEvent',
        pointerId: 1,
        pointerType: 'touch',
        isPrimary: true,
        clientX: bounds.right + 10,
        clientY: bounds.top + bounds.height / 2,
        scrollBehavior: false,
      });
    });
    cy.focused()
      .find('[data-hold-fill]')
      .should('have.css', 'clip-path', 'inset(0px 100% 0px 0px)');
    cy.focused()
      .find('[data-hold-fill]')
      .should(($fill) => {
        expect($fill[0].getAnimations()).to.have.length(0);
      });
    cy.focused().trigger('pointerup', {
      eventConstructor: 'PointerEvent',
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
    });
    cy.focused().trigger('click', { detail: 1 }).should('contain.text', '长按确认');
  });
});
