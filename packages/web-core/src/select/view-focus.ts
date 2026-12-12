export type SelectEscapeFocus = 'requested' | 'accepted' | undefined;

export function createSelectEscapeFocus(setFocus: (state: SelectEscapeFocus) => void) {
  let pending: (() => void) | undefined;
  let accepted = false;
  function reset() {
    accepted = false;
    pending = undefined;
    setFocus(undefined);
  }
  function request(reason: 'escape' | undefined, controlled: boolean) {
    if (reason !== 'escape') return reset();
    if (!accepted) setFocus('requested');
    if (!controlled) {
      pending = undefined;
      return;
    }
    if (pending) return;
    const accept = () => {
      if (pending !== accept) return;
      pending = undefined;
      accepted = true;
      setFocus('accepted');
    };
    pending = accept;
  }
  return {
    request,
    reset,
    get accept() {
      return pending;
    },
  };
}

export function createSelectViewFocus(state: { readonly input: HTMLInputElement | undefined }) {
  const focus = () => state.input?.focus();
  const blur = () => state.input?.blur();
  const syncOpened = (opened: boolean) => {
    if (!opened && state.input?.isSameNode(document.activeElement)) {
      state.input.blur();
    }
  };
  return { focus, blur, syncOpened };
}
