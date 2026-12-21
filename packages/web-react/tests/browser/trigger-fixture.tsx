import { useLayoutEffect, useRef, useState } from 'react';

import { Trigger } from '../../src/trigger/index';

export function TriggerScrollFixture() {
  const [mounted, setMounted] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState('Original');
  const [requests, setRequests] = useState<boolean[]>([]);
  return (
    <section style={{ minHeight: 1600 }}>
      <button disabled={enabled} onClick={() => setEnabled(true)}>
        Enable scroll dismissal
      </button>
      <button onClick={() => setMounted(false)}>Unmount scroll trigger</button>
      <button onClick={() => setLabel('Updated')}>Update popup label</button>
      <output data-testid="scroll-requests">{requests.join('|')}</output>
      <div data-testid="scroll-parent" style={{ height: 180, overflow: 'auto', marginTop: 100 }}>
        <div style={{ height: 720, paddingTop: 72 }}>
          {mounted && (
            <Trigger
              defaultPopupVisible
              clickOutsideToClose={false}
              duration={0}
              scrollToClose={enabled}
              scrollToCloseDistance={30}
              data-label={label}
              content="Tracked popup"
              onPopupVisibleChange={(next) => setRequests((old) => [...old, next])}
            >
              <button>Tracked reference</button>
            </Trigger>
          )}
        </div>
      </div>
    </section>
  );
}

export function TriggerReferenceFixture() {
  const [hidden, setHidden] = useState(new URLSearchParams(location.search).has('hidden'));
  const [changes, setChanges] = useState<boolean[]>([]);
  const [subscribed, setSubscribed] = useState(false);
  const [wide, setWide] = useState(false);
  const [open, setOpen] = useState(false);
  const [closeRequests, setCloseRequests] = useState<boolean[]>([]);
  const [resizes, setResizes] = useState(0);
  return (
    <>
      <button onClick={() => setHidden(!hidden)}>Replace reference</button>
      <Trigger
        defaultPopupVisible
        clickOutsideToClose={false}
        content="Open popup"
        onPopupVisibleChange={(next) => setChanges((old) => [...old, next])}
      >
        <button key={Number(hidden)} style={{ display: hidden ? 'none' : 'inline-block' }}>
          Reference
        </button>
      </Trigger>
      <output data-testid="changes">{changes.join('|')}</output>
      <button onClick={() => setSubscribed(!subscribed)}>Toggle listener</button>
      <button
        onClick={() => {
          setSubscribed(true);
          setWide(true);
        }}
      >
        Subscribe and resize
      </button>
      <button onClick={() => setOpen(true)}>Open and hide</button>
      <Trigger
        content="Idle popup"
        popupVisible={open}
        onPopupVisibleChange={(next) => setCloseRequests((old) => [...old, next])}
        {...(subscribed && { onResize: () => setResizes((n) => n + 1) })}
      >
        <button style={{ width: wide ? 240 : 100, display: open ? 'none' : 'inline-block' }}>
          Idle reference
        </button>
      </Trigger>
      <output data-testid="close-requests">{closeRequests.join('|')}</output>
      <Trigger autoFitPopupWidth autoFixPosition={!wide} popupVisible content="Fitted popup">
        <button style={{ width: wide ? 240 : 100 }}>Fitted reference</button>
      </Trigger>
      <output data-testid="notifications">{resizes}</output>
    </>
  );
}

export function TriggerFixture() {
  const [controlled, setControlled] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (controlled && list.current) list.current.scrollTop = 50;
  }, [controlled]);
  const [requests, setRequests] = useState(0);
  const [animationEvents, setAnimationEvents] = useState('');
  const [resizes, setResizes] = useState(0);
  const [fitWidth, setFitWidth] = useState(false);
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const [hiddenChanges, setHiddenChanges] = useState<boolean[]>([]);
  const [alternate, setAlternate] = useState(false);
  const [clickOnly, setClickOnly] = useState(false);
  const [preventFocus, setPreventFocus] = useState(false);
  const [blurToClose, setBlurToClose] = useState(true);
  return (
    <section>
      {location.search === '?virtual' && (
        <Trigger
          position="bottom"
          popupVisible
          virtualReference={{ getBoundingClientRect: () => new DOMRect(300, 200, 40, 30) }}
          content={<span>Virtual popup</span>}
        >
          <button>Anchor</button>
        </Trigger>
      )}
      <Trigger
        trigger="click"
        duration={80}
        content="动画弹层内容"
        onShow={() => setAnimationEvents((text) => text + 'S')}
        onHide={() => setAnimationEvents((text) => text + 'H')}
      >
        <button>动画弹层</button>
      </Trigger>
      <output data-testid="trigger-animation-events">{animationEvents}</output>
      <Trigger trigger="contextMenu" alignPoint content="右键弹层内容">
        <button>右键弹层</button>
      </Trigger>
      <Trigger
        trigger="click"
        content="点击弹层内容"
        escToClose
        ariaHasPopup="dialog"
        role="dialog"
      >
        <button>点击弹层</button>
      </Trigger>
      <Trigger
        trigger="click"
        popupVisible={false}
        onPopupVisibleChange={() => setRequests((n) => n + 1)}
        content="拒绝写回内容"
      >
        <button>锁定弹层</button>
      </Trigger>
      <Trigger
        trigger="click"
        popupVisible={controlled}
        onPopupVisibleChange={setControlled}
        content={
          <div ref={list} data-testid="controlled-list" style={{ height: 80, overflow: 'auto' }}>
            <div style={{ height: 200 }}>受控弹层内容</div>
          </div>
        }
      >
        <button>受控弹层</button>
      </Trigger>
      <Trigger
        trigger={clickOnly ? 'click' : ['hover', 'focus']}
        duration={0}
        clickOutsideToClose={false}
        preventFocus={preventFocus}
        blurToClose={blurToClose}
        content={<button>悬浮弹层内容</button>}
      >
        <button>悬浮弹层</button>
      </Trigger>
      <button onClick={() => setClickOnly(!clickOnly)}>Switch combination trigger</button>
      <button
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setPreventFocus(!preventFocus)}
      >
        Toggle popup focus protection
      </button>
      <button
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setBlurToClose(!blurToClose)}
      >
        Toggle blur dismissal
      </button>
      <Trigger
        trigger="click"
        content={
          <Trigger trigger="click" content="嵌套弹层内容">
            <button>内层弹层</button>
          </Trigger>
        }
      >
        <button>外层弹层</button>
      </Trigger>
      <output data-testid="trigger-requests">{requests}</output>
      <div id="trigger-host" />
      <button onClick={() => setAlternate(!alternate)}>Replace target</button>
      <Trigger
        trigger="click"
        popupContainer={alternate ? '#trigger-host' : undefined}
        content="Moved popup"
      >
        <button key={Number(alternate)}>{alternate ? 'New target' : 'First target'}</button>
      </Trigger>
      <Trigger
        trigger="click"
        popupContainer="#trigger-host"
        autoFitPopupWidth
        showArrow
        arrowClass="custom-trigger-arrow"
        contentClass="custom-trigger-content"
        contentStyle={{ backgroundColor: '#112233' }}
        content="Sized content"
        openedClass="sized-open"
        unmountOnClose={false}
      >
        <button style={{ width: 180 }}>Sized reference</button>
      </Trigger>
      <Trigger
        trigger="click"
        scrollToClose
        scrollToCloseDistance={40}
        content="Scroll-sensitive content"
      >
        <button>Scroll-sensitive reference</button>
      </Trigger>
      <Trigger trigger="click" disabled content="Disabled content">
        <button>Disabled reference</button>
      </Trigger>
      <Trigger trigger="click" hideEmpty contentClass="empty-trigger-content">
        <button>Empty reference</button>
      </Trigger>
      <button onClick={() => setHiddenOpen(true)}>Open hidden target</button>
      <Trigger
        popupVisible={hiddenOpen}
        content="Hidden target popup"
        onPopupVisibleChange={(next) => {
          setHiddenChanges((old) => [...old, next]);
          setHiddenOpen(next);
        }}
      >
        <button data-testid="hidden-target" style={{ display: 'none' }}>
          Hidden target
        </button>
      </Trigger>
      <output data-testid="hidden-changes">{hiddenChanges.join('|')}</output>
      <button onClick={() => setFitWidth(!fitWidth)}>Toggle fit width</button>
      <Trigger
        trigger="click"
        content="Resize content"
        autoFitPopupWidth={fitWidth}
        onResize={() => setResizes((n) => n + 1)}
      >
        <button>Resize reference</button>
      </Trigger>
      <output data-testid="resize-count">{resizes}</output>
      <div style={{ height: 1600 }} />
    </section>
  );
}
