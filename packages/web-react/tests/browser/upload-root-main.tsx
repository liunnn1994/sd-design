import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { Upload, type UploadInstance } from '../../src/upload/index.js';
import '../../styles/upload.scss';
function UploadForm({ children, locked }: React.PropsWithChildren<{ locked: boolean }>) {
  return (
    <form>
      {query.has('fieldset') ? <fieldset disabled={locked}>{children}</fieldset> : children}
    </form>
  );
}
function MountActions({ scenario }: { scenario: string }) {
  const ref = useRef<UploadInstance>(null);
  const called = useRef(false);
  const [updated, setUpdated] = useState(false);
  const [initial] = useState(() => [new File(['a'], 'a.txt')]);
  const [next] = useState(() => [new File(['b'], 'b.txt')]);
  const [events, setEvents] = useState<string[]>([]);
  const clear = scenario === 'clear' || scenario === 'submit-clear';
  useLayoutEffect(() => {
    if (called.current) return;
    called.current = true;
    if (scenario !== 'clear') ref.current!.submit();
    if (clear) ref.current!.clear();
    setUpdated(true);
  }, []);
  if (scenario === 'unmount' && updated)
    return <output data-updated={updated}>{events.join(',')}</output>;
  const replace = scenario === 'replace' || scenario === 'empty';
  const files = updated && replace ? next : scenario === 'empty' ? [] : initial;
  const path = updated && (scenario === 'replace' || scenario === 'server') ? 'error' : 'upload';
  return (
    <>
      <Upload
        ref={ref}
        autoUpload={scenario === 'clear'}
        fileList={clear ? undefined : files}
        defaultFileList={clear ? initial : undefined}
        disabled={!updated && scenario === 'disabled'}
        server={
          !updated && scenario === 'disconnected' ? undefined : 'http://127.0.0.1:5192/' + path
        }
        onAdd={(item) => setEvents((prev) => [...prev, `add:${item.name}`])}
        onRemove={(item) => setEvents((prev) => [...prev, `remove:${item.name}`])}
      />
      <output data-updated={updated}>{events.join(',')}</output>
    </>
  );
}
function Fixture() {
  // StrictMode replays mount effects. Only interact with the retained picker.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const query = new URLSearchParams(location.search);
  const ref = useRef<UploadInstance>(null);
  const submitted = useRef(false);
  useLayoutEffect(() => {
    if (!query.has('submitOnMount') || (query.has('once') && submitted.current)) return;
    submitted.current = true;
    ref.current!.submit();
  }, []);
  const [files, setFiles] = useState(() => {
    if (query.has('empty')) return [];
    const names = query.has('batch')
      ? ['one', 'two', 'three', 'four', 'five']
      : query.has('three')
        ? ['one', 'two', 'three']
        : query.has('fixed')
          ? ['one']
          : ['one', 'two'];
    const files = names.map((name) => new File(['test'], name + '.txt', { type: 'text/plain' }));
    if (query.has('mixed'))
      return [files[0]!, new File(['wrong'], 'wrong.pdf', { type: 'application/pdf' })];
    return query.has('repeat') ? [files[0]!, files[0]!] : files;
  });
  const [multiple, setMultiple] = useState(true);
  const [changes, setChanges] = useState(0);
  const [released, setReleased] = useState(false);
  const removals = useRef(0);
  const [enabled, setEnabled] = useState(!query.has('local'));
  const [renamed, setRenamed] = useState(false);
  const [maxSize, setMaxSize] = useState<number | string>(query.get('size') ?? '1KB');
  const [accept, setAccept] = useState('text/plain');
  const [disabled, setDisabled] = useState(false);
  const [limit, setLimit] = useState(query.has('zero') ? 0 : query.has('dynamic') ? 5 : 2);
  const [log, setLog] = useState<string[]>([]);
  function record(event: string) {
    if (query.has('clearOnResult') || query.has('cascade')) setLog((prev) => [...prev, event]);
  }
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const replaced = files[0]?.name === 'new.txt';
  useLayoutEffect(() => {
    if (replaced) ref.current!.submit();
  }, [files]);
  const path =
    renamed && query.has('locked')
      ? 'upload'
      : renamed && query.has('slow')
        ? 'error'
        : replaced
          ? 'upload'
          : query.has('error')
            ? 'error'
            : query.has('slow')
              ? 'slow'
              : 'upload';
  if (query.has('preview')) return <Upload multiple listType="picture-card" />;
  return (
    <>
      <button onClick={() => ref.current?.submit()}>Submit</button>
      <button onClick={() => ref.current?.clear()}>Clear</button>
      {query.has('dynamic') && (
        <>
          <button
            onClick={() => setFiles([new File(['new body'], 'new.txt', { type: 'text/plain' })])}
          >
            Replace and submit
          </button>
          <button
            onClick={() => {
              flushSync(() => setAccept('.txt'));
              ref.current!.submit();
            }}
          >
            Revalidate and submit
          </button>
          <button onClick={() => setEnabled(!enabled)}>{enabled ? 'Disconnect' : 'Connect'}</button>
          <button
            onClick={() => {
              setAccept('.txt');
              setDisabled(!disabled);
            }}
          >
            {disabled ? 'Enable' : 'Disable and validate'}
          </button>
          <button onClick={() => setLimit(limit === 1 ? 5 : 1)}>
            {limit === 1 ? 'Expand' : 'Shrink'}
          </button>
          <button
            onClick={() => {
              setMultiple(false);
              setFiles([]);
            }}
          >
            Reset single
          </button>
          <button onClick={() => setDisabled(!disabled)}>
            {disabled ? 'Resume queue' : 'Pause queue'}
          </button>
          <button
            onClick={() => {
              ref.current!.submit();
              flushSync(() => setDisabled(true));
            }}
          >
            Submit and disable
          </button>
          <button
            onClick={() => {
              ref.current!.submit();
              flushSync(() => setLimit(1));
            }}
          >
            Submit and shrink
          </button>
          <button
            onClick={() => {
              setMultiple(!multiple);
              setEnabled(!enabled);
            }}
          >
            Toggle replacement
          </button>
          <button
            onClick={() => {
              setRenamed(true);
              if (query.has('disconnectOnUnlock')) setEnabled(false);
            }}
          >
            Rename
          </button>
          <button onClick={() => setMultiple(false)}>Single</button>
          <button onClick={() => setMaxSize(0)}>Zero size</button>
          <button onClick={() => setLimit(2)}>Limit two</button>
          <span data-changes>{changes}</span>
          <span data-errors>{errors.join(',')}</span>
          <button onClick={() => setAccept('.pdf')}>Reject text</button>
          <button onClick={() => setAccept('.txt')}>Allow text</button>
        </>
      )}
      <UploadForm locked={query.has('locked') && !renamed}>
        <Upload
          data-ready={ready}
          ref={ref}
          fileList={
            !released && (query.has('controlled') || query.has('fixed') || query.has('mixed'))
              ? files
              : undefined
          }
          onFileListChange={
            query.has('release')
              ? () => setReleased(true)
              : query.has('controlled')
                ? (next) => {
                    if (query.has('cascade')) record(`change:${next.length}`);
                    setFiles(next);
                  }
                : undefined
          }
          name={renamed ? 'after' : 'document'}
          renderTrigger={
            query.has('replace')
              ? (browse) => (
                  <button type="button" onClick={browse}>
                    Pick
                  </button>
                )
              : undefined
          }
          showFileList={multiple && !query.has('hidden')}
          multiple={multiple}
          directory={query.has('directory')}
          capture={query.has('camera') ? 'environment' : undefined}
          limit={limit}
          disabled={disabled}
          accept={accept}
          maxFileSize={maxSize}
          server={
            !enabled
              ? undefined
              : query.has('real')
                ? 'http://127.0.0.1:5192/' + path
                : async (file) => file.name
          }
          autoUpload={!query.has('manual') && !(renamed && query.has('manualOnUnlock'))}
          onAdd={(item) => {
            if (!query.has('cascade')) record('add');
            if (query.has('clearOnAdd')) ref.current!.clear();
            if (query.has('submitAdd') && item.name === 'network.txt') ref.current!.submit();
          }}
          onRemove={(item) => {
            if (!query.has('cascade')) return record('remove');
            record(`remove:${item.name}`);
            if (item.file === files[0]) {
              if (++removals.current > 1) throw new Error('duplicate main file removal');
              ref.current!.clear();
            }
          }}
          onChange={(files) => {
            if (query.has('submitChange')) ref.current!.submit();
            if (!query.has('cascade')) record(files.length ? 'selected' : 'empty');
            setChanges((n) => n + 1);
            setStatus(files.map((f) => f.name).join(','));
          }}
          onAbort={(item) => setStatus('abort:' + item.name)}
          onError={(error, item) => {
            setErrors((prev) => [...prev, error.code]);
            setStatus('error:' + item?.name);
            record('error');
            if (query.has('clearOnResult')) ref.current!.clear();
            if (!errors.length && query.has('retry')) {
              const retry = () => ref.current!.submit();
              if (query.get('retry') === 'microtask') queueMicrotask(retry);
              else retry();
            }
          }}
          onSuccess={(item) => {
            setStatus('success:' + item.name);
            record('success');
            if (query.has('clearOnResult')) ref.current!.clear();
          }}
        />
      </UploadForm>
      <button>After picker</button>
      <output>{status}</output>
      {(query.has('clearOnResult') || query.has('cascade')) && (
        <span data-log>{log.join(',')}</span>
      )}
      {query.has('controlled') && (
        <span data-files>{files.map((file) => file.name).join(',')}</span>
      )}
    </>
  );
}
const query = new URLSearchParams(location.search);
const scenario = query.get('mount');
const fixture = scenario ? <MountActions scenario={scenario} /> : <Fixture />;
createRoot(document.getElementById('root')!).render(
  query.has('plain') ? fixture : <StrictMode>{fixture}</StrictMode>,
);
