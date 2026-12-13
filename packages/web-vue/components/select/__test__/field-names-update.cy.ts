import { isReactive, markRaw, reactive } from 'vue';

import Select from '../index';

describe('Select field names updates', () => {
  it('keeps object values and custom tag data reactive for plain options', () => {
    const options = markRaw([{ value: { id: 1, name: 'One' }, label: 'First' }]);
    const update = cy.spy();
    const change = cy.spy();
    cy.mount(Select, {
      props: {
        'multiple': true,
        'valueKey': 'id',
        options,
        'onUpdate:modelValue': update,
        'onChange': change,
      },
      slots: { tag: '<template #tag="{ data }">{{ data.value.name }}</template>' },
    });
    cy.get('.sd-select-view').click();
    cy.contains('.sd-select-option', 'First').click();
    cy.get('.sd-select-view').should('contain.text', 'One');
    cy.then(() => {
      const value = update.firstCall.args[0][0];
      expect(isReactive(value)).to.equal(true);
      expect(change.firstCall.args[0][0]).to.equal(value);
      value.name = 'Updated';
    });
    cy.get('.sd-select-view').should('contain.text', 'Updated');
  });

  it('tracks raw option changes in custom labels even for primitive values', () => {
    const option = { value: 1, label: 'First' };
    cy.mount(Select, {
      props: { options: markRaw([option]), modelValue: 1 },
      slots: { label: '<template #label="{ data }">{{ data.label }}</template>' },
    });
    cy.get('.sd-select-view').should('contain.text', 'First');
    cy.then(() => {
      reactive(option).label = 'Updated';
    });
    cy.get('.sd-select-view').should('contain.text', 'Updated');
  });

  it('tracks in-place edits to grouped options and their selected values', () => {
    const rows = reactive([{ id: 0, title: 'Zero', disabled: false }]);
    cy.mount(Select, {
      props: {
        modelValue: [0],
        multiple: true,
        fieldNames: { value: 'id', label: 'title' },
        options: [{ isGroup: true, label: 'Group', options: rows }],
        defaultPopupVisible: true,
      },
    });
    cy.contains('[role="option"]', 'Zero').should('have.attr', 'aria-selected', 'true');
    cy.then(() => {
      rows[0].title = 'Renamed';
      rows[0].disabled = true;
      rows.push({ id: 1, title: 'One', disabled: false });
    });
    cy.get('.sd-select-view').should('contain.text', 'Renamed');
    cy.contains('[role="option"]', 'Renamed').should('have.attr', 'aria-disabled', 'true');
    cy.contains('[role="option"]', 'One').should('have.attr', 'aria-selected', 'false');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ modelValue: [1] }));
    cy.contains('[role="option"]', 'One').should('have.attr', 'aria-selected', 'true');
    cy.contains('[role="option"]', 'Renamed').should('have.attr', 'aria-selected', 'false');
  });

  it('updates selected labels when the label mapping changes', () => {
    cy.mount(Select, {
      props: {
        modelValue: 'a',
        options: [{ value: 'a', label: 'Old label', title: 'New label' }],
      },
    });
    cy.get('.sd-select-view').should('contain.text', 'Old label');
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fieldNames: { label: 'title' } }));
    cy.get('.sd-select-view')
      .should('contain.text', 'New label')
      .and('not.contain.text', 'Old label');
  });

  it('uses the updated value mapping when an option is clicked', () => {
    const onChange = cy.spy().as('onChange');
    cy.mount(Select, {
      props: {
        options: [{ value: 'old', id: 'new', label: 'Option' }],
        fallbackOption: false,
        onChange,
      },
    });
    cy.get('@vue').then(({ wrapper }) => wrapper.setProps({ fieldNames: { value: 'id' } }));
    cy.get('.sd-select-view').click();
    cy.contains('.sd-select-option', 'Option').click();
    cy.get('@onChange').should('have.been.calledOnceWith', 'new');
  });
});
