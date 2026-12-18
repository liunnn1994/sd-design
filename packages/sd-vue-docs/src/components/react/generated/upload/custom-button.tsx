/** @jsxImportSource react */
import { Button, Space, Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [fileName, setFileName] = useState('未选择文件');
  return (
    <Space wrap>
      <Upload
        accept=".json"
        showFileList={false}
        onAdd={(item) => setFileName(item.file.name)}
        onError={() => setFileName('仅支持 JSON 文件')}
        renderTrigger={(browse, disabled) => (
          <Button type="outline" disabled={disabled} onClick={browse}>
            选择配置文件
          </Button>
        )}
      />
      <span role="status">{fileName}</span>
    </Space>
  );
}
