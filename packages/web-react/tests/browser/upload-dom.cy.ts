import { expectPdfCanvasPixel } from './file-preview-pdf-assertions';
import { createTestPdf } from './file-preview-pdf-data';

describe('FilePond theme and language', () => {
  it('renders a local PDF and releases its URL on close', () => {
    cy.visit('/upload-root.html?preview');
    cy.window().then((win) => cy.spy(win.URL, 'revokeObjectURL').as('revoke'));
    cy.get('file-pond')
      .shadow()
      .find('input[type=file]')
      .selectFile(
        {
          contents: Cypress.Buffer.from(createTestPdf()),
          fileName: 'report.pdf',
          mimeType: 'application/pdf',
        },
        { force: true },
      );
    cy.get('sd-upload-thumbnail canvas', { includeShadowDom: true })
      .should(([node]) => {
        const canvas = node as HTMLCanvasElement;
        expect(getComputedStyle(canvas).objectFit).to.equal('cover');
        const pixel = canvas
          .getContext('2d')!
          .getImageData(canvas.width / 2, canvas.height / 2, 1, 1);
        expect(Array.from(pixel.data)).to.deep.equal([255, 0, 0, 255]);
      })
      .click();
    cy.get('@revoke').invoke('resetHistory');
    expectPdfCanvasPixel([255, 0, 0, 255]);
    cy.get('.sd-file-previewer-close-btn').click();
    cy.get('@revoke').should('have.been.called');
    cy.get('.sd-file-previewer').should('not.exist');
  });
  it('mounts a single Chinese file picker in StrictMode', () => {
    cy.visit('/upload-root.html');
    cy.get('.sd-upload file-pond').should('have.length', 1).and('have.attr', 'max-files', '2');
    cy.get('file-pond').should(([pond]) => {
      const style = getComputedStyle(pond!);
      expect(style.fontSize).to.equal('16px');
      expect(style.padding).to.equal('16px');
      expect(style.marginBottom).to.equal('20px');
      expect(style.getPropertyValue('--default-border')).to.include('solid');
      expect(pond!.getBoundingClientRect().height).to.be.closeTo(81, 1);
    });
    cy.contains('选择文件', { includeShadowDom: true }).should('be.visible');
  });
});
