/** @jsxImportSource react */
import { Button, Space, Upload, type UploadInstance } from '@sdata/web-react';
import { useRef, useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState('');
  const upload = useRef<UploadInstance>(null);
  return (
    <>
      <Upload
        ref={upload}
        autoUpload={false}
        server={async (file) => 'demo/' + file.name}
        onSuccess={(item) => setMessage('上传完成 · ' + item.state.value)}
        onRemove={() => setMessage('')}
        onError={() => setMessage('上传失败')}
      />
      <Space wrap>
        <Button onClick={() => upload.current?.browse()}>选择文件</Button>
        <Button type="primary" onClick={() => upload.current?.submit()}>
          开始上传
        </Button>
        <Button onClick={() => upload.current?.clear()}>清空</Button>
        {message && <span role="status">{message}</span>}
      </Space>
    </>
  );
}
