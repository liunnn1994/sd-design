import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Sweep, type SweepHandle, type SweepChange, type SweepRun } from '../../src/sweep/index.js';

let finishWork!: () => void;
const work = new Promise<void>((resolve) => {
  finishWork = resolve;
});
let running: Promise<void>;

function Child({ run, change }: { run: SweepRun; change: SweepChange }) {
  const initial = useRef({ run, change });
  useLayoutEffect(() => {
    running = initial.current.run(initial.current.change);
  }, []);
  return <span>Mounted</span>;
}

function Fixture() {
  const [mounted, setMounted] = useState(true);
  const [count, setCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const sweep = useRef<SweepHandle>(null);
  const [events, setEvents] = useState<string[]>([]);
  const output = useRef<HTMLOutputElement>(null);
  return (
    <>
      <Sweep
        ref={sweep}
        duration={0}
        onChange={() => setEvents((previous) => [...previous, 'change'])}
        onFinish={() => setEvents((previous) => [...previous, 'finish'])}
      >
        <button onClick={(event) => sweep.current!.run(event.currentTarget)}>Run by ref</button>
        <span data-events>{events.join(',')}</span>
      </Sweep>
      {mounted && (
        <Sweep
          style={{ width: 160, height: 80 }}
          tune={{ look: 'band', soft: 0 }}
          duration={3000}
          work={work}
        >
          {(run) => (
            <Child
              run={run}
              change={async (runNested) => {
                await runNested(async (runChild) => {
                  await runChild(() => setCount((value) => value + 1));
                  output.current!.dataset.nestedSample = output.current!.textContent;
                });
              }}
            />
          )}
        </Sweep>
      )}
      <button type="button" onClick={() => setMounted(false)}>
        Unmount
      </button>
      <button
        type="button"
        onClick={async () => {
          finishWork();
          await running;
          setFinished(true);
        }}
      >
        Finish work
      </button>
      <output ref={output} data-finished={finished}>
        {count}
      </output>
    </>
  );
}

createRoot(document.querySelector('#root')!).render(<Fixture />);
