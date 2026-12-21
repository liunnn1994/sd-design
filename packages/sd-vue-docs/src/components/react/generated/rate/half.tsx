/** @jsxImportSource react */
import { Rate } from '@sdata/web-react';

export default function Example() {
  return (
    <>
      <Rate defaultValue={2.5} allowHalf={true} />
      <Rate defaultValue={3.25} precision={0.25} showScore scoreTemplate="{value}/5" />
    </>
  );
}
