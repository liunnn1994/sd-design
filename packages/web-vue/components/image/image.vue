<template>
  <div :class="wrapperClassNames" :style="wrapperStyles">
    <img
      ref="refImg"
      :class="`${prefixCls}-img`"
      v-bind="imgProps"
      :src="src || undefined"
      :style="{ ...imgStyle, ...fitStyle }"
      :title="title"
      :alt="alt ?? description"
      @load="onImgLoaded"
      @error="onImgLoadError"
      @click="onImgClick"
    />
    <div v-if="!isLoaded" :class="`${prefixCls}-overlay`">
      <slot v-if="isError" name="error">
        <div :class="`${prefixCls}-error`">
          <div :class="`${prefixCls}-error-icon`">
            <slot name="error-icon">
              <IconImageClose />
            </slot>
          </div>
          <div v-if="alt || description" :class="`${prefixCls}-error-alt`">
            {{ alt || description }}
          </div>
        </div>
      </slot>
      <slot v-if="isLoading && (showLoader || $slots.loader)" name="loader">
        <div :class="[`${prefixCls}-loader`]">
          <div :class="`${prefixCls}-loader-spin`">
            <IconLoading />
            <div :class="`${prefixCls}-loader-spin-text`">
              {{ t('image.loading') }}
            </div>
          </div>
        </div>
      </slot>
    </div>
    <ImageFooter
      v-if="showFooter"
      :class="footerClass"
      :prefix-cls="prefixCls"
      :title="title"
      :description="description"
    >
      <template v-if="$slots.extra" #extra>
        <slot name="extra" />
      </template>
    </ImageFooter>
    <ImagePreview
      v-if="isLoaded && mergePreview"
      v-bind="previewProps"
      :src="previewSrc"
      :visible="mergedPreviewVisible"
      :render-to-body="renderToBody"
      @close="onPreviewClose"
    >
      <template #actions>
        <slot name="preview-actions" />
      </template>
    </ImagePreview>
  </div>
</template>
<script setup lang="ts">
  import {
    PropType,
    toRefs,
    computed,
    watch,
    watchEffect,
    watchPostEffect,
    ref,
    reactive,
    inject,
    useSlots,
    useAttrs,
    StyleValue,
    CSSProperties,
    getCurrentInstance,
    onBeforeUnmount,
    onBeforeUpdate,
  } from 'vue';

  import {
    createImageFoundation,
    getImageFooterVisibility,
  } from '@sdata/web-core/image/foundation';

  import type { ImagePreviewProps } from './interface';

  import useMergeState from '../_hooks/use-merge-state';
  import { isServerRendering } from '../_utils/dom';
  import { getPrefixCls } from '../_utils/global-config';
  import { omit } from '../_utils/omit';
  import IconImageClose from '../icon/icon-image-close';
  import IconLoading from '../icon/icon-loading';
  import { useI18n } from '../locale';
  import { PreviewGroupInjectionKey } from './context';
  import useImageLoadState from './hooks/use-image-load-status';
  import ImageFooter from './image-footer.vue';
  import ImagePreview from './preview.vue';
  import { normalizeImageSizeProp } from './utils';

  defineOptions({ name: 'Image', inheritAttrs: false });

  const props = defineProps({
    /**
     * @zh 预览浮层是否挂载到 body
     * @en Whether the preview popup is mounted to body
     */
    renderToBody: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 图片获取地址
     * @en Image src
     */
    src: {
      type: String,
    },
    fallback: String,
    /**
     * @zh 图片显示宽度
     * @en Image width
     */
    width: {
      type: [String, Number] as PropType<string | number>,
    },
    /**
     * @zh 图片显示高度
     * @en Image height
     */
    height: {
      type: [String, Number] as PropType<string | number>,
    },
    /**
     * @zh 标题
     * @en Title
     */
    title: {
      type: String as PropType<string | undefined>,
    },
    /**
     * @zh 描述，将显示在底部，如果 alt 没有值，则会将其设置给 alt
     * @en Description, will be displayed at the bottom. if alt has no value, it will be set to alt
     */
    description: {
      type: String,
    },
    /**
     * @zh 确定图片如何适应容器框
     * @en indicate how the image should be resized to fit its container
     */
    fit: {
      type: String as PropType<'contain' | 'cover' | 'fill' | 'none' | 'scale-down'>,
    },
    /**
     * @zh 图片的文字描述
     * @en Text description of the image
     */
    alt: {
      type: String,
    },
    /**
     * @zh 是否隐藏 footer（2.36.0 版本支持 'never' 参数，支持在加载错误时显示底部内容）
     * @en Whether to hide footer (Version 2.36.0 supports the 'never' parameter, which supports displaying bottom content when loading errors)
     */
    hideFooter: {
      type: [Boolean, String] as PropType<boolean | 'never'>,
      default: false,
    },
    /**
     * @zh 底部显示的位置
     * @en The position shown at the bottom
     */
    footerPosition: {
      type: String as PropType<'inner' | 'outer'>,
      default: 'inner',
    },
    /**
     * @zh 是否显示加载中效果
     * @en Whether to show the loading effect
     */
    showLoader: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否开启预览
     * @en Whether to enable preview
     */
    preview: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 控制预览的打开状态，可与 previewVisibleChange 配合使用
     * @en Control the open state of the preview, can be used in conjunction with previewVisibleChange
     * @vModel
     */
    previewVisible: {
      type: Boolean,
      default: undefined,
    },
    /**
     * @zh 预览的默认打开状态
     * @en The default open state of the preview
     */
    defaultPreviewVisible: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 预览的配置项（所有选项都是可选的） [ImagePreviewProps](#image-preview%20Props)
     * @en Preview configuration items (all options are optional) [ImagePreviewProps](#image-preview%20Props)
     */
    previewProps: {
      type: Object as PropType<ImagePreviewProps>,
    },
    /**
     * @zh 底部显示区域的类名
     * @en The class name of the bottom display area
     * @version 2.23.0
     */
    footerClass: {
      type: [String, Array, Object],
    },
  });

  const emit = defineEmits<{
    /**
     * @zh 预览的打开和关闭事件
     * @en Preview opening and closing events
     * @param {boolean} visible
     */
    'preview-visible-change': [_visible: boolean];
    'update:previewVisible': [_visible: boolean];
  }>();

  /**
   * @zh 自定义错误状态的图标
   * @en Customize the icon of error content.
   * @slot error-icon
   */
  /**
   * @zh 自定义错误状态内容
   * @en Customize error content.
   * @slot error
   */
  /**
   * @zh 自定义加载状态效果
   * @en Customize loading effect.
   * @slot loader
   */
  /**
   * @zh 底部额外内容
   * @en Extra content at the bottom
   * @slot extra
   */

  const slots = useSlots();
  const hasExtra = ref(Boolean(slots.extra));
  onBeforeUpdate(() => {
    hasExtra.value = Boolean(slots.extra);
  });
  const attrs = useAttrs();

  const { t } = useI18n();
  const {
    height,
    width,
    hideFooter,
    title,
    description,
    footerPosition,
    defaultPreviewVisible,
    previewVisible,
    preview,
    previewProps,
  } = toRefs(props);

  const groupContext = inject(PreviewGroupInjectionKey, undefined);

  const prefixCls = getPrefixCls('image');

  const refImg = ref();
  const failed = ref(false);
  watch([() => props.src, () => attrs.srcset, () => attrs.srcSet, () => attrs.sizes], () => {
    failed.value = false;
  });
  const useFallback = computed(() => failed.value && !!props.fallback);
  const src = computed(() => (useFallback.value ? props.fallback : props.src));
  const currentSrc = ref('');
  const previewSrc = computed(() => previewProps?.value?.src ?? (src.value || currentSrc.value));

  const { isLoaded, isError, isLoading, setLoadStatus } = useImageLoadState();

  const sizeStyle = computed(() => ({
    width: normalizeImageSizeProp(width?.value),
    height: normalizeImageSizeProp(height?.value),
  }));

  const fitStyle = computed<CSSProperties>(() => {
    if (props.fit) {
      return { objectFit: props.fit };
    }
    return {};
  });

  const wrapperClassNames = computed(() => [
    `${prefixCls}`,
    {
      [`${prefixCls}-loading`]: isLoading.value,
      [`${prefixCls}-loading-error`]: isError.value,
      [`${prefixCls}-with-footer-inner`]:
        isLoaded.value && showFooter.value && footerPosition.value === 'inner',
      [`${prefixCls}-with-footer-outer`]:
        isLoaded.value && showFooter.value && footerPosition.value === 'outer',
    },
    attrs.class,
  ]);

  const wrapperStyles = computed<StyleValue[]>(() => [sizeStyle.value, attrs.style as StyleValue]);

  const showFooter = computed(() =>
    getImageFooterVisibility(
      title?.value,
      description?.value,
      hasExtra.value,
      hideFooter.value,
      isLoaded.value,
    ),
  );

  const imgProps = computed(() =>
    omit(attrs, useFallback.value ? ['class', 'style', 'srcset', 'srcSet'] : ['class', 'style']),
  );

  const [mergedPreviewVisible, setPreviewVisible] = useMergeState(
    defaultPreviewVisible.value,
    reactive({
      value: previewVisible,
    }),
  );

  const mergePreview = computed(() => !groupContext?.preview && preview.value);

  const imageId = getCurrentInstance()!.uid;
  const foundation = createImageFoundation({
    get src() {
      return src.value;
    },
    get srcSet() {
      return (imgProps.value.srcset ?? imgProps.value.srcSet) as string | undefined;
    },
    get preview() {
      return preview.value;
    },
    get groupPreview() {
      return Boolean(groupContext?.preview);
    },
    id: imageId,
    setLoadStatus(status) {
      setLoadStatus(status);
      currentSrc.value = status === 'loaded' ? (refImg.value?.currentSrc ?? '') : '';
    },
    previewGroup(id) {
      groupContext?.preview(id);
    },
    onPreviewVisibleChange(value) {
      emit('preview-visible-change', value);
      emit('update:previewVisible', value);
    },
    setPreviewVisible,
  });
  watchPostEffect(() => {
    if (isServerRendering || !refImg.value) return;
    foundation.syncSource(refImg.value);
  });
  let unregisterImage: (() => void) | undefined;
  watchEffect(() => {
    unregisterImage = groupContext?.registerImageUrl?.(imageId, previewSrc.value, preview.value);
  });
  onBeforeUnmount(() => unregisterImage?.());

  const onImgLoaded = foundation.loaded;
  const onImgLoadError = () => {
    if (!useFallback.value && foundation.canFallback(props.fallback, refImg.value)) {
      failed.value = true;
      setLoadStatus('loading');
    } else foundation.error();
  };
  const onImgClick = foundation.click;
  const onPreviewClose = foundation.close;

  const imgStyle = sizeStyle;

  defineExpose({ onImgLoaded, onImgLoadError, onImgClick, onPreviewClose });
</script>
