/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <>
      <Upload multiple limit={3} fileList={files} onFileListChange={setFiles} />
      <p>{files.map((file) => file.name).join('、') || '尚未选择文件'}</p>
    </>
  );
}
