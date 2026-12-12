import { pullPage, runSweep, sweepPage, Sweep, sweepThemeTune } from '@sdata/web-vue';

const view = {
  components: { Sweep },
  props: { duration: Number },
  data: () => ({ count: 0 }),
  template: `
    <Sweep :duration="duration" from="center" v-slot="{ run }">
      <button type="button" @click="run(() => count++, $event.currentTarget)">切换</button>
      <output>{{ count }}</output>
    </Sweep>
  `,
};

describe('Sweep', () => {
  for (const variant of [
    'wave',
    'band',
    'band ring',
    'band ring after layout shift',
    'band ring with explicit at',
    'wave ring',
    'wave ring with explicit at',
    'wave ring under keep',
  ] as const) {
    it(`${variant} 使用等待期间滚动后的容器位置，并保留控件原有的 inert`, () => {
      const look = variant.startsWith('wave') ? 'wave' : 'band';
      const ring = variant.includes('ring');
      const at = variant.endsWith('explicit at') ? { x: 88, y: 230 } : undefined;
      cy.mount({
        template: `
          <div data-scroller style="height: 560px; overflow: auto">
            <button type="button">触发</button>
            <div style="height: 380px"></div>
            <div data-scope inert style="width: 200px; height: 100px; margin: 20px">预览</div>
            <output>外部旧值</output>
            <div style="height: 1100px"></div>
          </div>
        `,
      });
      let running!: Promise<void>;
      let initial!: DOMRect;
      let current!: DOMRect;
      let finishWork!: () => void;
      const work = new Promise<void>((resolve) => {
        finishWork = resolve;
      });
      const expectBandAt = (bounds: () => DOMRect) => {
        cy.get<HTMLCanvasElement>('[data-sweep-band]').should(($canvas) => {
          const canvas = $canvas[0];
          const box = bounds();
          expect(canvas.style.clipPath).to.include(`inset(${box.top}px `);
          if (ring) {
            const gl = canvas.getContext('webgl')!;
            const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
            const origin = gl.getUniform(program, gl.getUniformLocation(program, 'uOrigin')!);
            const dpr = Math.min(2, canvas.ownerDocument.defaultView!.devicePixelRatio);
            expect(origin[0]).to.be.closeTo((at?.x ?? box.left + box.width / 2) * dpr, 0.01);
            expect(origin[1]).to.be.closeTo((at?.y ?? box.top + box.height / 2) * dpr, 0.01);
          }
        });
      };
      cy.get<HTMLElement>('[data-scope]').then(($scope) => {
        const target = $scope[0];
        const doc = target.ownerDocument;
        initial = target.getBoundingClientRect();
        running = runSweep(
          () => {
            doc.querySelector('output')!.textContent = '外部新值';
          },
          {
            target,
            work,
            keep: target,
            trigger: ring ? null : doc.querySelector('button'),
            ...(ring && { from: 'center', at }),
            ...(look === 'wave' && ring && variant !== 'wave ring under keep' && { under: null }),
            // Keep the wave program bound so the test can read its uniforms after drawing.
            tune:
              look === 'band'
                ? sweepThemeTune('dark')
                : { look, gather: 60, wave: { particleCount: 0 } },
            duration: 5000,
          },
        );
      });
      cy.get('[data-glass-gather]').should('exist');
      if (look === 'band') expectBandAt(() => initial);
      if (variant === 'band ring after layout shift') {
        cy.get<HTMLElement>('[data-scope]').then(($scope) => {
          $scope[0].style.position = 'relative';
          $scope[0].style.top = '-200px';
        });
        cy.get('[data-scroller]').its('0.scrollTop').should('eq', 0);
      } else {
        cy.get<HTMLElement>('[data-scroller]').then(
          ($scroller) =>
            new Promise<void>((resolve) => {
              const scroller = $scroller[0];
              scroller.addEventListener('scroll', () => resolve(), { once: true });
              scroller.scrollTop = 200;
            }),
        );
      }
      cy.get<HTMLElement>('[data-scope]').then(($scope) => {
        current = $scope[0].getBoundingClientRect();
        expect(current.top).to.equal(initial.top - 200);
      });
      if (look === 'band') expectBandAt(() => current);
      cy.get('output').should('have.text', '外部旧值');
      cy.then(() => finishWork());
      cy.get('output').should('have.text', '外部新值');
      if (look === 'band') expectBandAt(() => current);
      else if (ring) {
        cy.get<HTMLCanvasElement>('[data-sweep-band]').should(($canvas) => {
          const gl = $canvas[0].getContext('webgl2')!;
          const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
          const originX = gl.getUniformLocation(program, 'uF[0]');
          const originY = gl.getUniformLocation(program, 'uF[1]');
          expect(originX, '已绘制波前').not.to.equal(null);
          const size = gl.getUniform(program, gl.getUniformLocation(program, 'uSize')!);
          const x = gl.getUniform(program, originX!);
          const y = gl.getUniform(program, originY!);
          const win = $canvas[0].ownerDocument.defaultView!;
          expect((x / size[0]) * win.innerWidth).to.be.closeTo(
            at?.x ?? current.left + current.width / 2,
            0.01,
          );
          expect((y / size[1]) * win.innerHeight).to.be.closeTo(
            at?.y ?? current.top + current.height / 2,
            0.01,
          );
        });
      }
      cy.get('html').should(($html) => {
        const root = $html[0];
        expect(root).to.have.attr('data-sweep');
        const previous = root.ownerDocument.defaultView!.getComputedStyle(
          root,
          '::view-transition-old(root)',
        );
        if (variant === 'band') {
          expect(previous.maskImage).to.include('data:image/png');
          expect(previous.clipPath).to.equal(
            `polygon(${current.left}px ${current.top}px, ${current.right}px ${current.top}px, ${current.right}px ${current.bottom}px, ${current.left}px ${current.bottom}px)`,
          );
        } else {
          expect(previous.maskSize).to.equal(`${current.width}px ${current.height}px`);
          expect(previous.maskPosition).to.equal(`${current.left}px ${current.top}px`);
        }
      });
      cy.document().then((doc) => {
        doc.defaultView!.dispatchEvent(new Event('scroll'));
        expect(doc.querySelector('[data-sweep-band]')).to.equal(null);
      });
      cy.get('html').should('not.have.attr', 'data-sweep');
      cy.get('[data-scope]').should('have.attr', 'inert');
      cy.then({ timeout: 10000 }, () => running);
      cy.get('[data-scope]').should('have.attr', 'inert');
    });
  }

  for (const look of ['wave', 'band'] as const) {
    for (const [left, rotate] of [
      [220, 0],
      [160, 0],
      [145, 45],
    ] as const) {
      it(`${look} 将越界 keep 的旧画面裁剪在根快照内（left=${left}, rotate=${rotate}）`, () => {
        cy.mount({
          template: `
            <div style="position: relative; margin: 20px; height: 180px">
              <div data-scope style="width: 200px; height: 120px">预览</div>
              <button inert style="position: absolute; top: 40px; left: ${left}px;
                width: 80px; height: 32px; margin: 0; transform: rotate(${rotate}deg)">触发</button>
            </div>
          `,
        });
        const controller = new AbortController();
        let running!: Promise<void>;
        cy.get<HTMLElement>('[data-scope]').then(($scope) => {
          const target = $scope[0];
          const keep = target.parentElement!.querySelector('button')!;
          running = runSweep(
            () => {
              expect(keep.hasAttribute('data-sweep-kept')).to.equal(false);
              keep.remove();
            },
            {
              target,
              keep,
              from: 'center',
              tune: { look, gather: 60 },
              duration: 5000,
              signal: controller.signal,
            },
          );
        });
        cy.get('button').should('not.exist');
        cy.get('html').should(($html) => {
          const root = $html[0];
          const snapshot = root.ownerDocument.defaultView!.getComputedStyle(
            root,
            '::view-transition-old(root)',
          );
          expect(snapshot.maskSize).to.equal('200px 120px');
        });
        cy.then(() => {
          controller.abort();
          return running;
        });
        cy.get('html').should('not.have.attr', 'data-sweep');
      });
    }
  }

  it('保留更新回调设置的 inert，且不把焦点还给该控件', () => {
    cy.mount({ template: '<button>触发</button>' });
    cy.get<HTMLButtonElement>('button').then(($button) => {
      const keep = $button[0];
      keep.focus();
      return runSweep(
        () => {
          keep.inert = true;
        },
        { keep, duration: 500 },
      );
    });
    cy.get('button').should(($button) => {
      expect($button[0].inert).to.equal(true);
      expect($button[0].ownerDocument.activeElement).not.to.equal($button[0]);
    });
  });

  it('跳过后来受到跨域污染的 Canvas 并继续提交', () => {
    const imageUrl = 'http://sweep-image.test/picture.svg';
    cy.intercept(imageUrl, {
      headers: { 'content-type': 'image/svg+xml' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>',
    });
    cy.mount({
      template: '<button>触发</button><canvas width="40" height="40"/><output>0</output>',
    });
    cy.get<HTMLCanvasElement>('canvas').then(async ($canvas) => {
      const canvas = $canvas[0];
      const doc = canvas.ownerDocument;
      const ctx = canvas.getContext('2d')!;
      const keep = doc.querySelector('button')!;
      const output = doc.querySelector('output')!;
      const options = { keep, trigger: keep, duration: 500 };
      ctx.fillRect(0, 0, 40, 40);
      await runSweep(() => {
        output.textContent = '1';
      }, options);
      const image = doc.createElement('img');
      image.src = imageUrl;
      await image.decode();
      ctx.drawImage(image, 0, 0);
      expect(() => ctx.getImageData(0, 0, 1, 1)).to.throw('tainted');
      await runSweep(() => {
        output.textContent = '2';
      }, options);
    });
    cy.get('output').should('have.text', '2');
    cy.get('button').should('not.have.attr', 'inert');
  });

  for (const entry of ['runSweep', 'sweepPage'])
    it(`${entry} 等待任务时丢失 WebGL 上下文仍会提交一次`, () => {
      cy.mount({ template: '<button>触发</button><output>0</output>' });
      const work = Promise.withResolvers<void>();
      let running!: Promise<void>;
      cy.get<HTMLButtonElement>('button').then(($button) => {
        const keep = $button[0];
        const output = keep.ownerDocument.querySelector('output')!;
        const change = () => {
          output.textContent = String(Number(output.textContent) + 1);
        };
        const options = { keep, tune: { look: 'band' as const }, work: work.promise };
        if (entry === 'runSweep') running = runSweep(change, options);
        else {
          const finished = Promise.withResolvers<void>();
          expect(
            sweepPage({ ...options, at: { x: 40, y: 40 }, change, onFinish: finished.resolve }),
          ).to.equal(true);
          running = finished.promise;
        }
      });
      cy.get<HTMLCanvasElement>('[data-sweep-band]').then(($canvas) => {
        $canvas[0].getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext();
      });
      cy.get('[data-sweep-band]').should('not.exist');
      cy.get('output').should('have.text', '0');
      cy.then(() => {
        work.resolve();
        return running;
      });
      cy.get('output').should('have.text', '1');
      cy.get('button').should('not.have.attr', 'inert');
    });

  for (const detached of [false, true]) {
    it(`较新的调用等待${detached ? '已开始的嵌套 change' : '旧 change'} 完成，即使动画已清理`, () => {
      cy.mount({ template: '<output>0</output>' });
      const commit = Promise.withResolvers<void>();
      let older!: Promise<void>;
      let newer!: Promise<void>;
      cy.get('output').then(($output) => {
        const output = $output[0];
        const started = Promise.withResolvers<void>();
        const write = async () => {
          output.textContent = '旧更新已开始';
          started.resolve();
          await commit.promise;
          output.textContent = '旧值';
        };
        older = runSweep(
          detached
            ? async (runNested) => {
                void runNested(write);
                await started.promise;
              }
            : write,
          { tune: { look: 'band', gather: 60 }, duration: 1000 },
        );
      });
      cy.get('output')
        .should('have.text', '旧更新已开始')
        .then(($output) => {
          newer = runSweep(
            () => {
              $output[0].textContent = '新值';
            },
            { duration: 0 },
          );
        });
      cy.get('[data-sweep-band]').should('not.exist');
      cy.get('output').should('have.text', '旧更新已开始');
      cy.then(() => {
        commit.resolve();
        return Promise.all([older, newer]);
      });
      cy.get('output').should('have.text', '新值');
    });
  }

  it('动画提交可以在 await 后等待内层更新', () => {
    cy.mount({ template: '<output>0</output>' });
    cy.get('output').then(($output) =>
      runSweep(
        async (runNested) => {
          await Promise.resolve();
          await runNested(() => {
            $output[0].textContent = '1';
          });
          await runNested(
            () => {
              $output[0].textContent += '2';
            },
            { duration: 0 },
          );
        },
        { tune: { look: 'band' }, duration: 500 },
      ),
    );
    cy.get('output').should('have.text', '12');
  });

  it('组件属性把原点、调校、色板和等待任务交给原版渲染器', () => {
    let finishWork!: () => void;
    const work = new Promise<void>((resolve) => {
      finishWork = resolve;
    });
    cy.mount({
      components: { Sweep },
      data: () => ({ count: 0, work, finished: false }),
      template: `
        <Sweep :at="{ x: 88, y: 66 }" :colors="null" :work="work"
          :tune="{ look: 'band', from: 'right', gather: 100, run: 1000 }"
          ref="sweep" @change="count++" @finish="finished = true">
          <button @click="$refs.sweep.run($event.currentTarget)">播放</button>
          <output :data-finished="finished">{{ count }}</output>
        </Sweep>
      `,
    });
    cy.contains('button', '播放').click();
    cy.get<HTMLCanvasElement>('[data-sweep-band]').should(($canvas) => {
      const canvas = $canvas[0];
      const gl = canvas.getContext('webgl')!;
      const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
      const dpr = Math.min(2, canvas.ownerDocument.defaultView!.devicePixelRatio);
      expect(gl.getUniform(program, gl.getUniformLocation(program, 'uFrom')!)).to.equal(3);
      expect(gl.getUniform(program, gl.getUniformLocation(program, 'uStops')!)).to.equal(0);
      expect(
        Array.from(gl.getUniform(program, gl.getUniformLocation(program, 'uOrigin')!)),
      ).to.deep.equal([88 * dpr, 66 * dpr]);
    });
    cy.get('output').should('have.text', '0');
    cy.then(() => finishWork());
    cy.get('output').should('have.text', '1');
    cy.get('output').should('have.attr', 'data-finished', 'true');
    cy.get('[data-sweep-band]').should('not.exist');
  });

  it('立即更新并保留触发控件的焦点', () => {
    cy.mount(view, { props: { duration: 0 } });
    cy.contains('button', '切换').click().should('have.focus');
    cy.get('output').should('have.text', '1');
    cy.get('[data-sweep-band]').should('not.exist');
  });

  it('先绘制点击后的真实形变，再切换并播放 WebGL2 折射波', () => {
    cy.mount(view, { props: { duration: 5000 } });
    cy.contains('button', '切换').click();
    cy.get('[data-glass-gather]')
      .should('have.css', 'clip-path')
      .and('match', /^inset/);
    cy.get('output').should('have.text', '0');
    cy.get('output', { timeout: 10000 }).should('have.text', '1');
    cy.get('[data-sweep-band]').should(($canvas) => {
      expect(($canvas[0] as HTMLCanvasElement).getContext('webgl2')).not.to.equal(null);
    });
    cy.document().then((doc) => {
      doc.defaultView!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    });
    cy.get('html').should('not.have.attr', 'data-sweep');
    cy.get('[data-sweep-band]', { timeout: 10000 }).should('not.exist');
  });

  it('卸载时撤掉形变图层并取消未提交的变更', () => {
    cy.mount(view, { props: { duration: 5000 } }).then(({ wrapper }) => {
      cy.contains('button', '切换').click();
      cy.get('[data-glass-gather]').should('exist');
      cy.get('output').should('have.text', '0');
      cy.then(() => wrapper.unmount());
      cy.get('[data-glass-gather]').should('not.exist');
      cy.get('[data-sweep-band]').should('not.exist');
    });
  });

  it('拖拽时绘制原版的形变图层，释放绑定时撤掉图层', () => {
    cy.mount({ template: '<input type="range" role="slider" aria-valuenow="0" />' });
    let stop = () => {};
    cy.get('input').then(($slider) => {
      const slider = $slider[0];
      stop = pullPage(slider, 'center');
      slider.dispatchEvent(new PointerEvent('pointerdown'));
      slider.setAttribute('aria-valuenow', '75');
    });
    cy.get<HTMLCanvasElement>('[data-glass-gather]').should(($canvas) => {
      const gl = $canvas[0].getContext('webgl2')!;
      const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
      expect(gl.getUniform(program, gl.getUniformLocation(program, 'uGather')!)).to.be.greaterThan(
        0,
      );
    });
    cy.then(() => stop());
    cy.get('[data-glass-gather]').should('not.exist');
  });

  it('没有 View Transitions 时仍更新内容', () => {
    cy.document().then((doc) => {
      cy.stub(doc, 'startViewTransition').value(undefined);
    });
    cy.mount(view);
    cy.contains('button', '切换').click();
    cy.get('output').should('have.text', '1');
    cy.get('[data-sweep-band]').should('not.exist');
  });

  it('系统要求减少动态效果时直接更新', () => {
    cy.window().then((win) => {
      const matchMedia = win.matchMedia.bind(win);
      cy.stub(win, 'matchMedia').callsFake((query: string) =>
        matchMedia(query === '(prefers-reduced-motion: reduce)' ? 'all' : query),
      );
    });
    cy.mount(view);
    cy.contains('button', '切换').click();
    cy.get('output').should('have.text', '1');
    cy.get('[data-sweep-band]').should('not.exist');
  });
});
