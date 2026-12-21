import { useRef, useState } from 'react';

import { ConfigProvider } from '../../src/config-provider';
import { Copy } from '../../src/copy';
import enUS from '../../src/locale/lang/en-us';
import zhCN from '../../src/locale/lang/zh-cn';
import { Secret } from '../../src/secret';

async function rejectContent(): Promise<string> {
  throw new Error('content unavailable');
}

export function CopySecretFixture() {
  const resolveFirst = useRef<((text: string) => void) | null>(null);
  const [mounted, setMounted] = useState(true);
  const [events, setEvents] = useState<string[]>([]);
  const [english, setEnglish] = useState(true);
  const [visible, setVisible] = useState(false);
  const [content, setContent] = useState('test-copy-content');
  const [text, setText] = useState(true);
  return (
    <ConfigProvider locale={english ? enUS : zhCN}>
      <section data-testid="copy-secret">
        <button onClick={() => setMounted(!mounted)}>Toggle copy mount</button>
        <button onClick={() => setEnglish(!english)}>Toggle copy language</button>
        <button onClick={() => setVisible(!visible)}>Control secret</button>
        <button onClick={() => setContent('updated-copy-content')}>Change source</button>
        <button onClick={() => setText(!text)}>Toggle visible copy label</button>
        {mounted && (
          <Copy
            data-testid="copy-link"
            content={content}
            onCopy={(text) => setEvents((values) => [...values, text])}
          />
        )}
        <Copy
          data-testid="copy-button"
          component="button"
          type="primary"
          content="button-content"
          successMessage="Custom success"
          tooltip="Custom tooltip"
        >
          Copy button
        </Copy>
        <Copy data-testid="copy-disabled" content="disabled" disabled />
        <Copy
          data-testid="copy-race"
          content={() =>
            resolveFirst.current
              ? 'B'
              : new Promise<string>((resolve) => {
                  resolveFirst.current = resolve;
                })
          }
          onCopy={(text) => setEvents((values) => [...values, text])}
        />
        <button onClick={() => resolveFirst.current?.('A')}>Resolve first copy</button>
        <Copy
          data-testid="copy-record"
          content={() =>
            new Promise<string>((resolve) => {
              resolveFirst.current = resolve;
            })
          }
          successMessage={content}
          onCopy={(value) => setEvents((values) => [...values, `${content}:${value}`])}
        />
        <Copy
          data-testid="copy-throws"
          content="written"
          onCopy={() => {
            throw new Error('consumer failed');
          }}
        />
        <Copy data-testid="copy-async" content={async () => 'fresh'} />
        <Copy data-testid="copy-rejected-link" content={rejectContent} />
        <Copy component="button" data-testid="copy-rejected-button" content={rejectContent} />
        <Copy data-testid="copy-empty" />
        <Copy data-testid="copy-label" content="sample" tooltip="Copy label">
          {text ? 'Visible copy label' : undefined}
        </Copy>
        <Copy
          data-testid="copy-custom"
          content="custom"
          icon={<b>Custom icon</b>}
          textInherit={false}
          tooltipProps={{ content: 'Override tooltip' }}
        />
        <output data-testid="copy-events">{JSON.stringify(events)}</output>
        <Secret data-testid="secret-default" text="demo-sensitive-content" />
        <Secret
          data-testid="secret-controlled"
          text="controlled-content"
          hiddenText="Hidden"
          showCopy={false}
          visible={visible}
          onVisibleChange={(value) => setEvents((values) => [...values, String(value)])}
        />
      </section>
    </ConfigProvider>
  );
}
