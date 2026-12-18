import { loadPdfModule } from '../file-previewer/pdf-loader.js';

async function drawPdf(url: string, canvas: HTMLCanvasElement, signal: AbortSignal) {
  const [pdf, worker] = await Promise.all([
    loadPdfModule(),
    import('../file-previewer/pdf-worker-url.js'),
  ]);
  if (signal.aborted) return;
  pdf.GlobalWorkerOptions.workerSrc ||= worker.default;
  const task = pdf.getDocument({ url });
  const destroy = () => void task.destroy();
  signal.addEventListener('abort', destroy, { once: true });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(640 / width, 480 / height) });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
  } finally {
    signal.removeEventListener('abort', destroy);
    if (!signal.aborted) await task.destroy();
  }
}

async function drawVideo(url: string, canvas: HTMLCanvasElement, signal: AbortSignal) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise<void>((resolve, reject) => {
      signal.addEventListener('abort', reject, { once: true });
      video.onerror = reject;
      video.onloadedmetadata = () => {
        video.currentTime = Number.isFinite(video.duration) ? Math.min(1, video.duration / 2) : 0;
      };
      video.onseeked = () => resolve();
      video.src = url;
    });
    const scale = Math.min(640 / video.videoWidth, 480 / video.videoHeight);
    canvas.width = Math.ceil(video.videoWidth * scale);
    canvas.height = Math.ceil(video.videoHeight * scale);
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

// FilePond owns the entry DOM and can disconnect it when virtualizing the list.
export function defineUploadThumbnail() {
  if (customElements.get('sd-upload-thumbnail')) return;
  customElements.define(
    'sd-upload-thumbnail',
    class extends HTMLElement {
      private source?: File;
      private task: AbortController | undefined;
      private readonly observer = new IntersectionObserver(([entry]) => {
        if (!entry!.isIntersecting) return;
        this.observer.disconnect();
        void this.renderThumbnail();
      });

      set file(value: File) {
        if (this.source === value) return;
        this.task?.abort();
        this.source = value;
        this.firstElementChild?.remove();
        this.style.removeProperty('--upload-placeholder');
        this.style.removeProperty('--upload-list-display');
        if (this.isConnected) this.observer.observe(this);
      }
      connectedCallback() {
        if (this.source && !this.firstElementChild) this.observer.observe(this);
      }
      disconnectedCallback() {
        this.observer.disconnect();
        this.task?.abort();
      }
      private async renderThumbnail() {
        const file = this.source!;
        const draw = file.type === 'application/pdf' ? drawPdf : drawVideo;
        const canvas = document.createElement('canvas');
        const url = URL.createObjectURL(file);
        this.task = new AbortController();
        const { signal } = this.task;
        try {
          await draw(url, canvas, signal);
          if (signal.aborted) return;
          canvas.style.cssText =
            'display:block;width:100%;height:100%;object-fit:var(--upload-object-fit)';
          this.append(canvas);
          this.style.setProperty('--upload-placeholder', 'none');
        } catch {
          // Keep the format badge in cards, but collapse failed previews in lists.
          if (!signal.aborted) this.style.setProperty('--upload-list-display', 'none');
        } finally {
          URL.revokeObjectURL(url);
          if (this.task?.signal === signal) this.task = undefined;
        }
      }
    },
  );
}
