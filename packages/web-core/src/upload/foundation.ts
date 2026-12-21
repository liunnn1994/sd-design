import 'core-js/modules/es.array.to-spliced.js';
import {
  createStoreExtension,
  createValidatorExtension,
  defineFilePond,
  type FilePondEntry,
  type FilePondFileEntry,
} from 'filepond';
import { FileSizeValidator } from 'filepond/extensions/file-size-validator.js';
import { locale as en } from 'filepond/locales/en-gb.js';
import { locale as zh } from 'filepond/locales/zh-cn.js';
import {
  createEntryLoadState,
  createEntryStoreState,
  createFilePondEntryList,
  appendEntryImageView,
  withNodeTree,
} from 'filepond/templates';

import type { FilePreviewerType } from '../file-previewer/types.js';
import type { UploadEvents, UploadOptions } from './types.js';

import { maxFileBytes } from './file-size.js';
import { createUploadField } from './form-field.js';
import { defineUploadThumbnail } from './thumbnail.js';

const chinese = {
  ...zh,
  store: '上传',
  storeError: '上传失败，请重试。',
  storeAwaitingCompletion: '仍有文件未上传。',
  descriptionBrowseDrop: '拖拽文件到此处，或[选择文件]',
};

type UploadFile = FilePondFileEntry & { file: File };
function isFile(entry: FilePondEntry): entry is UploadFile {
  return 'file' in entry && !!entry.file;
}

function previewType(file: File) {
  if (file.type === 'application/pdf') return 'pdf';
  for (const type of ['image', 'audio', 'video'] as const) {
    if (file.type.startsWith(type + '/')) return type;
  }
}

export interface UploadPreview {
  type: FilePreviewerType;
  title: string;
  src: string;
}

export function mountUpload(
  host: HTMLElement,
  initial: UploadOptions,
  locale: string,
  events: UploadEvents & { showPreview: (preview: UploadPreview) => void },
) {
  if (!customElements.get('file-pond')) defineFilePond();
  const pond = document.createElement('file-pond');
  // FilePond would otherwise submit and reset every internal entry, including hidden ones.
  pond.setAttribute('form', '');
  const field = createUploadField(requestRemoval);
  field.onfocus = () => {
    field.textContent = field.internals.validationMessage;
    // Let the browser finish focusing the form-associated element before moving to its control.
    queueMicrotask(() => {
      if (!field.matches(':focus')) return;
      const action = host.hidden
        ? host.parentElement!.querySelector<HTMLElement>(
            'button:enabled, a[href], input:enabled, [tabindex="0"]',
          )
        : pond.shadowRoot!.querySelector<HTMLElement>('button[data-browse]:enabled');
      action?.focus();
      if (field.matches(':focus')) pond.focus();
    });
  };
  let abortTasks: (id: string) => void;
  // FilePond's separate extension and MIME validators require both to match.
  const acceptValidator = createValidatorExtension({
    name: 'UploadAcceptValidator',
    props: { patterns: '' },
    factory: ({ props }, api) => {
      abortTasks = api.abortTasks;
      return {
        validateEntry(entry) {
          if (!isFile(entry)) return null;
          const rules = props.patterns
            .toLowerCase()
            .split(',')
            .map((rule) => rule.trim())
            .filter(Boolean);
          const { name, type } = entry.file;
          if (
            !rules.length ||
            rules.some((rule) => {
              if (rule.startsWith('.')) return name.toLowerCase().endsWith(rule);
              return rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule;
            })
          )
            return null;
          return {
            code: 'VALIDATION_FILE_MIME_TYPE_MISMATCH',
            values: { accept: props.patterns, count: rules.length },
          };
        },
      };
    },
  });

  const input = pond.shadowRoot!.querySelector<HTMLInputElement>('input[type=file]')!;
  let props = initial;
  let labels = locale.startsWith('en') ? en : chinese;
  let limit = Infinity;
  let measured = false;
  // FilePond 5 stops measuring if a row unmounts before its first layout.
  function onFirstLayout() {
    measured = true;
    if (pond.currentEntries.length > limit) configureList();
  }
  let syncing = false;
  let disabled = false;
  field.onDisabledChange = (value) => {
    disabled = value;
    pond.disabled = value;
    pond.inert = value;
    if (syncing) return;
    if (disabled) pauseUnavailable();
    // A fieldset can unlock during DOM commit, before the framework syncs upload options.
    else queueMicrotask(startReady);
  };
  let replacement: File | undefined;
  function replaceHiddenSelection(event: Event) {
    const file = input.files?.[0];
    if (!file || !host.hidden || props.server || props.multiple) return;
    event.stopImmediatePropagation();
    input.value = '';
    // Let the same FilePond validators check the candidate without removing the current selection.
    replacement = file;
    pond.entries = [...pond.currentEntries, file];
  }
  let previewUrl: string | undefined;
  function closePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
  }

  function previewMedia(event: MouseEvent) {
    const media = event
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.part.contains('entry-media'),
      );
    media
      ?.closest('[part~="entry"]')
      ?.querySelector<HTMLButtonElement>('[part="preview-button"]')
      ?.click();
  }

  function configureList() {
    const template = createFilePondEntryList();
    const tree = withNodeTree(template);
    // Keep admitted entries and their tasks alive when the controlled view shrinks.
    tree.update('entry-list', (node) => {
      if ('component' in node)
        node.props = ({ entries }) => ({
          part: 'entry-list',
          entries: measured ? entries.slice(0, limit) : entries,
        });
    });
    if (props.server) {
      const controls = createEntryStoreState();
      const render = controls.props;
      controls.props = (data, actions) =>
        render(data, {
          ...actions,
          updateEntryState: (id, state) => {
            if (disabled || !props.server) return;
            if (state.store === true) return requestStore(data.entry);
            return actions.updateEntryState(id, state);
          },
        });
      tree.replace('entry-store-state', controls);
    } else tree.remove('entry-store-state');
    const load = createEntryLoadState();
    const renderLoad = load.props;
    load.props = (data, actions) =>
      renderLoad(data, {
        ...actions,
        removeEntries: () => requestRemoval(data.id),
      });
    tree.replace('entry-load-state', load);
    tree.update('file-info', (node) => {
      if ('attrs' in node) node.attrs = { ...node.attrs, part: 'file-info' };
    });
    const filename = tree.find('file-info-main').unwrap()!;
    tree.replace('file-info-main', {
      if: {
        test: ({ entry }) => isFile(entry) && !!previewType(entry.file),
        then: {
          tag: 'button',
          attrs: ({ entry }) => ({
            type: 'button',
            class: 'entry-info-main',
            title: entry.file.name,
            part: 'preview-button',
            onclick: () => {
              closePreview();
              previewUrl = URL.createObjectURL(entry.file);
              events.showPreview({
                src: previewUrl,
                title: entry.file.name,
                type: previewType(entry.file)!,
              });
              events.onPreview?.(entry);
            },
          }),
          children: '{{name}}',
        },
      },
      else: filename,
    });
    if (props.listType && props.listType !== 'text') {
      const objectFit = props.objectFit ?? 'cover';
      pond.style.setProperty('--upload-object-fit', objectFit);
      appendEntryImageView(template, {
        enableEdit: false,
        enableReset: false,
        justifyControls: 'end',
        objectFit,
      });
      const card = props.listType === 'picture-card';
      defineUploadThumbnail();
      tree.find('entry').append({
        if: {
          test: ({ entry }) => {
            if (!isFile(entry)) return false;
            const type = previewType(entry.file);
            return card ? type !== 'image' : type === 'pdf' || type === 'video';
          },
          then: {
            tag: 'sd-upload-thumbnail',
            attrs: ({ entry }) => {
              const file: File = entry.file;
              const type = previewType(file);
              const format = file.name.match(/\.([a-z0-9]{1,7})$/i)?.[1]?.toUpperCase();
              return {
                'part': 'entry-media file-thumbnail ' + (type ?? 'document'),
                'data-format': format ?? type?.toUpperCase() ?? 'FILE',
                'aria-hidden': true,
                ...(type === 'pdf' || type === 'video' ? { file } : {}),
              };
            },
          },
        },
      });
    }
    pond.EntryListView = { template };
  }

  // A submission can wait for validation or a free connection across prop changes.
  const submissions = new Map<string, Pick<UploadOptions, 'server' | 'name'>>();
  // A URL only grants permission to POST. FormPostStore also sends DELETE on removal.
  const store = createStoreExtension({
    name: 'UploadStore',
    props: {},
    factory: () => ({
      async storeEntry(entry, { signal, onprogress }) {
        const { server, name = 'file' } = submissions.get(entry.id)!;
        submissions.delete(entry.id);
        if (!server || !isFile(entry)) throw new Error('Missing upload server or file');
        const file = entry.file;
        if (typeof server === 'function') {
          // A custom transport may ignore cancellation or keep its progress callback.
          let active = true;
          let abort: () => void;
          try {
            return await new Promise<string>((resolve, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
              server(file, {
                signal,
                onProgress: (p) => {
                  if (active && !signal.aborted) onprogress(new ProgressEvent('progress', p));
                },
              }).then(resolve, reject);
            });
          } finally {
            active = false;
            signal.removeEventListener('abort', abort!);
          }
        }
        return new Promise<string>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', server);
          xhr.upload.onprogress = onprogress;
          xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.responseText) : reject(xhr);
          xhr.onerror = () => reject(xhr);
          xhr.onabort = () => reject(signal.reason);
          signal.addEventListener('abort', () => xhr.abort(), { once: true });
          const data = new FormData();
          data.append(name, file);
          xhr.send(data);
        });
      },
    }),
  });
  pond.noAttribution = true;
  function configureExtensions() {
    pond.extensions = [
      [acceptValidator, { patterns: props.accept ?? '' }],
      [FileSizeValidator, { maxSize: maxFileBytes(props.maxFileSize) }],
      ...(props.server ? [store] : []),
    ];
  }
  configureExtensions();
  let previous = new Map<string, UploadFile>();
  const controlled = new Map<string, number>();
  const requested = new Set<string>();
  const queueState = new Map<string, 'paused' | 'cancelled'>();
  let selection: File[] = [];
  let awaitingParent = false;
  const added = new Set<string>();
  function requestRemoval(id?: string) {
    if (disabled) return;
    const entries = pond.currentEntries.filter(isFile);
    const { fileList } = props;
    if (!fileList || (id && !controlled.has(id))) {
      if (id) pond.removeEntries(id);
      else pond.entries = [];
      return;
    }
    const targets = entries.filter((entry) => (!id || entry.id === id) && !requested.has(entry.id));
    if (!targets.length && (id || !selection.length)) return;
    // Reserve the whole batch before onRemove can call clear() again.
    for (const entry of targets) requested.add(entry.id);
    const removed = new Set(Array.from(requested, (key) => controlled.get(key)));
    const next = id ? fileList.filter((_, index) => !removed.has(index)) : [];
    selection = next;
    for (const entry of targets) events.onRemove?.(entry);
    // A nested clear supersedes the outer selection.
    if (selection !== next) return;
    awaitingParent = true;
    events.onChange?.(next);
  }
  function requestStore(entry: UploadFile) {
    if (!props.server || disabled || requested.has(entry.id) || !validated(entry)) return;
    if (!submissions.has(entry.id))
      submissions.set(entry.id, { server: props.server, name: props.name });
    // FilePond retries ERROR directly. Clear its halted task so READY can queue a pausable retry.
    if (entry.extensionState.UploadStore?.status?.code === 'STORE_ERROR') {
      abortTasks(entry.id);
      pond.updateEntry(entry.id, {
        state: { store: true },
        extensionState: { UploadStore: { status: { type: 'system', code: 'STORE_READY' } } },
      });
    } else pond.updateEntry(entry.id, { state: { store: true } });
  }
  function startReady() {
    if (!props.server || disabled) return;
    for (const entry of [...previous.values()].slice(0, limit)) {
      const status = entry.extensionState.UploadStore?.status?.code;
      const intent = queueState.get(entry.id);
      const submitted = submissions.has(entry.id);
      const ready =
        status === 'STORE_READY' &&
        (intent === 'paused' || submitted || (!intent && props.autoUpload !== false));
      const retry = submitted && (status === 'STORE_ERROR' || status === 'STORE_ABORT');
      if (
        (ready || retry) &&
        entry.state.store == null &&
        entry.state.value == null &&
        validated(entry) &&
        (!props.fileList || controlled.has(entry.id))
      )
        requestStore(entry);
    }
  }
  function changed() {
    const entries = pond.currentEntries.filter(isFile);
    if (replacement) {
      const candidate = entries.at(-1);
      if (candidate?.file === replacement) {
        const error = Object.values(candidate.extensionState).find(
          (state) => state.status?.type === 'error',
        )?.status;
        if (!error && !validated(candidate)) return;
        replacement = undefined;
        if (error) {
          pond.entries = entries.slice(0, -1);
          events.onError?.(error, candidate);
        } else if (props.fileList) {
          awaitingParent = true;
          events.onChange?.([candidate.file, ...props.fileList.slice(1)]);
        } else {
          pond.entries = [candidate, ...entries.slice(1, -1)];
        }
        return;
      }
      replacement = undefined;
    }
    const visible = entries.slice(0, limit);
    const accepted = visible.filter(validated);
    field.update(accepted, props, accepted.length === visible.length, labels);
    const current = new Map(entries.map((item) => [item.id, item]));
    const valid: File[] = [];
    const failed: string[] = [];
    const notifications: (() => void)[] = [];
    let pending = false;
    for (const [index, entry] of entries.entries()) {
      const old = previous.get(entry.id);
      for (const [key, { status }] of Object.entries(entry.extensionState)) {
        if (status?.type !== 'error') continue;
        const before = old?.extensionState[key]?.status;
        if (before?.code === status.code && before.subcode === status.subcode) continue;
        if (status.code === 'STORE_ERROR') {
          // FilePond marks the task failed after publishing its status. Retry is safe next turn.
          setTimeout(() => {
            if (previous.has(entry.id)) events.onError?.(status, entry);
          }, 0);
        } else notifications.push(() => events.onError?.(status, entry));
      }
      if (validated(entry)) {
        if (!props.fileList || index < limit) valid.push(entry.file);
        if (!added.has(entry.id)) {
          added.add(entry.id);
          notifications.push(() => {
            if (previous.has(entry.id) && !requested.has(entry.id)) events.onAdd?.(entry);
          });
        }
      } else if (validationFailed(entry)) {
        // A previously admitted task can still be queued when a rule changes.
        if (entry.state.store !== true && queueState.get(entry.id) !== 'paused')
          submissions.delete(entry.id);
      } else if (!props.fileList || index < limit) pending = true;
      const status = entry.extensionState.UploadStore?.status;
      const before = old?.extensionState.UploadStore?.status;
      const progress = status?.progress;
      if (
        status?.code === 'STORE_BUSY' &&
        typeof progress === 'number' &&
        Number.isFinite(progress) &&
        before?.progress !== progress
      )
        notifications.push(() => events.onProgress?.(entry, progress));
      if (status?.code !== before?.code) {
        if (status?.code === 'STORE_ERROR') failed.push(entry.id);
        if (status?.code === 'STORE_COMPLETE' && before)
          notifications.push(() => events.onSuccess?.(entry));
        if (status?.code === 'STORE_QUEUED' || status?.code === 'STORE_BUSY')
          queueState.delete(entry.id);
        if (
          before?.code === 'STORE_QUEUED' &&
          status?.code === 'STORE_READY' &&
          queueState.get(entry.id) !== 'paused'
        ) {
          submissions.delete(entry.id);
          queueState.set(entry.id, 'cancelled');
          notifications.push(() => events.onAbort?.(entry));
        } else if (status?.code === 'STORE_ABORT')
          notifications.push(() => events.onAbort?.(entry));
      }
    }
    for (const item of previous.values()) {
      if (current.has(item.id)) continue;
      submissions.delete(item.id);
      queueState.delete(item.id);
      added.delete(item.id);
      if (!requested.has(item.id)) notifications.push(() => events.onRemove?.(item));
    }
    previous = current;
    // FilePond keeps the store action set after failure, so any update can retry it.
    for (const id of failed) pond.updateEntry(id, { state: { store: null } });
    if (!syncing && !props.fileList) setCapacity(entries.length);
    const files = props.fileList ? valid.concat(props.fileList.slice(limit)) : valid;
    // Wait for the entire batch before publishing a controlled selection.
    if (!syncing && !pending && !requested.size && !same(files, selection)) {
      selection = files;
      if (!same(files, props.fileList)) {
        awaitingParent = !!props.fileList;
        notifications.push(() => {
          if (selection === files) events.onChange?.(files);
        });
      }
    }
    // Callbacks may synchronously clear or submit the committed selection.
    for (const notify of notifications) notify();
    if (!syncing) startReady();
  }
  function setCapacity(count: number) {
    // FilePond deletes excess entries immediately, including active requests.
    const maxFiles = Math.max(limit, count);
    if (pond.maxFiles !== maxFiles) pond.maxFiles = maxFiles;
  }
  function sync(files: File[]) {
    const current = pond.currentEntries;
    const entries = current.filter(isFile);
    const existing = new Map<File, UploadFile[]>();
    for (const entry of entries) {
      const matches = existing.get(entry.file) ?? [];
      matches.push(entry);
      existing.set(entry.file, matches);
    }
    // A declined removal must leave equal File references in their original order.
    if (requested.size) {
      const counts = new Map<File, number>();
      for (const file of files) counts.set(file, (counts.get(file) ?? 0) + 1);
      for (const [file, matches] of existing) {
        if ((counts.get(file) ?? 0) < matches.length)
          matches.sort((a, b) => Number(requested.has(a.id)) - Number(requested.has(b.id)));
      }
    }
    const next: (UploadFile | File)[] = [];
    const positions: number[] = [];
    for (const [index, file] of files.entries()) {
      const entry = existing.get(file)?.shift();
      if (!entry && index >= limit) continue;
      positions.push(index);
      next.push(entry ?? file);
    }
    if (next.length !== entries.length || next.some((item, index) => item !== current[index]))
      pond.entries = next;
    // Only accepted occurrences have a position in the controlled list. Rejected rows do not.
    controlled.clear();
    pond.currentEntries.forEach((entry, index) => controlled.set(entry.id, positions[index]!));
    setCapacity(next.length);
  }
  function pauseUnavailable() {
    // FilePond dequeues to READY for both a user cancellation and a temporary pause.
    for (const [index, entry] of pond.currentEntries.entries()) {
      if (props.server && !disabled && index < limit) continue;
      const status = entry.extensionState.UploadStore?.status?.code;
      if (status !== 'STORE_QUEUED') {
        // FilePond schedules the QUEUED transition in a task after store is set.
        if (entry.state.store !== true || (status !== 'STORE_READY' && status !== 'STORE_ABORT'))
          continue;
        abortTasks(entry.id);
      }
      queueState.set(entry.id, 'paused');
      pond.updateEntry(entry.id, { state: { abort: true } });
    }
  }
  function update(options: UploadOptions, language: string, callbacks = events) {
    events = callbacks;
    const old = props;
    props = options.directory ? { ...options, multiple: true } : options;
    const capacityChanged = props.multiple !== old.multiple || props.limit !== old.limit;
    limit = props.multiple ? (props.limit ?? Infinity) : 1;
    syncing = true;
    if (
      old.listType !== props.listType ||
      old.objectFit !== props.objectFit ||
      (capacityChanged && measured) ||
      !!old.server !== !!props.server
    )
      configureList();
    if (props.fileList && (awaitingParent || props.fileList !== old.fileList || capacityChanged)) {
      awaitingParent = false;
      sync(props.fileList);
      requested.clear();
    } else if (!props.fileList) {
      if (old.fileList) {
        if (requested.size) selection = old.fileList;
        awaitingParent = false;
        requested.clear();
        controlled.clear();
      }
      setCapacity(pond.currentEntries.length);
    }
    // FilePond resets its file input when entries change.
    field.toggleAttribute('disabled', !!props.disabled);
    pauseUnavailable();
    const rulesChanged = old.accept !== props.accept || old.maxFileSize !== props.maxFileSize;
    if (rulesChanged) {
      // A failed validator halts the remaining tasks for this entry in FilePond 5.
      for (const entry of previous.values()) {
        for (const [key, state] of Object.entries(entry.extensionState)) {
          if (!('canValidate' in state) || state.status?.type !== 'error') continue;
          if (entry.extensionState.UploadStore?.status?.code !== 'STORE_BUSY') abortTasks(entry.id);
          pond.updateEntry(entry.id, {
            extensionState: {
              [key]: {
                canValidate: null,
                status: { code: 'VALIDATION_LIMBO', type: 'system', subcode: null },
              },
            },
          });
        }
      }
    }
    if (!!old.server !== !!props.server || rulesChanged) configureExtensions();
    if (!old.server && props.server) {
      // Newly registered stores initialize on the next entry update.
      for (const entry of previous.values()) pond.updateEntry(entry.id, {});
    }
    labels = language.startsWith('en') ? en : chinese;
    if (pond.locale !== labels) pond.locale = labels;
    const name = props.name ?? 'file';
    if (pond.name !== name) pond.name = name;
    input.toggleAttribute('webkitdirectory', !!props.directory);
    if (props.capture) input.setAttribute('capture', props.capture);
    else input.removeAttribute('capture');
    if (input.accept !== (props.accept ?? '')) input.accept = props.accept ?? '';

    syncing = false;
    // At zero capacity even a nonempty controlled list can have no FilePond entries.
    if (previous.size || selection.length || pond.currentEntries.length || limit === 0) changed();
  }
  input.addEventListener('change', replaceHiddenSelection, true);
  pond.addEventListener('rectcompute', onFirstLayout, { once: true });
  host.append(pond);
  host.after(field);
  update(initial, locale);
  configureList();
  pond.addEventListener('click', previewMedia);
  pond.addEventListener('entrieschange', changed);
  sync(initial.fileList ?? initial.defaultFileList ?? []);
  return {
    update,
    browse: () => {
      if (disabled) return;
      if (host.hidden && !props.server && !props.multiple) input.disabled = false;
      pond.browse();
    },
    submit() {
      if (disabled || !props.server) return;
      for (const entry of pond.currentEntries.slice(0, limit).filter(isFile)) {
        // The store action stays set from submission through queueing and the active request.
        if (entry.state.store === true || entry.state.value != null) continue;
        if (validationFailed(entry)) continue;
        submissions.set(entry.id, { server: props.server, name: props.name });
        if (!props.fileList || controlled.has(entry.id)) requestStore(entry);
      }
    },
    clear: () => requestRemoval(),
    closePreview,
    destroy() {
      closePreview();
      pond.removeEventListener('click', previewMedia);
      pond.removeEventListener('entrieschange', changed);
      input.removeEventListener('change', replaceHiddenSelection, true);
      pond.removeEventListener('rectcompute', onFirstLayout);
      previous.clear();
      field.remove();
      pond.remove();
    },
  };
}

function validationFailed(entry: UploadFile) {
  return Object.values(entry.extensionState).some(
    (state) => 'canValidate' in state && state.status?.type === 'error',
  );
}
function validated(entry: UploadFile) {
  return Object.values(entry.extensionState).every(
    (state) =>
      !('canValidate' in state) ||
      state.canValidate === false ||
      state.status?.code === 'VALIDATION_COMPLETE',
  );
}
function same(files: File[], other?: File[]) {
  return files.length === other?.length && files.every((file, i) => file === other[i]);
}
export type UploadController = ReturnType<typeof mountUpload>;
