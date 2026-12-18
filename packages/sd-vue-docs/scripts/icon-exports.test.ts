import duotone from 'kubai-icons/duotone/icons.json' with { type: 'json' };
import layered from 'kubai-icons/icons.json' with { type: 'json' };
import line from 'kubai-icons/line/icons.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'rolldown';

for (const framework of ['vue', 'react']) {
  for (const [style, catalog] of Object.entries({ layered, duotone, line })) {
    const entry = `@sdata/web-${framework}/icons${style === 'layered' ? '' : '/' + style}`;

    test(`${entry} exposes every glyph, supports dynamic loading and tree-shakes unused icons`, async () => {
      const icons = await import(entry);
      const { DynamicIcon } = await import(`${entry}/dynamic`);
      assert.ok(DynamicIcon);
      for (const { name } of catalog) {
        const id = name
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join('');
        assert.ok(icons[id], name);
        assert.equal(icons[id], icons[`${id}Icon`]);
      }

      const { output } = await build({
        input: 'consumer',
        write: false,
        onwarn(warning, warn) {
          if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning);
        },
        external: ['vue', 'react'],
        plugins: [
          {
            name: 'icon-consumer',
            resolveId(id) {
              if (id === 'consumer') return id;
            },
            load(id) {
              if (id === 'consumer') return `export { Calendar } from '${entry}';`;
            },
          },
        ],
      });
      const modules = output.flatMap((chunk) => (chunk.type === 'chunk' ? chunk.moduleIds : []));
      const glyphs = modules
        .map((id) => id.replaceAll('\\', '/'))
        .filter((id) => id.includes('/icons/') && id.includes('/kubai-icons/'));
      assert.equal(glyphs.length, 1, glyphs.join(', '));
      assert.ok(glyphs[0]?.endsWith('/calendar.js'));
    });
  }
}
