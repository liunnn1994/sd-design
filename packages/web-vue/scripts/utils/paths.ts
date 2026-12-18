import path from 'node:path';

const root = process.cwd();

const resolvePath = (...relativePath: string[]) => path.resolve(root, ...relativePath);

const components = resolvePath('components');
const icon = resolvePath('icon');
const iconComponents = resolvePath('components', 'icon');

export default {
  root,
  components,
  icon,
  iconComponents,
  resolvePath,
};
