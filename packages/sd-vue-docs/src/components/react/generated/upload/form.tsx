/** @jsxImportSource react */
import { Button, Space, Upload } from '@sdata/web-react';
import { useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const files = new FormData(event.currentTarget as HTMLFormElement).getAll('attachments');
        setMessage('attachments 字段包含 ' + files.length + ' 个文件');
      }}
    >
      <Upload name="attachments" multiple />
      <Space wrap>
        <Button htmlType="submit">读取表单</Button>
        <span role="status">{message}</span>
      </Space>
    </form>
  );
}
