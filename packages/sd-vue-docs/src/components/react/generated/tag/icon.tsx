/** @jsxImportSource react */
import { Space, Tag } from '@sdata/web-react';
import { IconCalendar, IconFolder, IconNotification, IconEmail } from '@sdata/web-react/icon';

export default function Example() {
  return (
    <>
      <Space>
        <Tag
          color={'gray'}
          icon={
            <>
              <IconFolder />
            </>
          }
        >
          {' 文件夹 '}
        </Tag>
        <Tag
          color={'orangered'}
          icon={
            <>
              <IconNotification />
            </>
          }
        >
          {' 通知 '}
        </Tag>
        <Tag
          color={'blue'}
          icon={
            <>
              <IconEmail />
            </>
          }
        >
          {' 邮件 '}
        </Tag>
        <Tag
          color={'sdblue'}
          icon={
            <>
              <IconCalendar />
            </>
          }
        >
          {' 日历 '}
        </Tag>
      </Space>
    </>
  );
}
