/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState('');
  const [attempted] = useState(() => new WeakSet<File>());
  async function send(file: File) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (!attempted.has(file)) {
      attempted.add(file);
      throw new Error('模拟网络错误');
    }
    return file.name;
  }
  return (
    <>
      <Upload
        server={send}
        onError={() => setMessage('上传失败，请点击上传按钮重试')}
        onSuccess={(item) => setMessage('重试成功 · ' + item.file.name)}
        onRemove={() => setMessage('')}
      />
      {message && <p role="status">{message}</p>}
    </>
  );
}
