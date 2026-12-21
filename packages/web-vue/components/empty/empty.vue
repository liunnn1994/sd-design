<template>
  <!-- ConfigProvider 自定义分支：用容器 div 承载 $attrs（与默认分支行为一致），
       避免对 ConfigProvider 插槽返回的 vnode 做 clone 合并引发渲染循环 -->
  <div
    v-if="
      !inConfigProvider &&
      getCustomEmpty() &&
      !slots.default &&
      !slots.extra &&
      imageSize == null &&
      !slots.image &&
      !imgSrc &&
      !description
    "
    v-bind="$attrs"
  >
    <CustomEmptyRenderer :vnode="getCustomEmpty()" />
  </div>
  <div v-else :class="prefixCls" v-bind="$attrs">
    <div
      :class="`${prefixCls}-image`"
      :style="imageSize == null ? undefined : { fontSize: `${imageSize}px` }"
    >
      <slot name="image">
        <img
          v-if="imgSrc"
          :style="imageSize == null ? undefined : { width: `${imageSize}px`, height: 'auto' }"
          :src="imgSrc"
          :alt="description || 'empty'"
        />
        <IconEmpty v-else />
      </slot>
    </div>
    <div :class="`${prefixCls}-description`">
      <slot>{{ description || t('empty.description') }}</slot>
    </div>
    <div v-if="slots.extra" :class="`${prefixCls}-extra`"><slot name="extra" /></div>
  </div>
</template>

<script setup lang="ts">
  import type { VNode } from 'vue';
  import { inject } from 'vue';

  import { getPrefixCls } from '../_utils/global-config';
  import { configProviderInjectionKey } from '../config-provider/context';
  import IconEmpty from '../icon/icon-empty';
  import { useI18n } from '../locale';
  import { CustomEmptyRenderer } from './custom-empty-renderer';

  defineOptions({
    name: 'Empty',
    inheritAttrs: false,
  });

  const {
    description,
    imageSize,
    imgSrc,
    inConfigProvider = false,
  } = defineProps<{
    /**
     * @zh 描述内容
     * @en Description
     */
    description?: string;
    /**
     * @zh 自定义图片的地址
     * @en The src of the Custom Image
     */
    imgSrc?: string;
    imageSize?: number;
    /**
     * @zh 是否在 ConfigProvider 中使用
     * @en Whether to use in ConfigProvider
     * @version 2.47.0
     */
    inConfigProvider?: boolean;
  }>();

  const slots = defineSlots<{
    /**
     * @zh 描述内容
     * @en Description
     */
    default?: () => unknown;
    /**
     * @zh 图片/图标
     * @en Image/Icon
     */
    image?: () => unknown;
    extra?: () => unknown;
  }>();

  const prefixCls = getPrefixCls('empty');
  const { t } = useI18n();
  const configCtx = inject(configProviderInjectionKey, undefined);

  const getCustomEmpty = (): VNode | VNode[] | undefined => {
    const slot = configCtx?.slots.empty;
    // 在渲染期调用插槽（模板内联触发），拿到 ConfigProvider 提供的自定义空状态 vnode
    const vnode = slot ? slot({ component: 'empty' }) : undefined;
    if (vnode && typeof vnode === 'object') {
      return vnode as VNode | VNode[];
    }
    return undefined;
  };
</script>
