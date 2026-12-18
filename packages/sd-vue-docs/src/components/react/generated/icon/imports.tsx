import { Button, Space } from '@sdata/web-react';
import { Bookmark } from '@sdata/web-react/icons';
import { Folder } from '@sdata/web-react/icons/duotone';
import { Calendar } from '@sdata/web-react/icons/line';
import { useState } from 'react';

export default function Example() {
  const [liked, setLiked] = useState(false);
  return (
    <Space align="center" size={20} wrap>
      <Calendar size={24} strokeWidth={1.5} title="日历" />
      <Folder size={24} title="文件夹" />
      <Button
        data-kubai-trigger
        aria-pressed={liked}
        icon={
          <Bookmark
            active={liked}
            onActiveChange={setLiked}
            trigger="parent"
            variant="soft"
            size={20}
          />
        }
      >
        <span>{liked ? '已收藏' : '收藏'}</span>
      </Button>
    </Space>
  );
}
