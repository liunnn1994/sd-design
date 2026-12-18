import IconCheckCircleFill from '../icon/icon-check-circle-fill.js';
import IconCloseCircleFill from '../icon/icon-close-circle-fill.js';
import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill.js';
import IconInfoCircleFill from '../icon/icon-info-circle-fill.js';
const icons = {
  info: IconInfoCircleFill,
  success: IconCheckCircleFill,
  warning: IconExclamationCircleFill,
  error: IconCloseCircleFill,
};
export function StatusIcon({ type }: { type: keyof typeof icons }) {
  const Glyph = icons[type];
  return <Glyph />;
}
