import { parse, type Identifier, type Literal } from 'acorn';

const name = (node: Identifier | Literal) =>
  node.type === 'Identifier' ? node.name : String(node.value);

export function componentExports(source: string) {
  const { body } = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  type Binding = { modulePath: string; importedName: string };
  const imports = new Map<string, Binding>();
  for (const node of body) {
    if (node.type !== 'ImportDeclaration') continue;
    for (const spec of node.specifiers) {
      if (spec.type === 'ImportNamespaceSpecifier') continue;
      imports.set(spec.local.name, {
        modulePath: String(node.source.value),
        importedName: spec.type === 'ImportDefaultSpecifier' ? 'default' : name(spec.imported),
      });
    }
  }

  const entries = new Map<string, Binding & { plugin: boolean }>();
  for (const node of body) {
    if (node.type !== 'ExportNamedDeclaration') continue;
    for (const spec of node.specifiers) {
      const exported = name(spec.exported);
      const local = name(spec.local);
      const binding = node.source
        ? { modulePath: String(node.source.value), importedName: local }
        : imports.get(local);
      if (!binding?.modulePath.startsWith('./') || exported === 'default') continue;
      entries.set(exported, {
        ...binding,
        plugin: !binding.modulePath.startsWith('./_') && binding.modulePath !== './sd-vue.js',
      });
    }
  }
  if (!entries.size) throw new Error('No Vue exports found in es/index.js');
  return entries;
}
