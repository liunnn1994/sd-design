export function maxFileBytes(value: number | string | undefined): number {
  if (value === undefined) return Infinity;
  if (typeof value === 'string') {
    const match = /^(\d+(?:\.\d+)?)\s*(B|[KMGTPEZY]i?B)?$/i.exec(value.trim());
    if (!match) throw new RangeError('Invalid maxFileSize: ' + value);
    const unit = (match[2] ?? 'B').toUpperCase();
    const exponent = 'BKMGTPEZY'.indexOf(unit[0]!);
    const [whole, fraction = ''] = match[1]!.split('.');
    // Scale the decimal digits before discarding fractional bytes.
    const multiplier = unit.includes('I')
      ? BigInt(1024 ** exponent)
      : BigInt('1' + '000'.repeat(exponent));
    value = Number(
      (BigInt(whole + fraction) * multiplier) / BigInt('1' + '0'.repeat(fraction.length)),
    );
  }
  if (!Number.isFinite(value) || value < 0) throw new RangeError('Invalid maxFileSize: ' + value);
  return Math.floor(value);
}
