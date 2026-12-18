/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState('');
  return (
    <>
      <Upload
        accept="image/*"
        maxFileSize="2MB"
        onError={() => setMessage('请选择不超过 2 MB 的图片')}
        onAdd={() => setMessage('图片已就绪')}
        onRemove={() => setMessage('')}
      />
      {message && <p role="status">{message}</p>}
    </>
  );
}
