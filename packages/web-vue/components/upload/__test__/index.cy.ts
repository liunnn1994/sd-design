import Upload from '../index';
describe('Vue Upload', () => {
  it('enables multiple files for directory selection and switches back to a camera picker', () => {
    cy.mount(Upload, { props: { directory: true } });
    const picker = () => cy.get('file-pond').shadow().find('input[type=file]');
    picker().should('have.attr', 'webkitdirectory');
    picker().should('have.prop', 'multiple', true);
    cy.get('@vue').then(({ wrapper }) =>
      cy.wrap(wrapper.setProps({ directory: false, capture: 'user' })),
    );
    picker().should('not.have.attr', 'webkitdirectory');
    picker().should('have.attr', 'capture', 'user');
    picker().should('have.prop', 'multiple', false);
  });
  it('allows exactly 1001 bytes for 1.001KB and rejects the next byte', () => {
    const server = cy.stub().resolves('ok');
    const files = [1001, 1002].map((size) => new File([new Uint8Array(size)], `${size}.txt`));
    cy.mount(Upload, {
      props: { multiple: true, defaultFileList: files, maxFileSize: '1.001KB', server },
    });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('error')).to.have.length(1);
      expect(server).to.have.been.calledOnceWith(files[0]);
    });
  });
  for (const limit of ['1024', '1kb', '1KB', 1024, '1.5MB']) {
    it(`applies a byte limit of ${JSON.stringify(limit)}`, () => {
      const server = cy.stub().resolves('ok');
      const bytes = limit === '1.5MB' ? 2000000 : 4096;
      cy.mount(Upload, {
        props: {
          server,
          maxFileSize: limit,
          defaultFileList: [new File([new Uint8Array(bytes)], 'large.bin')],
        },
      });
      cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1));
      cy.wrap(server).should('not.have.been.called');
    });
  }
  for (const cancel of [true, false]) {
    it(`ignores late custom callbacks after ${cancel ? 'abort' : 'success'}`, () => {
      let finish!: (value: string) => void;
      let progress!: () => void;
      const server = cy
        .stub()
        .callsFake(
          (_: File, { onProgress }: { onProgress: (event: ProgressEventInit) => void }) => {
            progress = () => onProgress({ loaded: 1, total: 2, lengthComputable: true });
            return new Promise<string>((resolve) => {
              finish = resolve;
            });
          },
        );
      cy.mount(Upload, { props: { server, defaultFileList: [new File(['x'], 'file.txt')] } });
      cy.wrap(server).should('have.been.calledOnce');
      if (cancel) cy.get('button[title="中止"]', { includeShadowDom: true }).click();
      else cy.then(() => finish('saved'));
      cy.get('@vue').should(({ wrapper }) =>
        expect(wrapper.emitted(cancel ? 'abort' : 'success')).to.have.length(1),
      );
      cy.then(() => {
        progress();
        finish('late');
      });
      cy.get('file-pond')
        .its('0.currentEntries.0.extensionState.UploadStore.status.code')
        .should('equal', cancel ? 'STORE_ABORT' : 'STORE_COMPLETE');
      cy.get('@vue').then(({ wrapper }) => {
        expect(wrapper.emitted('progress')).to.equal(undefined);
        if (cancel) {
          expect(wrapper.emitted('success')).to.equal(undefined);
          wrapper.vm.submit();
        }
      });
      cy.wrap(server).should('have.callCount', cancel ? 2 : 1);
    });
  }
  for (const initial of [
    { multiple: true, limit: 1 },
    { multiple: false, limit: 2 },
  ]) {
    it(`restores controlled files when raising capacity from limit=${initial.limit}, multiple=${initial.multiple}`, () => {
      const fileList = ['a.txt', 'b.txt'].map((name) => new File(['x'], name));
      const server = cy.stub().resolves('ok');
      cy.mount(Upload, { props: { ...initial, fileList, server } });
      cy.wrap(server).should('have.been.calledOnce');
      cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ multiple: true, limit: 2 }));
      cy.wrap(server).should('have.been.calledTwice');
      cy.get('file-pond').its('0.currentEntries').should('have.length', 2);
      cy.get('@vue').then(({ wrapper }) => expect(wrapper.emitted('change')).to.equal(undefined));
    });
  }
  it('clears controlled files populated while capacity is zero', () => {
    cy.mount(Upload, { props: { multiple: true, limit: 0, fileList: [] } });
    cy.get('@vue').then(({ wrapper }) =>
      wrapper.setProps({ fileList: [new File(['x'], 'hidden.txt')] }),
    );
    cy.get('@vue').then(({ wrapper }) => {
      wrapper.vm.clear();
      expect(wrapper.emitted('change')).to.deep.equal([[[]]]);
    });
  });
  it('marks the entire controlled batch before invoking removal callbacks', () => {
    const fileList = [new File(['a'], 'main.txt'), new File(['b'], 'extra.txt')];
    let clear!: () => void;
    const removed: File[] = [];
    cy.mount(Upload, {
      props: {
        fileList,
        multiple: true,
        onRemove: ({ file }) => {
          removed.push(file);
          if (file === fileList[0] && removed.length < 3) clear();
        },
      },
    });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(2))
      .then(({ wrapper }) => {
        clear = () => wrapper.vm.clear();
        clear();
        expect(removed).to.deep.equal(fileList);
        expect(wrapper.emitted('change')).to.deep.equal([[[]]]);
      });
  });
  it('retains completed occurrences only while controlled files remain selected', () => {
    const file = new File(['x'], 'same.txt');
    const fileList = [file, file];
    const server = cy.stub();
    server.onFirstCall().resolves('first');
    server.onSecondCall().resolves('second');
    server.onThirdCall().resolves('third');
    cy.mount(Upload, { props: { fileList, multiple: true, server } });
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(2));
    cy.get('file-pond').its('0.currentEntries.1.id').as('secondId', { type: 'static' });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ multiple: false }));
    cy.get('[part~=file-item]', { includeShadowDom: true }).should('have.length', 1);
    cy.get('[part~=file-item]', { includeShadowDom: true }).find('button[title="删除"]').click();
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('remove')).to.have.length(1));
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('equal', 'first');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ multiple: true }));
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('equal', 'second');
    cy.get('@secondId').then((id) =>
      cy.get('file-pond').its('0.currentEntries.1.id').should('equal', id),
    );
    cy.get('@vue').then(({ wrapper }) => {
      expect(server.callCount).to.equal(2);
      expect(wrapper.emitted('add')).to.have.length(2);
      expect(wrapper.emitted('success')).to.have.length(2);
      return wrapper.setProps({ multiple: false });
    });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fileList: [file] }));
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ multiple: true, fileList }));
    cy.get('file-pond').its('0.currentEntries.1.state.value').should('equal', 'third');
  });
  it('preserves the controlled tail when visible files fail revalidation', () => {
    const a = new File(['a'], 'a.txt');
    const b = new File(['b'], 'b.pdf');
    const c = new File(['c'], 'c.pdf');
    cy.mount(Upload, { props: { multiple: true, fileList: [a, b, c], limit: 2 } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(2))
      .then(({ wrapper }) => wrapper.setProps({ accept: '.pdf' }));
    cy.get('@vue')
      .should(({ wrapper }) => {
        const changes = wrapper.emitted('change');
        expect(changes).to.have.length(1);
        expect(changes[0][0]).to.have.length(2);
        expect(changes[0][0][0]).to.equal(b);
        expect(changes[0][0][1]).to.equal(c);
      })
      .then(({ wrapper }) => wrapper.setProps({ fileList: [b, c] }));
    cy.contains('c.pdf', { includeShadowDom: true }).should('be.visible');
  });
  it('uses the new server when the fieldset and upload options change together', () => {
    const before = cy.stub().resolves('old');
    const after = cy.stub().resolves('new');
    cy.mount({
      components: { Upload },
      data: () => ({ ready: false, before, after, files: [new File(['x'], 'ready.txt')] }),
      template:
        '<div><button @click="ready=true">Enable</button><fieldset :disabled="!ready"><Upload :file-list="files" :server="ready ? after : before" /></fieldset></div>',
    });
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    cy.contains('Enable').click();
    cy.wrap(after).should('have.been.calledOnce');
    cy.wrap(before).should('not.have.been.called');
  });
  it('blocks internal file actions when disabled', () => {
    const server = cy.stub().resolves('unexpected');
    cy.mount(Upload, {
      props: {
        disabled: true,
        autoUpload: false,
        server,
        fileList: [new File(['x'], 'disabled.txt')],
      },
    });
    for (const title of ['上传', '删除']) {
      cy.get(`button[title="${title}"]`, { includeShadowDom: true })
        .first()
        .then(([button]) => button!.click());
    }
    cy.get('@vue').then(({ wrapper }) => {
      expect(wrapper.emitted('remove')).to.equal(undefined);
      expect(wrapper.emitted('change')).to.equal(undefined);
      expect(server.callCount).to.equal(0);
    });
  });
  it('delivers success exactly once if validation fails during upload', () => {
    let finish!: (value: string) => void;
    const server = cy.stub().callsFake(
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    );
    cy.mount(Upload, {
      props: {
        defaultFileList: [new File(['image'], 'photo.png', { type: 'image/png' })],
        server,
        accept: '.png',
      },
    });
    cy.wrap(server).should('have.been.calledOnce');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ accept: '.pdf' }));
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1));
    cy.then(() => finish('stored'));
    cy.get('@vue')
      .should(({ wrapper }) =>
        expect(wrapper.emitted('success')?.[0]?.[0]).to.have.nested.property(
          'state.value',
          'stored',
        ),
      )
      .then(({ wrapper }) => wrapper.setProps({ accept: '.png' }));
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.get('@vue').then(({ wrapper }) => {
      expect(wrapper.emitted('success')).to.have.length(1);
      expect(wrapper.emitted('abort')).to.equal(undefined);
      expect(server.callCount).to.equal(1);
    });
  });
  it('keeps the original request alive until removal is accepted', () => {
    const send = cy.stub().callsFake(() => new Promise(() => {}));
    cy.mount(Upload, { props: { server: send, fileList: [new File(['x'], 'running.txt')] } });
    cy.wrap(send).should('have.been.calledOnce');
    cy.get('@vue').then(({ wrapper }) => wrapper.vm.clear());
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('change')).to.have.length(1));
    cy.then(() => {
      expect(send.firstCall.args[1].signal.aborted).to.equal(false);
      expect(send.callCount).to.equal(1);
    });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fileList: [] }));
    cy.then(() => expect(send.firstCall.args[1].signal.aborted).to.equal(true));
  });
  for (const rule of ['accept', 'maxFileSize']) {
    it(`resumes validation and upload after relaxing ${rule}`, () => {
      const send = cy.stub().resolves('ok');
      const file = new File(['abc'], 'file.txt', { type: 'text/plain' });
      cy.mount(Upload, {
        props: {
          multiple: true,
          fileList: [file],
          server: send,
          [rule]: rule === 'accept' ? 'image/*' : 1,
        },
      });
      cy.get('@vue')
        .should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1))
        .then(({ wrapper }) => wrapper.setProps({ [rule]: rule === 'accept' ? '.txt' : 10 }));
      cy.wrap(send).should('have.been.calledOnce');
      cy.get('file-pond')
        .shadow()
        .find('input')
        .selectFile(
          { fileName: 'more.txt', contents: Cypress.Buffer.from('abc') },
          { force: true },
        );
      cy.get('@vue').should(({ wrapper }) =>
        expect(wrapper.emitted('change')?.at(-1)?.[0]).to.have.length(2),
      );
    });
  }
  it('uploads a local selection when a server becomes available', () => {
    const send = cy.stub().resolves('ok');
    cy.mount(Upload, { props: { defaultFileList: [new File(['x'], 'local.txt')] } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(1))
      .then(({ wrapper }) => wrapper.setProps({ server: send }));
    cy.wrap(send).should('have.been.calledOnce');
  });
  it('clears invalid entries on an external reset', () => {
    cy.mount(Upload, { props: { fileList: [new File(['x'], 'bad.txt')], accept: 'image/*' } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1))
      .then(({ wrapper }) => wrapper.setProps({ fileList: [] }));
    cy.get('file-pond').its('0.currentEntries').should('be.empty');
  });
  it('reuses each repeated file occurrence only once', () => {
    const file = new File(['x'], 'same.txt');
    cy.mount(Upload, { props: { multiple: true, fileList: [file, file] } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(2))
      .then(({ wrapper }) =>
        wrapper.setProps({ fileList: [file, file, new File(['y'], 'new.txt')] }),
      );
    cy.get('file-pond')
      .its('0.currentEntries')
      .should((entries) =>
        expect(new Set(entries.map((item: { id: string }) => item.id)).size).to.equal(3),
      );
  });
  it('emits add only once across revalidation', () => {
    const send = cy.stub().resolves('ok');
    cy.mount(Upload, { props: { defaultFileList: [new File(['x'], 'test.txt')], server: send } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(1))
      .then(({ wrapper }) => wrapper.setProps({ accept: '.txt' }));
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ maxFileSize: 100 }));
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.FileSizeValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.get('@vue').then(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(1));
  });

  it('keeps controlled selections intact during validation', () => {
    const files = ['a.txt', 'b.txt'].map((name) => new File(['x'], name));
    cy.mount(Upload, { props: { multiple: true, fileList: files, maxFileSize: 100 } });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('add')).to.have.length(2);
      expect(wrapper.emitted('update:fileList')).to.equal(undefined);
    });
  });
  it('accepts extensions and MIME patterns as alternatives', () => {
    const send = cy.stub().resolves('ok');
    cy.mount(Upload, { props: { multiple: true, accept: 'image/*, .pdf', server: send } });
    cy.get('file-pond').shadow().find('input').should('have.attr', 'accept', 'image/*, .pdf');
    cy.get('file-pond')
      .shadow()
      .find('input')
      .selectFile(
        [
          { fileName: 'photo.png', mimeType: 'image/png', contents: Cypress.Buffer.from('x') },
          {
            fileName: 'report.PDF',
            mimeType: 'application/pdf',
            contents: Cypress.Buffer.from('y'),
          },
        ],
        { force: true },
      );
    cy.wrap(send).should('have.been.calledTwice');
  });
  it('rejects unknown MIME types before add or upload', () => {
    const send = cy.stub().resolves('unexpected');
    cy.mount(Upload, {
      props: { accept: 'image/*', defaultFileList: [new File(['x'], 'unknown.pdf')], server: send },
    });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('error')).to.have.length(1);
      expect(wrapper.emitted('add')).to.equal(undefined);
      expect(send.callCount).to.equal(0);
    });
  });
  it('pauses only queued files and waits for all restrictions to clear', () => {
    const send = cy.stub().callsFake(() => new Promise(() => {}));
    const files = Array.from({ length: 6 }, (_, i) => new File(['x'], `${i}.txt`));
    cy.mount(Upload, { props: { multiple: true, defaultFileList: files, server: send } });
    cy.wrap(send).should('have.callCount', 4);
    cy.contains('5.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .find('button[title="中止"]')
      .click();
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ limit: 1 }));
    cy.get('file-pond')
      .its('0.currentEntries.4.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ limit: 6, disabled: true }));
    cy.get('file-pond')
      .its('0.currentEntries.4.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ disabled: false }));
    cy.get('file-pond')
      .its('0.currentEntries.4.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_QUEUED');
    cy.get('file-pond')
      .its('0.currentEntries.5.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_READY');
    cy.get('@vue').then(({ wrapper }) => expect(wrapper.emitted('abort')).to.have.length(1));
  });
  it('does not restart a cancelled queued upload', () => {
    const send = cy.stub().callsFake(() => new Promise(() => {}));
    const files = Array.from({ length: 5 }, (_, i) => new File(['x'], `${i}.txt`));
    cy.mount(Upload, { props: { multiple: true, fileList: files, server: send } });
    cy.wrap(send).should('have.callCount', 4);
    cy.contains('4.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .find('button[title="中止"]')
      .click();
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('abort')).to.have.length(1));
    cy.contains('4.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .find('button[title="删除"]')
      .click();
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('remove')).to.have.length(1));
    cy.contains('4.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .find('button[title="上传"]')
      .should('exist');
  });
  it('preserves the server result when a controlled clear is declined', () => {
    const send = cy.stub().resolves('stored');
    cy.mount(Upload, { props: { fileList: [new File(['x'], 'saved.txt')], server: send } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(1))
      .then(({ wrapper }) => wrapper.vm.clear());
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('remove')).to.have.length(1));
    cy.get('file-pond').its('0.currentEntries.0.state.value').should('equal', 'stored');
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_COMPLETE');
    cy.get('@vue').then(({ wrapper }) => {
      expect(wrapper.emitted('success')).to.have.length(1);
      expect(send.callCount).to.equal(1);
    });
  });
  it('tracks the first accepted hidden file and every subsequent replacement', () => {
    const events: string[] = [];
    let accept: (fileList: File[]) => void;
    cy.mount(Upload, {
      props: {
        'fileList': [],
        'onUpdate:fileList': (files: File[]) => accept(files),
        'showFileList': false,
        'onAdd': (item) => events.push(`add:${item.name}`),
        'onRemove': (item) => events.push(`remove:${item.name}`),
        'onChange': (files) => events.push(`change:${files[0]!.name}`),
      },
      slots: { trigger: 'Choose' },
    });
    cy.get('file-pond')
      .shadow()
      .find('input')
      .then(([input]) => {
        cy.stub(input!, 'click');
      });
    cy.get('@vue').then(({ wrapper }) => {
      accept = (fileList) => {
        void wrapper.setProps({ fileList });
      };
    });
    for (const [index, fileName] of ['a.txt', 'b.txt', 'c.txt'].entries()) {
      cy.get('@vue').then(({ wrapper }) => wrapper.vm.browse());
      cy.get('file-pond')
        .shadow()
        .find('input')
        .selectFile({ fileName, contents: Cypress.Buffer.from('x') }, { force: true });
      cy.get('@vue').should(({ wrapper }) =>
        expect(wrapper.emitted('add')).to.have.length(index + 1),
      );
    }
    cy.then(() =>
      expect(events).to.deep.equal([
        'change:a.txt',
        'add:a.txt',
        'change:b.txt',
        'add:b.txt',
        'remove:a.txt',
        'change:c.txt',
        'add:c.txt',
        'remove:b.txt',
      ]),
    );
  });
  it('keeps the previous hidden selection until a replacement passes validation', () => {
    const original = new File(['x'], 'a.png', { type: 'image/png' });
    cy.mount(Upload, {
      props: { showFileList: false, accept: '.png', maxFileSize: 2, defaultFileList: [original] },
      slots: { trigger: 'Choose' },
    });
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(1));
    const choose = (fileName: string, contents: string) => {
      cy.get('@vue').then(({ wrapper }) => wrapper.vm.browse());
      cy.get('file-pond')
        .shadow()
        .find('input')
        .selectFile({ fileName, contents: Cypress.Buffer.from(contents) }, { force: true });
    };
    cy.get('file-pond')
      .shadow()
      .find('input')
      .then(([input]) => {
        cy.stub(input!, 'click');
      });
    cy.get('@vue').then(({ wrapper }) =>
      expect(wrapper.emitted('change')).to.deep.equal([[[original]]]),
    );
    choose('b.pdf', 'x');
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1));
    choose('large.png', 'abc');
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(2));
    cy.get('file-pond').its('0.currentEntries.0.file').should('equal', original);
    cy.get('@vue').then(({ wrapper }) => {
      expect(wrapper.emitted('remove')).to.equal(undefined);
      expect(wrapper.emitted('change')).to.deep.equal([[[original]]]);
    });
    choose('c.png', 'ok');
    cy.get('file-pond').its('0.currentEntries.0.file.name').should('equal', 'c.png');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('remove')).to.have.length(1);
      expect(wrapper.emitted('change')).to.have.length(2);
    });
  });
  it('replaces a hidden single selection only on confirmation', () => {
    cy.mount(Upload, {
      props: { showFileList: false, defaultFileList: [new File(['x'], 'old.txt')] },
      slots: { trigger: 'Choose' },
    });
    cy.get('file-pond')
      .shadow()
      .find('input')
      .then(([input]) => {
        cy.stub(input!, 'click');
      });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(1))
      .then(({ wrapper }) => wrapper.vm.browse());
    cy.get('file-pond')
      .shadow()
      .find('input')
      .should('be.enabled')
      .trigger('cancel', { force: true });
    cy.get('@vue').then(({ wrapper }) => expect(wrapper.emitted('remove')).to.equal(undefined));
    cy.get('file-pond').its('0.currentEntries.0.file.name').should('equal', 'old.txt');
    cy.get('file-pond')
      .shadow()
      .find('input')
      .selectFile({ fileName: 'new.txt', contents: Cypress.Buffer.from('y') }, { force: true });
    cy.get('file-pond').its('0.currentEntries.0.file.name').should('equal', 'new.txt');
  });

  it('keeps FilePond spacing as the list expands', () => {
    cy.mount(Upload, { props: { multiple: true } });
    cy.get('file-pond')
      .should(([pond]) => {
        expect(getComputedStyle(pond!).padding).to.equal('16px');
        expect(pond!.getBoundingClientRect().height).to.be.closeTo(81, 1);
      })
      .shadow()
      .find('input[type=file]')
      .selectFile({ contents: Cypress.Buffer.from('abc'), fileName: 'a.txt' }, { force: true });
    cy.get('file-pond').should(([pond]) => {
      expect(pond!.getBoundingClientRect().height).to.be.greaterThan(130);
    });
  });

  it('uses the theme text color for upload errors', () => {
    cy.mount(Upload, {
      props: {
        server: async () => {
          throw new Error('Rejected');
        },
      },
    });
    cy.get('file-pond')
      .shadow()
      .find('input[type=file]')
      .selectFile({ contents: Cypress.Buffer.from('abc'), fileName: 'a.txt' }, { force: true });
    cy.contains('上传失败，请重试。', { includeShadowDom: true }).should(([text]) => {
      const style = getComputedStyle(text!);
      expect(style.color).to.equal(style.getPropertyValue('--sd-color-text-1').trim());
    });
  });

  it('previews an image and keeps the selection across layout changes', () => {
    const file = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>'],
      'photo.svg',
      { type: 'image/svg+xml' },
    );
    cy.mount(Upload, { props: { listType: 'picture-card', defaultFileList: [file] } });
    cy.get('canvas', { includeShadowDom: true }).should('be.visible');
    cy.get('[part=entry-media]', { includeShadowDom: true }).click();
    cy.get('.sd-upload > .sd-file-previewer-image').should('not.be.visible');
    cy.get('.sd-image-preview').should('be.visible').trigger('keydown', { key: 'Escape' });
    cy.get('.sd-image-preview').should('not.exist');
    cy.get('@vue').then(({ wrapper }) => {
      expect(wrapper.emitted('preview')?.[0]?.[0]).to.have.property('file', file);
      return wrapper.setProps({ listType: 'text' });
    });
    cy.get('canvas', { includeShadowDom: true }).should('not.exist');
    cy.contains('button', 'photo.svg', { includeShadowDom: true }).should('be.visible');
  });

  it('draws a video frame and labels nonvisual cards', () => {
    cy.mount(Upload, { props: { multiple: true, listType: 'picture-card' } });
    cy.get('file-pond')
      .shadow()
      .find('input[type=file]')
      .selectFile(
        [
          'cypress/fixtures/preview.webm',
          { contents: Cypress.Buffer.from('notes'), fileName: 'notes.txt' },
          { contents: Cypress.Buffer.from('file'), fileName: 'README' },
        ],
        { force: true },
      );
    cy.get('[data-format=WEBM] canvas', { includeShadowDom: true }).should(([node]) => {
      const canvas = node as HTMLCanvasElement;
      expect(getComputedStyle(canvas).objectFit).to.equal('cover');
      expect(canvas.getContext('2d')!.getImageData(0, 0, 1, 1).data[3]).to.equal(255);
    });
    for (const label of ['TXT', 'FILE']) {
      cy.get(`[data-format=${label}]`, { includeShadowDom: true }).should(([item]) => {
        const badge = getComputedStyle(item!, '::after');
        expect(badge.display).to.equal('block');
        expect(badge.content).to.include(label);
      });
    }
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ objectFit: 'contain' }));
    cy.get('[data-format=WEBM] canvas', { includeShadowDom: true }).should(
      'have.css',
      'object-fit',
      'contain',
    );
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ listType: 'picture' }));
    cy.get('[data-format=WEBM] canvas', { includeShadowDom: true }).should('be.visible');
    cy.get('[data-format=TXT], [data-format=FILE]', { includeShadowDom: true }).should('not.exist');
    cy.contains('notes.txt', { includeShadowDom: true })
      .closest('[part~=file-item]')
      .should(([row]) => {
        expect(row!.getBoundingClientRect().height).to.be.closeTo(40, 1);
      });
  });

  it('keeps an in-flight submission retryable after revalidation and failure', () => {
    let fail!: (reason: Error) => void;
    const server = cy.stub();
    server.onFirstCall().returns(
      new Promise<string>((_, reject) => {
        fail = reject;
      }),
    );
    server.onSecondCall().resolves('ok');
    cy.mount(Upload, { props: { server, fileList: [new File(['x'], 'running.txt')] } });
    cy.wrap(server).should('have.been.calledOnce');
    cy.get('@vue').then(async ({ wrapper }) => {
      await wrapper.setProps({ accept: '.txt' });
      wrapper.vm.submit();
    });
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadAcceptValidator.status.code')
      .should('equal', 'VALIDATION_COMPLETE');
    cy.then(() => fail(new Error('failed')));
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1));
    cy.get('file-pond')
      .its('0.currentEntries.0.extensionState.UploadStore.status.code')
      .should('equal', 'STORE_ERROR');
    cy.wrap(server).should('have.been.calledOnce');
    cy.get('@vue').then(({ wrapper }) => wrapper.vm.submit());
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(1));
    cy.wrap(server).should('have.been.calledTwice');
  });
  it('retries a failed upload submitted during revalidation', () => {
    const server = cy.stub();
    server.onFirstCall().rejects(new Error('failed'));
    server.onSecondCall().resolves('ok');
    cy.mount(Upload, { props: { server, fileList: [new File(['x'], 'retry.txt')] } });
    cy.get('@vue')
      .should(({ wrapper }) => expect(wrapper.emitted('error')).to.have.length(1))
      .then(async ({ wrapper }) => {
        await wrapper.setProps({ accept: '.txt' });
        wrapper.vm.submit();
      });
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(1));
    cy.wrap(server).should('have.been.calledTwice');
  });
  it('keeps the submitted server while the selection is validating', () => {
    const original = cy.stub().resolves('original');
    const next = cy.stub().resolves('next');
    const file = new File(['x'], 'original.txt');
    cy.mount(Upload, { props: { fileList: [], autoUpload: false, server: original } });
    cy.get('@vue').then(async ({ wrapper }) => {
      await wrapper.setProps({ fileList: [file] });
      wrapper.vm.submit();
      await wrapper.setProps({ server: next });
    });
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('success')).to.have.length(1));
    cy.wrap(original).should('have.been.calledOnceWith', file);
    cy.wrap(next).should('not.have.been.called');
  });
  it('submits the controlled files after the Vue update while validation is pending', () => {
    const server = cy.stub().resolves('ok');
    const valid = new File(['x'], 'selected.txt');
    const invalid = new File(['y'], 'rejected.pdf');
    cy.mount(Upload, {
      props: { multiple: true, autoUpload: false, server, accept: '.txt', fileList: [] },
    });
    cy.get('@vue').then(async ({ wrapper }) => {
      await wrapper.setProps({ fileList: [valid, invalid] });
      wrapper.vm.submit();
    });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('error')).to.have.length(1);
      expect(wrapper.emitted('success')).to.have.length(1);
      expect(server).to.have.been.calledOnceWith(valid);
    });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ accept: '.txt,.pdf' }));
    cy.get('@vue').should(({ wrapper }) => expect(wrapper.emitted('add')).to.have.length(2));
    cy.wrap(server).should('have.been.calledOnce');
  });
  it('binds the selection and emits progress and success through Vue events', () => {
    cy.mount(Upload, {
      props: {
        autoUpload: false,
        server: async (file, { onProgress }) => {
          onProgress({ lengthComputable: true, loaded: 1, total: 2 });
          return `id-${file.name}`;
        },
      },
    });
    cy.get('file-pond')
      .shadow()
      .find('input')
      .selectFile({ contents: Cypress.Buffer.from('abc'), fileName: 'a.txt' }, { force: true });
    cy.get('@vue')
      .should(({ wrapper }) => {
        expect(wrapper.emitted('update:fileList')?.[0]?.[0]).to.have.length(1);
        expect(wrapper.emitted('success')).to.equal(undefined);
      })
      .then(({ wrapper }) => wrapper.vm.submit());
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('progress')?.[0]?.[1]).to.equal(0.5);
      expect(wrapper.emitted('success')?.[0]?.[0]).to.have.nested.property(
        'state.value',
        'id-a.txt',
      );
    });
  });
  it('restores the controlled list when the parent declines a file', () => {
    const send = cy.stub().resolves('unexpected');
    cy.mount(Upload, { props: { fileList: [], server: send } });
    cy.get('file-pond')
      .shadow()
      .find('input')
      .selectFile(
        { contents: Cypress.Buffer.from('abc'), fileName: 'declined.txt' },
        { force: true },
      );
    cy.get('@vue').should(({ wrapper }) =>
      expect(wrapper.emitted('update:fileList')).to.have.length(1),
    );
    cy.get('file-pond').its('0.currentEntries').should('have.length', 0);
    cy.then(() => expect(send.callCount).to.equal(0));
  });
  it('keeps multiple files and uploads each only once within the configured limit', () => {
    const send = cy.stub().resolves('uploaded');
    cy.mount(Upload, { props: { multiple: true, limit: 2, server: send } });
    cy.get('file-pond')
      .shadow()
      .find('input')
      .selectFile(
        ['a.txt', 'b.txt', 'c.txt'].map((fileName) => ({
          contents: Cypress.Buffer.from('test'),
          fileName,
        })),
        { force: true },
      );
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('success')).to.have.length(2);
      expect(send.callCount).to.equal(2);
      expect(wrapper.emitted('change')?.at(-1)?.[0]).to.have.length(2);
    });
  });
  it('reacts to external selection and disabled updates', () => {
    cy.mount(Upload, { props: { fileList: [new File(['abc'], 'seed.txt')] } });
    cy.contains('seed.txt', { includeShadowDom: true }).should('exist');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fileList: [], disabled: true }));
    cy.get('file-pond').should('have.attr', 'disabled');
    cy.get('file-pond').shadow().find('input').should('be.disabled');
    cy.contains('seed.txt', { includeShadowDom: true }).should('not.exist');
  });
});
