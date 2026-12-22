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
              <IconFolder trigger="parent" />
            </>
          }
        >
          {' 文件夹 '}
        </Tag>
        <Tag
          color={'orangered'}
          icon={
            <>
              <IconNotification trigger="parent" />
            </>
          }
        >
          {' 通知 '}
        </Tag>
        <Tag
          color={'blue'}
          icon={
            <>
              <IconEmail trigger="parent" />
            </>
          }
        >
          {' 邮件 '}
        </Tag>
        <Tag
          color={'sdblue'}
          icon={
            <>
              <IconCalendar trigger="parent" />
            </>
          }
        >
          {' 日历 '}
        </Tag>
      </Space>
    </>
  );
}
