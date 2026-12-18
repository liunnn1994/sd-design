import { Button, Space } from '@sdata/web-react';
import { DynamicIcon } from '@sdata/web-react/icons/dynamic';
import { DynamicIcon as LineIcon } from '@sdata/web-react/icons/line/dynamic';
import { useState } from 'react';

export default function IconDemo() {
  const [saved, setSaved] = useState(false);
  return (
    <Space align="center" size={20} wrap>
      <LineIcon name="calendar" size={24} title="日历" data-testid="icon-demo-preview" />
      <Button
        data-kubai-trigger
        aria-pressed={saved}
        icon={
          <DynamicIcon
            name="bookmark"
            trigger="parent"
            active={saved}
            onActiveChange={setSaved}
            size={20}
          />
        }
      >
        <span>{saved ? '已收藏' : '收藏'}</span>
      </Button>
    </Space>
  );
}
