/**
 * Normalizes English Grade 4 math prompts for clear spoken pronunciation
 * without altering, translating, or paraphrasing the underlying English wording.
 */
export function normalizeMathTextForSpeech(rawText: string): string {
  return String(rawText || '')
    .replace(/\[Slot\s*\d+\]/gi, ' blank ')
    .replace(/\[(\d+)\]/g, ' $1 ')
    .replace(/_{2,}/g, ' blank ')
    // Angle & degree notation (e.g. 60°, 1°, ∠A, ∠AOB)
    .replace(/(\d+(?:[.,]\d+)?)\s*°/g, (_, num: string) =>
      num === '1' ? `${num} degree` : `${num} degrees`
    )
    .replace(/°/g, ' degrees ')
    .replace(/∠\s*/g, 'angle ')
    // Comparison tile lists such as (<, >, =)
    .replace(/\(\s*<\s*,\s*>\s*,\s*=\s*\)/g, '(less than, greater than, equals)')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/−/g, ' minus ')
    .replace(/\s\+\s/g, ' plus ')
    .replace(/\s*≠\s*/g, ' is not equal to ')
    .replace(/\s*<\s*/g, ' is less than ')
    .replace(/\s*>\s*/g, ' is greater than ')
    .replace(/\s*=\s*\?/g, ' equals what?')
    .replace(/\s*=\s*/g, ' equals ')
    .replace(/\s+/g, ' ')
    .trim();
}
