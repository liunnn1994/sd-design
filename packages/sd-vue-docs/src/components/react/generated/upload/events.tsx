/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [log, setLog] = useState<string[]>([]);
  function record(line: string) {
    setLog((old) => [...old.slice(-5), line]);
  }
  return (
    <>
      <Upload
        multiple
        onAdd={(item) => record('添加 ' + item.file.name)}
        onRemove={(item) => record('移除 ' + item.file.name)}
        onChange={(files) => record('已选择 ' + files.length + ' 个文件')}
      />
      <ol aria-live="polite">
        {log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </>
  );
}
