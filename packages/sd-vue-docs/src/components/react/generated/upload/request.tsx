/** @jsxImportSource react */
import { Upload, type UploadServer } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState('');
  const send: UploadServer = async (file, { signal, onProgress }) => {
    for (let loaded = 1; loaded <= 40; loaded++) {
      await new Promise((resolve) => setTimeout(resolve, 125));
      signal.throwIfAborted();
      onProgress({ lengthComputable: true, loaded, total: 40 });
    }
    return 'demo/' + file.name;
  };
  return (
    <>
      <Upload
        server={send}
        onProgress={(_, value) => setMessage('已上传 ' + Math.round(value * 100) + '%')}
        onAbort={() => setMessage('上传已取消')}
        onSuccess={(item) => setMessage('上传完成 · ' + item.state.value)}
        onRemove={() => setMessage('')}
      />
      {message && <p role="status">{message}</p>}
    </>
  );
}
