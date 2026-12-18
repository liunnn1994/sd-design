import { checkComponentDocs } from './docs-contract';
import { createTestPdf } from './file-preview-pdf-data';

function example(name: string) {
  const selector = '[data-example="upload/' + name + '"] .demo-block__preview';
  cy.get(selector).then(([preview]) =>
    preview!.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  return cy.get(selector + ' file-pond', { timeout: 20000 }).closest('.demo-block__preview');
}

function selectFile() {
  cy.get('file-pond')
    .shadow()
    .find('input[type=file]')
    .selectFile({ contents: Cypress.Buffer.from('text'), fileName: 'docs.txt' }, { force: true });
}

describe('Upload documentation', () => {
  for (const prefix of ['', '/react']) {
    it(prefix + ' selects, removes and submits files', () => {
      cy.visit(prefix + '/components/upload/');
      example('basic').within(() => {
        cy.get('file-pond').should(([pond]) => {
          expect(getComputedStyle(pond!).padding).to.equal('16px');
          expect(pond!.getBoundingClientRect().height).to.be.closeTo(81, 1);
        });
        selectFile();
        cy.contains('docs.txt').should('be.visible');
        cy.get('button[title="删除"]', { includeShadowDom: true }).click();
        cy.contains('尚未选择文件').should('be.visible');
      });
      example('events').within(() => {
        selectFile();
        cy.contains('添加 docs.txt').should('be.visible');
        cy.contains('已选择 1 个文件').should('be.visible');
        cy.get('button[title="删除"]', { includeShadowDom: true }).click();
        cy.contains('移除 docs.txt').should('be.visible');
      });
      example('form').within(() => {
        selectFile();
        cy.contains('docs.txt', { includeShadowDom: true }).should('exist');
        cy.contains('button', '读取表单').click();
        cy.contains('attachments 字段包含 1 个文件').should('be.visible');
      });
      example('submit').within(() => {
        selectFile();
        cy.contains('docs.txt', { includeShadowDom: true }).should('exist');
        cy.contains('button', '开始上传').click();
        cy.contains('上传完成 · demo/docs.txt').should('be.visible');
        cy.contains('button', '清空').click();
        cy.contains('上传完成 · demo/docs.txt').should('not.exist');
      });
    });

    it(prefix + ' switches layouts and opens a local image', () => {
      cy.viewport(1440, 980);
      cy.visit(prefix + '/components/upload/');
      example('layout').within(() => {
        cy.get('[part="entry-list"]', { includeShadowDom: true }).should(
          'have.css',
          'display',
          'grid',
        );
        cy.get('canvas', { includeShadowDom: true }).should('have.length', 2);
        cy.get('file-pond').then(([pond]) =>
          pond!.scrollIntoView({ block: 'center', behavior: 'instant' }),
        );
        cy.get('[data-format=TXT]', { includeShadowDom: true }).should('be.visible');
        cy.contains('button', '列表').click();
        cy.get('sd-upload-thumbnail', { includeShadowDom: true }).should('not.exist');
        cy.get('[part="entry-list"]', { includeShadowDom: true }).should(
          'not.have.css',
          'display',
          'grid',
        );
        cy.get('file-pond')
          .shadow()
          .find('input[type=file]')
          .selectFile(
            {
              contents: Cypress.Buffer.from(createTestPdf()),
              fileName: 'list.pdf',
              mimeType: 'application/pdf',
            },
            { force: true },
          );
        cy.get('[data-format=PDF]', { includeShadowDom: true }).then(([item]) =>
          item!.scrollIntoView({ block: 'center', behavior: 'instant' }),
        );
        cy.get('[data-format=PDF] canvas', { includeShadowDom: true, timeout: 15000 }).should(
          'be.visible',
        );
        cy.contains('button', '文本').click();
        cy.get('canvas', { includeShadowDom: true }).should('not.exist');
        cy.contains('button', '卡片').click();
        cy.get('[data-format=PDF] canvas', { includeShadowDom: true }).should(
          'have.css',
          'object-fit',
          'cover',
        );
        cy.contains('button', '显示完整画面').click();
        cy.get('[data-format=PDF] canvas', { includeShadowDom: true }).should(
          'have.css',
          'object-fit',
          'contain',
        );
        cy.get('[part~="entry-media"]', { includeShadowDom: true }).should((panels) => {
          const colors = Array.from(panels, (panel) => getComputedStyle(panel).backgroundColor);
          expect(colors).to.have.length(4);
          expect(new Set(colors).size).to.equal(1);
          expect(colors[0]).not.to.equal('rgba(0, 0, 0, 0)');
        });
        cy.get('[part=media-pane]', { includeShadowDom: true }).should('have.length', 2);
        cy.contains('button', '铺满预览区').click();
        cy.get('[part=media-pane]', { includeShadowDom: true }).should('not.exist');
      });
      example('preview').within(() => {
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
        cy.get('[data-format=PDF]', { includeShadowDom: true }).then(([card]) =>
          card!.scrollIntoView({ block: 'center', behavior: 'instant' }),
        );
        cy.get('[data-format=PDF] canvas', { includeShadowDom: true, timeout: 15000 }).should(
          'be.visible',
        );
        cy.get('file-pond')
          .shadow()
          .find('input[type=file]')
          .selectFile(
            {
              contents: Cypress.Buffer.from(
                '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>',
              ),
              fileName: 'photo.svg',
              mimeType: 'image/svg+xml',
            },
            { force: true },
          );
        cy.contains('button', 'photo.svg', { includeShadowDom: true }).click();
        cy.contains('最近预览：photo.svg').should('exist');
      });
      cy.get('.sd-upload > .sd-file-previewer-image').should('not.be.visible');
      cy.get('.sd-image-preview').should('be.visible');
    });

    it(prefix + ' shows progress, cancellation and retry', () => {
      cy.visit(prefix + '/components/upload/');
      example('basic');
      example('request').within(() => {
        selectFile();
        cy.contains('已上传').should('be.visible');
        cy.get('button[title="中止"]', { includeShadowDom: true }).click();
        cy.contains('上传已取消').should('be.visible');
      });
      example('retry').within(() => {
        selectFile();
        cy.contains('上传失败，请点击上传按钮重试').should('be.visible');
        cy.get('.entry-status-message[data-type=error]', { includeShadowDom: true }).should(
          ([message]) => {
            const theme = getComputedStyle(message!);
            const color = (name: string) =>
              'rgb(' + theme.getPropertyValue('--sd-danger-' + name).trim() + ')';
            expect(
              getComputedStyle(message!.querySelector('element-pane')!).backgroundColor,
            ).to.equal(color('1'));
            expect(getComputedStyle(message!.querySelector('svg')!).color).to.equal(color('6'));
            expect(
              getComputedStyle(message!.querySelector('.entry-status-message-content')!).color,
            ).to.equal(theme.getPropertyValue('--sd-color-text-1').trim());
          },
        );
        cy.get('button[title="上传"]', { includeShadowDom: true }).click();
        cy.contains('重试成功 · docs.txt').should('be.visible');
      });
    });
  }
  it('documents matching examples', () => checkComponentDocs('upload'));
});
