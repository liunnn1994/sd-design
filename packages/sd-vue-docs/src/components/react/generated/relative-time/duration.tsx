import { RelativeTime } from '@sdata/web-react';
/** @jsxImportSource react */
import { useState } from 'react';

export default function Example() {
  const [datetime] = useState(() => new Date(Date.now() - 7520000).toISOString());
  return <RelativeTime datetime={datetime} format="duration" precision="second" />;
}
