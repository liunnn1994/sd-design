import {
  Button,
  ColorPicker,
  RadioGroup,
  Space,
  sweepFrom,
  sweepPage,
  type SweepFrom,
} from '@sdata/web-react';
import { useId, useState, type MouseEvent } from 'react';

const columns = 13;
const rows = 9;
const grid = Array.from({ length: columns * rows }, (_, index) => {
  const x = ((index % columns) - (columns - 1) / 2) / (columns / 2);
  const y = (Math.floor(index / columns) - (rows - 1) / 2) / (rows / 2);
  return Math.min(1, Math.max(0, (1 - Math.hypot(x, y)) / 0.45));
});

const directions: { value: SweepFrom; label: string }[] = [
  { value: 'top', label: '上' },
  { value: 'bottom', label: '下' },
  { value: 'left', label: '左' },
  { value: 'right', label: '右' },
  { value: 'center', label: '按钮' },
];
const palettes: { name: string; colors: string[] | null }[] = [
  { name: '默认', colors: null },
  { name: '青绿', colors: ['#0d4d1e', '#3fae2a', '#86d44a', '#e4f5dc'] },
  { name: '海洋', colors: ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'] },
  { name: '日落', colors: ['#ffc233', '#ff7a2f', '#ff3d6e', '#b45cff'] },
  { name: '糖果', colors: ['#ff5ac8', '#ffc233', '#30d5ff', '#8a5cff'] },
  { name: '单色', colors: ['#f0f0f5', '#b9bcc8', '#f0f0f5', '#8f93a3'] },
];
const paletteOptions = palettes.map(({ name }, value) => ({ label: name, value }));
const kit = ['#35d6f2', '#2f7dff', '#5a4bff', '#9a4dff'];
export default function App() {
  const pickerId = useId();
  const [from, setFrom] = useState<SweepFrom>('top');
  const [colors, setColors] = useState<string[] | null>(palettes[2].colors);
  const paletteIndex = palettes.findIndex((p) => String(p.colors) === String(colors));
  const call = `sweepPage({ ...sweepFrom(button, '${from}'), colors: ${JSON.stringify(colors)}, tune: { look: 'band' }, work: Promise.resolve(), change: () => {} })`;

  function dialogProps(index: number) {
    const id = `${pickerId}-${index}`;
    return {
      'role': 'dialog',
      'aria-labelledby': id,
      'ariaHasPopup': 'dialog' as const,
      'escToClose': true,
      'onShow'() {
        const trigger = document.getElementById(id);
        if (!trigger?.matches(':focus-visible')) return;
        const panel = document.getElementById(trigger.getAttribute('aria-controls')!);
        panel?.querySelector<HTMLInputElement>('.sd-color-picker-format-input input')?.focus();
      },
      'onHide'() {
        const active = document.activeElement;
        if (
          active === document.body ||
          active?.closest('[role="dialog"]')?.getAttribute('aria-labelledby') === id
        )
          document.getElementById(id)?.focus({ preventScroll: true });
      },
    };
  }

  function play(event: MouseEvent<HTMLElement>) {
    sweepPage({
      ...sweepFrom(event.currentTarget, from),
      colors,
      tune: { look: 'band' },
      work: Promise.resolve(),
      change: () => {},
    });
  }

  return (
    <div className="sd:relative sd:isolate sd:mx-auto sd:grid sd:min-h-[27rem] sd:w-full sd:max-w-xl sd:grid-cols-1 sd:grid-rows-[1fr_auto_1fr] sd:justify-items-center sd:overflow-hidden sd:text-center">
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
      <div className="sd:flex sd:max-w-full sd:flex-col sd:items-center sd:justify-end sd:gap-3 sd:pb-6">
        <RadioGroup
          type="button"
          size="small"
          aria-label="扫带方向"
          options={directions}
          value={from}
          onValueChange={(value) => setFrom(value as SweepFrom)}
        />
        <RadioGroup
          type="button"
          size="small"
          aria-label="配色预设"
          className="sd:max-w-full sd:flex-wrap sd:justify-center"
          options={paletteOptions}
          value={paletteIndex}
          onValueChange={(value) => setColors(palettes[Number(value)].colors)}
        />
        <Space role="group" aria-label="从波尾至波前的颜色">
          {(colors ?? kit).map((color, index) => (
            <ColorPicker
              key={index}
              triggerProps={dialogProps(index)}
              format="HEX"
              value={color}
              onValueChange={(value) =>
                setColors((colors ?? kit).map((old, i) => (i === index ? value : old)))
              }
              renderTrigger={() => (
                <Button
                  shape="circle"
                  size="small"
                  aria-label={`颜色 ${index + 1}`}
                  id={`${pickerId}-${index}`}
                  style={{ backgroundColor: color, borderColor: 'var(--sd-color-border-2)' }}
                />
              )}
            />
          ))}
        </Space>
      </div>
      <Button size="large" shape="round" type="primary" onClick={play}>
        播放扫带
      </Button>
      <div className="sd:px-4 sd:pt-6">
        <code className="sd:max-w-full sd:text-xs sd:break-all sd:text-[color:var(--sd-color-text-2)]">
          {call}
        </code>
      </div>
    </div>
  );
}
