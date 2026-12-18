describe('文档站与 SD Design 样式一致性', () => {
  for (const prefix of ['', '/react']) {
    it(`${prefix || 'Vue'} 切换画布和宽度时保留开关状态及焦点空间`, () => {
      cy.viewport(1440, 900);
      cy.visit(`${prefix}/components/switch/`);
      cy.get('[data-example="switch/basic"]').within(() => {
        const control = () => cy.get('[role="switch"]').first();
        control().should('have.attr', 'aria-checked', 'false');
        control().click();
        control().should('have.attr', 'aria-checked', 'true');
        cy.contains('button', '点阵').click();
        control().should('have.attr', 'aria-checked', 'true');
        cy.contains('button', '窄屏').click();
        cy.get('.demo-block__preview-content')
          .should('have.css', 'width', '390px')
          .and('have.css', 'overflow', 'visible');
        cy.get('.demo-block__preview').should('have.css', 'overflow-x', 'auto');
        control().should('have.attr', 'aria-checked', 'true');
        cy.contains('button', '窄屏').click();
        cy.get('.demo-block__preview-content').should('have.css', 'max-width', '100%');
        control().should('have.attr', 'aria-checked', 'true');
        cy.contains('button', '点阵').click();
        control().should('have.attr', 'aria-checked', 'true');
      });
    });

    it(`${prefix || 'Vue'} 跨标签切换时指示条滑动且第 20ms 已能看到目标内容`, () => {
      cy.visit(`${prefix}/components/tabs/`);
      cy.get('[data-example="tabs/basic"]').within(() => {
        cy.get('[role="tab"]').first().click();
        cy.get('.sd-tabs').then(async ([tabs]) => {
          const frame = () =>
            new Promise<number>((resolve) =>
              tabs.ownerDocument.defaultView!.requestAnimationFrame(resolve),
            );
          await frame();
          // Initial transitions can be cancelled before the measured tab switch.
          await Promise.allSettled(
            tabs.getAnimations({ subtree: true }).map((animation) => animation.finished),
          );
          const ink = tabs.querySelector('.sd-tabs-nav-ink')!;
          const content = tabs.querySelector('.sd-tabs-content')!;
          const target = tabs.querySelectorAll('[role="tabpanel"]')[2]!;
          tabs.querySelectorAll<HTMLElement>('[role="tab"]')[2]!.click();
          await frame();
          await frame();
          const slide = content
            .getAnimations({ subtree: true })
            .find((animation) => (animation as CSSTransition).transitionProperty === 'transform');
          if (!slide) throw new Error('标签内容没有开始滑动');
          expect(
            ink
              .getAnimations()
              .some((animation) => (animation as CSSTransition).transitionProperty === 'left'),
          ).to.equal(true);
          slide.pause();
          slide.currentTime = 20;
          const viewport = content.getBoundingClientRect();
          const text = target.ownerDocument.createRange();
          const node = target.ownerDocument
            .createTreeWalker(target, NodeFilter.SHOW_TEXT, {
              acceptNode: (node) =>
                node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
            })
            .nextNode()!;
          expect(node.textContent).to.include('标签页面板内容 3');
          text.selectNodeContents(node);
          const rect = text.getBoundingClientRect();
          expect(rect.width).to.be.greaterThan(0);
          expect(rect.height).to.be.greaterThan(0);
          expect(rect.left).to.be.lessThan(viewport.right);
          expect(rect.right).to.be.greaterThan(viewport.left);
          expect(rect.top).to.be.lessThan(viewport.bottom);
          expect(rect.bottom).to.be.greaterThan(viewport.top);
          slide.finish();
        });
        cy.get('[role="tab"]').eq(2).should('have.attr', 'aria-selected', 'true');
      });
    });

    it(`${prefix || 'Vue'} 总览按名称筛选，清空后恢复全部分类`, () => {
      cy.visit(`${prefix}/components/`);
      cy.get('.catalog a:visible')
        .its('length')
        .then((total) => {
          expect(total).to.be.greaterThan(80);
          cy.get('.catalog input').type('BuTToN');
          cy.get('.catalog a:visible').should('have.length', 1).click();
          cy.location('pathname').should('eq', `${prefix}/components/button/`);
          cy.go('back');
          cy.get('.catalog input').clear().type('不存在的组件');
          cy.get('.catalog output').should('have.text', '未找到组件');
          cy.get('.catalog input').clear();
          cy.get('.catalog a:visible').should('have.length', total);
        });
    });
  }

  it('手机下的定宽示例允许横向滚动，工具栏保留在可见区域', () => {
    cy.viewport(320, 720);
    cy.visit('/components/button/');
    cy.get('.demo-block')
      .first()
      .within(() => {
        cy.get('.sd-btn-primary').should('be.visible');
        cy.get('.demo-block__preview').should('have.css', 'overflow-x', 'auto').scrollTo('right');
        cy.contains('button', '在线编辑').should('be.visible');
        cy.get('.demo-block__preview-skeleton').should('have.css', 'overflow', 'hidden');
      });
  });

  it('RichTextEditor 组件节点与光标后的文字保持间距', () => {
    cy.viewport(1440, 1000);
    cy.visit('/components/rich-text-editor/');
    cy.get('.demo-block')
      .eq(2)
      .scrollIntoView({ offset: { top: -100, left: 0 } });
    cy.get('.demo-block')
      .eq(2)
      .within(() => {
        cy.contains('button', '插入 Input', { timeout: 60000 }).click();
        cy.contains('button', '插入 Select').click();
        cy.get('[data-rich-text-component="select"]').should(($host) => {
          const host = $host[0];
          const control = host.querySelector('.sd-select-view')!;
          expect(
            host.getBoundingClientRect().right - control.getBoundingClientRect().right,
          ).to.be.at.least(4);
        });
        cy.get('.sd-rich-text-editor-content').type('{moveToEnd}x');
        cy.get('.sd-rich-text-editor-content').should(($content) => {
          const content = $content[0];
          const control = content.querySelector(
            '[data-rich-text-component="select"] .sd-select-view',
          )!;
          const text = content.querySelector('p')!.lastChild!;
          const range = content.ownerDocument.createRange();
          range.selectNodeContents(text);
          expect(text.textContent).to.equal('x');
          expect(
            range.getBoundingClientRect().left - control.getBoundingClientRect().right,
          ).to.be.at.least(4);
        });
      });
  });
  it('Anchor 的所有示例链接都能滚动到各自的目标', () => {
    cy.viewport(1440, 1000);
    cy.visit('/components/anchor/');
    for (const [index, name] of ['affix', 'basic', 'boundary', 'hash', 'line-less'].entries()) {
      cy.get('.demo-block').eq(index).scrollIntoView();
      cy.get(`[data-anchor-demo="${name}"]`, { timeout: 60000 }).should('exist');
      cy.get(`[data-anchor-demo="${name}"] .sd-anchor-link`).each(($link) => {
        const hash = $link.attr('href')!;
        cy.location('hash').then((previousHash) => {
          cy.wrap($link).click();
          cy.get(
            `[data-anchor-demo="${name}"][data-anchor-content], [data-anchor-demo="${name}"] [data-anchor-content]`,
          ).should(($content) => {
            const content = $content[0];
            const target = content.ownerDocument.getElementById(hash.slice(1))!;
            expect(content.contains(target)).to.equal(true);
            const rect = target.getBoundingClientRect();
            const bounds = content.getBoundingClientRect();
            expect(rect.top).to.be.at.least(bounds.top - 2);
            expect(rect.top).to.be.lessThan(bounds.bottom);
          });
          cy.location('hash').should('equal', name === 'hash' ? previousHash : hash);
        });
      });
    }
    cy.get('[data-anchor-content] [id]').then(($targets) => {
      const ids = $targets.toArray().map((target) => target.id);
      expect(new Set(ids).size).to.equal(ids.length);
    });
  });
  it('内容自适应宽度完整显示数字、混合文本和日期时间', () => {
    cy.viewport(1440, 1000);
    cy.visit('/components/input/');
    cy.contains('h3', '内容自适应宽度').scrollIntoView();
    cy.get('.fit-width-demo', { timeout: 60000 }).should('exist');
    for (const name of ['搜索输入框', '自动补全', '提及']) {
      cy.contains('.fit-width-demo label', name)
        .next()
        .find('input')
        .clear()
        .type('1521452阿三大9+99苏打2299');
    }
    cy.get('.fit-width-demo-grid input').should(($inputs) => {
      for (const input of $inputs.toArray() as HTMLInputElement[]) {
        if (!input.value || input.type === 'password') continue;
        const style = getComputedStyle(input);
        const probe = input.ownerDocument.createElement('span');
        probe.style.cssText = `position:absolute;white-space:pre;font:${style.font};letter-spacing:${style.letterSpacing}`;
        probe.textContent = input.value;
        input.ownerDocument.body.append(probe);
        const textWidth = probe.getBoundingClientRect().width;
        probe.remove();
        const contentWidth =
          input.getBoundingClientRect().width -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight) -
          parseFloat(style.borderLeftWidth) -
          parseFloat(style.borderRightWidth);
        expect(contentWidth, input.value).to.be.at.least(textWidth - 0.5);
      }
    });
    cy.get('.fit-width-demo-limit').should(($container) => {
      const container = $container[0];
      expect(container.scrollWidth).to.be.at.most(container.clientWidth);
    });
  });
  it('Anchor 固钉示例在容器滚动后保持不透明', () => {
    cy.viewport(1440, 1000);
    cy.visit('/components/anchor/');
    cy.get('starlight-theme-select select:visible').select('light');
    cy.get('.demo-block')
      .first()
      .scrollIntoView({ offset: { top: -100, left: 0 } });
    cy.get('.demo-block').first().find('.sd-anchor', { timeout: 60000 }).should('exist');
    cy.get('[data-anchor-demo="affix"]').scrollTo(0, 300);
    cy.get('.demo-block').first().find('.sd-affix').should('have.css', 'position', 'fixed');
    cy.get('.demo-block')
      .first()
      .find('.sd-anchor')
      .should(($anchor) => {
        const anchor = $anchor[0];
        expect(getComputedStyle(anchor).backgroundColor).to.equal('rgb(255, 255, 255)');
        const rect = anchor.getBoundingClientRect();
        const top = anchor.ownerDocument.elementFromPoint(rect.left + 40, rect.top + 25);
        expect(anchor.contains(top)).to.equal(true);
      });
  });
  for (const route of ['/guides/theme-editor/', '/components/layout/']) {
    it(`${route} 示例样式不会覆盖文档页头`, () => {
      cy.viewport(1440, 1000);
      cy.visit(route);
      cy.get('starlight-theme-select select:visible').select('light');
      const assertHeader = () => {
        cy.get('header.header')
          .should('have.css', 'position', 'fixed')
          .and('have.css', 'background-color', 'rgb(255, 255, 255)');
        cy.get('header.header > .header').should('have.css', 'display', 'grid');
      };
      if (route.includes('theme-editor')) {
        cy.get('[data-testid=theme-editor]', { timeout: 60000 }).should('be.visible');
      } else {
        cy.get('.demo-block').first().scrollIntoView();
        cy.get('.layout-basic-item', { timeout: 60000 }).should('exist');
        cy.scrollTo('top');
      }
      assertHeader();
      if (route.includes('layout')) {
        cy.contains('h3', '窄轨（Rail）').scrollIntoView();
        cy.get('.layout-rail-demo', { timeout: 60000 }).should('be.visible');
        cy.scrollTo('top');
        assertHeader();
        cy.contains('h3', '固定布局').scrollIntoView();
        cy.get('.layout-fixed-demo .header', { timeout: 60000 }).should(
          'have.css',
          'position',
          'sticky',
        );
        cy.scrollTo('top');
        assertHeader();
      }
    });
  }
  for (const mode of ['light', 'dark']) {
    it(`${mode} 模式统一文档外壳和真实组件示例`, () => {
      cy.viewport(1440, 1000);
      cy.visit('/components/button/');
      cy.get('starlight-theme-select select:visible').select(mode);
      cy.get('html')
        .should('have.attr', 'data-sd-theme', mode)
        .and('have.css', 'scrollbar-width', 'thin');
      cy.get('body').should(($body) => {
        const style = getComputedStyle($body[0]);
        expect(style.backgroundImage).to.equal('none');
        expect(style.getPropertyValue('--sl-color-bg').trim()).to.equal(
          style.getPropertyValue('--sd-color-bg-2').trim(),
        );
      });
      cy.get('.sidebar-content a[aria-current="page"]:not(.framework-switch a)').should(($link) => {
        const style = getComputedStyle($link[0]);
        expect(style.boxShadow).to.equal('none');
        expect(style.color).to.equal(
          `rgb(${style
            .getPropertyValue('--sd-primary-7')
            .trim()
            .split(/\s*,\s*|\s+/)
            .join(', ')})`,
        );
      });
      cy.get('.sidebar-pane').should(($sidebar) => {
        const sidebar = $sidebar[0];
        const style = getComputedStyle(sidebar);
        expect(style.backgroundColor).to.equal(
          getComputedStyle(sidebar.ownerDocument.body).backgroundColor,
        );
        expect(style.scrollbarWidth).to.equal('thin');
        expect(style.scrollbarColor).not.to.equal('auto');
        expect(style.scrollbarColor).to.include('rgba(0, 0, 0, 0)');
      });
      cy.get('body').then(($body) => {
        $body[0].style.setProperty('--sd-scrollbar-thumb-color', 'rgb(90, 100, 110)');
      });
      cy.get('.sidebar-pane').should(
        'have.css',
        'scrollbar-color',
        'rgb(90, 100, 110) rgba(0, 0, 0, 0)',
      );
      cy.get('body').then(($body) => $body[0].style.removeProperty('--sd-scrollbar-thumb-color'));
      cy.get('.sidebar-pane')
        .scrollTo('bottom')
        .should(($sidebar) => {
          expect($sidebar[0].scrollTop).to.be.greaterThan(0);
        });
      cy.get('.sidebar-pane').scrollTo('top');
      cy.get('.demo-block')
        .first()
        .scrollIntoView()
        .within(() => {
          cy.get('.sd-btn-primary', { timeout: 60000 }).should('be.visible');
          cy.root()
            .should('have.css', 'border-radius', '14px')
            .and('not.have.css', 'box-shadow', 'none');
          cy.contains('button', '点阵').click().should('have.attr', 'aria-pressed', 'true');
          cy.get('.demo-block__preview')
            .should('have.css', 'background-image')
            .and('include', 'radial-gradient');
          cy.contains('button', '窄屏').click();
          cy.get('.demo-block__preview-content').should('have.css', 'width', '390px');
          cy.contains('button', '窄屏').click();
          cy.get('.demo-block__preview-content').should('have.css', 'max-width', '100%');
          cy.get('.demo-editor__button').should('have.css', 'min-height', '32px').click();
          cy.get('.demo-editor__panel').should('be.visible');
          cy.get('.demo-editor__button').click();
          cy.get('.demo-editor__panel').should('not.be.visible');
        });
      cy.scrollTo('top');
      cy.screenshot(`docs-style-${mode}`, { capture: 'viewport' });
    });
  }

  it('手机端保持正文可读，导航可打开', () => {
    cy.viewport(390, 844);
    cy.visit('/guides/start/');
    cy.get('h1').should('be.visible').and('have.css', 'font-size', '28px');
    cy.document().should((doc) => {
      expect(doc.documentElement.scrollWidth).to.be.at.most(390);
    });
    cy.get('.sl-menu-button').click();
    cy.get('.sidebar-content').should('be.visible');
    cy.contains('.sidebar-content a', '定制主题').click();
    cy.location('pathname').should('equal', '/guides/theme/');
    cy.screenshot('docs-style-mobile', { capture: 'viewport' });
  });
});
