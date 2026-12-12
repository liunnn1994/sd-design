import { Button, sweepFrom, sweepPage } from '@sdata/web-react';
import { IconArrowUp, IconCheck } from '@sdata/web-react/icon';
import { useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';

const columns = 13;
const rows = 7;
const grid = Array.from({ length: columns * rows }, (_, index) => {
  const x = ((index % columns) - (columns - 1) / 2) / (columns / 2);
  const y = (Math.floor(index / columns) - (rows - 1) / 2) / (rows / 2);
  return Math.min(1, Math.max(0, (1 - Math.hypot(x, y)) / 0.45));
});

const colors = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78'];
const buttonStyle = {
  background: 'var(--sd-color-text-1)',
  color: 'var(--sd-color-bg-2)',
  borderColor: 'transparent',
};
const successStyle = {
  background: '#30d158',
  color: '#06170a',
  borderColor: 'transparent',
  boxShadow: '0 0 26px rgb(48 209 88 / 40%)',
};

export default function App() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success'>('idle');
  const [paid, setPaid] = useState(false);

  function pay(event: MouseEvent<HTMLElement>) {
    if (status !== 'idle') return;
    setStatus('pending');
    const trigger = event.currentTarget;
    const work = new Promise<void>((resolve) => setTimeout(resolve, 600));
    const change = () =>
      flushSync(() => {
        setStatus('success');
        setPaid(true);
      });
    if (!sweepPage({ ...sweepFrom(trigger, 'center'), colors, work, change }))
      void work.then(change);
  }

  return (
    <div className="sd:relative sd:isolate sd:mx-auto sd:flex sd:h-[22rem] sd:w-full sd:max-w-xl sd:flex-col sd:items-center sd:justify-center sd:gap-6 sd:overflow-hidden sd:text-center">
      <div
        aria-hidden="true"
        className="sd:absolute sd:top-1/2 sd:left-1/2 sd:-z-10 sd:grid sd:-translate-x-1/2 sd:-translate-y-1/2 sd:grid-cols-[repeat(13,40px)]"
      >
        {grid.map((opacity, index) => (
          <span key={index} className="sd:relative sd:size-10" style={{ opacity }}>
            <span className="sd:absolute sd:inset-x-0 sd:top-0 sd:h-px sd:bg-[var(--sd-color-text-1)] sd:opacity-10" />
            <span className="sd:absolute sd:inset-y-0 sd:left-0 sd:w-px sd:bg-[var(--sd-color-text-1)] sd:opacity-10" />
          </span>
        ))}
      </div>
      <p
        className="sd:flex sd:h-10 sd:items-end sd:text-4xl sd:font-semibold sd:tabular-nums"
        aria-live="polite"
      >
        {paid ? '已支付' : '$48.00'}
      </p>
      <Button
        size="large"
        shape="round"
        loading={status === 'pending'}
        icon={status === 'success' ? <IconCheck /> : <IconArrowUp />}
        aria-busy={status === 'pending'}
        className="sd:min-w-36"
        style={status === 'success' ? successStyle : buttonStyle}
        onClick={pay}
      >
        {status === 'success' ? '支付完成' : status === 'pending' ? '支付中' : '立即支付'}
      </Button>
      <div className="sd:h-10 sd:text-sm sd:text-[color:var(--sd-color-text-2)]">
        {paid ? (
          <Button
            type="text"
            onClick={() => {
              setStatus('idle');
              setPaid(false);
            }}
          >
            返回订单
          </Button>
        ) : (
          <span>两张门票，周五 20:00。</span>
        )}
      </div>
    </div>
  );
}
