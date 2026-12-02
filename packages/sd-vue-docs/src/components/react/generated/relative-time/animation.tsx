import { RelativeTime, Button } from '@sdata/web-react';
/** @jsxImportSource react */
import { useState } from 'react';

export default function Example() {
  const [datetime] = useState(() => new Date(Date.now() - 7520000).toISOString());
  const [animated, setAnimated] = useState(true);
  return (
    <>
      <Button onClick={() => setAnimated(!animated)} className="sd:mr-4">
        切换动画
      </Button>
      <RelativeTime datetime={datetime} animated={animated} format="duration" />
    </>
  );
}
