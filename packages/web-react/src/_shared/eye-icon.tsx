import IconEyeInvisible from '../icon/icon-eye-invisible.js';
import IconEye from '../icon/icon-eye.js';
export function EyeIcon({ invisible = false }: { invisible?: boolean }) {
  return invisible ? <IconEyeInvisible /> : <IconEye />;
}
