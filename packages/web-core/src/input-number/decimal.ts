// Align decimal digits and add column by column without converting whole values to Number.
export function addDecimal(value: string, step: number, subtract: boolean): string {
  const parts = (text: string) => {
    const [coefficient, exponent = '0'] = text.toLowerCase().split('e');
    const [integer, fraction = ''] = coefficient.split('.');
    const scale = fraction.length - Number(exponent);
    return {
      digits: `${integer}${fraction}`.replace(/^[+-]/, '') + '0'.repeat(Math.max(0, -scale)),
      negative: text.startsWith('-'),
      scale: Math.max(0, scale),
    };
  };
  let left = parts(value);
  let right = parts(String(step));
  right.negative = right.negative !== subtract;
  const scale = Math.max(left.scale, right.scale);
  for (const part of [left, right]) {
    part.digits = (part.digits + '0'.repeat(scale - part.scale)).replace(/^0+/, '') || '0';
  }
  const adding = left.negative === right.negative;
  if (
    !adding &&
    (left.digits.length < right.digits.length ||
      (left.digits.length === right.digits.length && left.digits < right.digits))
  ) {
    [left, right] = [right, left];
  }
  let digits = '';
  let carry = 0;
  for (let index = 1; index <= Math.max(left.digits.length, right.digits.length); index++) {
    const a = Number(left.digits[left.digits.length - index] ?? 0);
    const b = Number(right.digits[right.digits.length - index] ?? 0);
    const total = a + (adding ? b : -b) + carry;
    carry = Math.floor(total / 10);
    digits = String((total + 10) % 10) + digits;
  }
  if (carry > 0) digits = String(carry) + digits;
  digits = (digits.replace(/^0+/, '') || '0').padStart(scale + 1, '0');
  const sign = left.negative && /[1-9]/.test(digits) ? '-' : '';
  return scale ? `${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}` : `${sign}${digits}`;
}

// Align decimal strings before rounding so large values never pass through Number.
export function snapDecimal(value: string, step: number) {
  const unit = addDecimal('0', step, false);
  const scale = Math.max(value.split('.')[1]?.length ?? 0, unit.split('.')[1]?.length ?? 0);
  const scaled = (text: string) => {
    const [integer, fraction = ''] = text.split('.');
    return BigInt(integer + fraction.padEnd(scale, '0'));
  };
  const amount = scaled(value);
  const size = scaled(unit);
  const remainder = ((amount % size) + size) % size;
  const snapped = amount - remainder + (remainder * BigInt(2) >= size ? size : BigInt(0));
  const digits = String(snapped < BigInt(0) ? -snapped : snapped).padStart(scale + 1, '0');
  const sign = snapped < BigInt(0) ? '-' : '';
  return sign + (scale ? digits.slice(0, -scale) + '.' + digits.slice(-scale) : digits);
}

export function compareDecimal(value: string, boundary: number): number {
  const difference = addDecimal(value, boundary, true);
  if (!/[1-9]/.test(difference)) return 0;
  return difference.startsWith('-') ? -1 : 1;
}

export function roundDecimal(value: string, precision: number): string {
  const negative = value.startsWith('-');
  const [integer, fraction = ''] = value.replace(/^[+-]/, '').split('.');
  if (fraction.length <= precision) return value;
  let rounded = `${integer || '0'}${precision ? `.${fraction.slice(0, precision)}` : ''}`;
  if (Number(fraction[precision]) >= 5) {
    rounded = addDecimal(rounded, Number(`1e-${precision}`), false);
  }
  return negative && /[1-9]/.test(rounded) ? `-${rounded}` : rounded;
}
