import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Form, FormItem } from '../../src/form/index.js';
import { Upload } from '../../src/upload/upload.js';
import '../../styles/upload.scss';
import '../../styles/form.scss';
function Fixture() {
  const [files, setFiles] = useState<File[]>([]);
  const [disabled, setDisabled] = useState(false);
  return (
    <>
      <button onClick={() => setFiles([new File(['abc'], 'original.txt')])}>Seed</button>
      <button onClick={() => setFiles([])}>Clear external</button>
      <button onClick={() => setDisabled(!disabled)}>Disable</button>
      <Form
        model={{ files }}
        disabled={disabled}
        rules={{ files: [{ required: true, message: 'Attach a file' }] }}
      >
        <FormItem field="files" validateTrigger="change">
          <Upload fileList={files} onFileListChange={setFiles} autoUpload={false} />
        </FormItem>
      </Form>
      <output>{files.length}</output>
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
