/** @jsxImportSource react */
import { Message } from '@sdata/web-react';
import { Button } from '@sdata/web-react';
import { useRef } from 'react';

export default function Example() {
  const index = useRef(0);
  function handleClick() {
    Message.info({
      id: 'myInfo',
      content: `提示消息 ${index.current++}`,
      duration: 2000,
    });
  }

  return (
    <>
      <Button onClick={handleClick}>{'更新提示消息'}</Button>
    </>
  );
}
