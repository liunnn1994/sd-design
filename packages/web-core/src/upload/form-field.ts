import type { UploadFile, UploadOptions } from './types.js';

export function createUploadField(reset: () => void) {
  class UploadField extends HTMLElement {
    static formAssociated = true;
    readonly internals = this.attachInternals();
    resetSelection!: () => void;
    onDisabledChange!: (disabled: boolean) => void;
    formDisabledCallback(disabled: boolean) {
      if (disabled) this.textContent = '';
      this.onDisabledChange(disabled);
    }
    formResetCallback() {
      this.resetSelection();
    }
    update(
      entries: UploadFile[],
      options: UploadOptions,
      valid: boolean,
      labels: { validationInvalidEntries: string; storeAwaitingCompletion: string },
    ) {
      const data = new FormData();
      const name = options.name ?? 'file';
      let pending = false;
      for (const { file, state } of entries) {
        if (!options.server) data.append(name, file);
        else if (state.value == null) pending = true;
        else data.append(name, state.value);
      }
      this.internals.setFormValue(data);
      if (!valid)
        this.internals.setValidity({ customError: true }, labels.validationInvalidEntries);
      else if (pending)
        this.internals.setValidity({ customError: true }, labels.storeAwaitingCompletion);
      else this.internals.setValidity({});
      if (this.textContent && this.textContent !== this.internals.validationMessage)
        this.textContent = this.internals.validationMessage;
    }
  }
  if (!customElements.get('sd-upload-field')) customElements.define('sd-upload-field', UploadField);
  const field = document.createElement('sd-upload-field') as UploadField;
  // Native constraint reporting focuses the first invalid field, unlike checkValidity().
  field.tabIndex = -1;
  field.setAttribute('role', 'alert');
  field.resetSelection = reset;
  return field;
}
