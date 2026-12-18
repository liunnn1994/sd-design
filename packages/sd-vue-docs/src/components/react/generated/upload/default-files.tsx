/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [initial] = useState(() => [
    new File(['Date,Amount\n2026-01-01,128'], '一月明细.csv', { type: 'text/csv' }),
    new File(['会议记录'], '项目周报.txt', { type: 'text/plain' }),
  ]);
  return <Upload multiple defaultFileList={initial} />;
}
