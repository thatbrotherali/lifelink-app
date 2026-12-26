/**
 * Turns signs into words, because a voice skips or misreads many of them. The words are English and not in the text table:
 * they belong to the questions, which are in English whatever the language of the app.
 */
const UNITS: Record<string, string> = { kg: 'kilograms', km: 'kilometres', cm: 'centimetres', mm: 'millimetres', m: 'metres', g: 'grams', ml: 'millilitres', N: 'newtons' };

export function spoken(text: string): string {
  return text
    .replace(/_{2,}/g, ' blank ')
    .replace(/\(⌫\)|⌫/g, ', marked with a cross in an arrow,')
    // Spreadsheet formulas such as =A2*$B$1. They come before the rules for sums.
    .replace(/\*/g, ' times ')
    .replace(/\$(?=[A-Z]?\$?\d|[A-Z]\b)/g, ' dollar ')
    .replace(/\b([A-Z])(\d+)\b/g, '$1 $2')
    // Units, only after a number.
    .replace(/(\d) ?m\/s²/g, '$1 metres per second squared')
    .replace(/(\d) ?km\/h\b/g, '$1 kilometres per hour')
    .replace(/(\d) ?m\/s\b/g, '$1 metres per second')
    .replace(/(\d) (kg|km|cm|mm|ml|m|g|N)(?![\p{L}\d])/gu, (_, n: string, unit: string) => `${n} ${UNITS[unit]}`)
    .replace(/°C/g, ' degrees Celsius')
    .replace(/°/g, ' degrees')
    .replace(/%/g, ' percent')
    // Sums and algebra.
    .replace(/\blog(?=\(| [a-z]\b)/g, 'log of')
    .replace(/\bsin(?= ?[θ(\d])/g, 'sine')
    .replace(/\bcos(?= ?[θ(\d])/g, 'cosine')
    .replace(/\btan(?= ?[θ(\d])/g, 'tangent')
    .replace(/θ/g, 'theta')
    .replace(/(\d)([a-z])(?=[²³\s)?.,]|$)/g, '$1 $2')
    .replace(/²(?=[a-z(])/g, ' squared ')
    .replace(/²/g, ' squared')
    .replace(/³/g, ' cubed')
    .replace(/\)\s*\(/g, ') times (')
    .replace(/\((?=[^()]*[+−=×÷][^()]*\))([^()]*)\)/g, ' open bracket $1 close bracket ')
    .replace(/(\d)\/(\d)/g, '$1 over $2')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/\+/g, ' plus ')
    .replace(/−|(?<=^|\s)-(?=\d)/g, ' minus ')
    .replace(/=/g, ' equals ')
    .replace(/^\s*\?\s*$/, 'question mark')
    .replace(/\s+/g, ' ')
    .replace(/ (?=[,.?!;:])/g, '')
    .replace(/,+(?=[,.?!]|\s*$)/g, '')
    .trim();
}
