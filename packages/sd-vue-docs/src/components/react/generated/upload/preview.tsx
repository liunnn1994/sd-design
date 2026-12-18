/** @jsxImportSource react */
import { Upload } from '@sdata/web-react';
import { useState } from 'react';
export default function Example() {
  const [name, setName] = useState('');
  return (
    <>
      <Upload
        listType="picture-card"
        multiple
        accept="image/*,application/pdf,audio/*,video/*"
        onPreview={(item) => setName(item.file.name)}
      />
      {name && <p>最近预览：{name}</p>}
    </>
  );
}
