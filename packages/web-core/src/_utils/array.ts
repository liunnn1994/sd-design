export const union = <T>(target: T[], source: T[], difference = false): T[] => {
  if (!difference) return Array.from(new Set(target.concat(source)));
  const excluded = new Set(source);
  return target.filter((item) => !excluded.has(item));
};
