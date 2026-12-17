declare module '@semantic-release/commit-analyzer' {
  export function analyzeCommits(
    config: import('./release/release-types.ts').ReleasePluginConfig,
    context: import('./release/release-types.ts').ReleaseContext,
  ): Promise<import('./release/release-types.ts').ReleaseType | null>;
}
declare module '@semantic-release/release-notes-generator' {
  export function generateNotes(
    config: import('./release/release-types.ts').ReleasePluginConfig,
    context: import('./release/release-types.ts').ReleaseContext,
  ): Promise<string>;
}

declare module 'stylelint-config-rational-order/config/configCreator.js' {
  const create: (options?: {
    'border-in-box-model'?: boolean;
    'empty-line-between-groups'?: boolean;
  }) => { emptyLineBefore: 'always' | 'never'; properties: string[]; groupName: string }[];
  export default create;
}
declare module 'stylelint-config-rational-order/groups/special.js' {
  const properties: string[];
  export default properties;
}
