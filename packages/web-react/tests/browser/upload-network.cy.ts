describe('React Upload real XHR transport', () => {
  const waitForRequest = (count = 1, remaining = 40): void => {
    cy.request('http://127.0.0.1:5192/state').then((response) => {
      if (response.body.length >= count || remaining === 0) {
        expect(response.body).to.have.length(count);
        return;
      }
      cy.wait(50).then(() => waitForRequest(count, remaining - 1));
    });
  };
  beforeEach(() => cy.request('http://127.0.0.1:5192/reset'));
  const file = () =>
    cy
      .get('[data-ready=true] file-pond')
      .shadow()
      .find('input[type="file"]')
      .selectFile(
        {
          contents: Cypress.Buffer.from('actual upload body'),
          fileName: 'network.txt',
          mimeType: 'text/plain',
        },
        { force: true },
      );
  const rows = () => cy.get('[part~=file-item]', { includeShadowDom: true });
  for (const action of ['clear', 'reset']) {
    it(`clears an unmounted controlled file at zero capacity via ${action}`, () => {
      cy.visit('/upload-root.html?real&dynamic&controlled&empty&zero');
      cy.contains('Replace and submit').click();
      cy.get('[data-files]').should('have.text', 'new.txt');
      cy.get('file-pond').its('0.currentEntries').should('be.empty');
      if (action === 'reset') cy.get('form').then(([form]) => form!.reset());
      else cy.contains('Clear').click();
      cy.get('[data-files]').should('be.empty');
      cy.get('[data-changes]').should('have.text', '1');
      cy.contains('Shrink').click();
      cy.contains('Expand').should('exist');
      cy.get('file-pond').its('0.currentEntries').should('be.empty');
      waitForRequest(0);
    });
  }
  for (const change of ['server', 'manualOnUnlock', 'disconnectOnUnlock']) {
    it(`uses committed options when unlocking a fieldset with ${change}`, () => {
      cy.visit('/upload-root.html?real&dynamic&fixed&fieldset&locked&slow&' + change);
      cy.get('file-pond')
        .its('0.currentEntries.0.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      cy.contains('Rename').click();
      cy.get('fieldset').should('not.be.disabled');
      if (change === 'manualOnUnlock') {
        cy.get('file-pond')
          .its('0.currentEntries.0.extensionState.UploadStore.status.code')
          .should('equal', 'STORE_READY');
        waitForRequest(0);
        cy.contains('Submit').click();
      }
      if (change === 'disconnectOnUnlock') {
        waitForRequest(0);
        cy.contains('Connect').click();
      }
      waitForRequest(1);
      cy.request('http://127.0.0.1:5192/state').then(({ body }) => {
        expect(body[0].path).to.equal('/upload');
        expect(body[0].body).to.include('name="after"');
      });
    });
  }
  it('defers automatic uploads inside an initially disabled fieldset', () => {
    cy.visit('/upload-root.html?real&dynamic&fixed&fieldset&locked');
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    waitForRequest(0);
    cy.get('fieldset').invoke('prop', 'disabled', false);
    waitForRequest(1);
  });
  it('guards keyboard and ref actions until both disabled sources are cleared', () => {
    cy.visit('/upload-root.html?real&dynamic&fixed&manual&fieldset');
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    cy.get('fieldset').invoke('prop', 'disabled', true);
    cy.contains('Allow text').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.text', 'After picker');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.contains('Submit').click();
    cy.contains('Clear').click();
    cy.get('[data-changes]').should('have.text', '0');
    cy.contains('Pause queue').click();
    cy.get('fieldset').invoke('prop', 'disabled', false);
    cy.contains('Submit').click();
    cy.contains('Resume queue').click();
    cy.get('file-pond').should('not.have.attr', 'inert');
    waitForRequest(0);
    cy.contains('Submit').click();
    waitForRequest(1);
  });
  for (const action of ['remove', 'reset']) {
    it(`coalesces a nested clear during controlled ${action}`, () => {
      cy.visit('/upload-root.html?real&dynamic&manual&controlled&cascade');
      cy.get('[data-ready=true] file-pond', { timeout: 10000 })
        .its('0.currentEntries.1.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      if (action === 'reset') cy.get('form').then(([form]) => form!.reset());
      else
        rows()
          .contains('one.txt')
          .closest('[part~=file-item]')
          .find('button[title="删除"]')
          .click();
      cy.get('file-pond').its('0.currentEntries').should('be.empty');
      cy.get('[data-log]').should('have.text', 'remove:one.txt,remove:two.txt,change:0');
      waitForRequest(0);
    });
  }
  for (const action of ['clear', 'reset']) {
    it(`releases pending removal state when the parent drops control during ${action}`, () => {
      cy.visit('/upload-root.html?real&dynamic&fixed&manual&release');
      cy.get('file-pond')
        .its('0.currentEntries.0.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      if (action === 'reset') cy.get('form').then(([form]) => form!.reset());
      else cy.contains('Clear').click();
      cy.get('[data-changes]').should('have.text', '1');
      file();
      cy.get('[data-changes]').should('have.text', '2');
      cy.get('output').should('contain.text', 'network.txt').and('contain.text', 'one.txt');
      cy.contains('Submit').click();
      waitForRequest(2);
      cy.get('form').should(([form]) => expect(form!.checkValidity()).to.equal(true));
      cy.contains('Clear').click();
      cy.get('[data-changes]').should('have.text', '3');
      file();
      cy.get('[data-changes]').should('have.text', '4');
    });
  }
  it('clears a reported error when disabled and reports again only on demand', () => {
    cy.visit('/upload-root.html?real&dynamic&fixed&manual');
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    const report = () =>
      cy.get('form').then(([form]) => expect(form!.reportValidity()).to.equal(false));
    report();
    cy.get('sd-upload-field').should('contain.text', '仍有文件未上传');
    cy.contains('Pause queue').click();
    cy.get('form').should(([form]) => expect(form!.checkValidity()).to.equal(true));
    cy.get('sd-upload-field').should('be.empty');
    cy.contains('Resume queue').click();
    cy.get('sd-upload-field').should('be.empty');
    report();
    cy.get('sd-upload-field').should('contain.text', '仍有文件未上传');
  });
  for (const count of [1, 2]) {
    it(`honors controlled clear from onAdd for ${count} files`, () => {
      cy.visit('/upload-root.html?real&dynamic&controlled&empty&clearOnAdd');
      cy.get('[data-ready=true] file-pond', { timeout: 10000 })
        .shadow()
        .find('input')
        .selectFile(
          Array.from({ length: count }, (_, i) => ({
            fileName: i + '.txt',
            mimeType: 'text/plain',
            contents: Cypress.Buffer.from('x'),
          })),
          { force: true },
        );
      cy.get('[data-changes]').should('have.text', '1');
      cy.get('[data-files]').should('be.empty');
      cy.get('file-pond').its('0.currentEntries').should('be.empty');
      waitForRequest(0);
    });
  }
  it('excludes rejected local files from native FormData', () => {
    cy.visit('/upload-root.html?dynamic&controlled&fixed&local');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .selectFile(
        { fileName: 'wrong.pdf', mimeType: 'application/pdf', contents: Cypress.Buffer.from('x') },
        { force: true },
      );
    cy.get('[data-errors]').should('contain.text', 'VALIDATION');
    cy.get('form').should(([form]) => {
      expect(form!.checkValidity()).to.equal(false);
      const files = new FormData(form).getAll('document') as File[];
      expect(files.map((file) => file.name)).to.deep.equal(['one.txt']);
    });
  });
  it('excludes an uploaded value while its file fails revalidation', () => {
    cy.visit('/upload-root.html?real&dynamic&fixed');
    cy.get('output').should('have.text', 'success:one.txt');
    cy.contains('Reject text').click();
    cy.get('[data-errors]').should('contain.text', 'VALIDATION');
    cy.get('form').should(([form]) => {
      expect(form!.checkValidity()).to.equal(false);
      expect(new FormData(form).getAll('document')).to.have.length(0);
    });
    cy.contains('Allow text').click();
    cy.get('form').should(([form]) =>
      expect(new FormData(form).getAll('document')).to.have.length(1),
    );
    waitForRequest(1);
  });
  for (const hidden of [true, false]) {
    it(`locates a pending upload on native validation (hidden=${hidden})`, () => {
      cy.visit(`/upload-root.html?real&dynamic&fixed&manual&${hidden ? 'replace&hidden' : ''}`);
      cy.get('file-pond')
        .its('0.currentEntries.0.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      cy.get('form').then(([form]) => {
        if (hidden) form!.requestSubmit();
        else expect(form!.reportValidity()).to.equal(false);
      });
      if (hidden) cy.focused().should('have.text', 'Pick');
      else
        cy.document().should((doc) => expect(doc.activeElement?.localName).to.equal('file-pond'));
      cy.get('sd-upload-field').should('be.visible').and('contain.text', '仍有文件未上传');
      cy.contains('Submit').click();
      cy.get('output').should('have.text', 'success:one.txt');
      cy.get('sd-upload-field').should('be.empty');
    });
  }
  it('removes the selected occurrence even with an invalid row before it', () => {
    cy.visit('/upload-root.html?real&controlled&dynamic&manual');
    cy.get('[data-ready=true] file-pond', { timeout: 10000 })
      .shadow()
      .find('input')
      .selectFile(
        { fileName: 'wrong.pdf', mimeType: 'application/pdf', contents: Cypress.Buffer.from('x') },
        { force: true },
      );
    cy.get('[data-errors]').should('contain.text', 'VALIDATION');
    rows().contains('one.txt').closest('[part~=file-item]').find('button[title="删除"]').click();
    cy.get('[data-files]').should('have.text', 'two.txt');
  });
  it('keeps the untouched duplicate when an invalid row precedes both occurrences', () => {
    cy.visit('/upload-root.html?real&controlled&repeat&dynamic&manual');
    cy.get('file-pond').its('0.currentEntries.1.id').as('second', { type: 'static' });
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .selectFile(
        {
          fileName: 'wrong.pdf',
          mimeType: 'application/pdf',
          contents: Cypress.Buffer.from('wrong'),
        },
        { force: true },
      );
    cy.get('[data-errors]').should('contain.text', 'VALIDATION');
    rows().filter(':contains("one.txt")').first().find('button[title="删除"]').click();
    cy.get('[data-files]').should('have.text', 'one.txt');
    cy.get('@second').then((id) =>
      cy.get('file-pond').its('0.currentEntries.0.id').should('equal', id),
    );
  });
  for (const rule of ['Reject text', 'Zero size']) {
    it(`blocks invalid row actions after ${rule}`, () => {
      cy.visit('/upload-root.html?real&manual&dynamic');
      file();
      cy.get('output').should('have.text', 'network.txt');
      cy.contains(rule).click();
      cy.get('[data-errors]').should('contain.text', 'VALIDATION');
      const button = () => rows().find('button[title="上传"]');
      button().click();
      button().focus();
      cy.press(Cypress.Keyboard.Keys.ENTER);
      cy.get('file-pond')
        .its('0.currentEntries.0.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      waitForRequest(0);
    });
  }
  describe('decimal size limits', () => {
    const locale = (value: string) =>
      cy.then(() =>
        Cypress.automation('remote:debugger:protocol', {
          command: 'Emulation.setLocaleOverride',
          params: { locale: value },
        }),
      );
    afterEach(() => {
      locale('');
    });
    for (const language of ['en-US', 'de-DE']) {
      it(`enforces 1.5MB in ${language}`, () => {
        locale(language);
        cy.visit('/upload-root.html?real&dynamic&size=1.5MB');
        cy.window().then((win) =>
          expect(new win.Intl.NumberFormat().resolvedOptions().locale).to.equal(language),
        );
        cy.get('[data-ready=true] file-pond')
          .shadow()
          .find('input')
          .selectFile(
            {
              fileName: 'large.txt',
              mimeType: 'text/plain',
              contents: Cypress.Buffer.alloc(2000000),
            },
            { force: true },
          );
        cy.get('[data-errors]').should('have.text', 'VALIDATION_INVALID');
        waitForRequest(0);
      });
    }
  });
  it('retains the queued target through failed and restored validation', () => {
    cy.visit('/upload-root.html?real&dynamic&fixed&batch&slow');
    waitForRequest(4);
    cy.contains('Reject text').click();
    cy.get('file-pond')
      .its('0.currentEntries.4.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_INVALID');
    cy.contains('Rename').click();
    cy.request('http://127.0.0.1:5192/release');
    cy.get('file-pond').its('0.currentEntries.3.state.value').should('exist');
    waitForRequest(4);
    cy.contains('Allow text').click();
    waitForRequest(5);
    cy.request('http://127.0.0.1:5192/release');
    cy.request('http://127.0.0.1:5192/state').then(({ body }) =>
      expect(body[4].path).to.equal('/slow'),
    );
  });
  for (const method of ['auto', 'row']) {
    it(`retains the queued ${method} request target`, () => {
      cy.visit(
        `/upload-root.html?real&dynamic&controlled&batch&slow&${method === 'row' ? 'manual' : ''}`,
      );
      if (method === 'row')
        for (let i = 0; i < 5; i++) rows().eq(i).find('button[title="上传"]').click();
      waitForRequest(4);
      cy.get('file-pond')
        .its('0.currentEntries.4.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_QUEUED');
      cy.contains('Rename').click();
      cy.request('http://127.0.0.1:5192/release');
      waitForRequest(5);
      cy.request('http://127.0.0.1:5192/release');
      cy.request('http://127.0.0.1:5192/state').then(({ body }) => {
        expect(body[4].path).to.equal('/slow');
        expect(body[4].body).to.include('name="document"');
      });
    });
  }
  for (const stage of ['slow', 'complete']) {
    it(`preserves a declined native reset during ${stage}`, () => {
      cy.visit(`/upload-root.html?real&fixed&dynamic&${stage}`);
      waitForRequest(1);
      if (stage === 'complete') cy.get('output').should('have.text', 'success:one.txt');
      cy.get('file-pond').its('0.currentEntries.0.id').as('original', { type: 'static' });
      cy.get('form').then(([form]) => form!.reset());
      cy.get('[data-changes]').should('have.text', '1');
      cy.get('@original').then((id) =>
        cy.get('file-pond').its('0.currentEntries.0.id').should('equal', id),
      );
      cy.request('http://127.0.0.1:5192/release');
      cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
      waitForRequest(1);
    });
  }
  for (const event of ['submitChange', 'submitAdd']) {
    for (const initial of ['empty', 'fixed']) {
      it(`submits the accepted selection from ${event} with ${initial}`, () => {
        cy.visit(`/upload-root.html?real&controlled&manual&dynamic&${event}&${initial}`);
        file();
        waitForRequest(initial === 'empty' ? 1 : 2);
        cy.request('http://127.0.0.1:5192/state').then(({ body }) =>
          expect(JSON.stringify(body)).to.include('network.txt'),
        );
      });
    }
  }
  it('excludes hidden validation failures from the native form', () => {
    cy.visit('/upload-root.html?real&local&dynamic&manual&mixed');
    cy.get('[data-errors]').should('contain.text', 'VALIDATION');
    cy.get('form').should(([form]) => expect(form!.checkValidity()).to.equal(false));
    cy.contains('Shrink').click();
    cy.get('form').should(([form]) => {
      expect(form!.checkValidity()).to.equal(true);
      expect(new FormData(form).getAll('document')).to.have.length(1);
    });
    cy.contains('Expand').click();
    cy.get('form').should(([form]) => expect(form!.checkValidity()).to.equal(false));
  });
  it('drops a rejected controlled submission from onAdd', () => {
    cy.visit('/upload-root.html?real&empty&fixed&dynamic&manual&submitAdd');
    file();
    cy.get('[data-changes]').should('have.text', '1');
    cy.get('file-pond').its('0.currentEntries').should('be.empty');
    waitForRequest(0);
  });
  for (const kind of ['local', 'stored']) {
    for (const shrink of ['Shrink', 'Single']) {
      it(`projects visible ${kind} values and updated names on ${shrink}`, () => {
        cy.visit(`/upload-root.html?real&controlled&manual&dynamic&${kind}`);
        cy.get('file-pond')
          .its('0.currentEntries.1.extensionState.UploadAcceptValidator.status.code')
          .should('equal', 'VALIDATION_COMPLETE');
        cy.contains(shrink).click();
        if (kind === 'stored') {
          cy.get('form').should(([form]) => expect(form!.checkValidity()).to.equal(false));
          cy.contains('Submit').click();
          cy.get('output').should('have.text', 'success:one.txt');
        }
        cy.contains('Rename').click();
        cy.get('form').should(([form]) => {
          const data = new FormData(form);
          expect(data.has('document')).to.equal(false);
          expect(data.getAll('after')).to.have.length(1);
          expect(form!.checkValidity()).to.equal(true);
        });
      });
    }
  }
  it('skips disabled file actions in the keyboard tab order', () => {
    cy.visit('/upload-root.html?real&dynamic&controlled&manual');
    cy.contains('Disable and validate').click();
    cy.get('file-pond').should('have.attr', 'disabled');
    cy.contains('Allow text').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.text', 'After picker');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get('[data-changes]').should('have.text', '0');
    cy.request('http://127.0.0.1:5192/state').its('body').should('be.empty');
  });
  it('does not emit an intermediate selection when clearing and switching to single', () => {
    cy.visit('/upload-root.html?real&dynamic&controlled');
    waitForRequest(2);
    cy.contains('Reset single').click();
    cy.get('file-pond').its('0.currentEntries').should('be.empty');
    cy.get('[data-files]').should('be.empty');
    cy.get('[data-changes]').should('have.text', '0');
    waitForRequest(2);
  });
  for (const mode of ['slow', 'error', 'cancel']) {
    it(`keeps ${mode} uploads intact across capacity changes`, () => {
      cy.visit(
        '/upload-root.html?real&dynamic&controlled&' + (mode === 'error' ? 'error' : 'slow'),
      );
      waitForRequest(2);
      if (mode === 'cancel') rows().last().find('button[title="中止"]').click();
      const status =
        mode === 'error' ? 'STORE_ERROR' : mode === 'cancel' ? 'STORE_ABORT' : 'STORE_BUSY';
      const check = () =>
        cy
          .get('file-pond')
          .its('0.currentEntries.1.extensionState.UploadStore.status.code')
          .should('equal', status);
      check();
      cy.contains('Shrink').click();
      rows().should('have.length', 1);
      cy.contains('Expand').click();
      rows().should('have.length', 2);
      check();
      cy.request('http://127.0.0.1:5192/release');
      if (mode === 'slow')
        cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
      waitForRequest(2);
    });
  }
  it('removes only the requested occurrence from the full controlled list', () => {
    cy.visit('/upload-root.html?real&dynamic&controlled&three');
    waitForRequest(3);
    cy.contains('Limit two').click();
    rows().should('have.length', 2).first().find('button[title="删除"]').click();
    cy.get('[data-files]').should('have.text', 'two.txt,three.txt');
    cy.contains('three.txt', { includeShadowDom: true }).should('be.visible');
    waitForRequest(3);
  });
  it('cannot queue manual work without a server', () => {
    cy.visit('/upload-root.html?real&dynamic&manual');
    file();
    cy.get('button[title="上传"]', { includeShadowDom: true }).should('exist');
    cy.contains('Disconnect').click();
    cy.get('button[title="上传"]', { includeShadowDom: true }).should('not.exist');
    cy.contains('Connect').click();
    cy.get('button[title="上传"]', { includeShadowDom: true }).should('exist');
    cy.request('http://127.0.0.1:5192/state').its('body').should('be.empty');
  });
  for (const [pause, resume] of [
    ['fieldset', 'fieldset'],
    ['Pause queue', 'Resume queue'],
    ['Disconnect', 'Connect'],
    ['Shrink', 'Expand'],
  ] as const) {
    it(`resumes submitted work after ${pause} without a second submit`, () => {
      cy.visit('/upload-root.html?real&dynamic&controlled&slow&manual&batch&fieldset');
      cy.get('file-pond')
        .its('0.currentEntries.4.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      cy.contains('Submit').click();
      waitForRequest(4);
      cy.get('file-pond')
        .its('0.currentEntries.4.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_QUEUED');
      if (pause === 'fieldset') cy.get('fieldset').invoke('prop', 'disabled', true);
      else cy.contains(pause).click();
      cy.request('http://127.0.0.1:5192/release');
      cy.get('file-pond').its('0.currentEntries.3.state.value').should('exist');
      cy.get('file-pond')
        .its('0.currentEntries.4.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      waitForRequest(4);
      if (resume === 'fieldset') {
        cy.contains('Rename').click();
        cy.get('fieldset').invoke('prop', 'disabled', false);
      } else cy.contains(resume).click();
      waitForRequest(5);
      cy.request('http://127.0.0.1:5192/state').then(({ body }) => {
        expect(body[4].path).to.equal('/slow');
        expect(body[4].body).to.include('name="document"');
      });
      cy.request('http://127.0.0.1:5192/release');
      cy.get('file-pond').its('0.currentEntries.4.state.value').should('exist');
    });
  }
  for (const controlled of [true, false]) {
    it(`keeps duplicate request identities when removal is ${controlled ? 'accepted' : 'declined'}`, () => {
      cy.visit(
        '/upload-root.html?real&slow&dynamic&repeat&' + (controlled ? 'controlled' : 'fixed'),
      );
      waitForRequest(2);
      cy.get('file-pond').its('0.currentEntries.0.id').as('firstId', { type: 'static' });
      cy.get('file-pond').its('0.currentEntries.1.id').as('secondId', { type: 'static' });
      cy.contains('Shrink').click();
      rows().should('have.length', 1).find('button[title="删除"]').click();
      cy.get('[data-changes]').should('have.text', '1');
      cy.get(controlled ? '@secondId' : '@firstId').then((id) =>
        cy.get('file-pond').its('0.currentEntries.0.id').should('equal', id),
      );
      cy.request('http://127.0.0.1:5192/release');
      cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
      waitForRequest(2);
    });
  }
  for (const pause of ['disable', 'shrink']) {
    it(`blocks pending dispatch when submit and ${pause} happen synchronously`, () => {
      cy.visit('/upload-root.html?real&dynamic&controlled&slow&manual&batch');
      const status = (index: number) =>
        cy.get('file-pond').its(`0.currentEntries.${index}.extensionState.UploadStore.status.code`);
      status(4).should('equal', 'STORE_READY');
      cy.contains(`Submit and ${pause}`).click();
      if (pause === 'shrink') waitForRequest(1);
      else cy.get('file-pond').should('have.attr', 'disabled');
      status(4).should('equal', 'STORE_READY');
      cy.request('http://127.0.0.1:5192/state')
        .its('body')
        .should('have.length', pause === 'disable' ? 0 : 1);
      cy.contains(pause === 'disable' ? 'Resume queue' : 'Expand').click();
      waitForRequest(4);
      cy.request('http://127.0.0.1:5192/release');
      waitForRequest(5);
      cy.request('http://127.0.0.1:5192/release');
      status(4).should('equal', 'STORE_COMPLETE');
    });
  }
  it('replaces only the visible selection and keeps the uploaded tail', () => {
    cy.visit('/upload-root.html?real&dynamic&controlled&replace');
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
    cy.get('file-pond').its('0.currentEntries.1.id').as('tail', { type: 'static' });
    cy.contains('Toggle replacement').click();
    cy.get('file-pond').should('not.be.visible');
    cy.get('file-pond')
      .shadow()
      .find('input')
      .then(([input]) => {
        cy.stub(input!, 'click');
      });
    cy.contains('Pick').click();
    file();
    cy.get('[data-files]').should('have.text', 'network.txt,two.txt');
    cy.contains('Toggle replacement').click();
    cy.get('output').should('have.text', 'success:network.txt');
    cy.get('@tail').then((id) =>
      cy.get('file-pond').its('0.currentEntries.1.id').should('equal', id),
    );
    waitForRequest(3);
  });
  it('resumes only the queued file after reconnecting the server', () => {
    cy.visit('/upload-root.html?real&slow&dynamic');
    cy.get('[data-ready=true] file-pond')
      .shadow()
      .find('input')
      .selectFile(
        Array.from({ length: 5 }, (_, i) => ({
          fileName: `file-${i}.txt`,
          contents: Cypress.Buffer.from('x'),
          mimeType: 'text/plain',
        })),
        { force: true },
      );
    waitForRequest(4);
    cy.contains('Disconnect').click();
    cy.request('http://127.0.0.1:5192/release');
    cy.get('file-pond')
      .its('0.currentEntries')
      .should((entries) => {
        expect(
          entries.filter((entry: { state: { value?: string } }) => entry.state.value),
        ).to.have.length(4);
      });
    cy.contains('Connect').click();
    waitForRequest(5);
    cy.request('http://127.0.0.1:5192/release');
    cy.get('file-pond')
      .its('0.currentEntries')
      .should((entries) => {
        expect(
          entries.filter((entry: { state: { value?: string } }) => entry.state.value),
        ).to.have.length(5);
      });
  });
  for (const restore of [true, false]) {
    it(
      restore
        ? 'keeps an active XHR through revalidation'
        : 'reports success while the file is invalid',
      () => {
        cy.visit('/upload-root.html?real&slow&dynamic');
        file();
        waitForRequest();
        cy.contains('Reject text').click();
        cy.get('file-pond')
          .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
          .should('equal', 'VALIDATION_INVALID');
        if (restore) {
          cy.contains('Allow text').click();
          cy.get('file-pond')
            .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
            .should('equal', 'VALIDATION_COMPLETE');
        }
        cy.request('http://127.0.0.1:5192/release');
        cy.get('output').should('have.text', 'success:network.txt');
        cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 1);
      },
    );
  }
  for (const pause of ['disable', 'shrink']) {
    it(`pauses failed retries on synchronous ${pause}`, () => {
      cy.visit('/upload-root.html?real&dynamic&controlled&manual&slow');
      cy.get('file-pond')
        .its('0.currentEntries.1.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      cy.contains('Submit').click();
      waitForRequest(2);
      cy.request('http://127.0.0.1:5192/reject');
      cy.get('[data-errors]').should('have.text', 'STORE_ERROR,STORE_ERROR');
      cy.contains(`Submit and ${pause}`).click();
      cy.get('file-pond')
        .its('0.currentEntries.1.extensionState.UploadStore.status.code')
        .should('equal', 'STORE_READY');
      waitForRequest(pause === 'disable' ? 2 : 3);
      cy.contains(pause === 'disable' ? 'Resume queue' : 'Expand').click();
      waitForRequest(4);
      cy.request('http://127.0.0.1:5192/release');
      cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
    });
  }
  it('pauses a failed row retry waiting for a free connection', () => {
    cy.visit('/upload-root.html?real&dynamic&controlled&manual&slow&batch');
    const retry = () => rows().eq(4).find('button[title="上传"]').click();
    retry();
    waitForRequest(1);
    cy.request('http://127.0.0.1:5192/reject');
    cy.get('[data-errors]').should('have.text', 'STORE_ERROR');
    for (let i = 0; i < 4; i++) rows().eq(i).find('button[title="上传"]').click();
    waitForRequest(5);
    retry();
    cy.get('file-pond').its('0.currentEntries.4.state.store').should('equal', true);
    cy.contains('Pause queue').click();
    cy.request('http://127.0.0.1:5192/release');
    cy.get('file-pond').its('0.currentEntries.3.state.value').should('exist');
    cy.get('file-pond')
      .its('0.currentEntries.4.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    waitForRequest(5);
    cy.contains('Resume queue').click();
    waitForRequest(6);
    cy.request('http://127.0.0.1:5192/release');
    cy.get('file-pond').its('0.currentEntries.4.state.value').should('exist');
  });
  for (const initial of ['empty', 'fixed']) {
    it(`submits only the new file to the new server from a layout effect (${initial})`, () => {
      cy.visit(`/upload-root.html?real&controlled&dynamic&manual&slow&${initial}`);
      cy.get('[data-ready=true] file-pond').should('exist');
      if (initial === 'fixed')
        cy.get('file-pond')
          .its('0.currentEntries.0.extensionState.UploadStore.status.code')
          .should('equal', 'STORE_READY');
      cy.contains('Replace and submit').click();
      waitForRequest(1);
      cy.request('http://127.0.0.1:5192/state').then(({ body }) => {
        expect(body[0].path).to.equal('/upload');
        expect(body[0].body).to.include('filename="new.txt"').and.include('new body');
      });
      cy.get('output').should('have.text', 'success:new.txt');
      waitForRequest(1);
    });
  }
  for (const result of ['error', 'abort']) {
    it(`retains a submitted retry during revalidation after ${result}`, () => {
      cy.visit('/upload-root.html?real&dynamic&manual&slow');
      file();
      cy.get('output').should('have.text', 'network.txt');
      cy.contains('Submit').click();
      waitForRequest(1);
      if (result === 'error') cy.request('http://127.0.0.1:5192/reject');
      else rows().find('button[title="中止"]').click();
      cy.get('output').should('have.text', `${result}:network.txt`);
      cy.contains('Revalidate and submit').click();
      waitForRequest(2);
      cy.request('http://127.0.0.1:5192/release');
      cy.get('output').should('have.text', 'success:network.txt');
      waitForRequest(2);
    });
  }
  it('does not submit busy or queued uploads again during revalidation', () => {
    cy.visit('/upload-root.html?real&controlled&manual&dynamic&batch&slow');
    const status = (index: number) =>
      cy.get('file-pond').its(`0.currentEntries.${index}.extensionState.UploadStore.status.code`);
    status(4).should('equal', 'STORE_READY');
    cy.contains('Submit').click();
    waitForRequest(4);
    status(4).should('equal', 'STORE_QUEUED');
    cy.contains('Revalidate and submit').click();
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.request('http://127.0.0.1:5192/reject');
    waitForRequest(5);
    cy.get('[data-errors]').should('have.text', 'STORE_ERROR,STORE_ERROR,STORE_ERROR,STORE_ERROR');
    for (let i = 0; i < 4; i++) status(i).should('equal', 'STORE_ERROR');
    status(4).should('equal', 'STORE_BUSY');
    cy.request('http://127.0.0.1:5192/release');
    status(4).should('equal', 'STORE_COMPLETE');
    waitForRequest(5);
    cy.contains('Submit').click();
    waitForRequest(9);
    cy.request('http://127.0.0.1:5192/release');
    for (let i = 0; i < 5; i++) status(i).should('equal', 'STORE_COMPLETE');
    waitForRequest(9);
  });
  for (const mode of ['plain', 'strict']) {
    for (const scenario of [
      'replace',
      'empty',
      'disabled',
      'disconnected',
      'clear',
      'submit-clear',
      'unmount',
      'server',
    ]) {
      it(`preserves mount actions for ${scenario} (${mode})`, () => {
        cy.visit(`/upload-root.html?mount=${scenario}&${mode}`);
        const output = () => cy.get('output[data-updated=true]');
        if (scenario === 'unmount') {
          output().should('have.text', '');
          cy.get('file-pond').should('not.exist');
        } else if (scenario === 'clear' || scenario === 'submit-clear') {
          output().should('have.text', 'remove:a.txt');
          cy.get('file-pond').its('0.currentEntries').should('be.empty');
        } else {
          const name = scenario === 'replace' || scenario === 'empty' ? 'b.txt' : 'a.txt';
          output().should('contain.text', `add:${name}`);
          cy.get('file-pond')
            .its('0.currentEntries.0.extensionState.UploadStore.status.code')
            .should('equal', scenario === 'server' ? 'STORE_COMPLETE' : 'STORE_READY');
        }
        cy.request('http://127.0.0.1:5192/state').then(({ body }) => {
          if (scenario === 'server') {
            expect(body).to.have.length(1);
            expect(body[0].path).to.equal('/upload');
          } else expect(body).to.have.length(0);
        });
      });
    }
  }
  it('keeps a single guarded mount submission across StrictMode replay', () => {
    cy.visit('/upload-root.html?real&fixed&manual&submitOnMount&once');
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
    waitForRequest(1);
  });
  it('honors a manual submission during controlled mount only once', () => {
    cy.visit('/upload-root.html?real&controlled&manual&submitOnMount');
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
    waitForRequest(2);
  });
  for (const timing of ['sync', 'microtask']) {
    it(`retries from the error callback (${timing})`, () => {
      cy.visit(`/upload-root.html?real&slow&retry=${timing}`);
      file();
      waitForRequest(1);
      cy.request('http://127.0.0.1:5192/reject');
      waitForRequest(2);
      cy.request('http://127.0.0.1:5192/release');
      cy.get('output').should('have.text', 'success:network.txt');
      waitForRequest(2);
    });
  }
  for (const result of ['success', 'error']) {
    it(`clears exactly once inside the ${result} callback`, () => {
      cy.visit(`/upload-root.html?real&clearOnResult&${result}`);
      file();
      cy.get('[data-log]').should('have.text', `add,selected,${result},remove,empty`);
      cy.get('file-pond').its('0.currentEntries').should('be.empty');
      waitForRequest(1);
    });
  }
  it('requires an explicit retry after failure and revalidation', () => {
    cy.visit('/upload-root.html?real&manual&error&dynamic');
    file();
    cy.get('output').should('have.text', 'network.txt');
    cy.contains('Submit').click();
    cy.get('[data-errors]').should('have.text', 'STORE_ERROR');
    cy.contains('Disable and validate').click();
    cy.get('file-pond').should('have.attr', 'disabled');
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.contains('Submit').click();
    cy.contains('Enable').click();
    cy.get('file-pond').should('not.have.attr', 'disabled');
    cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 1);
    cy.contains('Submit').click();
    cy.get('[data-errors]').should('have.text', 'STORE_ERROR,STORE_ERROR');
    cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 2);
  });
  it('reports validation and HTTP errors independently', () => {
    cy.visit('/upload-root.html?real&dynamic&slow');
    file();
    waitForRequest();
    cy.contains('Reject text').click();
    cy.get('[data-errors]').should('have.text', 'VALIDATION_INVALID');
    cy.request('http://127.0.0.1:5192/reject');
    cy.get('[data-errors]').should('have.text', 'VALIDATION_INVALID,STORE_ERROR');
    cy.contains('Allow text').click();
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.get('[data-errors]').should('have.text', 'VALIDATION_INVALID,STORE_ERROR');
    cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 1);
  });
  it('keeps both upload results across a controlled capacity change', () => {
    cy.visit('/upload-root.html?real&controlled&dynamic');
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('exist');
    cy.contains('Shrink').click();
    rows().should('have.length', 1);
    cy.contains('Expand').click();
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('exist');
    cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 2);
  });
  it('sends multipart file to the receiver and accepts its JSON response', () => {
    cy.visit('/upload-root.html?real');
    file();
    cy.get('output').should('have.text', 'success:network.txt');
    cy.request('http://127.0.0.1:5192/state')
      .its('body')
      .then((requests) => {
        expect(requests).to.have.length(1);
        expect(requests[0].headers['content-type']).to.include('multipart/form-data; boundary=');
        expect(requests[0].body)
          .to.include('name="document"; filename="network.txt"')
          .and.include('actual upload body');
      });
  });
  it('reports a real HTTP failure as an error file', () => {
    cy.intercept('POST', 'http://127.0.0.1:5192/error').as('realUploadFailure');
    cy.visit('/upload-root.html?real&error');
    file();
    cy.wait('@realUploadFailure').its('response.statusCode').should('equal', 500);
    cy.get('output').should('have.text', 'error:network.txt');
    cy.request('http://127.0.0.1:5192/state').its('body.0.path').should('equal', '/error');
  });
  it('finishes the original request when a controlled parent declines clear', () => {
    cy.visit('/upload-root.html?real&slow&fixed');
    waitForRequest();
    cy.contains('Clear').click();
    cy.request('http://127.0.0.1:5192/release');
    cy.get('output').should('have.text', 'success:one.txt');
    cy.request('http://127.0.0.1:5192/state').its('body').should('have.length', 1);
  });
  it('aborts an in-flight XHR and ignores a later server release', () => {
    cy.visit('/upload-root.html?real&slow');
    file();
    waitForRequest();
    cy.get('button[title="中止"]', { includeShadowDom: true }).first().click();
    cy.request('http://127.0.0.1:5192/release');
    cy.get('output').should('have.text', 'abort:network.txt');
  });
});
