import InputTag from '../index';

describe('InputTag', () => {
  for (const prefix of ['a,a', 'a, ']) {
    it(`keeps the final field editable after pasting "${prefix}"`, () => {
      cy.mount(InputTag, { props: { delimiter: ',', uniqueValue: true } });
      const root = '.sd-input-tag';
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
    cy.mount(InputTag, { props: { delimiter: ',', retainInputValue: true, uniqueValue: false } });
    const root = '.sd-input-tag';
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
      cy.mount(InputTag, { props: { delimiter: ',', retainInputValue: true, uniqueValue: false } });
      const root = '.sd-input-tag';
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
    cy.mount(InputTag, { props: { delimiter: ',', retainInputValue: true, uniqueValue: false } });
    const root = '.sd-input-tag';
    for (const value of ['a,b', 'a,b,cd']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get(`${root} input`).should('have.value', 'a,b,cd');
    cy.get(`${root} .sd-tag`).should('have.length', 3).last().should('contain.text', 'cd');
  });

  it('only commits the two edited fields of a retained batch', () => {
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const root = '.sd-input-tag';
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
      cy.mount(InputTag, { props: { delimiter: ',', uniqueValue: true } });
      const root = '.sd-input-tag';
      cy.get(`${root} input`).type(`a{enter}${prefix}b`);
      cy.get(`${root} .sd-tag`).should('have.length', 1);
      cy.get(`${root} input`).type('c,');
      cy.get(`${root} .sd-tag`).should('have.length', 2).last().should('contain.text', 'bc');
    });
  }

  it('appends a batch without replaying the unchanged suffix of a middle edit', () => {
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const root = '.sd-input-tag';
    for (const value of ['a,b,c', 'a,new,c', 'a,new,c,d,e']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).to.deep.equal([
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
    cy.mount(InputTag, { props: { delimiter: ',', uniqueValue: true } });
    const input = () => cy.get('input');
    input().type('a{enter}');
    for (const value of ['a,a', ',,']) {
      input().invoke('val', value).trigger('input');
      input().type('{enter}');
      cy.get('.sd-tag').should('have.length', 1);
    }
  });

  it('trims the last field before checking for duplicates and blanks on Enter', () => {
    cy.mount(InputTag, { props: { delimiter: ',', uniqueValue: true, retainInputValue: true } });
    const root = '.sd-input-tag';
    const input = () => cy.get(`${root} input`);
    input().type('a,');
    for (const value of ['a, a ', 'a,   ']) {
      input().invoke('val', value).trigger('input');
      input().type('{enter}');
      cy.get(`${root} .sd-tag`).should('have.length', 1);
    }
    input().invoke('val', 'a, b ').trigger('input');
    input().type('{enter}');
    cy.get('@vue').should(({ wrapper }) =>
      expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).to.deep.equal(['a', 'b']),
    );
  });

  for (const key of ['{enter}', ',']) {
    it(`retries skipped duplicates with ${key} after clearing only the controlled tags`, () => {
      cy.mount({
        components: { InputTag },
        data: () => ({ batch: [] as string[], draft: '' }),
        template:
          '<div><InputTag data-testid="controlled-batch" v-model="batch" v-model:input-value="draft" delimiter="," unique-value :retain-input-value="{create:true,blur:true}"/><button @click="batch=[]">Clear tags only</button></div>',
      });
      const input = () => cy.get('[data-testid="controlled-batch"] input');
      const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
      input().type('a{enter}').clear();
      input().invoke('val', 'a,a').trigger('input');
      tags().should('have.length', 1);
      cy.contains('button', 'Clear tags only').click();
      tags().should('not.exist');
      input().should('have.value', 'a,a').type(key);
      tags().should('have.length', 1);
      cy.get('@vue').should(({ wrapper }) => expect(wrapper.vm.batch).to.deep.equal(['a']));
    });
  }
  it('keeps committed tags when the parent rejects an edit and a blur clear', () => {
    cy.mount({
      components: { InputTag },
      data: () => ({ draft: '' }),
      template:
        '<InputTag data-testid="limited-draft" :input-value="draft" @update:input-value="$event && $event.length <= 3 && (draft = $event)" delimiter="," :retain-input-value="{create:true}" :unique-value="false" />',
    });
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
    cy.mount(InputTag, {
      props: { defaultInputValue: 'a,b', delimiter: ',' },
      attrs: { 'data-testid': 'preset-draft' },
    });
    const input = () => cy.get('[data-testid="preset-draft"] input');
    const tags = () => cy.get('[data-testid="preset-draft"] .sd-tag');
    input().should('have.value', 'a,b').type('{end}c');
    input().should('have.value', 'a,bc');
    tags().should('not.exist');
    input().type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'bc');
  });
  it('edits a parent-replaced draft without committing the existing delimiter', () => {
    cy.mount({
      components: { InputTag },
      data: () => ({ draft: '' }),
      template: `<div>
        <InputTag data-testid="controlled-batch" delimiter="," retain-input-value v-model:input-value="draft" />
        <button @click="draft='a,b'">Replace draft</button>
      </div>`,
    });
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
      cy.mount({
        components: { InputTag },
        data: () => ({ batch: [] as string[], text: '', draft }),
        template: `<div>
          <InputTag data-testid="controlled-batch" delimiter="," retain-input-value v-model="batch" v-model:input-value="text" />
          <button @click="batch=[];text=draft">Load {{draft}}</button>
        </div>`,
      });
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
    cy.mount(InputTag, {
      props: { delimiter: ',', retainInputValue: true },
      attrs: { 'data-testid': 'controlled-batch' },
    });
    const input = () => cy.get('[data-testid="controlled-batch"] input');
    const tags = () => cy.get('[data-testid="controlled-batch"] .sd-tag');
    input().type('a;b');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ delimiter: ';' }));
    input().should('have.value', 'a;b').type('{end}c');
    input().should('have.value', 'a;bc');
    tags().should('not.exist');
    input().type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'bc');
  });
  it('does not recreate deleted tags when an inline regex is rendered again', () => {
    cy.mount({
      components: { InputTag },
      data: () => ({ tags: [] as string[] }),
      template:
        '<InputTag data-testid="inline-regex" v-model="tags" :delimiter="/,/" retain-input-value :unique-value="false" />',
    });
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
    cy.mount(InputTag, {
      props: { delimiter: /(,)/y, retainInputValue: true, uniqueValue: false },
      attrs: { 'data-testid': 'sticky-regex' },
    });
    const input = () => cy.get('[data-testid="sticky-regex"] input');
    const tags = () => cy.get('[data-testid="sticky-regex"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 2);
    tags().first().should('contain.text', 'a');
    tags().last().should('contain.text', 'b');
    input().type('{enter}');
    tags().should('have.length', 2);
  });

  for (const delayTags of [false, true]) {
    for (const delayInput of [false, true]) {
      it(`accepts a controlled batch once (delayTags=${delayTags}, delayInput=${delayInput})`, () => {
        cy.mount({
          components: { InputTag },
          data: () => ({ accepted: [] as string[], draft: '' }),
          methods: {
            accept(next: string[]) {
              if (delayTags)
                setTimeout(() => {
                  this.accepted = next;
                }, 10);
              else this.accepted = next;
            },
            edit(next: string) {
              if (delayInput)
                setTimeout(() => {
                  this.draft = next;
                }, 20);
              else this.draft = next;
            },
          },
          template:
            '<InputTag data-testid="late" :model-value="accepted" @update:model-value="accept" :input-value="draft" @update:input-value="edit" delimiter="," retain-input-value :unique-value="false" />',
        });
        const root = '[data-testid="late"]';
        const input = () => cy.get(`${root} input`);
        const tags = () => cy.get(`${root} .sd-tag`);
        input().invoke('val', 'a,b').trigger('input');
        tags().should('have.length', 2);
        input().should('have.value', 'a,b').type('{enter}');
        cy.get('@vue').should(({ wrapper }) =>
          expect(wrapper.findComponent(InputTag).emitted('update:modelValue')).to.have.length(1),
        );
        tags().should('have.length', 2);
      });
    }
  }
  it('keeps an escaped comma in the draft after a partial paste', () => {
    cy.mount(InputTag, {
      props: { delimiter: /(?<!\\),/y },
      attrs: { 'data-testid': 'escaped-paste' },
    });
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
    cy.mount({
      components: { InputTag },
      data: () => ({ accepted: [] as string[] }),
      template:
        '<InputTag data-testid="partial" :model-value="accepted" @update:model-value="accepted=accepted.length ? $event : $event.slice(0,1)" delimiter="," retain-input-value :unique-value="false" />',
    });
    const input = () => cy.get('[data-testid="partial"] input');
    const tags = () => cy.get('[data-testid="partial"] .sd-tag');
    input().invoke('val', 'a,b').trigger('input');
    tags().should('have.length', 1).and('contain.text', 'a');
    input().should('have.value', 'a,b').type('{enter}');
    tags().should('have.length', 2).last().should('contain.text', 'b');
  });
  it('accepts the same retained batch after a parent reset', () => {
    cy.mount({
      components: { InputTag },
      data: () => ({ batch: [] as string[], draft: '' }),
      template: `<div>
      <InputTag data-testid="controlled-batch" delimiter="," :retain-input-value="{create:true,blur:true}" v-model="batch" v-model:input-value="draft" />
      <button @click="batch=[];draft=''">Reset batch</button>
    </div>`,
    });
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
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const root = '.sd-input-tag';
    for (const value of ['a,b,c', 'a,,c', 'a,new,c', 'a,new,c,']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
    }
    cy.get(`${root} .sd-tag`).should('have.length', 4).last().should('contain.text', 'new');
  });
  it('does not consume a retained suffix ending with a delimiter while editing', () => {
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const root = '.sd-input-tag';
    for (const value of ['a,b,c,', 'a,,c,', 'a,n,c,', 'a,ne,c,', 'a,new,c,']) {
      cy.get(`${root} input`).invoke('val', value).trigger('input');
      cy.get(`${root} .sd-tag`).should('have.length', 3);
    }
    cy.get(`${root} input`).type('{enter}');
    cy.get(`${root} .sd-tag`).should('have.length', 4).last().should('contain.text', 'new');
  });
  it('keeps unchanged retained fields committed when editing the last tag', () => {
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const input = () => cy.get('input');
    input().invoke('val', 'a,b').trigger('input');
    cy.get('.sd-tag').should('have.length', 2);
    input().type('{end}{backspace}c,').should('have.value', 'a,c,');
    cy.get('.sd-tag').should('have.length', 3).last().should('contain.text', 'c');
  });
  it('consumes only the new suffix of a retained batch', () => {
    cy.mount(InputTag, {
      props: { delimiter: ',', uniqueValue: false, retainInputValue: { create: true } },
    });
    const input = () => cy.get('input');
    const expectTags = (expected: string[]) => {
      cy.get('.sd-input-tag-tag').should('have.length', expected.length);
      cy.get('@vue').should(({ wrapper }) => {
        expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).to.deep.equal(expected);
      });
    };
    input().type('a,bc').should('have.value', 'a,bc');
    expectTags(['a']);
    input().type('{enter}');
    expectTags(['a', 'bc']);
    input().type(',de');
    expectTags(['a', 'bc']);
    input().type(',');
    expectTags(['a', 'bc', 'de']);
  });
  it('retains the original draft after delimited creation', () => {
    cy.mount(InputTag, { props: { delimiter: ',', retainInputValue: { create: true } } });
    cy.get('input').invoke('val', 'a, b').trigger('input');
    cy.get('.sd-tag').should('have.length', 2);
    cy.get('input').should('have.value', 'a, b');
  });
  it('accepts a delimited batch and stops at the creation limit', () => {
    cy.mount(InputTag, {
      props: {
        createTag: (text: string) => ({ value: text.toLowerCase(), label: text.toLowerCase() }),
        max: 2,
        uniqueValue: true,
        delimiter: ',',
      },
    });
    cy.get('input').invoke('val', 'ONE,one,TWO,three').trigger('input');
    cy.get('.sd-tag').should('have.length', 2).and('contain.text', 'two');
    cy.get('input').should('have.value', '').type('more{enter}').should('have.value', 'more');
    cy.get('.sd-tag').should('have.length', 2);
  });
  it('updates mapped labels after a partial field mapping changes', () => {
    cy.mount(InputTag, {
      props: {
        modelValue: [
          { value: 'id', label: 'Default label', title: 'Mapped label', closable: true },
        ],
      },
    });
    cy.get('.sd-tag').should('contain.text', 'Default label');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fieldNames: { label: 'title' } }));
    cy.get('.sd-tag').should('contain.text', 'Mapped label');
    cy.get('.sd-tag-close-btn').click({ force: true });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')![0][0]).to.deep.equal([]);
    });
  });

  it('should emit change on enter', () => {
    cy.mount(InputTag);
    cy.get('input').type('test{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      const emits = wrapper.emitted('change');
      expect(emits).to.have.length(1);
      expect(emits![0][0]).to.deep.equal(['test']);
    });
  });

  it('should remove a tag and clear all', () => {
    cy.mount(InputTag, {
      props: { defaultValue: ['test', 'test-2', 'test-3'], allowClear: true },
    });
    cy.get('.sd-tag').should('have.length', 3);
    cy.get('.sd-tag-close-btn').eq(1).click({ force: true });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('remove')).to.have.length(1);
    });
    cy.get('.sd-input-tag-clear-btn').click({ force: true });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('clear')).to.have.length(1);
    });
  });

  it('responsive mode collapses overflow tags into the counter', () => {
    cy.mount({
      components: { InputTag },
      template: `
        <div style="width: 150px;">
          <InputTag :default-value="['one', 'two', 'three']" max-tag-count="responsive" />
        </div>
      `,
    });
    cy.wait(300);
    cy.get('.sd-input-tag-tag-counter:visible').should('have.text', '+2');
    cy.document().then((doc) => {
      const normalTags = [...doc.querySelectorAll('.sd-input-tag-inner .sd-input-tag-tag')].filter(
        (el) =>
          (el as HTMLElement).offsetParent !== null &&
          !el.classList.contains('sd-input-tag-tag-counter'),
      );
      expect(normalTags, 'only the fitting tag remains visible').to.have.length(1);
      normalTags.forEach((el) => {
        const text = el.textContent ?? '';
        expect(el.scrollWidth <= el.clientWidth + 1, `tag "${text}" not middle-truncated`).to.equal(
          true,
        );
      });
    });
  });

  it('responsive mode keeps per-item holders for enter/leave transitions', () => {
    cy.mount({
      components: { InputTag },
      template: `
        <div style="width: 400px;">
          <InputTag :default-value="['one', 'two']" max-tag-count="responsive" />
        </div>
      `,
    });
    cy.wait(300);
    cy.get('.sd-input-tag-item-holder').should('have.length', 2);
    cy.get('.sd-tag-close-btn').first().click({ force: true });
    cy.wait(300);
    cy.get('.sd-input-tag-item-holder').should('have.length', 1);
  });

  it('updates the responsive counter after values change', () => {
    cy.mount({
      components: { InputTag },
      template: `
        <div style="width: 150px;">
          <InputTag v-model="value" max-tag-count="responsive" />
          <button class="append-value" @click="value.push('four')">append</button>
        </div>
      `,
      data: () => ({ value: ['one', 'two', 'three'] }),
    });

    cy.get('.sd-input-tag-tag-counter:visible').should('have.text', '+2');
    cy.get('.append-value').click();
    cy.get('.sd-input-tag-tag-counter:visible').should('have.text', '+3');
  });

  it('emits update:modelValue when a tag is added', () => {
    cy.mount(InputTag, { props: { modelValue: ['a'] } });
    cy.get('input').type('b{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')![0][0]).to.deep.equal(['a', 'b']);
    });
  });

  it('v-model syncs the tag list', () => {
    cy.mount({
      components: { InputTag },
      template: `<InputTag v-model="value" />`,
      data: () => ({ value: ['a'] }),
    });
    cy.get('input').type('b{enter}');
    cy.get('.sd-input-tag-tag').should('have.length', 2);
  });

  it('emits inputValueChange and pressEnter while typing', () => {
    cy.mount(InputTag);
    cy.get('input').type('hi{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      const inputValueChange = wrapper.emitted('inputValueChange');
      expect(inputValueChange![0][0]).to.equal('h');
      expect(inputValueChange![1][0]).to.equal('hi');
      // enter adds the tag and then clears the input
      expect(inputValueChange![2][0]).to.equal('');
      expect(wrapper.emitted('update:inputValue')).to.have.length(inputValueChange!.length);
      expect(wrapper.emitted('pressEnter')![0][0]).to.equal('hi');
    });
  });

  it('enter with an empty input adds nothing', () => {
    cy.mount(InputTag);
    cy.get('input').type('{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')).to.equal(undefined);
      expect(wrapper.emitted('pressEnter')).to.equal(undefined);
    });
  });

  it('backspace removes the last closable tag when the input is empty', () => {
    cy.mount(InputTag, { props: { defaultValue: ['a', 'b'] } });
    cy.get('input').type('{backspace}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('remove')![0][0]).to.equal('b');
      expect(wrapper.emitted('change')![0][0]).to.deep.equal(['a']);
    });
    cy.get('.sd-input-tag-tag').should('have.length', 1);
  });

  it('backspace does not remove a tag while the input has text', () => {
    cy.mount(InputTag, { props: { defaultValue: ['a', 'b'] } });
    cy.get('input').type('x{backspace}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('remove')).to.equal(undefined);
      expect(wrapper.emitted('change')).to.equal(undefined);
    });
    cy.get('.sd-input-tag-tag').should('have.length', 2);
  });

  it('uniqueValue blocks duplicate tags but still emits pressEnter', () => {
    cy.mount(InputTag, { props: { defaultValue: ['test'], uniqueValue: true } });
    cy.get('input').type('test{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('pressEnter')).to.have.length(1);
      expect(wrapper.emitted('change')).to.equal(undefined);
    });
    cy.get('.sd-input-tag-tag').should('have.length', 1);
  });

  it('retainInputValue.create keeps input text after creating a tag', () => {
    cy.mount(InputTag, { props: { retainInputValue: { create: true } } });
    cy.get('input').type('test{enter}');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')).to.have.length(1);
    });
    cy.get('input').should('have.value', 'test');
  });

  it('retainInputValue.blur keeps input text on blur', () => {
    cy.mount(InputTag, { props: { retainInputValue: { blur: true } } });
    cy.get('input').type('abc');
    cy.get('input').blur();
    cy.get('input').should('have.value', 'abc');
  });

  it('blur clears pending input text by default', () => {
    cy.mount(InputTag);
    cy.get('input').type('abc');
    cy.get('input').blur();
    cy.get('input').should('have.value', '');
  });

  it('disabled blocks editing and hides closers and clear button', () => {
    cy.mount(InputTag, {
      props: { defaultValue: ['a'], allowClear: true, disabled: true },
    });
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-disabled');
    cy.get('input').should('have.attr', 'disabled');
    cy.get('.sd-tag-close-btn').should('not.exist');
    cy.get('.sd-input-tag-clear-btn').should('not.exist');
  });

  it('readonly hides close buttons and makes the input readonly', () => {
    cy.mount(InputTag, { props: { defaultValue: ['a'], readonly: true } });
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-readonly');
    cy.get('input').should('have.attr', 'readonly');
    cy.get('.sd-tag-close-btn').should('not.exist');
  });

  it('maxTagCount truncates tags and shows a counter', () => {
    cy.mount(InputTag, {
      props: { defaultValue: ['a', 'b', 'c', 'd'], maxTagCount: 2 },
    });
    cy.get('.sd-input-tag-tag').should('have.length', 3);
    // 测量副本会重复文本，用 contain 断言
    cy.get('.sd-input-tag-tag-counter').should('contain.text', '+2');
    // the counter tag itself is not closable
    cy.get('.sd-tag-close-btn').should('have.length', 2);
  });

  it('fieldNames maps custom object tag data', () => {
    cy.mount(InputTag, {
      props: {
        defaultValue: [
          { id: 1, name: 'One', canClose: false },
          { id: 2, name: 'Two', canClose: true },
        ],
        fieldNames: { value: 'id', label: 'name', closable: 'canClose' },
      },
    });
    cy.get('.sd-input-tag-tag').should('have.length', 2);
    cy.get('.sd-input-tag-tag').eq(0).should('contain', 'One');
    cy.get('.sd-tag-close-btn').should('have.length', 1);
    cy.get('.sd-tag-close-btn').click({ force: true });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('remove')![0][0]).to.equal(2);
    });
  });

  it('formatTag formats the tag label', () => {
    cy.mount(InputTag, {
      props: { defaultValue: ['test'], formatTag: (data: { value: string }) => `#${data.value}` },
    });
    cy.get('.sd-input-tag-tag').should('contain', '#test');
  });

  it('tag slot customizes tag content', () => {
    cy.mount({
      components: { InputTag },
      template: `
        <InputTag :default-value="['test']">
          <template #tag="{ data }"><b class="custom-tag">{{ data.value }}!</b></template>
        </InputTag>
      `,
    });
    cy.get('.custom-tag').should('have.text', 'test!');
  });

  it('prefix and suffix slots render', () => {
    cy.mount({
      components: { InputTag },
      template: `
        <InputTag>
          <template #prefix><span class="my-prefix">P:</span></template>
          <template #suffix><span class="my-suffix">S:</span></template>
        </InputTag>
      `,
    });
    cy.get('.sd-input-tag-prefix .my-prefix').should('have.text', 'P:');
    cy.get('.sd-input-tag-suffix .my-suffix').should('have.text', 'S:');
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-has-prefix');
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-has-suffix');
  });

  it('emits focus and blur', () => {
    cy.mount(InputTag);
    cy.get('input').focus();
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-focus');
    cy.get('input').blur();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('focus')).to.have.length(1);
      expect(wrapper.emitted('blur')).to.have.length(1);
    });
  });

  it('focused prop forces the focus class', () => {
    cy.mount(InputTag, { props: { focused: true } });
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-focus');
  });

  it('placeholder is removed once a tag exists', () => {
    cy.mount(InputTag, { props: { placeholder: 'please input' } });
    cy.get('input').should('have.attr', 'placeholder', 'please input');
    cy.get('input').type('a{enter}');
    cy.get('input').should('not.have.attr', 'placeholder');
  });

  it('disabledInput renders the input readonly', () => {
    cy.mount(InputTag, { props: { disabledInput: true } });
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-disabled-input');
    cy.get('input').should('have.attr', 'readonly');
  });

  it('inputAttrs are forwarded to the input element', () => {
    cy.mount(InputTag, { props: { inputAttrs: { maxlength: '5' } } });
    cy.get('input').should('have.attr', 'maxlength', '5');
  });

  it('size and error apply modifier classes', () => {
    cy.mount(InputTag, { props: { size: 'mini', error: true } });
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-size-mini');
    cy.get('.sd-input-tag').should('have.class', 'sd-input-tag-error');
  });

  it('exposed focus() focuses the inner input', () => {
    cy.mount({
      components: { InputTag },
      template: `<InputTag ref="tagRef" />`,
    });
    cy.get('@vue')
      .then(({ wrapper }) => {
        (wrapper.vm.$refs.tagRef as unknown as { focus: () => void }).focus();
      })
      .then(() => {
        cy.focused().should('have.class', 'sd-input-tag-input');
      });
  });
});
