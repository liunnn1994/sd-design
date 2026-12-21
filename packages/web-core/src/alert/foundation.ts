import { isActivationKey } from '../_utils/keyboard.js';

export interface AlertState {
  visible: boolean;
  beforeClose?: ((event: Event) => boolean | Promise<boolean>) | undefined;
}

export function createAlertFoundation(
  state: AlertState,
  onClose: (event: Event) => void,
  onAfterClose: () => void,
) {
  const close = (ev: Event) => {
    state.visible = false;
    onClose(ev);
  };

  let checking = false;
  const handleClose = (ev: Event) => {
    if (checking) return;
    const allowed = state.beforeClose?.(ev);
    if (allowed === undefined || allowed === true) close(ev);
    else if (allowed !== false) {
      checking = true;
      return allowed
        .then(
          (result) => {
            if (result && state.visible) close(ev);
          },
          // A rejected check vetoes closing, just like returning false.
          () => undefined,
        )
        .finally(() => {
          checking = false;
        });
    }
  };

  // role=button 需支持 Enter / Space 激活（关闭按钮键盘可达）
  const onCloseKeydown = (ev: KeyboardEvent) => {
    if (isActivationKey(ev)) {
      ev.preventDefault();
      handleClose(ev);
    }
  };

  const handleAfterLeave = () => {
    onAfterClose();
  };

  return { handleClose, onCloseKeydown, handleAfterLeave };
}
