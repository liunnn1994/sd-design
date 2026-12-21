export interface UploadFile {
  id: string;
  file: File;
  name?: string;
  state: { value?: string | null };
}
export interface UploadError {
  code: string;
  subcode?: string;
  values?: Record<string, unknown> | null;
}
export type UploadServer =
  | string
  | ((
      file: File,
      options: { signal: AbortSignal; onProgress: (progress: ProgressEventInit) => void },
    ) => Promise<string>);

export interface UploadOptions {
  /** @zh 文本、列表或卡片 @en Text, list or cards */
  listType?: 'text' | 'picture' | 'picture-card' | undefined;
  /** @zh 缩略图填充方式，默认 cover @en Thumbnail fit, defaults to cover */
  objectFit?: 'cover' | 'contain' | undefined;
  /** @zh 受控文件列表 @en Controlled selection */
  fileList?: File[] | undefined;
  /** @zh 初始文件列表 @en Initial selection */
  defaultFileList?: File[] | undefined;
  /** @zh 上传地址或自定义上传函数 @en POST URL or custom upload function */
  server?: UploadServer | undefined;
  /** @zh 表单字段名 @en Multipart field name */
  name?: string | undefined;
  /** @zh 允许多选 @en Allow multiple files */
  multiple?: boolean | undefined;
  /** @zh 使用目录选择器，自动启用多选 @en Select a directory with multiple files */
  directory?: boolean | undefined;
  /** @zh 移动设备采集提示 @en Media capture hint */
  capture?: 'user' | 'environment' | undefined;
  /** @zh 最大文件数 @en Maximum file count */
  limit?: number | undefined;
  /** @zh 允许的扩展名或 MIME 类型 @en Accepted MIME types */
  accept?: string | undefined;
  /** @zh 单个文件大小上限 @en Maximum individual file size */
  maxFileSize?: number | string | undefined;
  /** @zh 自动上传 @en Process immediately */
  autoUpload?: boolean | undefined;
  /** @zh 禁用 @en Disable interaction */
  disabled?: boolean | undefined;
}

export interface UploadEvents {
  onPreview?: ((file: UploadFile) => void) | undefined;
  onChange?: ((files: File[]) => void) | undefined;
  onAdd?: ((file: UploadFile) => void) | undefined;
  onRemove?: ((file: UploadFile) => void) | undefined;
  onProgress?: ((file: UploadFile, progress: number) => void) | undefined;
  onSuccess?: ((file: UploadFile) => void) | undefined;
  onAbort?: ((file: UploadFile) => void) | undefined;
  onError?: ((error: UploadError, file: UploadFile) => void) | undefined;
}
