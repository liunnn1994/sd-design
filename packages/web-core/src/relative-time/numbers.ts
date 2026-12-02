import { numberFormat } from './intl-cache.js';

// Use the formatter's digits so a clock field such as ٠٣ keeps its script and leading zero.
export function relativeTimeParts(text: string, locale: string) {
  const digits = Array.from(
    numberFormat(locale, { useGrouping: false }).format(9876543210),
  ).reverse();
  return text
    .split(new RegExp('([0-9' + digits.join('') + ']+)', 'u'))
    .filter(Boolean)
    .map((token, index, tokens) => {
      const characters = Array.from(token);
      const values = characters.map((char) => digits.indexOf(char));
      const ascii = /^[0-9]+$/.test(token);
      if ((!ascii && values.includes(-1)) || characters.length > 15) return { text: token };
      return {
        text: token,
        gapBefore: /[\p{L}\p{M}]$/u.test(tokens[index - 1] ?? ''),
        gapAfter: /^[\p{L}\p{M}]/u.test(tokens[index + 1] ?? ''),
        value: Number(ascii ? token : values.join('')),
        locale: ascii ? 'en' : locale,
        format: { useGrouping: false, minimumIntegerDigits: characters.length },
      };
    });
}
