import { h } from 'vue';

import TreeSelect from '../index';

const options = [
  {
    label: 'Root',
    key: 'root',
    children: [
      { label: 'Leaf 1', key: 'leaf-1' },
      { label: 'Leaf 2', key: 'leaf-2' },
    ],
  },
];

const fieldNames = { title: 'label' };

const titleData = [
  {
    key: 'root',
    title: 'Root',
    children: [
      { key: 'leaf-1', title: 'Leaf 1' },
      { key: 'leaf-2', title: 'Leaf 2' },
    ],
  },
];

const openPopup = () => cy.get('.sd-select-view').click();

const checkNode = (key: string) =>
  cy.get(`.sd-tree-node[data-key="${key}"] .sd-checkbox-target`).first().click({ force: true });

describe('TreeSelect', () => {
  it('can choose another single value without reopening', () => {
    cy.mount(TreeSelect, { props: { disableCloseOnSelect: true, data: titleData[0].children } });
    cy.get('.sd-select-view').click();
    cy.contains('.sd-tree-node-title', 'Leaf 1').click();
    cy.contains('.sd-tree-node-title', 'Leaf 2').should('be.visible').click();
    cy.get('.sd-select-view').should('contain.text', 'Leaf 2');
  });
  it('limits multiple selection without preventing deselection', () => {
    cy.mount(TreeSelect, { props: { data: titleData[0].children, multiple: true, maxCount: 1 } });
    openPopup();
    const choose = (key: string) => cy.get(`[data-key="${key}"] .sd-tree-node-title`).click();
    choose('leaf-1');
    choose('leaf-2');
    cy.get('.sd-tag').should('have.length', 1).and('contain.text', 'Leaf 1');
    choose('leaf-1');
    choose('leaf-2');
    cy.get('.sd-tag').should('have.length', 1).and('contain.text', 'Leaf 2');
  });
  it('removes numeric key zero from checked tags without removing its sibling', () => {
    cy.mount(TreeSelect, {
      props: {
        treeCheckable: true,
        defaultValue: [0, 1],
        data: [
          { key: 0, title: 'Zero' },
          { key: 1, title: 'One' },
        ],
      },
    });
    cy.get('.sd-select-view-tag').first().find('.sd-tag-close-btn').click({ force: true });
    cy.get('.sd-select-view-tag').should('have.length', 1).and('contain.text', 'One');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([[1]]);
    });
  });

  it('opens the tree from a custom trigger slot', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, defaultValue: '0-0' },
      slots: {
        trigger: (scope: import('../interface').TreeSelectTriggerSlotProps) =>
          h(
            'button',
            { class: 'custom-trigger' },
            `${scope.displayValue}|${scope.selectedOptions[0]?.label}|${scope.popupVisible}`,
          ),
      },
    });
    cy.get('.sd-select-view').should('not.exist');
    cy.get('.custom-trigger').should('contain.text', '0-0');
    cy.get('.custom-trigger').click();
    cy.get('.custom-trigger').should('contain.text', 'true');
    cy.get('.sd-tree-select-popup').should('be.visible');
  });

  it('passes spinProps to the loading popup', () => {
    cy.mount(TreeSelect, {
      props: {
        data: [],
        loading: true,
        defaultPopupVisible: true,
        spinProps: { tip: '树加载中', dot: true },
      },
    });
    cy.get('.sd-tree-select-popup .sd-dot-loading').should('exist');
    cy.get('.sd-tree-select-popup .sd-spin-tip').should('have.text', '树加载中');
  });

  it('renders the default empty state', () => {
    cy.mount(TreeSelect, { props: { data: [] } });
    openPopup();
    cy.get('.sd-tree-select-popup .sd-empty').should('be.visible');
    cy.get('.sd-tree-select-popup').invoke('outerHeight').should('be.greaterThan', 0);
  });

  it('supports options alias and showPath', () => {
    cy.mount(TreeSelect, {
      props: { options, showPath: true, defaultValue: 'leaf-2', fieldNames },
    });
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should(
      'have.text',
      'Root / Leaf 2',
    );
    cy.get('@vue').then(({ wrapper }) => cy.wrap(wrapper.setProps({ showPath: false })));
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should('have.text', 'Leaf 2');
    cy.get('@vue').then(({ wrapper }) =>
      cy.wrap(wrapper.setProps({ showPath: true, separator: ' | ' })),
    );
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should(
      'have.text',
      'Root | Leaf 2',
    );
  });

  it('supports the v-model:show alias', () => {
    cy.mount(TreeSelect, { props: { show: false, options, fieldNames } });
    openPopup();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:show')?.[0]).to.deep.equal([true]);
      expect(wrapper.emitted('showChange')?.[0]).to.deep.equal([true]);
    });
  });

  it('renders every default option with Ellipsis and supports performant mode', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        defaultPopupVisible: true,
        treeProps: { defaultExpandAll: true },
      },
    });
    cy.get('@vue').should(({ wrapper }) => {
      const panel = wrapper.findComponent({ name: 'TreeSelectPanel' });
      expect(panel.props('ellipsis')).to.equal(true);
      const tree = panel.findComponent({ name: 'Tree' });
      expect(tree.props('ellipsis')).to.equal(true);
      expect(tree.props('virtualListProps')).to.equal(undefined);
    });
    cy.get('.sd-tree-node .sd-ellipsis').should('have.length', 3);
    cy.get('@vue').then(({ wrapper }) =>
      cy.wrap(wrapper.setProps({ ellipsis: 'performant-ellipsis' })),
    );
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.findComponent({ name: 'TreeSelectPanel' }).props('ellipsis')).to.equal(
        'performant-ellipsis',
      );
    });
  });

  it('enables virtual scrolling only when virtualListProps is explicitly configured', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        defaultPopupVisible: true,
        virtualListProps: { itemSize: 28, height: 160 },
      },
    });
    cy.get('@vue').should(({ wrapper }) => {
      const tree = wrapper.findComponent({ name: 'Tree' });
      expect(tree.props('virtualListProps').itemSize).to.equal(28);
      expect(tree.props('virtualListProps').height).to.equal(160);
      expect(tree.findComponent({ name: 'VirtualList' }).exists()).to.equal(true);
    });
  });

  for (const virtual of [true, false]) {
    it(`stays at the bottom when collapsing a branch in a ${virtual ? 'virtual' : 'regular'} popup`, () => {
      const data = Array.from({ length: 31 }, (_, index) => ({
        key: `root-${index}`,
        title: `Root ${index}`,
        children: index === 30 ? titleData[0]!.children : undefined,
      }));
      cy.mount(TreeSelect, {
        global: { stubs: { transition: false } },
        props: {
          data,
          defaultPopupVisible: true,
          treeProps: { defaultExpandedKeys: ['root-30'] },
          ...(virtual ? { virtualListProps: { height: 160, itemSize: 32, fixedSize: true } } : {}),
        },
      });
      const scroller = virtual
        ? '.sd-tree-select-popup .sd-virtual-list-scroller'
        : '.sd-tree-select-tree-wrapper [data-overlayscrollbars-viewport]';
      cy.get('[data-key="root-0"]').should('be.visible');
      cy.get(scroller).scrollTo('bottom');
      cy.get('[data-key="leaf-2"]').should('be.visible');
      cy.get(scroller).then(([viewport]) => {
        const oldHeight = viewport.scrollHeight;
        expect(viewport.scrollTop).to.be.greaterThan(0);
        cy.get('[data-key="root-30"] .sd-tree-node-switcher-icon').click({ scrollBehavior: false });
        cy.get('[data-key="root-30"]').should('have.attr', 'aria-expanded', 'false');
        cy.get(scroller).should(([nextViewport]) => {
          expect(nextViewport.scrollHeight).to.be.lessThan(oldHeight);
          expect(nextViewport.scrollTop).to.be.greaterThan(0);
          expect(nextViewport.scrollTop).to.equal(
            nextViewport.scrollHeight - nextViewport.clientHeight,
          );
        });
      });
    });
  }

  it('supports explicitly enabling virtual scrolling with the virtualScroll alias', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        defaultPopupVisible: true,
        virtualScroll: true,
      },
    });
    cy.get('@vue').should(({ wrapper }) => {
      const tree = wrapper.findComponent({ name: 'Tree' });
      expect(tree.props('virtualListProps').height).to.equal('200px');
      expect(tree.findComponent({ name: 'VirtualList' }).exists()).to.equal(true);
    });
  });

  it('keeps virtual scrolling disabled when virtualScroll is false', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        defaultPopupVisible: true,
        virtualScroll: false,
        virtualListProps: { itemSize: 28, height: 160 },
      },
    });
    cy.get('@vue').should(({ wrapper }) => {
      const tree = wrapper.findComponent({ name: 'Tree' });
      expect(tree.props('virtualListProps')).to.equal(undefined);
      expect(tree.findComponent({ name: 'VirtualList' }).exists()).to.equal(false);
    });
  });

  it('renders a custom tag slot with the selected tree option data', () => {
    cy.mount(TreeSelect, {
      props: { multiple: true, defaultValue: ['leaf-1'], options, fieldNames },
      slots: {
        tag: ({ data }: { data: { label: string } }) =>
          h('span', { class: 'tree-custom-tag' }, `Tree:${data.label}`),
      },
    });
    cy.get('.tree-custom-tag').should('have.text', 'Tree:Leaf 1');
  });

  it('hides the arrow icon when showArrow is false', () => {
    cy.mount(TreeSelect, { props: { showArrow: false, options, fieldNames } });
    cy.get('.sd-select-view-arrow-icon').should('not.exist');
  });

  it('collapses child nodes by default and expands them via the switcher', () => {
    cy.mount(TreeSelect, { props: { options, fieldNames, defaultPopupVisible: true } });
    // defaultExpandAll 默认 false：仅根节点可见
    cy.get('.sd-tree-node').should('have.length', 1);
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('not.exist');
    // 通过 switcher 展开后子节点可见
    cy.get('.sd-tree-node[data-key="root"] .sd-tree-node-switcher-icon').click();
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="leaf-2"]').should('be.visible');
  });

  it('expands all nodes when treeProps.defaultExpandAll is true', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        defaultPopupVisible: true,
        treeProps: { defaultExpandAll: true },
      },
    });
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="leaf-2"]').should('be.visible');
  });

  it('supports treeCheckable checkbox selection', () => {
    cy.mount(TreeSelect, {
      props: {
        modelValue: [],
        options,
        treeCheckable: true,
        allowSearch: true,
        fieldNames,
        treeProps: { defaultExpandAll: true },
      },
    });
    openPopup();
    checkNode('leaf-1');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([['leaf-1']]);
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([['leaf-1']]);
    });
  });

  it('supports the checkable alias as checkbox mode', () => {
    cy.mount(TreeSelect, {
      props: {
        modelValue: [],
        options,
        checkable: true,
        allowSearch: true,
        fieldNames,
        treeProps: { defaultExpandAll: true },
      },
    });
    openPopup();
    checkNode('leaf-2');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([['leaf-2']]);
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([['leaf-2']]);
    });
  });

  it('trigger exposes the tree popup relationship and expanded state', () => {
    cy.mount(TreeSelect, { props: { options, fieldNames } });
    cy.get('.sd-select-view').should('have.attr', 'aria-haspopup', 'tree');
    cy.get('.sd-select-view').should('have.attr', 'aria-expanded', 'false');
    // combobox 语义落到可聚焦的 input（经 inputAttrs）
    cy.get('input').should('have.attr', 'role', 'combobox');
    cy.get('input').should('have.attr', 'aria-haspopup', 'tree');
    cy.get('input').should('have.attr', 'aria-expanded', 'false');
    openPopup();
    cy.get('.sd-select-view').should('have.attr', 'aria-expanded', 'true');
    cy.get('input').should('have.attr', 'aria-expanded', 'true');
    cy.get('.sd-select-view')
      .invoke('attr', 'aria-controls')
      .then((popupId) => {
        cy.get(`#${popupId}`).find('[role="tree"]').should('be.visible');
      });
  });

  it('selects a leaf in single mode, closes the popup and emits change', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, treeProps: { defaultExpandAll: true } },
    });
    openPopup();
    cy.get('.sd-tree-node[data-key="leaf-1"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[0]).to.deep.equal(['leaf-1']);
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal(['leaf-1']);
      // [0] 是打开弹层时的 [true]，选中叶子后最后一条应为 [false]
      const popupChanges = wrapper.emitted('update:popupVisible');
      const lastPopupChange = popupChanges?.[popupChanges.length - 1];
      expect(lastPopupChange).to.deep.equal([false]);
    });
    cy.get('.sd-tree-select-popup').should('not.be.visible');
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should('have.text', 'Leaf 1');
  });

  it('keeps the popup open and supports tag removal in multiple mode', () => {
    cy.mount(TreeSelect, {
      props: { multiple: true, options, fieldNames, treeProps: { defaultExpandAll: true } },
    });
    openPopup();
    cy.get('.sd-tree-node[data-key="leaf-1"] .sd-tree-node-title').click();
    cy.get('.sd-tree-node[data-key="leaf-2"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([['leaf-1']]);
      expect(wrapper.emitted('change')?.[1]).to.deep.equal([['leaf-1', 'leaf-2']]);
    });
    cy.get('.sd-tree-select-popup').should('be.visible');
    // 移除第一个 tag
    cy.get('.sd-select-view-tag').first().find('.sd-tag-close-btn').click({ force: true });
    cy.get('.sd-select-view-tag').should('have.length', 1);
    cy.get('.sd-select-view-tag').should('contain.text', 'Leaf 2');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[2]).to.deep.equal([['leaf-2']]);
    });
  });

  it('clears the value and emits clear + change when allowClear', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, defaultValue: 'leaf-1', allowClear: true, placeholder: 'pick' },
    });
    cy.get('.sd-select-view-clear-btn').should('exist');
    cy.get('.sd-select-view-clear-btn').click({ force: true });
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('clear')).to.have.length(1);
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([undefined]);
    });
    cy.get('.sd-select-view input').should('have.attr', 'placeholder', 'pick');
  });

  it('filters nodes via search input and emits search + update:inputValue', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, allowSearch: true, treeProps: { defaultExpandAll: true } },
    });
    openPopup();
    cy.get('.sd-select-view input').type('leaf-1');
    cy.get('@vue').should(({ wrapper }) => {
      const searches = wrapper.emitted('search');
      expect(searches).to.not.equal(undefined);
      const lastSearch = searches?.[searches.length - 1];
      expect(lastSearch).to.deep.equal(['leaf-1']);
      const inputChanges = wrapper.emitted('update:inputValue');
      const lastInput = inputChanges?.[inputChanges.length - 1];
      expect(lastInput).to.deep.equal(['leaf-1']);
    });
    // 默认按 key 过滤：root 作为父路径保留
    cy.get('.sd-tree-node').should('have.length', 2);
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
  });

  it('temporarily expands matches and restores the manual expansion after clearing search', () => {
    cy.mount(TreeSelect, { props: { allowSearch: true, data: titleData } });
    const input = () => cy.get('.sd-select-view input');
    const root = () => cy.get('.sd-tree-select-popup [data-key="root"]');
    openPopup();
    root().should('have.attr', 'aria-expanded', 'false');
    input().type('leaf-1');
    cy.get('.sd-tree-select-popup [data-key="leaf-1"]').should('be.visible');
    cy.get('.sd-tree-select-popup [data-key="leaf-2"]').should('not.exist');
    input().clear();
    root().should('have.attr', 'aria-expanded', 'false');
    root().find('.sd-tree-node-switcher-icon').click();
    input().type('leaf-1');
    cy.get('.sd-tree-select-popup [data-key="leaf-2"]').should('not.exist');
    input().clear();
    root().should('have.attr', 'aria-expanded', 'true');
    cy.get('.sd-tree-select-popup [data-key="leaf-2"]').should('be.visible');
    input().type('no-match');
    cy.get('.sd-tree-select-popup .sd-empty').should('be.visible');
    cy.get('.sd-tree-select-popup [role="tree"]').should('not.be.visible');
    input().clear();
    root().should('have.attr', 'aria-expanded', 'true');
    cy.get('.sd-tree-select-popup [data-key="leaf-2"]').should('be.visible');
  });

  it('retains externally controlled expansion when clearing temporary search results', () => {
    cy.mount(TreeSelect, {
      props: {
        allowSearch: true,
        treeProps: { expandedKeys: ['root'] },
        data: [
          {
            key: 'root',
            title: 'Root',
            children: [
              { key: 'one', title: 'One' },
              { key: 'two', title: 'Two' },
            ],
          },
        ],
      },
    });
    const input = () => cy.get('.sd-select-view input');
    const root = () => cy.get('.sd-tree-select-popup [data-key="root"]');
    openPopup();
    root().should('have.attr', 'aria-expanded', 'true');
    cy.get('.sd-tree-select-popup [data-key="two"]').should('be.visible');
    input().type('one');
    cy.get('.sd-tree-select-popup [data-key="one"]').should('be.visible');
    cy.get('.sd-tree-select-popup [data-key="two"]').should('not.exist');
    input().clear();
    root().should('have.attr', 'aria-expanded', 'true');
    cy.get('.sd-tree-select-popup [data-key="two"]').should('be.visible');
  });

  it('shows the empty state when the filter has no matches', () => {
    cy.mount(TreeSelect, { props: { options, fieldNames, allowSearch: true } });
    openPopup();
    cy.get('.sd-select-view input').type('zzz');
    cy.get('.sd-tree-select-popup .sd-empty').should('be.visible');
  });

  it('supports custom filterTreeNode matching by title', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        allowSearch: true,
        treeProps: { defaultExpandAll: true },
        filterTreeNode: (keyword: string, nodeData: unknown) =>
          String((nodeData as { label: string }).label).includes(keyword),
      },
    });
    openPopup();
    cy.get('.sd-select-view input').type('Leaf 1');
    // Root 作为父路径保留
    cy.get('.sd-tree-node').should('have.length', 2);
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
  });

  it('keeps all nodes visible when disableFilter is true', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        allowSearch: true,
        disableFilter: true,
        treeProps: { defaultExpandAll: true },
      },
    });
    openPopup();
    cy.get('.sd-select-view input').type('zzz');
    cy.get('.sd-tree-node').should('have.length', 3);
    cy.get('.sd-tree-select-popup .sd-empty').should('not.exist');
  });

  it('emits all checked keys with default strategy when checking a parent', () => {
    cy.mount(TreeSelect, {
      props: { modelValue: [], options, treeCheckable: true, allowSearch: true, fieldNames },
    });
    openPopup();
    checkNode('root');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([
        ['root', 'leaf-1', 'leaf-2'],
      ]);
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([['root', 'leaf-1', 'leaf-2']]);
    });
  });

  it('emits leaf keys only with treeCheckedStrategy=child (checkStrategy alias)', () => {
    cy.mount(TreeSelect, {
      props: {
        modelValue: [],
        options,
        treeCheckable: true,
        allowSearch: true,
        fieldNames,
        checkStrategy: 'child',
      },
    });
    openPopup();
    checkNode('root');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([['leaf-1', 'leaf-2']]);
    });
  });

  it('emits only the parent key with treeCheckedStrategy=parent', () => {
    cy.mount(TreeSelect, {
      props: {
        modelValue: [],
        options,
        treeCheckable: true,
        allowSearch: true,
        fieldNames,
        treeCheckedStrategy: 'parent',
      },
    });
    openPopup();
    checkNode('root');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([['root']]);
    });
  });

  it('does not cascade checks with treeCheckStrictly', () => {
    cy.mount(TreeSelect, {
      props: {
        modelValue: [],
        options,
        treeCheckable: true,
        allowSearch: true,
        fieldNames,
        treeCheckStrictly: true,
        treeProps: { defaultExpandAll: true },
      },
    });
    openPopup();
    checkNode('root');
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([['root']]);
    });
    // 严格模式下 root 保持自身勾选，leaf-1 独立追加
    checkNode('leaf-1');
    cy.get('@vue').should(({ wrapper }) => {
      const values = wrapper.emitted('update:modelValue') ?? [];
      // 严格模式下各节点独立勾选，最后一次上报包含 leaf-1
      const lastValue = values[values.length - 1]?.[0] as string[];
      expect(lastValue).to.include('leaf-1');
    });
  });

  it('shows fallback label = key for unknown values by default', () => {
    cy.mount(TreeSelect, { props: { data: titleData, defaultValue: 'ghost' } });
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should('have.text', 'ghost');
  });

  it('drops unknown values when fallbackOption is false', () => {
    cy.mount(TreeSelect, {
      props: { data: titleData, defaultValue: 'ghost', fallbackOption: false, placeholder: 'pick' },
    });
    cy.get('.sd-select-view input').should('have.attr', 'placeholder', 'pick');
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should('not.exist');
  });

  it('supports a fallbackOption function for custom fallback labels', () => {
    cy.mount(TreeSelect, {
      props: {
        data: titleData,
        defaultValue: 'ghost',
        fallbackOption: (key: string) => ({ key, title: `Fallback:${key}` }),
      },
    });
    cy.get('.sd-select-view-value .sd-ellipsis-content:visible').should(
      'have.text',
      'Fallback:ghost',
    );
  });

  it('renders header and footer slots in the popup', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, defaultPopupVisible: true },
      slots: {
        header: () => h('div', { class: 'ts-header' }, 'Header'),
        footer: () => h('div', { class: 'ts-footer' }, 'Footer'),
      },
    });
    cy.get('.sd-tree-select-popup').should('have.class', 'sd-tree-select-has-header');
    cy.get('.sd-tree-select-popup').should('have.class', 'sd-tree-select-has-footer');
    cy.get('.ts-header').should('be.visible');
    cy.get('.ts-footer').should('be.visible');
  });

  it('selectable=leaf: parent click expands instead of selecting', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, selectable: 'leaf', treeProps: { defaultExpandAll: false } },
    });
    openPopup();
    cy.get('.sd-tree-node[data-key="root"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')).to.equal(undefined);
    });
    // 点击父节点触发展开，子节点可见后可点选
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="leaf-1"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[0]).to.deep.equal(['leaf-1']);
    });
  });

  it('collapses tags beyond maxTagCount', () => {
    cy.mount(TreeSelect, {
      props: {
        multiple: true,
        options,
        fieldNames,
        defaultValue: ['leaf-1', 'leaf-2'],
        maxTagCount: 1,
      },
    });
    cy.get('.sd-select-view-tag').first().should('contain.text', 'Leaf 1');
    // 计数器可能存在测量克隆节点，取第一个断言文本
    cy.get('.sd-select-view-tag-counter').first().should('contain.text', '+1');
  });

  it('emits LabelValue payloads with labelInValue', () => {
    cy.mount(TreeSelect, {
      props: { labelInValue: true, options, fieldNames, treeProps: { defaultExpandAll: true } },
    });
    openPopup();
    cy.get('.sd-tree-node[data-key="leaf-1"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) => {
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([{ value: 'leaf-1', label: 'Leaf 1' }]);
      expect(wrapper.emitted('update:modelValue')?.[0]).to.deep.equal([
        { value: 'leaf-1', label: 'Leaf 1' },
      ]);
    });
  });

  it('renders a custom single label via the label slot', () => {
    cy.mount(TreeSelect, {
      props: { options, fieldNames, defaultValue: 'leaf-1' },
      slots: {
        label: ({ data }: { data: { label: string } }) =>
          h('span', { class: 'tree-custom-label' }, `L:${data.label}`),
      },
    });
    // fit-width 测量克隆会渲染两份，取第一个断言文本
    cy.get('.tree-custom-label').first().should('contain.text', 'L:Leaf 1');
  });
  it('keeps a matching node with numeric key zero in search results', () => {
    cy.mount(TreeSelect, {
      props: {
        data: [
          { key: 0, title: 'Zero' },
          { key: 1, title: 'One' },
        ],
        allowSearch: true,
        inputValue: '0',
        defaultPopupVisible: true,
      },
    });
    cy.get('.sd-tree-node[data-key="0"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="1"]').should('not.exist');
    cy.get('.sd-tree-node[data-key="0"] .sd-tree-node-title').click();
    cy.get('@vue').should(({ wrapper }) =>
      expect(wrapper.emitted('change')?.[0]).to.deep.equal([0]),
    );
  });

  it('refreshes search results when the filter callback changes', () => {
    cy.mount(TreeSelect, {
      props: {
        options,
        fieldNames,
        allowSearch: true,
        inputValue: 'match',
        defaultPopupVisible: true,
        treeProps: { defaultExpandAll: true },
        filterTreeNode: (_keyword, node) => node.key === 'leaf-1',
      },
    });
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="leaf-2"]').should('not.exist');
    cy.get('@vue').then(({ wrapper }) =>
      wrapper.setProps({
        filterTreeNode: (_keyword: string, node: import('../../tree/interface').TreeNodeData) =>
          node.key === 'leaf-2',
      }),
    );
    cy.get('.sd-tree-node[data-key="leaf-2"]').should('be.visible');
    cy.get('.sd-tree-node[data-key="leaf-1"]').should('not.exist');
  });
});
