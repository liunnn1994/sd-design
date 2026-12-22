import { DynamicIcon } from 'kubai-icons-react/dynamic';
import Bookmark from 'kubai-icons-react/icons/bookmark';
import Folder from 'kubai-icons-react/icons/folder';
import { DynamicIcon as DynamicLine } from 'kubai-icons-react/line/dynamic';
import Calendar from 'kubai-icons-react/line/icons/calendar';
import Plus from 'kubai-icons-react/line/icons/plus';

import '../../styles/bloom-menu.scss';
import '../../styles/link.scss';
import '../../styles/tag.scss';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';

import { BloomMenu } from '../../src/bloom-menu';
import { Button } from '../../src/button';
import { ConfigProvider } from '../../src/config-provider/index.js';
import { Icon } from '../../src/icon-component/index.js';
import Icons, { iconCatalog, IconDelete, IconPlus } from '../../src/icon/index.js';
import { Link } from '../../src/link';
import { PageHeader } from '../../src/page-header';
import { Table } from '../../src/table';
import { Tag } from '../../src/tag';
import { Tree } from '../../src/tree';
import { TypographyParagraph } from '../../src/typography';

const Fixed = forwardRef<SVGSVGElement>((props, ref) => (
  <Folder {...props} ref={ref} trigger="none" className="wrapped" />
));
const UserBadge = forwardRef<HTMLSpanElement, { trigger?: string }>(
  ({ trigger = 'original' }, ref) => (
    <span ref={ref} className="badge">
      {trigger}
    </span>
  ),
);
UserBadge.displayName = 'UserBadge';

function Stateful({ trigger }: { trigger: string }) {
  const [count, setCount] = useState(0);
  return (
    <span id="stateful" onClick={() => setCount(count + 1)}>
      {trigger}/{count}
    </span>
  );
}

const ObjectHandle = forwardRef<{ focus(): void }>((_, ref) => {
  useImperativeHandle(ref, () => ({ focus() {} }));
  return <span>object</span>;
});
const FunctionHandle = forwardRef<() => void>((_, ref) => {
  useImperativeHandle(ref, () => () => {
    throw new Error('An icon handle was invoked during render');
  });
  return <span>function</span>;
});

function HandleProbe() {
  const handle = useRef<() => void>(null);
  const first = useRef<SVGSVGElement>(null);
  const [initial, setInitial] = useState('');
  const [swapped, setSwapped] = useState(false);
  const [nodes, setNodes] = useState<string[]>([]);
  const [record] = useState(() => (node: SVGSVGElement | null) => {
    if (node)
      setNodes((old) => [
        ...old,
        node.isConnected
          ? node.tagName + ':' + node.classList.contains('sd-icon-plus')
          : 'detached',
      ]);
  });
  useLayoutEffect(() => {
    setInitial([typeof handle.current, first.current?.tagName].join('/'));
  }, []);
  return (
    <>
      <Button icon={<ObjectHandle />}>Object</Button>
      <Link icon={<FunctionHandle ref={handle} />}>Function</Link>
      <Button
        id="swap"
        icon={swapped ? <IconPlus ref={record} /> : <IconDelete ref={first} />}
        onClick={() => setSwapped(true)}
      >
        {initial}
      </Button>
      <output id="received">{nodes.join(',')}</output>
    </>
  );
}

function RefProbe() {
  const [mounted, setMounted] = useState(true);
  const [attached, setAttached] = useState(0);
  const [cleaned, setCleaned] = useState(0);
  const [attach] = useState(() => (element: Element | null) => {
    if (!element) return;
    setAttached((n) => n + 1);
    return () => setCleaned((n) => n + 1);
  });
  return (
    <Button
      id="probe"
      icon={
        mounted &&
        (location.search === '?delete' ? <IconDelete ref={attach} /> : <UserBadge ref={attach} />)
      }
      onClick={() => setMounted(false)}
    >
      <span id="balance">
        {attached}/{cleaned}
      </span>
    </Button>
  );
}

export function IconFixture() {
  const badgeRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<SVGSVGElement>(null);
  const [changed, setChanged] = useState(false);
  const [clicks, setClicks] = useState(0);
  const recordClick = () => setClicks((value) => value + 1);
  const [disabled, setDisabled] = useState(true);
  const bookmark = <Bookmark onActiveChange={recordClick} />;
  const [hovered, setHovered] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [name, setName] = useState('plus');
  const [size, setSize] = useState<number | string | undefined>(24);
  const [rotate, setRotate] = useState(0);
  const [spin, setSpin] = useState(false);
  const [stroke, setStroke] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [prefix, setPrefix] = useState('sd');
  const [mounted, setMounted] = useState(true);
  const [events, setEvents] = useState<string[]>([]);
  const ref = useRef<SVGSVGElement>(null);
  const [refName, setRefName] = useState('');
  const record = (name: string) => setEvents((old) => [...old, name]);
  return (
    <section data-testid="icon-fixture" style={{ padding: 24, fontSize: 16 }}>
      <ConfigProvider prefixCls={prefix}>
        {mounted && (
          <IconPlus
            ref={ref}
            data-testid="icon-generated"
            aria-label="Add"
            size={size}
            rotate={rotate}
            spin={spin}
            strokeWidth={stroke ? 1.5 : undefined}
            strokeLinecap={stroke ? 'round' : undefined}
            strokeLinejoin={stroke ? 'bevel' : undefined}
            onClick={() => record('generated')}
          />
        )}
        <Icon
          data-testid="icon-generic"
          type="inline-shape"
          size={size}
          rotate={rotate}
          spin={spin}
          viewBox="0 0 20 20"
        >
          <circle cx={10} cy={10} r={5} />
        </Icon>
      </ConfigProvider>
      <div>
        <button data-testid="icon-zero" onClick={() => setSize(0)}>
          Zero
        </button>
        <button data-testid="icon-inherit" onClick={() => setSize(undefined)}>
          Inherit
        </button>
        <button data-testid="icon-em" onClick={() => setSize('2em')}>
          Em size
        </button>
        <button
          data-testid="icon-spin"
          onClick={() => {
            setSpin(true);
            setRotate(90);
          }}
        >
          Spin rotated
        </button>
        <button
          data-testid="icon-stop"
          onClick={() => {
            setSpin(false);
            setRotate(180);
          }}
        >
          Stop rotated
        </button>
        <button data-testid="icon-clear-rotate" onClick={() => setRotate(0)}>
          Clear rotate
        </button>
        <button data-testid="icon-stroke" onClick={() => setStroke((value) => !value)}>
          Stroke
        </button>
        <button
          data-testid="icon-prefix"
          onClick={() => setPrefix((value) => (value === 'sd' ? 'custom' : 'sd'))}
        >
          Prefix
        </button>
        <button data-testid="icon-gallery" onClick={() => setGallery((value) => !value)}>
          All icons
        </button>
        <button data-testid="icon-unmount" onClick={() => setMounted(false)}>
          Unmount
        </button>
        <button
          data-testid="icon-read-ref"
          onClick={() => setRefName(ref.current?.tagName ?? 'none')}
        >
          Read ref
        </button>
      </div>
      <output data-testid="icon-events">{events.join('|')}</output>
      <output data-testid="icon-ref">{refName}</output>
      {gallery && (
        <div
          data-testid="icon-gallery-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(16, 32px)', gap: 4 }}
        >
          {iconCatalog.map((item) => {
            const Component = Icons[item.componentName];
            return <Component key={item.name} aria-label={item.name} size={24} />;
          })}
        </div>
      )}
      {(
        [
          ['button', Button],
          ['link', Link],
          ['tag', Tag],
        ] as const
      ).map(([id, Control]) => (
        <Control
          key={id}
          id={id}
          style={{ padding: '12px 24px' }}
          icon={
            <>
              <span>
                <span>
                  <Folder className="animated" />
                </span>
              </span>
              <Folder className="controlled" hover={hovered} />
              <Folder className="active" hover />
              <Plus className="still" trigger="none" />
            </>
          }
        >
          <span className="label">添加</span>
          <Folder className="nested" />
        </Control>
      ))}
      <button id="outside" onClick={() => setHovered(!hovered)}>
        切换受控动画
      </button>
      <div>
        <Button
          id="bookmarks"
          style={{ padding: '10px 28px' }}
          icon={
            <>
              <Bookmark className="normal" onActiveChange={recordClick} />
              <Bookmark className="manual" hover={false} onActiveChange={recordClick} />
              <Folder className="local" trigger="hover" />
              <IconPlus className="generated-static" trigger="none" />
              <UserBadge ref={badgeRef} />
              <UserBadge trigger="hover" />
            </>
          }
        >
          保存
        </Button>
        <output id="clicks">{clicks}</output>
        <Tag
          id="dynamic"
          style={{ padding: '12px 24px' }}
          icon={<DynamicIcon name={changed ? 'bookmark' : 'folder'} className="lazy" />}
        >
          <Folder className="auto" trigger="auto" />
          动态
        </Tag>
      </div>
      <div>
        <Button icon={<Stateful trigger={changed ? 'none' : 'hover'} />} />
        <button id="change" onClick={() => setChanged(!changed)}>
          Change
        </button>
        <Button
          id="single"
          icon={
            mounted && (
              <Folder
                title={changed ? 'new' : 'old'}
                key={prefix}
                ref={glyphRef}
                className="animated"
              />
            )
          }
        >
          <span className="label">Folder</span>
        </Button>
        <Button id="fixed" icon={<Fixed />}>
          Fixed
        </Button>
        <Button id="plus" icon={<Plus strokeWidth={changed ? 1 : 2} />}>
          Plus
        </Button>
        <Button
          id="calendar"
          icon={
            <>
              <Calendar title={changed ? 'after' : 'before'} strokeWidth={hovered ? 1 : 2} />
              <Calendar trigger="parent" />
              <Calendar trigger="none" />
            </>
          }
        >
          Calendar
        </Button>
        <Button
          id="late-delete"
          onPointerEnter={() => setShowDelete(true)}
          icon={showDelete ? <IconDelete /> : <IconPlus />}
        >
          删除
        </Button>
        <Button
          id="same-delete"
          onPointerEnter={() => setName('trash')}
          icon={<DynamicLine name={name} />}
        >
          动态
        </Button>
        {(location.search === '?probe' || location.search === '?delete') && <RefProbe />}
        {location.search === '?handles' && <HandleProbe />}
        <button
          id="refs"
          onClick={() =>
            setRefName([badgeRef.current?.tagName, glyphRef.current?.tagName].join('/'))
          }
        >
          Refs
        </button>
      </div>
      <BloomMenu
        items={[
          { value: 0, label: 'First' },
          { value: 1, label: 'Folder', icon: <Folder className="animated" /> },
        ]}
      />
      <PageHeader backIcon={<Folder />} />
      <TypographyParagraph copyable copyIcon={() => <Folder />}>
        Copy
      </TypographyParagraph>
      <Table
        data={[{ name: 'Item' }]}
        columns={[{ accessorKey: 'name', enableColumnFilter: true }]}
        renderFilterIcon={() => <Folder />}
      />
      <div id="parent-controls">
        <button onClick={() => setDisabled(!disabled)}>Toggle</button>
        <Button href="#saved" disabled={disabled} icon={bookmark}>
          <span>Button link</span>
        </Button>
        <Link href="#saved" disabled={disabled} icon={bookmark}>
          <span>Text link</span>
        </Link>
        <Tree data={[{ key: 'saved', title: 'Tree node', disabled }]} renderIcon={() => bookmark} />
      </div>
    </section>
  );
}
