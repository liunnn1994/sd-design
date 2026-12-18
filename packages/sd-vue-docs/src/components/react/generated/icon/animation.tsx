import { Button, Space, Switch } from '@sdata/web-react';
import { Calendar } from '@sdata/web-react/icons/line';
import { useState } from 'react';

export default function Example() {
  const [animated, setAnimated] = useState(true);
  return (
    <Space align="center" size={20} wrap>
      <Space align="center" size={8}>
        <span>动画</span>
        <Switch
          value={animated}
          onChange={(value) => setAnimated(value === true)}
          aria-label="图标动画"
        />
      </Space>
      <Button
        data-kubai-trigger
        icon={
          <Calendar
            variant="line-duo"
            strokeWidth={1.5}
            color="#149983"
            trigger={animated ? 'parent' : 'none'}
            size={20}
          />
        }
      >
        <span>日历</span>
      </Button>
    </Space>
  );
}
