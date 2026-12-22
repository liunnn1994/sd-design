<template>
  <div :class="getCls()">
    <div :class="`${prefixCls}-wrapper`">
      <div v-if="$slots.breadcrumb" :class="`${prefixCls}-breadcrumb`">
        <slot name="breadcrumb" />
      </div>
      <div :class="`${prefixCls}-header`">
        <span :class="`${prefixCls}-main`">
          <a-icon-hover
            v-if="showBack"
            :data-kubai-trigger="$slots['back-icon'] ? '' : undefined"
            :class="`${prefixCls}-back-btn`"
            :prefix="prefixCls"
            role="button"
            tabindex="0"
            :aria-label="t('a11y.back')"
            @click="handleBack"
            @keydown="handleBackKeydown"
          >
            <ParentIcon
              ><slot name="back-icon"> <icon-left trigger="none" /> </slot
            ></ParentIcon>
          </a-icon-hover>
          <span v-if="$slots.avatar" :class="`${prefixCls}-avatar`"><slot name="avatar" /></span>
          <span :class="`${prefixCls}-title`">
            <slot name="title">{{ title }}</slot>
          </span>
          <span
            v-if="$slots.subtitle || subtitle"
            :class="`${prefixCls}-divider`"
            aria-hidden="true"
          />
          <span v-if="$slots.subtitle || subtitle" :class="`${prefixCls}-subtitle`">
            <slot name="subtitle">{{ subtitle }}</slot>
          </span>
        </span>
        <span v-if="$slots.extra" :class="`${prefixCls}-extra`">
          <slot name="extra" />
        </span>
      </div>
    </div>
    <div v-if="$slots.default" :class="`${prefixCls}-content`">
      <slot />
    </div>
    <div v-if="$slots.footer" :class="`${prefixCls}-footer`"><slot name="footer" /></div>
  </div>
</template>

<script setup lang="ts">
  import { useSlots } from 'vue';

  import { onActivate } from '@sdata/web-core/_utils/keyboard';

  import AIconHover from '../_components/icon-hover.vue';
  import ParentIcon from '../_components/parent-icon';
  import { getPrefixCls } from '../_utils/global-config';
  import IconLeft from '../icon/icon-left';
  import { useI18n } from '../locale';

  defineOptions({ name: 'PageHeader' });

  const props = defineProps({
    /**
     * @zh 页头的主标题
     * @en Main title
     */
    title: String,
    /**
     * @zh 页头的次标题
     * @en Subtitle
     */
    subtitle: String,
    /**
     * @zh 是否显示返回按钮
     * @en Whether to show the back button
     */
    showBack: {
      type: Boolean,
      default: true,
    },
  });

  /**
   * @zh 点击返回按钮时触发
   * @en Emitted when the back button is clicked
   * @property {Event} event
   */
  const emit = defineEmits<{ back: [_e: Event] }>();

  /**
   * @zh 返回按钮
   * @en Back icon
   * @slot back-icon
   * @version 2.36.0
   */
  /**
   * @zh 主标题
   * @en Main title
   * @slot title
   */
  /**
   * @zh 次标题
   * @en Subtitle
   * @slot subtitle
   */
  /**
   * @zh 面包屑
   * @en Breadcrumb
   * @slot breadcrumb
   */
  /**
   * @zh 额外的展示内容
   * @en Extra content
   * @slot extra
   */
  const slots = useSlots();

  const { t } = useI18n();

  const prefixCls = getPrefixCls('page-header');

  const handleBack = (e: Event) => {
    emit('back', e);
  };

  // role=button 的返回键：键盘 Enter/Space 触发（图标按钮无原生按钮语义）
  const handleBackKeydown = onActivate(handleBack);

  const getCls = () => [
    prefixCls,
    {
      [`${prefixCls}-with-breadcrumb`]: Boolean(slots.breadcrumb),
      [`${prefixCls}-with-content`]: Boolean(slots.default),
    },
  ];
</script>
