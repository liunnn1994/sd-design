import type { App } from 'vue';

import type { SDOptions } from '../_utils/types';

import { setGlobalConfig, getComponentPrefix } from '../_utils/global-config';
import _Upload from './upload.vue';

const Upload = Object.assign(_Upload, {
  install: (app: App, options?: SDOptions) => {
    setGlobalConfig(app, options);
    const componentPrefix = getComponentPrefix(options);

    app.component(componentPrefix + _Upload.name, _Upload);
  },
});

export type UploadInstance = InstanceType<typeof _Upload>;

export type {
  UploadFile,
  UploadError,
  UploadServer,
  UploadOptions,
} from '@sdata/web-core/upload/types';

export default Upload;
