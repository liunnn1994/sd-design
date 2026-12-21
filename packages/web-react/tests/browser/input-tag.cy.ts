describe('React InputTag', () => {
  beforeEach(() => cy.visit('/input-tag.html'));

  for (const prefix of ['a,a', 'a, ']) {
    it(`keeps the final field editable after pasting "${prefix}"`, () => {
      const root = '[data-testid="delimited"]';
      cy.get(`${root} input`).type('a{enter}').invoke('val', prefix).trigger('input');
      cy.get(`${root} input`).type('bc');
      cy.get(`${root} .sd-tag`).should('have.length', 1);
      cy.get(`${root} input`).type(',');
      cy.get(`${root} .sd-tag`)
        .should('have.length', 2)
        .last()
        .should('contain.text', prefix === 'a,a' ? 'abc' : 'bc');
    });
  }

  it('commits the changed field when a partial paste includes an unchanged suffix', () => {
    const root = '[data-testid="tags-retained"]';
    const input = () => cy.get<HTMLInputElement>(`${root} input`);
    input().invoke('val', 'a,b,c').trigger('input');
    input()
      .focus()
      .then(([cell]) => {
        cell.setSelectionRange(2, 5);
        cell.setRangeText('d,c');
        cell.dispatchEvent(
          new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: 'd,c' }),
        );
      });
    input().should('have.value', 'a,d,c');
    cy.get(`${root} .sd-tag`).should('have.length', 4).last().should('contain.text', 'd');
  });
  for (const initial of ['a,b', 'a,b,e', 'c,b']) {
    it(`creates the replacement batch after selecting all of ${initial}`, () => {
      const root = '[data-testid="tags-retained"]';
      const input = () => cy.get<HTMLInputElement>(`${root} input`);
      input().invoke('val', initial).trigger('input');
      input()
        .focus()
        .then(([cell]) => {
          cell.select();
          cell.setRangeText('c,d');
          cell.dispatchEvent(
            new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: 'c,d' }),
          );
        });
      input().should('have.value', 'c,d');
      cy.get(`${root} .sd-tag`)
        .should('have.length', initial === 'a,b,e' ? 5 : 4)
        .last()
        .should('contain.text', 'd');
    });
  }

  it('commits a single field pasted with a leading delimiter after a retained batch', () => {
    const root = '[data-testid="tags-retained"]';
    for (const value of ['a,b', 'a,b,cd']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get(`${root} input`).should('have.value', 'a,b,cd');
    cy.get(`${root} .sd-tag`).should('have.length', 3).last().should('contain.text', 'cd');
  });

  it('only commits the two edited fields of a retained batch', () => {
    const root = '[data-testid="tags-retained"]';
    const input = () => cy.get<HTMLInputElement>(`${root} input`);
    for (const value of ['a,b,c,d', 'a,new,c,d']) {
      input().invoke('val', value).trigger('input');
    }
    input()
      .focus()
      .then(([element]) => element.setSelectionRange(8, 9));
    input().type('other').should('have.value', 'a,new,c,other');
    cy.get(`${root} .sd-tag`).should('have.length', 4);
    input().type(',');
    cy.get(`${root} .sd-tag`).should('have.length', 6).eq(4).should('contain.text', 'new');
    cy.get(`${root} .sd-tag`).last().should('contain.text', 'other');
  });

  for (const prefix of ['a,', ',']) {
    it(`waits for the next complete tag after ${prefix}`, () => {
      const root = '[data-testid="delimited"]';
      cy.get(`${root} input`).type(`a{enter}${prefix}b`);
      cy.get(`${root} .sd-tag`).should('have.length', 1);
      cy.get(`${root} input`).type('c,');
      cy.get(`${root} .sd-tag`).should('have.length', 2).last().should('contain.text', 'bc');
    });
  }

  it('appends a batch without replaying the unchanged suffix of a middle edit', () => {
    const root = '[data-testid="tags-retained"]';
    for (const value of ['a,b,c', 'a,new,c', 'a,new,c,d,e']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get(`${root} .sd-tag-text > .sd-ellipsis-content`).should(($tags) => {
      expect($tags.toArray().map((tag) => tag.textContent)).to.deep.equal([
        'a',
        'b',
        'c',
        'new',
        'd',
        'e',
      ]);
    });
  });

  it('does not create raw tags on Enter after duplicate-only or empty batches', () => {
    const input = () => cy.get('[data-testid="delimited"] input');
    input().type('a{enter}');
    for (const value of ['a,a', ',,']) {
      input().invoke('val', value).trigger('input');
      input().type('{enter}');
      cy.get('[data-testid="delimited"] .sd-tag').should('have.length', 1);
    }
  });

  it('trims the last field before checking for duplicates and blanks on Enter', () => {
    const root = '[data-testid="controlled-batch"]';
    const input = () => cy.get(`${root} input`);
    input().type('a,');
    for (const value of ['a, a ', 'a,   ']) {
      input().invoke('val', value).trigger('input');
      input().type('{enter}');
      cy.get(`${root} .sd-tag`).should('have.length', 1);
    }
    input().invoke('val', 'a, b ').trigger('input');
    input().type('{enter}');
    cy.get(`${root} .sd-tag-text > .sd-ellipsis-content`)
      .should('have.length', 2)
      .last()
      .should('have.text', 'b');
  });

  for (const key of ['{enter}', ',']) {
    it(`retries skipped duplicates with ${key} after clearing only the controlled tags`, () => {
      const input = () => cy.get('[data-testid="controlled-batch"] input');
      const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
      input().type('a{enter}').clear();
      input().invoke('val', 'a,a').trigger('input');
      tags().should('have.length', 1);
      cy.contains('button', 'Clear tags only').click();
      tags().should('not.exist');
      input().should('have.value', 'a,a').type(key);
      tags()
        .should('have.length', 1)
        .find('.sd-tag-text > .sd-ellipsis-content')
        .should('have.text', 'a');
    });
  }
  it('keeps committed tags when the parent rejects an edit and a blur clear', () => {
    const input = () => cy.get('[data-testid="limited-draft"] input');
    const tags = () => cy.get('[data-testid="limited-draft"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 2);
    input().type('c');
    input().should('have.value', 'a,b').type('{enter}');
    tags().should('have.length', 2);
    input().focus().blur();
    input().should('have.value', 'a,b').focus().type('{enter}');
    tags().should('have.length', 2);
    tags().last().should('contain.text', 'b');
  });
  it('edits preset delimited text without committing it until Enter', () => {
    const input = () => cy.get('[data-testid="preset-draft"] input');
    const tags = () => cy.get('[data-testid="preset-draft"] .sd-tag');
    input().should('have.value', 'a,b').type('{end}c');
    input().should('have.value', 'a,bc');
    tags().should('not.exist');
    input().type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'bc');
  });
  it('edits a parent-replaced draft without committing the existing delimiter', () => {
    const input = () => cy.get('[data-testid="controlled-batch"] input');
    const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
    input().type('x');
    cy.contains('button', 'Replace draft').click();
    input().should('have.value', 'a,b').type('{end}c');
    input().should('have.value', 'a,bc');
    tags().should('not.exist');
    input().type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'bc');
  });
  for (const draft of ['a,c', 'c,b']) {
    it(`submits all fields after replacing tags and draft with ${draft}`, () => {
      const input = () => cy.get('[data-testid="controlled-batch"] input');
      const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
      input().invoke('val', 'a,b').trigger('input');
      tags().should('have.length', 2);
      cy.contains('button', `Load ${draft}`).click();
      tags().should('not.exist');
      input().should('have.value', draft).type('{enter}');
      tags().should('have.length', 2);
      tags().first().should('contain.text', draft[0]);
      tags().last().should('contain.text', draft[2]);
    });
  }
  it('waits for Enter after switching the delimiter on an existing draft', () => {
    const input = () => cy.get('[data-testid="controlled-batch"] input');
    const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
    input().type('a;b');
    cy.contains('button', 'Use semicolon').click();
    input().should('have.value', 'a;b').type('{end}c');
    input().should('have.value', 'a;bc');
    tags().should('not.exist');
    input().type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'bc');
  });
  it('does not recreate deleted tags when an inline regex is rendered again', () => {
    const input = () => cy.get('[data-testid="inline-regex"] input');
    const tags = () => cy.get('[data-testid="inline-regex"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 2).first().find('.sd-tag-close-btn').click({ force: true });
    tags().should('have.length', 1).and('contain.text', 'b');
    input().should('have.value', 'a,b').invoke('val', 'a,b,c').trigger('input');
    tags().should('have.length', 2);
    tags().first().should('contain.text', 'b');
    tags().last().should('contain.text', 'c');
  });
  it('splits sticky regexes without creating capture group tags', () => {
    const input = () => cy.get('[data-testid="sticky-regex"] input');
    const tags = () => cy.get('[data-testid="sticky-regex"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 2);
    tags().first().should('contain.text', 'a');
    tags().last().should('contain.text', 'b');
    input().type('{enter}');
    tags().should('have.length', 2);
  });
  for (const mode of ['effect', 'microtask']) {
    it(`does not resubmit tags accepted by a ${mode}`, () => {
      const root = `[data-testid="late-${mode}"]`;
      const input = () => cy.get(`${root} input`);
      const tags = () => cy.get(`${root} .sd-tag`);
      input().invoke('val', 'a,b').trigger('input');
      tags().should('have.length', 2);
      input().should('have.value', 'a,b').type('{enter}');
      cy.get('[data-testid=tag-events]').should('have.text', 'accepted');

      tags().should('have.length', 2);
    });
  }
  for (const delayTags of [false, true]) {
    for (const delayInput of [false, true]) {
      it(`accepts a controlled batch once (delayTags=${delayTags}, delayInput=${delayInput})`, () => {
        const root = `[data-testid="controlled-${delayTags}-${delayInput}"]`;
        const input = () => cy.get(`${root} input`);
        const tags = () => cy.get(`${root} .sd-tag`);
        input().invoke('val', 'a,b').trigger('input');
        tags().should('have.length', 2);
        input().should('have.value', 'a,b').type('{enter}');
        cy.get(`${root} output`).should('have.text', '1');
        tags().should('have.length', 2);
      });
    }
  }
  it('keeps an escaped comma in the draft after a partial paste', () => {
    const input = () => cy.get<HTMLInputElement>('[data-testid="escaped-paste"] input');
    input().invoke('val', 'foo\\').trigger('input');
    input()
      .focus()
      .then(([cell]) => {
        cell.setRangeText(',bar', 4, 4, 'end');
        cell.dispatchEvent(
          new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: ',bar' }),
        );
      });
    input().should('have.value', 'foo\\,bar');
    cy.get('[data-testid="escaped-paste"] .sd-tag').should('not.exist');
  });
  it('retries only the field the parent rejected', () => {
    const input = () => cy.get('[data-testid="partial"] input');
    const tags = () => cy.get('[data-testid="partial"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 1).and('contain.text', 'a');
    input().should('have.value', 'a,b').type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'b');
  });
  it('accepts the same retained batch after a parent reset', () => {
    const input = () => cy.get('[data-testid="controlled-batch"] input');
    const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
    const paste = () => {
      input().invoke('val', 'a,b').trigger('input');
      tags().should('have.length', 2);
      input().should('have.value', 'a,b');
    };
    paste();
    cy.contains('button', 'Reset batch').click();
    input().should('have.value', '');
    tags().should('not.exist');
    paste();
  });

  it('commits only the edited middle field when a delimiter is appended', () => {
    const root = '[data-testid="tags-retained"]';
    for (const value of ['a,b,c', 'a,,c', 'a,new,c', 'a,new,c,']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get(`${root} .sd-tag`).should('have.length', 4).last().should('contain.text', 'new');
  });
  it('does not consume a retained suffix ending with a delimiter while editing', () => {
    const root = '[data-testid="tags-retained"]';
    for (const value of ['a,b,c,', 'a,,c,', 'a,n,c,', 'a,ne,c,', 'a,new,c,']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
      cy.get(`${root} .sd-tag`).should('have.length', 3);
    }
    cy.get(`${root} input`).type('{enter}');
    cy.get(`${root} .sd-tag`).should('have.length', 4).last().should('contain.text', 'new');
  });
  it('keeps unchanged retained fields committed when editing the last tag', () => {
    const input = () => cy.get('[data-testid="tags-retained"] input');
    input().invoke('val', 'a,b').trigger('input');
    cy.get('[data-testid="tags-retained"] .sd-tag').should('have.length', 2);
    input().type('{end}{backspace}c,').should('have.value', 'a,c,');
    cy.get('[data-testid="tags-retained"] .sd-tag')
      .should('have.length', 3)
      .last()
      .should('contain.text', 'c');
  });
  it('consumes only the new suffix of a retained batch', () => {
    const input = () => cy.get('[data-testid="tags-retained"] input');
    const labels = () =>
      cy.get('[data-testid="tags-retained"] .sd-tag-text > .sd-ellipsis-content');
    input().type('a,bc').should('have.value', 'a,bc');
    labels().should('have.length', 1).and('have.text', 'a');
    input().type('{enter}');
    labels().should('have.length', 2).last().should('have.text', 'bc');
    input().type(',de');
    labels().should('have.length', 2);
    input().type(',');
    labels().should('have.length', 3).last().should('have.text', 'de');
  });
  it('retains the original draft after delimited creation', () => {
    cy.get('[data-testid="tags-retained"] input').invoke('val', 'a, b').trigger('input');
    cy.get('[data-testid="tags-retained"] .sd-tag').should('have.length', 2);
    cy.get('[data-testid="tags-retained"] input').should('have.value', 'a, b');
  });
  it('accepts a delimited batch and stops at the creation limit', () => {
    cy.get('[data-testid="delimited"] input').invoke('val', 'ONE,one,TWO,three').trigger('input');
    cy.get('[data-testid="delimited"] .sd-tag').should('have.length', 2).and('contain.text', 'two');
    cy.get('[data-testid="delimited"] input')
      .should('have.value', '')
      .type('more{enter}')
      .should('have.value', 'more');
    cy.get('[data-testid="delimited"] .sd-tag').should('have.length', 2);
  });

  it('reorders keyed tags, cancels a pending leave on reinsertion and forwards native input events', () => {
    cy.clock();
    cy.contains('button', 'Reverse tag order').click();
    cy.get('[data-testid="tags-ordered"] .sd-tag b').then(($tags) =>
      expect([...$tags].map((tag) => tag.textContent)).to.deep.equal(['third', 'second', 'first']),
    );
    cy.get('[data-testid="tags-ordered"] .sd-tag-close-btn').last().click();
    cy.get('[data-testid="tags-ordered"] .input-tag-zoom-leave-active').should('exist');
    cy.contains('button', 'Restore tag order').click();
    cy.get('[data-testid="tags-ordered"] .input-tag-zoom-leave-active').should('not.exist');
    cy.tick(1000);
    cy.get('[data-testid="tags-ordered"] .sd-tag b').then(($tags) =>
      expect([...$tags].map((tag) => tag.textContent)).to.deep.equal(['first', 'second', 'third']),
    );
    cy.get('[data-testid="tags-ordered"] input')
      .should('have.attr', 'name', 'ordered-tags')
      .should('have.attr', 'maxlength', '8')
      .trigger('paste');
    cy.get('[data-testid="tag-events"]').should('contain.text', 'paste:INPUT');
  });

  it('merges native InputTag class and style without losing managed width', () => {
    cy.get('[data-testid="tags-mapped"] input')
      .should('have.class', 'custom-tag-input')
      .should('have.class', 'sd-input-tag-input')
      .should('have.css', 'color', 'rgb(12, 34, 56)');
    cy.get('[data-testid="tags-mapped"] input')
      .type('wider-input')
      .then(($input) => expect($input[0].getBoundingClientRect().width).to.be.greaterThan(30));
  });

  it('animates an initial tag when restored after its leave has finished', () => {
    cy.get('[data-testid="tags-ordered"] .sd-tag-close-btn').first().click();
    cy.get('[data-testid="tags-ordered"] .sd-tag').should('have.length', 2);
    cy.contains('button', 'Restore tag order').click();
    cy.get('[data-testid="tags-ordered"] .input-tag-zoom-enter-active').should('exist');
    cy.get('[data-testid="tags-ordered"] .sd-tag').should('have.length', 3);
  });

  it('creates unique tags, preserves event order, animates removal and clears the list', () => {
    cy.get('[data-testid="tags-basic"] .sd-tag').should('have.length', 2);
    cy.get('[data-testid="tags-basic"] input').type('three{enter}').should('have.value', '');
    cy.get('[data-testid="tags-basic"] .sd-tag').should('have.length', 3);
    cy.get('[data-testid="tag-events"]').should(
      'contain.text',
      'update:["one","two","three"]|change:["one","two","three"]|enter:three',
    );
    cy.get('[data-testid="tags-basic"] input').type('three{enter}').should('have.value', 'three');
    cy.get('[data-testid="tags-basic"] .sd-tag').should('have.length', 3);
    cy.get('[data-testid="tags-basic"] input').type('{backspace}').should('have.value', 'thre');
    cy.get('[data-testid="tags-basic"] .sd-tag').should('have.length', 3);
    cy.get('[data-testid="tags-basic"] input').clear().type('{backspace}');
    cy.get('[data-testid="tags-basic"] .input-tag-zoom-leave-active').should('exist');
    cy.get('[data-testid="tags-basic"] .sd-tag').should('have.length', 2);
    cy.get('[data-testid="tag-events"]').should('contain.text', 'remove:three');
    cy.get('[data-testid="tags-basic"] .sd-input-tag-clear-btn').click({ force: true });
    cy.get('[data-testid="tags-basic"] .sd-tag').should('not.exist');
    cy.get('[data-testid="tag-events"]').should('contain.text', 'update:[]|change:[]|clear');
  });

  it('keeps a disabled-input tag field focusable and restores its placeholder after clearing', () => {
    const root = () => cy.get('[data-testid="tags-disabled-input"]');
    root().find('input').should('have.prop', 'readOnly', true).and('not.be.disabled');
    root().find('input').should('not.have.attr', 'placeholder');
    root().find('input').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    root().find('input').should('have.value', '');
    root().should('have.class', 'sd-input-tag-focus');
    root().find('.sd-tag').should('have.length', 1).and('contain.text', 'Existing');
    root().find('input').blur();
    cy.get('[data-testid="tag-events"]').should(
      'have.text',
      'locked-input-focus|locked-input-blur',
    );
    root().find('.sd-input-tag-clear-btn').click({ force: true });
    root().find('.sd-tag').should('not.exist');
    root().find('input').should('have.attr', 'placeholder', 'Choose tags');
    cy.get('[data-testid="tag-events"]').should('contain.text', 'locked-input-change:[]');
  });

  it('restores controlled tag and input values and accepts external reset and release', () => {
    cy.get('[data-testid="tags-controlled"] input')
      .should('have.value', 'kept')
      .type('x')
      .should('have.value', 'kept');
    cy.get('[data-testid="tag-events"]').should('contain.text', 'input:keptx');
    cy.get('[data-testid="tags-controlled"] input').type('{enter}').should('have.value', 'kept');
    cy.get('[data-testid="tags-controlled"] .sd-tag').should('have.length', 1);
    cy.get('[data-testid="tag-events"]').should('contain.text', 'controlled:["fixed","kept"]');
    cy.contains('button', 'Reset tag input').click();
    cy.get('[data-testid="tags-controlled"] input').should('have.value', 'reset');
    cy.get('[data-testid="tags-external"] input').type('added{enter}');
    cy.get('[data-testid="tags-external"] .sd-tag').should('have.length', 2);
    cy.contains('button', 'Release tag model').click();
    cy.get('[data-testid="tags-external"] .sd-tag').should('not.exist');
  });

  it('preserves composition drafts until committed and configures retention and fit width', () => {
    cy.get('[data-testid="tags-retained"] input')
      .focus()
      .trigger('compositionstart', { data: '' })
      .invoke('val', '中文')
      .trigger('compositionupdate', { data: '中文' })
      .trigger('input')
      .trigger('keydown', { key: 'Enter' });
    cy.get('[data-testid="tags-retained"] .sd-tag').should('not.exist');
    cy.get('[data-testid="tags-retained"] input')
      .should('have.value', '中文')
      .trigger('compositionend', { data: '中文' })
      .type('{enter}')
      .should('have.value', '中文');
    cy.get('[data-testid="tags-retained"] .sd-tag').should('contain.text', '中文');
    cy.get('[data-testid="tags-retained"]')
      .should('have.class', 'sd-input-tag-fit-width')
      .should('have.class', 'sd-input-tag-has-prefix')
      .should('have.class', 'sd-input-tag-has-suffix');
    cy.get('[data-testid="tags-retained"] input')
      .type('longer-value')
      .then(($input) => {
        expect($input[0].getBoundingClientRect().width).to.be.greaterThan(30);
      });
    cy.get('[data-testid="tags-retained"] input').blur().should('have.value', '');
  });

  it('submits the initial default draft and retains a later draft only on blur', () => {
    const root = '[data-testid="tags-retain-blur"]';
    cy.get(`${root} input`).should('have.value', 'initial draft').type('{enter}');
    cy.get(`${root} .sd-tag`).should('have.length', 1).and('contain.text', 'initial draft');
    cy.get('[data-testid="tag-events"]').should('have.text', 'initial-draft:["initial draft"]');
    cy.get(`${root} input`).should('have.value', '').type('keep this').blur();
    cy.get(`${root} input`).should('not.be.focused').and('have.value', 'keep this');
    cy.get(`${root} .sd-tag`).should('have.length', 1);
  });

  it('keeps input focus and draft when switching tag overflow layouts and responds to resize', () => {
    cy.get(
      '[data-testid="tags-responsive"] .sd-input-tag-tag-counter > .sd-tag-text > .sd-ellipsis-content',
    ).should('have.text', '+2');
    cy.contains('button', 'Focus tag input').click();
    cy.get('[data-testid="tags-responsive"] input')
      .should('be.focused')
      .should('have.value', 'draft');
    cy.contains('button', 'Toggle tag layout').click();
    cy.get('[data-testid="tags-responsive"]').should('have.class', 'sd-input-tag-responsive');
    cy.get('[data-testid="tags-responsive"] input')
      .should('be.focused')
      .should('have.value', 'draft');
    cy.get('[data-testid="tags-responsive"] .sd-input-tag-tag-counter:visible').should('exist');
    cy.contains('button', 'Resize tags').click();
    cy.get('[data-testid="tags-responsive"] .sd-input-tag-tag-counter:visible').should('not.exist');
    cy.get('[data-testid="tags-responsive"] .sd-input-tag-item-holder:visible').should(
      'have.length',
      4,
    );
    cy.contains('button', 'Toggle tag layout').click();
    cy.get('[data-testid="tags-responsive"] input')
      .should('be.focused')
      .should('have.value', 'draft');
  });

  it('maps tag fields, skips locked tags, honors readonly and composes FormItem context', () => {
    cy.get('[data-testid="tags-mapped"] .sd-tag')
      .first()
      .should('contain.text', 'Label:Mapped')
      .should('have.class', 'sd-tag-red');
    cy.get('[data-testid="tags-mapped"] .sd-tag-close-btn').click();
    cy.get('[data-testid="tag-events"]').should('contain.text', 'mapped-close');
    cy.get('[data-testid="tags-mapped"] .sd-tag').should('have.length', 1);
    cy.get('[data-testid="tags-mapped"] input').type('{backspace}');
    cy.get('[data-testid="tags-mapped"] .sd-tag').should('have.length', 1);
    cy.get('[data-testid="tags-readonly"] .sd-tag-close-btn').should('not.exist');
    cy.get('[data-testid="tags-readonly"] .sd-input-tag-clear-btn').should('not.exist');
    cy.get('[data-testid="tags-readonly"] input').trigger('keydown', { key: 'Backspace' });
    cy.contains('[role="tooltip"]', 'Tags are locked').should('be.visible');
    cy.get('[data-testid="tags-disabled"] input').should('be.disabled');
    cy.get('[data-testid="tags-uninjected"] input').should('not.be.disabled');
    cy.get('[data-testid="tags-uninjected"]')
      .should('have.class', 'sd-input-tag-size-small')
      .find('.sd-input-tag-clear-btn')
      .should('exist');
    cy.get('[data-testid="tags-form"] input').type('valid{enter}');
    cy.get('[data-testid="tags-form"] .sd-input-tag-clear-btn').click({ force: true });
    cy.contains('Tags required').should('be.visible');
  });

  it('keeps a user value matching the overflow counter key removable', () => {
    const root = () => cy.get('[data-testid="tags-counter-identity"]');
    root().find('.sd-input-tag-tag-counter').should('have.length', 1).and('contain.text', '+1');
    root()
      .find('.sd-input-tag-tag')
      .first()
      .should('contain.text', '__sd__more')
      .and('not.have.class', 'sd-input-tag-tag-counter')
      .find('.sd-tag-close-btn')
      .click();
    root().find('.sd-input-tag-tag-counter').should('not.exist');
    root().find('.sd-input-tag-tag').should('have.length', 2).and('contain.text', 'hidden');
    cy.get('[data-testid="tag-events"]').should('have.text', 'counter:["second","hidden"]');
  });

  it('ignores Backspace during composition and skips tags with a closability override', () => {
    const root = () => cy.get('[data-testid="tags-removal"]');
    root().find('input').focus().trigger('compositionstart');
    root().find('input').trigger('keydown', { key: 'Backspace', isComposing: true });
    root().find('.sd-input-tag-tag').should('have.length', 2);
    cy.get('[data-testid="tag-events"]').should('be.empty');
    root().find('input').trigger('compositionend', { data: '' }).type('{backspace}{backspace}');
    root().find('.sd-input-tag-tag').should('have.length', 1).and('contain.text', 'Locked');
    cy.get('[data-testid="tag-events"]').should('have.text', 'boundary:removable');
  });

  it('updates prefix and suffix layout without blurring or clearing the draft', () => {
    const root = '[data-testid="tags-retained"]';
    cy.get(`${root} input`).type('draft');
    for (const addon of ['prefix', 'suffix']) {
      const selector = `${root} .sd-input-tag-${addon}`;
      cy.contains('button', `Toggle tag ${addon}`).click();
      cy.get(selector).should('not.exist');
      cy.get(root).should('not.have.class', `sd-input-tag-has-${addon}`);
      cy.contains('button', `Toggle tag ${addon}`).click();
      cy.get(selector).should('be.visible');
      cy.get(root).should('have.class', `sd-input-tag-has-${addon}`);
      cy.get(`${root} input`).should('be.focused').and('have.value', 'draft');
    }
  });

  it('uses replaced field names for labels, duplicate detection and removal', () => {
    const root = '[data-testid="tags-live-mapping"]';
    cy.get(`${root} .sd-tag`).should('contain.text', 'Default label');
    cy.contains('button', 'Change tag mapping').click();
    cy.get(`${root} .sd-tag`).should('contain.text', 'Mapped label');
    cy.get(`${root} input`).type('existing{enter}').should('have.value', 'existing');
    cy.get(`${root} .sd-tag`).should('have.length', 1);
    cy.get('[data-testid="tag-events"]').should('have.text', 'mapped-enter:existing');
    cy.get(`${root} input`).clear().type('new{enter}');
    cy.get(`${root} .sd-tag`).should('have.length', 2);
    cy.get(`${root} .sd-tag`).first().find('.sd-tag-close-btn').click();
    cy.get(`${root} .sd-tag`).should('have.length', 1).and('contain.text', 'new');
    cy.get('[data-testid="tag-events"]').should('contain.text', 'mapped-remove:existing');
  });

  it('guards a tag with a closability override while disabled or readonly', () => {
    const root = '[data-testid="tags-guarded"]';
    cy.contains('button', 'Disable guarded tags').click();
    cy.get(`${root} input`).should('be.disabled');
    cy.get(`${root} .sd-tag-close-btn`).should('not.exist');
    cy.contains('button', 'Make guarded tags readonly').click();
    cy.get(`${root} input`).should('have.attr', 'readonly');
    cy.get(`${root} input`).focus().trigger('keydown', { key: 'Backspace' });
    cy.get(`${root} .sd-tag-close-btn`).should('not.exist');
    cy.get(`${root} .sd-tag`).should('have.length', 1).and('contain.text', 'Keep');
    cy.get('[data-testid="tag-events"]').should('be.empty');
    cy.contains('button', 'Enable guarded tags').click();
    cy.get(`${root} .sd-tag-close-btn`).click();
    cy.get(`${root} .sd-tag`).should('not.exist');
    cy.get('[data-testid="tag-events"]').should('have.text', 'guarded:keep');
  });
});
