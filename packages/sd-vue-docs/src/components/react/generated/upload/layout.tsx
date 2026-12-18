/** @jsxImportSource react */
import { Button, Space, Upload } from '@sdata/web-react';
import { useState } from 'react';
function photo(name: string, color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="${color}"/><circle cx="320" cy="95" r="44" fill="#fff3cd"/><path d="M0 225 145 78 340 270H0" fill="#314866"/><path d="M40 270 300 155 480 215V270" fill="#497f84"/></svg>`;
  return new File([svg], name, { type: 'image/svg+xml' });
}

export default function Example() {
  const [fit, setFit] = useState<'cover' | 'contain'>('cover');
  const [layout, setLayout] = useState<'text' | 'picture' | 'picture-card'>('picture-card');
  const [files] = useState(() => [
    photo('清晨.svg', '#a4d8ed'),
    photo('黄昏.svg', '#f5ac86'),
    new File(['说明'], '项目说明.txt', { type: 'text/plain' }),
  ]);
  return (
    <>
      <Space wrap className="sd:mb-3">
        <Button onClick={() => setLayout('text')}>文本</Button>
        <Button onClick={() => setLayout('picture')}>列表</Button>
        <Button onClick={() => setLayout('picture-card')}>卡片</Button>
        <Button
          disabled={layout === 'text'}
          onClick={() => setFit(fit === 'cover' ? 'contain' : 'cover')}
        >
          {fit === 'cover' ? '显示完整画面' : '铺满预览区'}
        </Button>
      </Space>
      <Upload objectFit={fit} multiple listType={layout} defaultFileList={files} />
    </>
  );
}
