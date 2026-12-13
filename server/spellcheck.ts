import fs from 'node:fs';

export interface SpellCheckResult {
  ok: boolean;
  language: 'vi' | 'en' | 'unknown';
  errors: string[];
}

// ==================== ENGLISH DICTIONARY (HUNSPELL en_US + MATH TERMS) ====================

const ENGLISH_FALLBACK_WORDS = [
  'a', 'about', 'above', 'accurate', 'accurately', 'add', 'added', 'adding', 'addition',
  'after', 'all', 'also', 'altogether', 'an', 'and', 'another', 'answer', 'answers', 'any',
  'are', 'as', 'at', 'be', 'because', 'before', 'between', 'blue', 'both', 'box', 'boxes',
  'buy', 'buys', 'bought', 'by', 'calculate', 'calculated', 'calculates', 'calculating',
  'calculation', 'can', 'compare', 'compared', 'compares', 'comparing', 'comparison',
  'complete', 'completely', 'consecutive', 'cost', 'costs', 'count', 'difference',
  'different', 'digit', 'digits', 'divide', 'divided', 'divides', 'dividing', 'division',
  'do', 'does', 'done', 'each', 'end', 'ends', 'ending', 'equal', 'equals', 'equally',
  'evaluate', 'evaluated', 'evaluates', 'evaluating', 'even', 'every', 'example', 'explain',
  'explained', 'explaining', 'explains', 'explanation', 'expression', 'expressions', 'final',
  'finally', 'find', 'finds', 'finding', 'first', 'five', 'for', 'form', 'formed', 'forms',
  'four', 'fourth', 'from', 'get', 'gets', 'getting', 'give', 'gives', 'given', 'great',
  'greater', 'greatest', 'has', 'have', 'having', 'here', 'high', 'higher', 'highest',
  'how', 'hundred', 'hundreds', 'if', 'in', 'include', 'including', 'into', 'is', 'it',
  'its', 'large', 'larger', 'largest', 'last', 'left', 'less', 'letter', 'letters', 'like',
  'look', 'looking', 'looks', 'make', 'makes', 'many', 'marker', 'markers', 'math', 'mean',
  'means', 'mention', 'mentions', 'more', 'most', 'multiplied', 'multiplies', 'multiply',
  'multiplying', 'multiplication', 'must', 'need', 'needs', 'next', 'no', 'not', 'note',
  'notebook', 'notebooks', 'number', 'numbers', 'odd', 'of', 'on', 'once', 'one', 'ones',
  'only', 'operation', 'operations', 'or', 'order', 'other', 'others', 'out', 'part',
  'parts', 'pen', 'pens', 'perform', 'performed', 'performing', 'performs', 'place',
  'places', 'plus', 'price', 'problem', 'put', 'puts', 'putting', 'red', 'remain',
  'remaining', 'result', 'results', 'right', 'rule', 'same', 'school', 'second', 'see',
  'shows', 'shown', 'since', 'six', 'small', 'smaller', 'smallest', 'so', 'solution',
  'solve', 'solved', 'solves', 'solving', 'statement', 'statements', 'step', 'steps',
  'still', 'substitute', 'substituting', 'substitution', 'subtract', 'subtracted',
  'subtracting', 'subtraction', 'sum', 'take', 'takes', 'ten', 'ten-thousand',
  'ten-thousands', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'therefore',
  'these', 'they', 'third', 'this', 'those', 'thousand', 'thousands', 'three', 'thus',
  'times', 'to', 'together', 'total', 'totals', 'two', 'unit', 'units', 'use', 'used',
  'uses', 'using', 'value', 'values', 'variable', 'vnd', 'wait', 'way', 'we', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'without',
  'write', 'writes', 'writing', 'written', 'wrote', 'zero',
  'acute', 'angle', 'angles', 'degree', 'degrees', 'obtuse', 'protractor', 'ray',
  'rays', 'straight', 'vertex', 'vertices', 'nam', 'an', 'lan', 'minh', 'mai',
];

const ENGLISH_BLOCKED_ABBREVS = new Set([
  'cal', 'exp', 'fo', 'te', 'yu', 'blu', 'num', 'ans', 'tot', 'div', 'sub', 'mul',
  'eqn', 'eq', 'wt', 'yr', 'yrs', 'pls', 'plz', 'thx', 'u', 'ur', 'r', 'b', 'c', 'd',
  'e', 'f', 'g', 'h', 'j', 'k', 'l', 'o', 'p', 'q', 's', 't', 'v', 'w', 'y', 'z',
]);

interface AffixRule {
  strip: string;
  add: string;
  condRegex: RegExp | null;
}

interface AffixGroup {
  type: 'PFX' | 'SFX';
  crossProduct: boolean;
  rules: AffixRule[];
}

function buildEnglishDictionary(): Set<string> {
  const words = new Set<string>(ENGLISH_FALLBACK_WORDS);

  const dicPath = '/usr/share/hunspell/en_US.dic';
  const affPath = '/usr/share/hunspell/en_US.aff';

  if (!fs.existsSync(dicPath) || !fs.existsSync(affPath)) {
    return words;
  }

  try {
    const affRaw = fs.readFileSync(affPath, 'utf8');
    const affixGroups = new Map<string, AffixGroup>();
    const affLines = affRaw.split(/\r?\n/);

    for (const line of affLines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const parts = trimmed.split(/\s+/);
      const tag = parts[0];
      if ((tag === 'PFX' || tag === 'SFX') && parts.length >= 4) {
        const flag = parts[1];
        if ((parts[2] === 'Y' || parts[2] === 'N') && /^\d+$/.test(parts[3])) {
          affixGroups.set(flag, {
            type: tag,
            crossProduct: parts[2] === 'Y',
            rules: [],
          });
        } else if (parts.length >= 5) {
          const group = affixGroups.get(flag);
          if (!group) continue;
          const strip = parts[2] === '0' ? '' : parts[2];
          const addRaw = parts[3] === '0' ? '' : parts[3];
          const add = addRaw.split('/')[0];
          const cond = parts[4];
          let condRegex: RegExp | null = null;
          if (cond && cond !== '.') {
            try {
              condRegex = group.type === 'SFX' ? new RegExp(`${cond}$`) : new RegExp(`^${cond}`);
            } catch {
              condRegex = null;
            }
          }
          group.rules.push({ strip, add, condRegex });
        }
      }
    }

    const dicRaw = fs.readFileSync(dicPath, 'utf8');
    const dicLines = dicRaw.split(/\r?\n/);

    for (let i = 1; i < dicLines.length; i++) {
      const line = dicLines[i].trim();
      if (!line) continue;
      const slashIdx = line.indexOf('/');
      const baseWord = slashIdx >= 0 ? line.slice(0, slashIdx) : line;
      const flagsStr = slashIdx >= 0 ? line.slice(slashIdx + 1).split(/\s+/)[0] : '';

      if (!baseWord || /\d/.test(baseWord)) continue;
      // Ignore single uppercase letters and capitalized proper-noun-only entries
      if (baseWord.length === 1 && baseWord !== 'a' && baseWord !== 'I') continue;
      if (/^[A-Z]/.test(baseWord) && baseWord !== 'I') continue;

      const lowerBase = baseWord.toLowerCase();
      words.add(lowerBase);

      if (!flagsStr) continue;
      const prefixes: string[] = [];
      const suffixes: string[] = [];

      for (const flag of flagsStr) {
        const group = affixGroups.get(flag);
        if (!group) continue;
        if (group.type === 'PFX') {
          for (const rule of group.rules) {
            if (rule.condRegex && !rule.condRegex.test(lowerBase)) continue;
            if (rule.strip && !lowerBase.startsWith(rule.strip)) continue;
            const form = rule.add + lowerBase.slice(rule.strip.length);
            words.add(form);
            if (group.crossProduct) prefixes.push(form);
          }
        } else {
          for (const rule of group.rules) {
            if (rule.condRegex && !rule.condRegex.test(lowerBase)) continue;
            if (rule.strip && !lowerBase.endsWith(rule.strip)) continue;
            const form =
              (rule.strip ? lowerBase.slice(0, -rule.strip.length) : lowerBase) + rule.add;
            words.add(form);
            if (group.crossProduct) suffixes.push(form);
          }
        }
      }

      // Cross-product prefixes + suffixes for common pairs
      if (prefixes.length > 0 && suffixes.length > 0 && prefixes.length * suffixes.length <= 20) {
        for (const flag of flagsStr) {
          const group = affixGroups.get(flag);
          if (!group || group.type !== 'SFX' || !group.crossProduct) continue;
          for (const pWord of prefixes) {
            for (const rule of group.rules) {
              if (rule.condRegex && !rule.condRegex.test(pWord)) continue;
              if (rule.strip && !pWord.endsWith(rule.strip)) continue;
              const form =
                (rule.strip ? pWord.slice(0, -rule.strip.length) : pWord) + rule.add;
              words.add(form);
            }
          }
        }
      }
    }
  } catch {
    // Keep fallback words
  }

  for (const blocked of ENGLISH_BLOCKED_ABBREVS) {
    words.delete(blocked);
  }
  return words;
}

const ENGLISH_DICT = buildEnglishDictionary();

// ==================== VIETNAMESE DICTIONARY & PHONOTACTICS ====================

const VI_DIACRITIC_CHAR_REGEX =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

const VI_VALID_LETTER_REGEX =
  /^[a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+$/;

// Syllables whose tone/spelling marks are mandatory in Grade 4 math prose
const VI_UNACCENTED_ERRORS = new Set([
  'nghin', 'ngan', 'chiec', 'quyen', 'truong', 'bieu', 'thuc', 'buoc', 'truoc',
  'duoc', 'giong', 'nhieu', 'khong', 'chuc', 'tram', 'phep', 'giai', 'thich',
  'viet', 'xep', 'chinh', 'xac', 'nhat', 'cuoi', 'deu', 'nen', 'roi',
  'moi', 'tat', 'dap', 'tinh', 'ket', 'qua', 'tong', 'tien', 'dong', 'but',
  'vo', 'gia', 'tri', 'chu', 'hang', 'lop', 'tan', 'cua', 'cac', 'nhung',
  'het', 'lay', 'con', 'lai', 'them', 'bot', 'gap', 'lan', 'trai', 'phai',
  'lon', 'hon', 'bang', 'chan', 'le', 'dat', 'muon', 'don',
  'bon', 'bay', 'tam', 'chin', 'muoi', 'hieu', 'tich', 'thuong',
  'sap', 'loi', 'giua', 'khac', 'neu', 'thi', 'tren', 'duoi', 'ngoai',
  'hien', 'toan', 'hoc', 'sinh', 'vien', 'phan',
  'cung', 'dau', 'tien', 'hoac', 'nhu', 'vay', 'nay', 'kia', 'nua',
  'van', 'chua', 'dung', 'chac', 'luon', 'rieng', 'tuong',
  'ung', 'bien', 'chon', 'lap', 'tao', 'thanh',
  'trinh', 'du', 'nguyen', 'tim', 'biet', 'hoi', 'can',
  'bo', 'nho', 'be', 'kem', 'thap', 'tru', 'cong', 'nhan',
  'va', 'la', 'co', 'ca', 'ma', 'vi', 'da', 'o', 'tu', 'hop',
  'nhon', 'bet', 'vuong', 'dinh', 'canh', 'thuoc', 'vach', 'goc',
]);

// Common Vietnamese misspellings (typos, s/x, ch/tr, r/d/gi, l/n, hoi/nga, wrong tone)
const VI_COMMON_MISSPELLINGS = new Set([
  'chăm', 'trục', 'ngìn', 'chừ', 'chường', 'chước', 'trướt', 'chái', 'cọng',
  'nhâng', 'chĩa', 'bằn', 'hàn', 'xố', 'chữ xố', 'lẽ', 'chẳn', 'chiết',
  'hột', 'tín', 'đồn', 'bướt', 'phét', 'thứt', 'biễu', 'tỗng', 'quyễn',
  'dải', 'zị', 'đon', 'dá', 'lơn', 'nhõ', 'đễu', 'chử', 'phãi', 'dống',
  'khát', 'đượt', 'cối', 'mổi', 'nời', 'viếc', 'đặc', 'vỡ', 'đõ', 'xắp',
  'nhứt', 'giãi', 'thít', 'quã', 'sô', 'nghìng', 'nhìu', 'thựt', 'tín',
  'dã', 'rạ', 'bằg', 'hàg', 'trăg', 'xếp', 'sếp', 'sanh', 'hỏi', 'dạa',
  'giãi', 'giải', 'dải', 'chữ', 'chử', 'số', 'sổ', 'đáp', 'đạp', 'bút',
  'chết', 'chiếc', 'vở', 'vỡ', 'lớn', 'lơn', 'chẵn', 'chẳn', 'lẻ', 'lẽ',
  'ko', 'k', 'hok', 'dc', 'đc', 'cx', 'ntn', 'vs', 'bn', 'nhiu', 'trc', 'j', 'z',
]);
// Wait: remove valid words that were accidentally put in VI_COMMON_MISSPELLINGS above!
// ('hỏi', 'giải', 'chữ', 'số', 'đáp', 'bút', 'chiếc', 'vở', 'lớn', 'chẵn', 'lẻ', 'xếp', 'dã')
// Let's keep ONLY actual misspellings in VI_COMMON_MISSPELLINGS!

const VI_STRICT_MISSPELLINGS = new Set([
  'chăm', 'trục', 'ngìn', 'chừ', 'chường', 'chước', 'trướt', 'chái', 'cọng',
  'nhâng', 'chĩa', 'bằn', 'hàn', 'xố', 'lẽ', 'chẳn', 'chiết', 'hột', 'tín',
  'đồn', 'bướt', 'phét', 'thứt', 'biễu', 'tỗng', 'quyễn', 'dải', 'zị', 'đon',
  'dá', 'lơn', 'nhõ', 'đễu', 'chử', 'phãi', 'dống', 'khát', 'đượt', 'cối',
  'mổi', 'nời', 'viếc', 'đặc', 'vỡ', 'đõ', 'xắp', 'nhứt', 'giãi', 'thít',
  'quã', 'sô', 'nghìng', 'nhìu', 'thựt', 'bằg', 'hàg', 'trăg', 'giãi',
  'nghiên', 'nghìên', 'bút rạ', 'tổng cọng', 'đáp sô', 'đáp xố', 'giá chị',
  'hàng chăm', 'hàng chụ', 'đơn zị', 'chữ xố', 'biễu thức', 'phét tính',
  'ko', 'hok', 'dc', 'đc', 'cx', 'ntn', 'vs', 'bn', 'nhiu', 'trc',
  'sấp', 'chủ', 'ngình', 'trăp', 'chụp', 'đơng', 'vơ', 'đap', 'bưoc',
  'trươc', 'đươc', 'chiêc', 'hôp', 'tông', 'biêu', 'thưc', 'quyên',
  'ngayf', 'tinhs', 'hangf', 'sôf', 'lẻe', 'chẵnn', 'bằnng', 'trămm',
]);

// Comprehensive Grade 4 Vietnamese Math & Prose Valid Syllables
const VI_VALID_SYLLABLES = new Set([
  // Pronouns & Subjects & People
  'ta', 'em', 'bạn', 'các', 'chúng', 'mình', 'người', 'học', 'sinh', 'thầy', 'cô',
  'trường', 'lớp', 'nhà', 'cửa', 'hàng', 'tiệm', 'xưởng', 'nông', 'trại', 'vườn',
  // Numbers & Counting
  'không', 'một', 'hai', 'ba', 'bốn', 'tư', 'năm', 'lăm', 'nhăm', 'sáu', 'bảy', 'tám',
  'chín', 'mười', 'mươi', 'mốt', 'linh', 'lẻ', 'chục', 'trăm', 'nghìn', 'ngàn', 'triệu',
  'tỉ', 'tỷ', 'thứ', 'nhất', 'nhì', 'đầu', 'tiên', 'cuối', 'cùng', 'sau', 'trước',
  // Math Terms & Place Value
  'số', 'chữ', 'hàng', 'lớp', 'đơn', 'vị', 'tận', 'giá', 'trị', 'bảng', 'cột', 'dòng',
  'biểu', 'thức', 'chứa', 'phép', 'tính', 'cộng', 'trừ', 'nhân', 'chia', 'bằng',
  'tổng', 'hiệu', 'tích', 'thương', 'hạng', 'thừa', 'bị', 'dư', 'hết', 'nguyên',
  'chẵn', 'lẻ', 'lớn', 'bé', 'nhỏ', 'hơn', 'kém', 'nhiều', 'ít', 'bằng', 'nhau',
  'giống', 'khác', 'so', 'sánh', 'xếp', 'đặt', 'sắp', 'tăng', 'dần', 'giảm', 'trái',
  'phải', 'sang', 'từ', 'lập', 'tạo', 'thành', 'viết', 'đọc', 'nêu', 'tìm', 'biết',
  'chọn', 'dùng', 'sử', 'dụng', 'lần', 'lượt', 'từng', 'bước', 'câu', 'lời', 'giải',
  'thích', 'trình', 'bày', 'chứng', 'minh', 'kết', 'quả', 'luận', 'đáp', 'án', 'tóm',
  'tắt', 'dấu', 'ngoặc', 'thay', 'vào', 'biến', 'chu', 'vi', 'diện', 'hình', 'vuông',
  'nhật', 'cạnh', 'chiều', 'dài', 'rộng', 'độ', 'đo', 'đổi', 'cùng', 'gấp', 'chia',
  'thêm', 'bớt', 'tăng', 'giảm', 'phần', 'cặp', 'đôi', 'nhóm', 'bộ', 'loại', 'kiểu',
  'dạng', 'cách', 'quy', 'luật', 'tắc', 'thứ', 'tự', 'ưu', 'tiên', 'thực', 'hiện',
  'liền', 'kề', 'tiếp', 'theo', 'ngay', 'đứng', 'nằm', 'ở', 'vị', 'trí', 'cao', 'thấp',
  // Word Problem Objects & Units (Topic 1 + general Grade 4)
  'quyển', 'cuốn', 'tập', 'vở', 'sách', 'trang', 'chiếc', 'cái', 'cây', 'bút', 'dạ',
  'chì', 'mực', 'thước', 'tẩy', 'hộp', 'gói', 'túi', 'bao', 'thùng', 'rổ', 'giỏ',
  'màu', 'xanh', 'đỏ', 'vàng', 'trắng', 'đen', 'tím', 'cam', 'nâu', 'hồng',
  'đồng', 'tiền', 'ngàn', 'xu', 'vnđ', 'vnd', 'đ', 'giá', 'mua', 'bán', 'trả', 'lại',
  'còn', 'thừa', 'thiếu', 'đủ', 'tất', 'cả', 'cả', 'thảy', 'chung', 'riêng', 'mỗi',
  'cam', 'táo', 'xoài', 'bánh', 'mì', 'ổ', 'kẹo', 'viên', 'quả', 'trái', 'hoa',
  'xe', 'khách', 'hành', 'ghế', 'bàn', 'tổ', 'đội', 'nhóm', 'ngày', 'tuần', 'tháng',
  'giờ', 'phút', 'giây', 'sáng', 'trưa', 'chiều', 'tối', 'đêm', 'hôm', 'nay',
  'cm', 'mm', 'dm', 'm', 'km', 'g', 'kg', 'yến', 'tạ', 'tấn', 'lít', 'ml',
  // Common Verbs, Adjectives, Connectives, Prepositions
  'là', 'có', 'được', 'làm', 'ra', 'vào', 'lên', 'xuống', 'qua', 'lại', 'đến', 'tới',
  'cho', 'lấy', 'xem', 'thấy', 'nhận', 'xét', 'biết', 'hiểu', 'nghĩ', 'suy', 'muốn',
  'cần', 'phải', 'nên', 'để', 'vì', 'do', 'bởi', 'lẽ', 'nếu', 'thì', 'mà', 'nhưng',
  'tuy', 'nhiên', 'và', 'hoặc', 'hay', 'với', 'của', 'các', 'những', 'mọi', 'nào',
  'gì', 'sao', 'bao', 'nhiêu', 'đây', 'đó', 'này', 'kia', 'ấy', 'nữa', 'vẫn', 'đều',
  'cũng', 'rất', 'quá', 'lắm', 'hơi', 'thật', 'luôn', 'đã', 'sẽ', 'đang', 'chưa',
  'không', 'chẳng', 'đúng', 'sai', 'chính', 'xác', 'rõ', 'ràng', 'cụ', 'thể', 'đầy',
  'đủ', 'chỉ', 'riêng', 'tại', 'trong', 'ngoài', 'trên', 'dưới', 'bên', 'cạnh', 'giữa',
  'xung', 'quanh', 'về', 'theo', 'dựa', 'căn', 'cứ', 'như', 'vậy', 'thế', 'nên',
  'gọi', 'thuộc', 'gồm', 'bao', 'kể', 'tính', 'chất', 'trường', 'hợp', 'với', 'khi',
  'lúc', 'đoạn', 'câu', 'ý', 'nghĩa', 'tức', 'tương', 'ứng', 'giữ', 'đổi', 'chỗ',
  'mang', 'xem', 'xét', 'đối', 'chiếu', 'kiểm', 'tra', 'hoàn', 'chỉnh', 'bổ', 'sung',
  'ôn', 'tập', 'luyện', 'bài', 'toán', 'hỏi', 'trả', 'lời', 'phát', 'hiện', 'sai',
  'sửa', 'lỗi', 'nhầm', 'thừa', 'thiếu', 'bù', 'rút', 'gọn', 'quy', 'đồng', 'tròn',
  'ước', 'lượng', 'kết', 'hợp', 'giao', 'hoán', 'phân', 'chia', 'loại', 'hợp', 'lệ',
  'bởi', 'vì', 'thế', 'nên', 'suy', 'ra', 'kết', 'luận', 'ta', 'thấy', 'rằng',
  'thư', 'viện', 'công', 'nhân', 'nông', 'dân', 'tiểu', 'học', 'bốn', 'năm',
  'chưa', 'được', 'hết', 'còn', 'dư', 'chia', 'đều', 'xếp', 'ngồi', 'chỗ',
  'khoảng', 'từ', 'đến', 'tổng', 'số', 'lượng', 'phép', 'tính', 'đúng', 'cách',
  'thành', 'phần', 'chữ', 'viết', 'lần', 'lượt', 'từng', 'hàng', 'ngang', 'dọc',
  'cùng', 'một', 'khác', 'nhau', 'giống', 'hệt', 'y', 'nguyên', 'ban', 'đầu',
  'chú', 'ý', 'lưu', 'ý', 'nhớ', 'quên', 'vừa', 'mới', 'xong', 'rồi', 'tiếp',
  'tục', 'cuối', 'cùng', 'kế', 'tiếp', 'sau', 'cùng', 'trước', 'hết', 'đầu', 'tiên',
  // Geometry & Angles (Topic 2)
  'góc', 'nhọn', 'tù', 'bẹt', 'vuông', 'đỉnh', 'cạnh', 'tia', 'vạch', 'tâm', 'cung',
  'thước', 'đo', 'ê', 'ke', 'thẳng', 'đối', 'hẹp', 'rộng', 'mở', 'khít', 'trùng',
  'lệch', 'vòng', 'nghiêng', 'ngang', 'đứng', 'vẽ', 'quan', 'sát', 'đọc', 'ghi',
  'nói', 'định', 'tỏ', 'kim', 'quạt', 'xòe', 'mái', 'kéo', 'tứ', 'giác', 'thang',
  'nửa', 'tròn', 'gần', 'giống', 'vượt', 'quá', 'nam', 'an', 'lan', 'minh', 'mai',
  'tạo', 'nối', 'ghép', 'cắt', 'chia', 'phẳng', 'đường', 'điểm', 'nằm', 'ngoài',
]);

// Vietnamese tone/coda check: syllables ending in c, ch, p, t MUST have sac or nang tone!
const VI_CHECKED_TONE_VOWELS = /[áắấéếíóốớúứýạặậẹệịọộợụựỵ]/;

function passesVietnamesePhonotactics(syllable: string): boolean {
  if (!VI_VALID_LETTER_REGEX.test(syllable)) return false;
  if (/[fjwz]/.test(syllable)) return false;
  // Reject doubled consonants inside a syllable (Vietnamese never has bb, cc, hh, gg, nn, mm, pp, rr, ss, tt, vv, xx)
  if (/([bcdfghklmnpqrstvwxz])\1/.test(syllable)) return false;

  // Checked coda rule: ending in c, ch, p, t MUST carry sắc or nặng tone
  if (/(?:c|ch|p|t)$/.test(syllable)) {
    if (!VI_CHECKED_TONE_VOWELS.test(syllable)) {
      return false;
    }
  }

  // Must contain at least one vowel
  const plain = syllable.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  if (!/[aeiouy]/.test(plain)) return false;

  // Onset orthography rules:
  // 'k' (not 'kh') only before e, ê, i, y
  if (/^k(?!h)[^eêiyéèẻẽẹếềểễệíìỉĩịýỳỷỹỵ]/.test(syllable)) return false;
  // 'gh' or 'ngh' only before e, ê, i
  if (/^(?:gh|ngh)[^eêiéèẻẽẹếềểễệíìỉĩị]/.test(syllable)) return false;
  // 'ng' or 'g' (not 'gh'/'gi') cannot go before e, ê, i
  if (/^(?:ng|g)[eêéèẻẽẹếềểễệ]/.test(syllable)) return false;
  if (/^ng[iíìỉĩị]/.test(syllable)) return false;

  return true;
}

const VI_UNACCENTED_BIGRAM_PHRASES = [
  'hang tram', 'hang chuc', 'chuc nghin', 'hang nghin', 'don vi', 'hang don',
  'so le', 'so chan', 'lon hon', 'be hon', 'nho hon', 'bang nhau', 'giong nhau',
  'phep chia', 'phep tru', 'phep cong', 'phep nhan', 'phep tinh', 'bieu thuc',
  'tong so', 'tien mua', 'dap so', 'cau tra', 'but da', 'but xanh', 'but do',
  'chiec but', 'quyen vo', 'truong mua', 'giai thich', 'tan cung', 'cuoi cung',
  'ket qua', 'chia truoc', 'tru sau', 'viet duoc', 'xep duoc', 'lon nhat',
  'trai sang', 'sang phai', 'chu so', 'tong cong', 'tat ca', 'so tien',
];

const VI_DISTINCT_UNACCENTED_WORDS = new Set([
  'nghin', 'chiec', 'quyen', 'truong', 'bieu', 'thuc', 'buoc', 'truoc',
  'duoc', 'giong', 'nhieu', 'khong', 'chuc', 'tram', 'phep', 'giai', 'thich',
  'viet', 'xep', 'chinh', 'xac', 'nhat', 'cuoi', 'nhau', 'deu', 'nen', 'roi',
  'tat', 'dap', 'dong', 'ngan', 'tuong', 'chua', 'nhung',
]);

function detectLanguage(rawText: string, tokens: string[]): 'vi' | 'en' | 'unknown' {
  if (VI_DIACRITIC_CHAR_REGEX.test(rawText)) {
    return 'vi';
  }
  const lower = rawText.toLowerCase().replace(/\s+/g, ' ');
  for (const phrase of VI_UNACCENTED_BIGRAM_PHRASES) {
    if (lower.includes(phrase)) {
      return 'vi';
    }
  }
  let viHits = 0;
  for (const tok of tokens) {
    if (VI_DISTINCT_UNACCENTED_WORDS.has(tok.toLowerCase())) {
      viHits += 1;
    }
  }
  if (viHits >= 2) {
    return 'vi';
  }
  if (tokens.some((t) => /^[a-z]+$/i.test(t))) {
    return 'en';
  }
  return 'unknown';
}

function isContextuallyInvalidViToken(
  token: string,
  prevToken: string | null,
  nextToken: string | null
): boolean {
  if (VI_UNACCENTED_ERRORS.has(token)) {
    return true;
  }
  if (VI_STRICT_MISSPELLINGS.has(token)) {
    return true;
  }

  // Contextual rules for syllables that happen to be valid words elsewhere:
  // "so" is ONLY valid before "sánh" ("so sánh")
  if (token === 'so' && nextToken !== 'sánh' && nextToken !== 'sanh') {
    return true;
  }
  // "vi" without diacritic is only valid in "chu vi"
  if (token === 'vi' && prevToken !== 'chu') {
    return true;
  }
  // "da" is invalid in "bút da" (must be "dạ")
  if (token === 'da' && prevToken === 'bút') {
    return true;
  }
  // "do" when meaning red ("bút do", "màu do", "hộp do") or "sau do" / "số do" / "từ do"
  if (
    token === 'do' &&
    (prevToken === 'bút' ||
      prevToken === 'màu' ||
      prevToken === 'dạ' ||
      prevToken === 'hộp' ||
      prevToken === 'sau' ||
      prevToken === 'số' ||
      prevToken === 'từ')
  ) {
    return true;
  }
  // "sau" when meaning 6 boxes ("sau hộp", "sau quyển", "sau chiếc")
  if (
    token === 'sau' &&
    (nextToken === 'hộp' || nextToken === 'quyển' || nextToken === 'chiếc')
  ) {
    return true;
  }
  // "sếp" vs "xếp"
  if (token === 'sếp') {
    return true;
  }
  // "sanh" when meaning blue/green ("bút sanh", "màu sanh")
  if (token === 'sanh' && (prevToken === 'bút' || prevToken === 'màu' || prevToken === 'dạ')) {
    return true;
  }
  // "sổ" when used instead of "số"
  if (
    token === 'sổ' &&
    (prevToken === 'chữ' ||
      prevToken === 'đáp' ||
      prevToken === 'hai' ||
      prevToken === 'hàng' ||
      nextToken === 'lẻ' ||
      nextToken === 'chẵn' ||
      nextToken === 'tiền' ||
      nextToken === 'lớn')
  ) {
    return true;
  }
  // "nêu" when followed by conditional clause ("nêu m =", "nêu hàng trăm")
  if (token === 'nêu' && (nextToken === 'm' || nextToken === 'như')) {
    return true;
  }
  // "tu" in math ("tu trái")
  if (token === 'tu') {
    return true;
  }
  // "xắp" / "sắp"
  if (token === 'xắp') {
    return true;
  }
  // "thay" is valid in "thay vào", "thay m =", "thay số", but invalid for "ta thay" / "hàng trăm thay"
  if (
    token === 'thay' &&
    (prevToken === 'ta' ||
      prevToken === 'em' ||
      prevToken === 'trăm' ||
      prevToken === 'nhận' ||
      prevToken === 'đều')
  ) {
    return true;
  }
  // "nam" is valid as proper name ("bạn Nam", "của Nam", capitalized "Nam"), invalid when used for number "năm" ("nam trăm", "nam chục")
  if (
    token === 'nam' &&
    (nextToken === 'trăm' ||
      nextToken === 'chục' ||
      nextToken === 'nghìn' ||
      nextToken === 'ngàn' ||
      nextToken === 'chiếc' ||
      nextToken === 'hộp' ||
      nextToken === 'quyển' ||
      prevToken === 'thứ')
  ) {
    return true;
  }

  return false;
}

export function checkEssaySpelling(
  rawText: string,
  options?: { allowedVariables?: string[] }
): SpellCheckResult {
  const allowedVars = new Set((options?.allowedVariables || []).map((v) => v.toLowerCase()));
  const text = String(rawText || '').trim();
  if (!text) {
    return { ok: false, language: 'unknown', errors: [] };
  }

  const errors: string[] = [];
  const seenErrors = new Set<string>();
  const addErr = (tok: string) => {
    const clean = tok.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seenErrors.has(key)) {
      seenErrors.add(key);
      errors.push(clean);
    }
  };

  // Catch digits glued directly to letters (except valid algebraic coefficients like 8000m)
  const gluedRegex = /\p{L}+\d+|\d+\p{L}+/gu;
  let gluedMatch: RegExpExecArray | null;
  while ((gluedMatch = gluedRegex.exec(text)) !== null) {
    const chunk = gluedMatch[0];
    // Allow variable coefficient like "8000m" or "3m" if variable is allowed
    const coefVar = /^(\d+)([a-z])$/i.exec(chunk);
    if (coefVar && allowedVars.has(coefVar[2].toLowerCase())) {
      continue;
    }
    addErr(chunk);
  }

  // Extract word-only tokens for spelling check (split punctuation & math symbols, keep hyphens inside English compounds)
  const cleanedForWords = text
    .replace(/[.,;:!?()[\]{}"“”‘’/\\+\-−×÷*=<>≤≥°∠]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawSegments = cleanedForWords ? cleanedForWords.split(' ') : [];
  const wordTokens: Array<{ raw: string; lower: string }> = [];

  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    if (!seg) continue;
    // Skip pure numbers
    if (/^\d+$/.test(seg)) continue;
    // Skip algebraic coefficients already checked above
    if (/^\d+[a-z]$/i.test(seg) && allowedVars.has(seg.slice(-1).toLowerCase())) continue;

    // Allow 'x' ONLY as multiplication between numbers/variables
    if (seg.toLowerCase() === 'x') {
      const prev = rawSegments[i - 1] || '';
      const next = rawSegments[i + 1] || '';
      const mathLeft = /^\d+$/.test(prev) || allowedVars.has(prev.toLowerCase());
      const mathRight = /^\d+$/.test(next) || allowedVars.has(next.toLowerCase());
      if (mathLeft && mathRight) continue;
    }

    // Allow declared algebraic variables (e.g. "m" in l4-q10)
    if (allowedVars.has(seg.toLowerCase())) continue;

    // Strip leading/trailing apostrophes
    const cleanTok = seg.replace(/^['’]+|['’]+$/g, '');
    if (!cleanTok) continue;
    if (/^\d+$/.test(cleanTok)) continue;

    wordTokens.push({ raw: cleanTok, lower: cleanTok.toLowerCase() });
  }

  const language = detectLanguage(
    text,
    wordTokens.map((w) => w.lower)
  );

  if (language === 'vi') {
    // Check bigram Vietnamese misspellings on token boundaries
    const paddedLower = ` ${wordTokens.map((w) => w.lower).join(' ')} `;
    for (const badPhrase of VI_STRICT_MISSPELLINGS) {
      if (badPhrase.includes(' ') && paddedLower.includes(` ${badPhrase} `)) {
        addErr(badPhrase);
      }
    }

    for (let i = 0; i < wordTokens.length; i++) {
      const { raw, lower } = wordTokens[i];
      if (/\d/.test(raw)) continue;

      // Allow standard currency / unit codes
      if (lower === 'vnd' || lower === 'vnđ') continue;

      const prev = i > 0 ? wordTokens[i - 1].lower : null;
      const next = i < wordTokens.length - 1 ? wordTokens[i + 1].lower : null;

      if (isContextuallyInvalidViToken(lower, prev, next)) {
        addErr(raw);
        continue;
      }

      if (!passesVietnamesePhonotactics(lower)) {
        addErr(raw);
        continue;
      }

      if (!VI_VALID_SYLLABLES.has(lower)) {
        addErr(raw);
      }
    }
  } else if (language === 'en') {
    for (const { raw, lower } of wordTokens) {
      if (/\d/.test(raw)) continue;
      if (lower === 'vnd') continue;

      // Handle apostrophe possessives / contractions
      const baseNoPoss = lower.endsWith("'s") ? lower.slice(0, -2) : lower;

      if (ENGLISH_BLOCKED_ABBREVS.has(baseNoPoss)) {
        addErr(raw);
        continue;
      }

      if (!ENGLISH_DICT.has(baseNoPoss) && !ENGLISH_DICT.has(lower)) {
        addErr(raw);
      }
    }
  } else {
    // Unknown language (e.g. symbols / nonsense)
    for (const { raw } of wordTokens) {
      addErr(raw);
    }
  }

  return {
    ok: errors.length === 0,
    language,
    errors,
  };
}
