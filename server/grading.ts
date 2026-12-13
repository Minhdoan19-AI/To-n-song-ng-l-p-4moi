import type { QuestionType } from '../src/types.ts';
import { checkEssaySpelling } from './spellcheck.ts';

export interface RubricCriterion {
  id: string;
  criterionEn: string;
  criterionVi: string;
}

export interface GradeContext {
  questionId?: string;
  rubric?: RubricCriterion[] | null;
}

export interface GradeOutcome {
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  feedbackVi?: string;
  feedbackEn?: string;
  spellingErrors?: string[];
  missingCriteria?: RubricCriterion[];
  inputErrorVi?: string;
  inputErrorEn?: string;
}

export interface ParsedNumberResult {
  valid: boolean;
  normalized: string;
  errorType?: 'empty' | 'non_numeric' | 'leading_zero' | 'bad_grouping';
  errorVi?: string;
  errorEn?: string;
}

/**
 * Strict integer parser for Grade 4 input fields.
 * Accepts:
 *   - Plain non-negative integer: "43526", "0"
 *   - Vietnamese space thousands: "43 526", "1 200"
 *   - English comma thousands: "43,526", "1,200"
 *   - Vietnamese dot thousands: "43.526", "1.200"
 * Rejects: empty, underscores, letters/units, +/- signs, decimals, leading zeros ("070"), bad grouping ("4,3,5,2,6", "4 35 26").
 */
export function parseStrictWholeNumber(
  val: unknown,
  allowFlexibleDecimalOrNegative = false
): ParsedNumberResult {
  if (val === null || val === undefined) {
    return {
      valid: false,
      normalized: '',
      errorType: 'empty',
      errorVi: 'Em chưa nhập câu trả lời.',
      errorEn: 'Please enter your answer.',
    };
  }

  const trimmed = String(val).trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      errorType: 'empty',
      errorVi: 'Em chưa nhập câu trả lời.',
      errorEn: 'Please enter your answer.',
    };
  }

  if (allowFlexibleDecimalOrNegative) {
    const cleaned = trimmed.replace(/\s+/g, '');
    if (/^-?(0|[1-9]\d*)([.,]\d+)?$/.test(cleaned)) {
      return { valid: true, normalized: cleaned.replace(',', '.') };
    }
  }

  // Must contain only digits, spaces, commas, or dots
  if (!/^[0-9 ,.]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      errorType: 'non_numeric',
      errorVi:
        'Chỉ được nhập chữ số hợp lệ (không nhập chữ cái, ký tự lạ, dấu phép tính hay đơn vị vào ô số).',
      errorEn:
        'Enter valid digits only (no letters, symbols, operators, or units in the number box).',
    };
  }

  // Leading zero check on pure digit string
  if (/^0\d+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      errorType: 'leading_zero',
      errorVi: 'Không viết chữ số 0 thừa ở đầu số (ví dụ: viết 70 thay vì 070).',
      errorEn: 'Do not include leading zeros (for example, write 70 instead of 070).',
    };
  }

  const validPlain = /^(0|[1-9]\d*)$/.test(trimmed);
  const validSpaceGrouped = /^[1-9]\d{0,2}( \d{3})+$/.test(trimmed);
  const validCommaGrouped = /^[1-9]\d{0,2}(,\d{3})+$/.test(trimmed);
  const validDotGrouped = /^[1-9]\d{0,2}(\.\d{3})+$/.test(trimmed);

  if (!validPlain && !validSpaceGrouped && !validCommaGrouped && !validDotGrouped) {
    return {
      valid: false,
      normalized: '',
      errorType: 'bad_grouping',
      errorVi:
        'Cách viết số hoặc tách nhóm hàng nghìn chưa đúng chuẩn (viết liền như 43526 hoặc tách đúng mỗi 3 chữ số như 43 526 / 43,526).',
      errorEn:
        'Invalid number or thousands grouping (write digits together like 43526 or group by 3 digits like 43,526).',
    };
  }

  return {
    valid: true,
    normalized: trimmed.replace(/[ ,.]/g, ''),
  };
}

function normalizeNumberString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .trim()
    .replace(/[\s,_]/g, '')
    .replace(/(?<=\d)\.(?=\d{3}(\D|$))/g, '');
}

function normalizeEssayForMatch(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .toLowerCase()
    .replace(/−/g, '-')
    .replace(/÷/g, ':')
    .replace(/\//g, ':')
    .replace(/(\d)[ ,.](?=\d{3}(\D|$))/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts standalone numbers from text (does NOT match "3" inside "75309").
 */
function extractStandaloneNumbers(rawText: string): {
  numbers: Set<string>;
  malformedNumbers: string[];
} {
  const numbers = new Set<string>();
  const malformedNumbers: string[] = [];

  // Match number-like sequences (digits with optional internal spaces/commas/dots)
  // Avoid merging separate numbers across "và", ",", "=" etc.:
  // Only treat space/dot/comma as part of a single number if followed by digits
  const tokenRegex = /\d+(?:[., ]\d+)*/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(rawText)) !== null) {
    const candidate = m[0].trim();
    // Skip sequences like "8, 7, 4" where comma+space separates list items
    if (/,\s/.test(candidate)) {
      const parts = candidate.split(/,\s*/);
      for (const p of parts) {
        const parsed = parseStrictWholeNumber(p);
        if (parsed.valid) numbers.add(parsed.normalized);
        else malformedNumbers.push(p);
      }
      continue;
    }

    const parsed = parseStrictWholeNumber(candidate);
    if (parsed.valid) {
      numbers.add(parsed.normalized);
    } else {
      // Check if it was space-separated independent numbers like "3 2" or "72 60"
      if (/^\d+( \d+)+$/.test(candidate)) {
        const subParts = candidate.split(' ');
        // Valid 3-digit grouping would already have passed parseStrictWholeNumber;
        // if multiple numbers like "3 2" or "4 352 6" fail grouping:
        // Distinguish "3 2" (list of single numbers) vs malformed multi-group "75 30 9"
        if (subParts.every((sp) => sp.length <= 2) && subParts.length <= 2) {
          for (const sp of subParts) {
            const p = parseStrictWholeNumber(sp);
            if (p.valid) numbers.add(p.normalized);
          }
        } else {
          malformedNumbers.push(candidate);
        }
      } else {
        malformedNumbers.push(candidate);
      }
    }
  }

  return { numbers, malformedNumbers };
}

function hasAnyPhrase(normText: string, phrases: string[]): boolean {
  return phrases.some((p) => normText.includes(p));
}

function hasWord(normText: string, pattern: RegExp): boolean {
  return pattern.test(normText);
}

/**
 * Evaluates essay/explanation answers strictly:
 * 1) Non-empty genuine explanation (not bare numbers)
 * 2) Strict bilingual spelling check (Vietnamese + English)
 * 3) Every rubric criterion satisfied + accurate mathematics
 */
function evaluateEssayAnswer(
  rawText: string,
  correctAnswer: any,
  maxPoints: number,
  context?: GradeContext
): GradeOutcome {
  const text = String(rawText || '').trim();
  if (text.length < 3) {
    return {
      isCorrect: false,
      earnedPoints: 0,
      maxPoints,
      feedbackVi: 'Em chưa viết câu trả lời giải thích.',
      feedbackEn: 'Please write your explanation and answer.',
    };
  }

  const qId = context?.questionId || '';
  const rubric = (context?.rubric || []) as RubricCriterion[];
  const allowedVariables =
    qId === 'l4-q10' ? ['m'] : qId === 't2-l2-q9' ? ['mkn', 'km', 'kn', 'k'] : [];

  // Step 1: Spelling check
  const spell = checkEssaySpelling(text, { allowedVariables });
  const { numbers: standaloneNumbers, malformedNumbers } = extractStandaloneNumbers(text);
  const norm = normalizeEssayForMatch(text);

  // Check if user only typed numbers/symbols with virtually no prose explanation
  const wordMatches = text.match(/\p{L}{2,}/gu) || [];
  if (wordMatches.length < 3) {
    const missing = rubric;
    return {
      isCorrect: false,
      earnedPoints: 0,
      maxPoints,
      missingCriteria: missing,
      feedbackVi:
        'Bài làm chưa có câu lời giải/giải thích rõ ràng bằng lời (không chỉ ghi mỗi con số). Hãy trình bày đầy đủ các ý trong Tiêu chí chấm.',
      feedbackEn:
        'Your answer lacks a clear written explanation (do not write bare numbers only). Please explain all points in the Grading Rubric.',
    };
  }

  // Step 2: Check malformed number formatting inside essay (e.g. 75_309 or 75 30 9)
  if (malformedNumbers.length > 0 || /\d_\d/.test(text)) {
    return {
      isCorrect: false,
      earnedPoints: 0,
      maxPoints,
      feedbackVi: `Cách viết số trong lời giải chưa đúng chuẩn (${malformedNumbers.join(', ') || 'ký tự _'}). Hãy viết số đúng chuẩn (ví dụ: 75 309 hoặc 75,309).`,
      feedbackEn: `Number formatting in your explanation is invalid (${malformedNumbers.join(', ') || '_'}). Please format numbers properly (e.g., 75,309).`,
    };
  }

  // Step 3: Evaluate all Rubric Criteria per question
  const missingCriteria: RubricCriterion[] = [];
  const mathErrorsVi: string[] = [];
  const mathErrorsEn: string[] = [];

  const findRubric = (id: string, fallbackVi: string, fallbackEn: string): RubricCriterion => {
    const found = rubric.find((r) => r.id === id);
    return found || { id, criterionVi: fallbackVi, criterionEn: fallbackEn };
  };

  if (qId === 'l1-q10') {
    // r1: Compares digits from left to right (ten-thousands & thousands equal)
    const mentionsHigherPlaces = hasAnyPhrase(norm, [
      'chục nghìn',
      'hàng nghìn',
      'trái sang phải',
      'từng hàng',
      'các hàng cao',
      'ten-thousands',
      'ten thousands',
      'ten-thousand',
      'ten thousand',
      'thousands',
      'left to right',
    ]);
    const mentionsEquality = hasAnyPhrase(norm, [
      'bằng nhau',
      'giống nhau',
      'đều là',
      'đều có',
      'cùng là',
      'cùng có',
      'trùng nhau',
      'equal',
      'same',
      'both',
      '7 = 7',
      '5 = 5',
    ]);
    if (!mentionsHigherPlaces || !mentionsEquality) {
      missingCriteria.push(
        findRubric(
          'r1',
          'So sánh từ trái sang phải (hàng chục nghìn và hàng nghìn bằng nhau)',
          'Compares digits from left to right (ten-thousands & thousands equal)'
        )
      );
    }

    // r2: Identifies the hundreds place difference (3 > 2)
    const mentionsHundreds = hasAnyPhrase(norm, ['hàng trăm', 'hundreds', 'hundred']);
    const hasCorrect3vs2 =
      /(?:3\s*>\s*2|2\s*<\s*3|300\s*>\s*200|200\s*<\s*300)/.test(norm) ||
      /(?:3\s+(?:lớn hơn|is greater than|greater than|larger than)\s+2)/.test(norm) ||
      /(?:2\s+(?:bé hơn|nhỏ hơn|is less than|less than|smaller than)\s+3)/.test(norm);
    const hasWrongComparison =
      /(?:2\s*>\s*3|3\s*<\s*2|75309\s*<\s*75299)/.test(norm) ||
      /(?:2\s+(?:lớn hơn|greater than)\s+3)/.test(norm);

    if (hasWrongComparison) {
      mathErrorsVi.push('So sánh chữ số hàng trăm hoặc hai số bị ngược dấu (phải là 3 > 2 và 75 309 > 75 299).');
      mathErrorsEn.push('The inequality comparing the hundreds digits or numbers is reversed (3 > 2 and 75,309 > 75,299).');
    }
    if (!mentionsHundreds || !hasCorrect3vs2 || !standaloneNumbers.has('3') || !standaloneNumbers.has('2')) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Chỉ ra đúng sự khác nhau ở hàng trăm (3 > 2)',
          'Identifies the hundreds place difference (3 > 2)'
        )
      );
    }
  } else if (qId === 'l2-q10') {
    // r1: Performs 12,000 ÷ 4 = 3,000 first
    const mentionsDivideFirst =
      hasAnyPhrase(norm, ['chia', 'phép chia', 'divide', 'division']) &&
      hasAnyPhrase(norm, ['trước', 'bước 1', 'đầu tiên', 'first', 'step 1']);
    const hasDivisionStep =
      /12000\s*:\s*4\s*=\s*3000/.test(norm) && standaloneNumbers.has('3000');

    if (/48000\s*-\s*12000\s*=\s*36000/.test(norm) || standaloneNumbers.has('9000')) {
      mathErrorsVi.push('Thứ tự thực hiện phép tính chưa đúng (không lấy 48 000 − 12 000 trước mà phải chia trước).');
      mathErrorsEn.push('Order of operations is wrong (divide 12,000 ÷ 4 before subtracting).');
    }
    if (!mentionsDivideFirst || !hasDivisionStep) {
      missingCriteria.push(
        findRubric(
          'r1',
          'Thực hiện phép chia 12 000 : 4 = 3 000 trước',
          'Performs 12,000 ÷ 4 = 3,000 first'
        )
      );
    }

    // r2: Calculates 48,000 − 3,000 = 45,000 correctly
    const mentionsSubtractOrResult = hasAnyPhrase(norm, [
      'trừ',
      'sau đó',
      'kết quả',
      'bằng',
      'vậy',
      'subtract',
      'then',
      'result',
      'final',
      'equals',
      'value',
    ]);
    const hasSubtractionStep =
      /48000\s*-\s*3000\s*=\s*45000/.test(norm) && standaloneNumbers.has('45000');

    if (!mentionsSubtractOrResult || !hasSubtractionStep) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Tính đúng kết quả cuối cùng 45 000',
          'Calculates 48,000 − 3,000 = 45,000 correctly'
        )
      );
    }
  } else if (qId === 'l3-q10') {
    // r1: Correctly writes the number 8,741
    const has8741 = standaloneNumbers.has('8741');
    const wrong4Digit = ['8714', '8471', '8417', '8174', '8147', '7841', '7481'].find((n) =>
      standaloneNumbers.has(n)
    );
    if (wrong4Digit) {
      mathErrorsVi.push(`Số ${wrong4Digit} chưa phải số lẻ lớn nhất từ bốn chữ số 1, 4, 7, 8.`);
      mathErrorsEn.push(`${wrong4Digit} is not the largest 4-digit odd number formed from 1, 4, 7, 8.`);
    }
    if (!has8741) {
      missingCriteria.push(
        findRubric('r1', 'Viết đúng số 8 741', 'Correctly writes the number 8,741')
      );
    }

    // r2: Explains the ones digit must be odd (1)
    const mentionsOnesPlace = hasAnyPhrase(norm, [
      'hàng đơn vị',
      'chữ số tận cùng',
      'tận cùng',
      'chữ số cuối',
      'ones place',
      'ones digit',
      'units place',
      'units digit',
      'last digit',
    ]);
    const mentionsOdd = hasAnyPhrase(norm, [
      'số lẻ',
      'chữ số lẻ',
      'lẻ',
      'odd',
      'không chia hết cho 2',
      'not divisible by 2',
    ]);
    const hasDigitOne = standaloneNumbers.has('1');

    if (!mentionsOnesPlace || !mentionsOdd || !hasDigitOne) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Giải thích được hàng đơn vị là chữ số lẻ 1',
          'Explains the ones digit must be odd (1)'
        )
      );
    }
  } else if (qId === 'l4-q10') {
    // r1: Writes the expression 8,000 × m + 5,000
    const hasExprForward =
      /(?:\(?\s*8000\s*(?:×|\*|x)?\s*m\s*\)?|m\s*(?:×|\*|x)\s*8000)\s*\+\s*5000/.test(norm);
    const hasExprReverse =
      /5000\s*\+\s*(?:\(?\s*8000\s*(?:×|\*|x)?\s*m\s*\)?|m\s*(?:×|\*|x)\s*8000)/.test(norm);
    const hasExprContext = hasAnyPhrase(norm, [
      'biểu thức',
      'tổng số tiền',
      'số tiền',
      'expression',
      'total cost',
      'cost',
    ]);

    if ((!hasExprForward && !hasExprReverse) || !hasExprContext) {
      missingCriteria.push(
        findRubric(
          'r1',
          'Viết đúng biểu thức 8 000 × m + 5 000',
          'Writes the expression 8,000 × m + 5,000'
        )
      );
    }

    // r2: Evaluates m = 3 accurately to get 29,000 VND
    const showsM3Eval =
      /m\s*=\s*3/.test(norm) ||
      /8000\s*(?:×|\*|x)\s*3\s*\+\s*5000/.test(norm) ||
      /24000\s*\+\s*5000/.test(norm);
    const has29000 = standaloneNumbers.has('29000');
    const hasUnitOrContext = hasAnyPhrase(norm, [
      'đồng',
      'vnd',
      'vnđ',
      'tiền',
      'tổng',
      'cost',
      'total',
    ]);

    if (!showsM3Eval || !has29000 || !hasUnitOrContext) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Tính đúng tổng tiền là 29 000 đồng khi m = 3',
          'Evaluates m = 3 accurately to get 29,000 VND'
        )
      );
    }
  } else if (qId === 'l5-q10') {
    // r1: Finds blue markers accurately: 12 × 6 = 72
    const mentionsBlue =
      (hasAnyPhrase(norm, ['bút', 'chiếc', 'hộp']) && norm.includes('xanh')) ||
      (norm.includes('blue') && hasAnyPhrase(norm, ['marker', 'markers']));
    const hasBlueCalc =
      /(?:12\s*(?:×|\*|x)\s*6|6\s*(?:×|\*|x)\s*12)\s*=\s*72/.test(norm) &&
      standaloneNumbers.has('72');

    if (!mentionsBlue || !hasBlueCalc) {
      missingCriteria.push(
        findRubric(
          'r1',
          'Tính đúng số bút xanh: 12 × 6 = 72 chiếc',
          'Finds blue markers accurately: 12 × 6 = 72'
        )
      );
    }

    // r2: Finds red markers accurately: 15 × 4 = 60
    const mentionsRed =
      (hasAnyPhrase(norm, ['bút', 'chiếc', 'hộp']) && norm.includes('đỏ')) ||
      (norm.includes('red') && hasAnyPhrase(norm, ['marker', 'markers']));
    const hasRedCalc =
      /(?:15\s*(?:×|\*|x)\s*4|4\s*(?:×|\*|x)\s*15)\s*=\s*60/.test(norm) &&
      standaloneNumbers.has('60');

    if (!mentionsRed || !hasRedCalc) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Tính đúng số bút đỏ: 15 × 4 = 60 chiếc',
          'Finds red markers accurately: 15 × 4 = 60'
        )
      );
    }

    // r3: Finds total and writes final answer: 72 + 60 = 132
    const mentionsTotal = hasAnyPhrase(norm, [
      'tổng',
      'tất cả',
      'cả hai',
      'total',
      'altogether',
      'in all',
    ]);
    const hasTotalCalc =
      /(?:72\s*\+\s*60|60\s*\+\s*72)\s*=\s*132/.test(norm) && standaloneNumbers.has('132');
    const hasFinalAnswerLine =
      hasAnyPhrase(norm, ['đáp số', 'answer']) && standaloneNumbers.has('132');

    if (!mentionsTotal || !hasTotalCalc || !hasFinalAnswerLine) {
      missingCriteria.push(
        findRubric(
          'r3',
          'Tính đúng tổng và ghi Đáp số: 132 chiếc',
          'Finds total and writes final answer: 72 + 60 = 132'
        )
      );
    }
  } else if (qId === 't2-l2-q9') {
    // r1: States Nam is False and reads angle measure 100°
    const saysFalse = hasAnyPhrase(norm, [
      'sai',
      'không đúng',
      'chưa đúng',
      'false',
      'wrong',
      'incorrect',
      'not true',
    ]);
    const hasMeasure100 = standaloneNumbers.has('100');

    if (
      !saysFalse &&
      (hasWord(norm, /\bđúng\b/) || hasWord(norm, /\btrue\b/))
    ) {
      mathErrorsVi.push('Nhận định của bạn Nam là Sai (không phải Đúng).');
      mathErrorsEn.push("Nam's statement is False (not True).");
    }

    if (!saysFalse || !hasMeasure100) {
      missingCriteria.push(
        findRubric(
          'r1',
          'Xác định nhận định của Nam là Sai và đọc đúng số đo 100°',
          'States that Nam is False and reads angle measure 100°'
        )
      );
    }

    // r2: Explains 100° > 90° (larger than right angle), so it is an obtuse angle
    const comparesTo90 =
      /(?:100\s*°?\s*>\s*90|90\s*°?\s*<\s*100)/.test(norm) ||
      (hasAnyPhrase(norm, ['lớn hơn', 'vượt quá', 'greater than', 'larger than', 'wider than', 'more than', 'exceeds']) &&
        (standaloneNumbers.has('90') || hasAnyPhrase(norm, ['góc vuông', 'right angle'])));

    const identifiesObtuse = hasAnyPhrase(norm, ['góc tù', 'obtuse']);

    if (!comparesTo90 || !identifiesObtuse) {
      missingCriteria.push(
        findRubric(
          'r2',
          'Giải thích vì 100° > 90° nên đây là góc tù (không phải góc nhọn)',
          'Explains 100° > 90° (larger than a right angle), so it is an obtuse angle'
        )
      );
    }
  } else {
    // Generic fallback for any custom admin-created essay question
    const expectedNums = (correctAnswer?.expectedNumbers || []) as string[];
    const expectedKeywords = (correctAnswer?.expectedKeywords || []) as string[];
    const missingNums = expectedNums.filter((n) => !standaloneNumbers.has(normalizeNumberString(n)));
    const missingKeys = expectedKeywords.filter((k) => {
      const nk = normalizeEssayForMatch(k);
      if (/^\d+$/.test(nk)) return !standaloneNumbers.has(nk);
      return !hasWord(norm, new RegExp(nk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    });
    if (missingNums.length > 0 || missingKeys.length > 0) {
      if (rubric.length > 0) {
        missingCriteria.push(...rubric);
      } else {
        mathErrorsVi.push('Câu trả lời còn thiếu từ khóa hoặc số liệu chính xác theo yêu cầu.');
        mathErrorsEn.push('Your explanation is missing required numbers or key concepts.');
      }
    }
  }

  // Build strict verdict & detailed bilingual feedback
  const hasSpellingErrors = !spell.ok;
  const hasMissingCriteria = missingCriteria.length > 0;
  const hasMathErrors = mathErrorsVi.length > 0;

  if (!hasSpellingErrors && !hasMissingCriteria && !hasMathErrors) {
    return {
      isCorrect: true,
      earnedPoints: maxPoints,
      maxPoints,
    };
  }

  const viParts: string[] = [];
  const enParts: string[] = [];

  if (hasSpellingErrors) {
    const sampleErrs = spell.errors.slice(0, 6).join(', ');
    viParts.push(
      `• Lỗi chính tả / thiếu dấu tiếng Việt: "${sampleErrs}". Hãy viết đúng chính tả tất cả các từ.`
    );
    enParts.push(
      `• Spelling / diacritic error(s): "${sampleErrs}". All words must be spelled accurately.`
    );
  }

  if (hasMathErrors) {
    for (const msg of mathErrorsVi) viParts.push(`• Lỗi kiến thức: ${msg}`);
    for (const msg of mathErrorsEn) enParts.push(`• Math error: ${msg}`);
  }

  if (hasMissingCriteria) {
    const critVi = missingCriteria.map((c) => `"${c.criterionVi}"`).join('; ');
    const critEn = missingCriteria.map((c) => `"${c.criterionEn}"`).join('; ');
    viParts.push(`• Chưa giải thích đủ Tiêu chí chấm: Còn thiếu/chưa đạt (${critVi}).`);
    enParts.push(`• Incomplete Rubric Criteria: Missing or inaccurate (${critEn}).`);
  }

  return {
    isCorrect: false,
    earnedPoints: 0,
    maxPoints,
    spellingErrors: spell.errors,
    missingCriteria,
    feedbackVi: viParts.join('\n'),
    feedbackEn: enParts.join('\n'),
  };
}

export function isAnswerProvided(type: QuestionType, studentAnswer: any): boolean {
  if (studentAnswer === null || studentAnswer === undefined) return false;
  switch (type) {
    case 'multiple_choice':
      return typeof studentAnswer?.choiceId === 'string' && studentAnswer.choiceId.length > 0;
    case 'true_false':
      return Boolean(studentAnswer?.answers && Object.keys(studentAnswer.answers).length > 0);
    case 'fill_number':
      return String(studentAnswer?.value ?? '').trim().length > 0;
    case 'drag_drop':
      if (studentAnswer?.slotValues) {
        return Object.values(studentAnswer.slotValues).some((v) => Boolean(v));
      }
      if (studentAnswer?.bucketItems) {
        return Object.values(studentAnswer.bucketItems).some(
          (arr: any) => Array.isArray(arr) && arr.length > 0
        );
      }
      return false;
    case 'matching':
      return Boolean(studentAnswer?.pairs && Object.keys(studentAnswer.pairs).length > 0);
    case 'ordering':
      return Array.isArray(studentAnswer?.orderedIds) && studentAnswer.orderedIds.length > 0;
    case 'find_error':
      return Boolean(studentAnswer?.errorStepId && studentAnswer?.correctionId);
    case 'visual_table':
      return (
        String(studentAnswer?.value ?? '').trim().length > 0 ||
        (typeof studentAnswer?.choiceId === 'string' && studentAnswer.choiceId.length > 0)
      );
    case 'essay':
      return typeof studentAnswer?.text === 'string' && studentAnswer.text.trim().length > 0;
    case 'word_problem':
      return Boolean(
        studentAnswer?.stepValues &&
          Object.values(studentAnswer.stepValues).some((v) => String(v ?? '').trim().length > 0)
      );
    default:
      return false;
  }
}

export function gradeQuestion(
  type: QuestionType,
  options: any,
  correctAnswer: any,
  studentAnswer: any,
  maxPoints = 10,
  context?: GradeContext
): GradeOutcome {
  if (!studentAnswer) {
    return {
      isCorrect: false,
      earnedPoints: 0,
      maxPoints,
      inputErrorVi: 'Em chưa nhập hoặc chọn câu trả lời.',
      inputErrorEn: 'Please enter or select your answer.',
    };
  }

  switch (type) {
    case 'multiple_choice': {
      const ok = studentAnswer.choiceId === correctAnswer.choiceId;
      return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
    }

    case 'true_false': {
      const expected = correctAnswer.answers as Record<string, boolean>;
      const actual = (studentAnswer.answers || {}) as Record<string, boolean>;
      const keys = Object.keys(expected);
      const matched = keys.filter((k) => actual[k] === expected[k]).length;
      const allCorrect = matched === keys.length;
      return {
        isCorrect: allCorrect,
        earnedPoints: allCorrect ? maxPoints : matched > 0 ? Math.round((matched / keys.length) * maxPoints) : 0,
        maxPoints,
      };
    }

    case 'fill_number': {
      const rawAccepted = (correctAnswer.acceptedNumbers || []) as string[];
      const allowFlex = rawAccepted.some((n) => /[.-]/.test(String(n)));
      const parsed = parseStrictWholeNumber(studentAnswer.value, allowFlex);
      if (!parsed.valid) {
        return {
          isCorrect: false,
          earnedPoints: 0,
          maxPoints,
          inputErrorVi: parsed.errorVi,
          inputErrorEn: parsed.errorEn,
        };
      }
      const accepted = rawAccepted.map((n) => normalizeNumberString(n));
      const ok = accepted.includes(parsed.normalized);
      return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
    }

    case 'drag_drop': {
      if (options?.mode === 'buckets') {
        const expectedBuckets = correctAnswer.bucketItems as Record<string, string[]>;
        const actualBuckets = (studentAnswer.bucketItems || {}) as Record<string, string[]>;
        const bucketKeys = Object.keys(expectedBuckets);
        let allCorrect = true;
        for (const bKey of bucketKeys) {
          const expSet = new Set((expectedBuckets[bKey] || []).map(normalizeNumberString));
          const actArr = (actualBuckets[bKey] || []).map(normalizeNumberString);
          const actSet = new Set(actArr);
          if (expSet.size !== actSet.size || actArr.length !== expSet.size) {
            allCorrect = false;
            break;
          }
          for (const item of expSet) {
            if (!actSet.has(item)) {
              allCorrect = false;
              break;
            }
          }
        }
        return { isCorrect: allCorrect, earnedPoints: allCorrect ? maxPoints : 0, maxPoints };
      }

      const expectedSlots = (correctAnswer.slotValues || {}) as Record<string, string>;
      const actualSlots = (studentAnswer.slotValues || {}) as Record<string, string>;
      const slotKeys = Object.keys(expectedSlots);
      const matched = slotKeys.filter(
        (k) => normalizeNumberString(actualSlots[k]) === normalizeNumberString(expectedSlots[k])
      ).length;
      const allCorrect = matched === slotKeys.length;
      return { isCorrect: allCorrect, earnedPoints: allCorrect ? maxPoints : 0, maxPoints };
    }

    case 'matching': {
      const expectedPairs = (correctAnswer.pairs || {}) as Record<string, string>;
      const actualPairs = (studentAnswer.pairs || {}) as Record<string, string>;
      const keys = Object.keys(expectedPairs);
      const allCorrect =
        keys.length > 0 && keys.every((k) => actualPairs[k] === expectedPairs[k]);
      return { isCorrect: allCorrect, earnedPoints: allCorrect ? maxPoints : 0, maxPoints };
    }

    case 'ordering': {
      const expectedOrder = (correctAnswer.orderedIds || []) as string[];
      const actualOrder = Array.isArray(studentAnswer.orderedIds) ? studentAnswer.orderedIds : [];
      const ok =
        expectedOrder.length === actualOrder.length &&
        expectedOrder.every((id, idx) => actualOrder[idx] === id);
      return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
    }

    case 'find_error': {
      const ok =
        studentAnswer.errorStepId === correctAnswer.errorStepId &&
        studentAnswer.correctionId === correctAnswer.correctionId;
      return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
    }

    case 'visual_table': {
      if (correctAnswer.choiceId) {
        const ok = studentAnswer.choiceId === correctAnswer.choiceId;
        return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
      }
      const allowFlex = /[.-]/.test(String(correctAnswer.value ?? ''));
      const parsed = parseStrictWholeNumber(studentAnswer.value, allowFlex);
      if (!parsed.valid) {
        return {
          isCorrect: false,
          earnedPoints: 0,
          maxPoints,
          inputErrorVi: parsed.errorVi,
          inputErrorEn: parsed.errorEn,
        };
      }
      const expected = normalizeNumberString(correctAnswer.value);
      const ok = parsed.normalized === expected;
      return { isCorrect: ok, earnedPoints: ok ? maxPoints : 0, maxPoints };
    }

    case 'essay': {
      return evaluateEssayAnswer(studentAnswer.text, correctAnswer, maxPoints, context);
    }

    case 'word_problem': {
      const stepMap = (correctAnswer.stepValues || {}) as Record<string, string[]>;
      const actualSteps = (studentAnswer.stepValues || {}) as Record<string, string>;
      const keys = Object.keys(stepMap);
      const stepErrorsVi: string[] = [];
      const stepErrorsEn: string[] = [];

      const matched = keys.filter((k, idx) => {
        const rawStepVal = actualSteps[k];
        const allowFlex = stepMap[k].some((n) => /[.-]/.test(String(n)));
        const parsed = parseStrictWholeNumber(rawStepVal, allowFlex);
        if (!parsed.valid) {
          stepErrorsVi.push(`Phần ${idx + 1}: ${parsed.errorVi}`);
          stepErrorsEn.push(`Part ${idx + 1}: ${parsed.errorEn}`);
          return false;
        }
        return stepMap[k].map(normalizeNumberString).includes(parsed.normalized);
      }).length;

      const allCorrect = keys.length > 0 && matched === keys.length;
      const pts = allCorrect ? maxPoints : Math.round((matched / Math.max(keys.length, 1)) * maxPoints);
      return {
        isCorrect: allCorrect,
        earnedPoints: pts,
        maxPoints,
        inputErrorVi: !allCorrect && stepErrorsVi.length > 0 ? stepErrorsVi.join('\n') : undefined,
        inputErrorEn: !allCorrect && stepErrorsEn.length > 0 ? stepErrorsEn.join('\n') : undefined,
      };
    }

    default:
      return { isCorrect: false, earnedPoints: 0, maxPoints };
  }
}
