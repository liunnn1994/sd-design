import type { UploadEvents, UploadOptions } from '@sdata/web-core/upload/types';

import {
  mountUpload,
  type UploadController,
  type UploadPreview,
} from '@sdata/web-core/upload/foundation';
import {
  useImperativeHandle,
  useEffect,
  useLayoutEffect,
  useState,
  useReducer,
  useRef,
  type Ref,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

import { usePrefix } from '../config-provider/index.js';
import FilePreviewer from '../file-previewer/index.js';
import { useFormItem } from '../form/context.js';
import { useI18n } from '../locale/index.js';

export type UploadInstance = Pick<UploadController, 'browse' | 'submit' | 'clear'>;
export interface UploadProps
  extends
    UploadOptions,
    UploadEvents,
    Omit<HTMLAttributes<HTMLDivElement>, keyof UploadEvents | 'children'> {
  ref?: Ref<UploadInstance>;
  onFileListChange?: (files: File[]) => void;
  renderTrigger?: (browse: () => void, disabled: boolean) => ReactNode;
  showFileList?: boolean;
}

export function Upload(props: UploadProps) {
  const prefix = usePrefix('upload');
  const form = useFormItem(props);
  const { locale } = useI18n();
  const [preview, setPreview] = useState<UploadPreview>();
  const host = useRef<HTMLDivElement>(null);
  const [, reconcile] = useReducer((value) => value + 1, 0);
  const controller = useRef<UploadController>(null);
  const mounted = useRef(false);
  const {
    ref,
    className,
    listType,
    objectFit,
    fileList,
    defaultFileList,
    server,
    name,
    multiple,
    directory,
    capture,
    limit,
    accept,
    maxFileSize,
    autoUpload,
    disabled: _disabled,
    onChange,
    onFileListChange,
    onPreview,
    onAdd,
    onRemove,
    onProgress,
    onSuccess,
    onAbort,
    onError,
    renderTrigger,
    showFileList = true,
    ...attrs
  } = props;
  function syncController() {
    const options = {
      listType,
      objectFit,
      fileList,
      defaultFileList,
      server,
      name,
      multiple,
      directory,
      capture,
      limit,
      accept,
      maxFileSize,
      autoUpload,
      disabled: form.mergedDisabled,
    };
    const events = {
      showPreview: setPreview,
      onPreview,
      onAdd,
      onRemove,
      onProgress,
      onSuccess,
      onAbort,
      onError,
      onChange(files: File[]) {
        onFileListChange?.(files);
        onChange?.(files);
        form.eventHandlers?.onChange?.();
        if (fileList) reconcile();
      },
    };
    if (controller.current) controller.current.update(options, locale, events);
    else controller.current = mountUpload(host.current!, options, locale, events);
  }
  // Bind ref actions to the committed selection before parent layout effects run.
  useLayoutEffect(syncController);
  useEffect(() => {
    const upload = controller.current!;
    mounted.current = true;
    return () => {
      mounted.current = false;
      // StrictMode replays effects on the same host. Keep its selection and pending work.
      queueMicrotask(() => {
        if (mounted.current) return;
        upload.destroy();
        controller.current = null;
      });
    };
  }, []);
  const browse = () => controller.current!.browse();
  useImperativeHandle(
    ref,
    () => ({
      browse,
      submit: () => controller.current!.submit(),
      clear: () => controller.current!.clear(),
    }),
    [],
  );
  return (
    <div {...attrs} className={[prefix, className].filter(Boolean).join(' ')}>
      {renderTrigger?.(browse, form.mergedDisabled)}
      <div data-list-type={listType} ref={host} hidden={!!renderTrigger && !showFileList} />
      {preview && (
        <FilePreviewer
          {...preview}
          visible
          onClose={() => {
            setPreview(undefined);
            controller.current!.closePreview();
          }}
        />
      )}
    </div>
  );
}
