/** @jsxImportSource react */
import { Button, Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [disabled, setDisabled] = useState(true);
  const [initial] = useState(() => [new File(['2026'], '入职材料.txt')]);
  return (
    <>
      <Upload disabled={disabled} multiple defaultFileList={initial} />
      <Button onClick={() => setDisabled(!disabled)}>{disabled ? '允许编辑' : '禁止编辑'}</Button>
    </>
  );
}
