import { DynamicIcon } from 'kubai-icons-react/dynamic';
import Bookmark from 'kubai-icons-react/icons/bookmark';
import Folder from 'kubai-icons-react/icons/folder';
import Plus from 'kubai-icons-react/line/icons/plus';

import '../../styles/bloom-menu.scss';
import '../../styles/link.scss';
import '../../styles/tag.scss';
import { forwardRef, useRef, useState } from 'react';

import { BloomMenu } from '../../src/bloom-menu';
import { Button } from '../../src/button';
import { ConfigProvider } from '../../src/config-provider/index.js';
import { Icon } from '../../src/icon-component/index.js';
import Icons, { iconCatalog, IconPlus } from '../../src/icon/index.js';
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

export function IconFixture() {
  const badgeRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<SVGSVGElement>(null);
  const [changed, setChanged] = useState(false);
  const [clicks, setClicks] = useState(0);
  const recordClick = () => setClicks((value) => value + 1);
  const [disabled, setDisabled] = useState(true);
  const bookmark = <Bookmark trigger="parent" onActiveChange={recordClick} />;
  const [hovered, setHovered] = useState(false);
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
                  <Folder className="animated" trigger="parent" />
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
              <IconPlus className="generated-static" />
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
          icon={
            <DynamicIcon trigger="parent" name={changed ? 'bookmark' : 'folder'} className="lazy" />
          }
        >
          <Folder className="auto" trigger="auto" />
          动态
        </Tag>
      </div>
      <div>
        <button id="change" onClick={() => setChanged(!changed)}>
          Change
        </button>
        <Button
          id="single"
          icon={
            mounted && (
              <Folder
                trigger="parent"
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
        <Button id="plus" icon={<Plus trigger="parent" strokeWidth={changed ? 1 : 2} />}>
          Plus
        </Button>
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
          { value: 1, label: 'Folder', icon: <Folder className="animated" trigger="parent" /> },
        ]}
      />
      <PageHeader backIcon={<Folder trigger="parent" />} />
      <TypographyParagraph copyable copyIcon={() => <Folder trigger="parent" />}>
        Copy
      </TypographyParagraph>
      <Table
        data={[{ name: 'Item' }]}
        columns={[{ accessorKey: 'name', enableColumnFilter: true }]}
        renderFilterIcon={() => <Folder trigger="parent" />}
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
