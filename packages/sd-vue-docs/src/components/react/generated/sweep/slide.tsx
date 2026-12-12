import { Button, Card, List, ListItem, Tag, Sweep, type SweepHandle } from '@sdata/web-react';
import { IconCheckCircle, IconFolder } from '@sdata/web-react/icon';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { flushSync } from 'react-dom';

const documents = [
  { name: '发布说明', activity: '林夏 · 今天 10:42', status: '待评审' },
  { name: '交互验收清单', activity: '周南 · 今天 09:18', status: '已核对' },
  { name: '上线排期', activity: '陈舟 · 昨天 16:30', status: '已定稿' },
];

export default function App() {
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const sweep = useRef<SweepHandle>(null);
  const holdPointer = useRef<number>(undefined);
  const fill = useRef<Animation | undefined>(undefined);
  useEffect(() => () => fill.current?.cancel(), []);

  const action = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (restoreFocus.current && document.activeElement === document.body)
      action.current?.focus({ preventScroll: true });
    restoreFocus.current = false;
  }, [opened]);

  function activate(event: MouseEvent<HTMLElement>) {
    if (event.detail === 0) {
      const button = event.currentTarget;
      button.focus({ preventScroll: true });
      void openWorkspace(button);
    }
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (event.pointerId !== holdPointer.current || !fill.current) return;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < left ||
      event.clientX >= right ||
      event.clientY < top ||
      event.clientY >= bottom
    )
      cancel();
  }

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    if (opening || fill.current) return;
    const button = event.currentTarget;
    const animation = button
      .querySelector<HTMLElement>('[data-hold-fill]')!
      .animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], {
        duration: 900,
        fill: 'forwards',
      });
    holdPointer.current = event.pointerId;
    fill.current = animation;
    animation.onfinish = () => void openWorkspace(button);
  }

  async function openWorkspace(button: HTMLElement) {
    if (opening) return;
    restoreFocus.current = button === document.activeElement;
    fill.current?.cancel();
    fill.current = undefined;
    flushSync(() => setOpening(true));
    try {
      await sweep.current?.run(button);
    } finally {
      if (button.isConnected) {
        flushSync(() => setOpening(false));
        if (restoreFocus.current && document.activeElement === document.body)
          button.focus({ preventScroll: true });
        restoreFocus.current = false;
      }
    }
  }

  function end(event: PointerEvent<HTMLElement>) {
    if (event.pointerId === holdPointer.current) cancel();
  }

  function cancel() {
    if (fill.current?.playState !== 'running') return;
    fill.current.cancel();
    fill.current = undefined;
  }

  return (
    <Sweep
      from="center"
      ref={sweep}
      onChange={() => {
        setOpening(false);
        setOpened(true);
      }}
      className="sd:mx-auto sd:w-full sd:max-w-2xl"
    >
      <Card
        title="春季发布工作区"
        extra={
          <p className="sd:m-0 sd:flex sd:items-center sd:gap-2 sd:text-sm" aria-live="polite">
            {opened ? (
              <IconCheckCircle aria-hidden="true" className="sd:text-[rgb(var(--sd-success-6))]" />
            ) : (
              <IconFolder aria-hidden="true" />
            )}
            {opened ? '工作区已打开' : '工作区预览'}
          </p>
        }
      >
        <p className="sd:mt-0 sd:mb-5 sd:text-sm sd:text-[var(--sd-color-text-2)]">
          产品设计组 · 6 位协作者
        </p>
        <List size="small" header="交付文件" className="sd:mb-6">
          {documents.map((doc) => (
            <ListItem key={doc.name}>
              <div className="sd:flex sd:w-full sd:items-center sd:justify-between sd:gap-3">
                <div>
                  <strong>{doc.name}</strong>
                  <div className="sd:text-xs sd:text-[var(--sd-color-text-2)]">{doc.activity}</div>
                </div>
                <Tag>{doc.status}</Tag>
              </div>
            </ListItem>
          ))}
        </List>
        {opened ? (
          <Button
            key="back"
            ref={action}
            type="primary"
            status="success"
            long
            size="large"
            shape="round"
            onClick={(event) => {
              restoreFocus.current = event.currentTarget === document.activeElement;
              setOpened(false);
            }}
          >
            返回起点
          </Button>
        ) : (
          <Button
            key="hold"
            ref={action}
            type="outline"
            disabled={opening}
            loading={opening}
            aria-busy={opening}
            long
            onClick={activate}
            size="large"
            shape="round"
            className="sd:relative sd:overflow-hidden sd:touch-none sd:select-none"
            ellipsis={false}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerLeave={end}
            onPointerCancel={end}
            onBlur={cancel}
          >
            {opening ? '正在打开…' : '长按确认'}
            {!opening && (
              <span
                data-hold-fill=""
                aria-hidden="true"
                className="sd:pointer-events-none sd:absolute sd:inset-0 sd:flex sd:items-center sd:justify-center sd:bg-[rgb(var(--sd-primary-6))] sd:dark:bg-[rgb(var(--sd-primary-4))] sd:text-white"
                style={{ clipPath: 'inset(0 100% 0 0)' }}
              >
                长按确认
              </span>
            )}
          </Button>
        )}
      </Card>
    </Sweep>
  );
}
