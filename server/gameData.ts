import type { GameCodeShard, GamePayloadResponse, GameQuestionClient, GameQuestionMechanism } from '../src/types.ts';
import { parseStrictWholeNumber } from './grading.ts';

export const CITY_OF_NUMBERS_GAME_ID = 'city-of-numbers-topic-1';

export interface GameQuestionServer extends GameQuestionClient {
  correctAnswer: any;
  explanationEn: string;
  explanationVi: string;
}

export interface GameZoneServer {
  zoneNumber: number;
  lessonRefVi: string;
  lessonRefEn: string;
  nameVi: string;
  nameEn: string;
  characterNameVi: string;
  characterNameEn: string;
  storyVi: string;
  storyEn: string;
  missionVi: string;
  missionEn: string;
  imageUrl: string;
  mapPosition: { xPercent: number; yPercent: number };
  rewardShard: GameCodeShard;
  questions: GameQuestionServer[];
}

export const CITY_SHARDS: GameCodeShard[] = [
  {
    zoneNumber: 1,
    id: 'shard-number',
    codeSymbol: '47·5',
    nameEn: 'Number Code',
    nameVi: 'Mã Số Học',
    slotHintEn: 'Place Value & Order (Zone 1)',
    slotHintVi: 'Giá trị chữ số & Thứ tự (Khu vực 1)',
    color: 'sky',
  },
  {
    zoneNumber: 2,
    id: 'shard-calc',
    codeSymbol: '+ − × ÷',
    nameEn: 'Calculation Code',
    nameVi: 'Mã Phép Tính',
    slotHintEn: 'Operations to 100,000 (Zone 2)',
    slotHintVi: 'Phép tính trong phạm vi 100 000 (Khu vực 2)',
    color: 'orange',
  },
  {
    zoneNumber: 3,
    id: 'shard-evenodd',
    codeSymbol: '2 | 9',
    nameEn: 'Even & Odd Code',
    nameVi: 'Mã Chẵn Lẻ',
    slotHintEn: 'Even & Odd Sorting (Zone 3)',
    slotHintVi: 'Phân loại số chẵn, số lẻ (Khu vực 3)',
    color: 'emerald',
  },
  {
    zoneNumber: 4,
    id: 'shard-expr',
    codeSymbol: 'a + b',
    nameEn: 'Expression Code',
    nameVi: 'Mã Biểu Thức',
    slotHintEn: 'Algebraic Expressions (Zone 4)',
    slotHintVi: 'Biểu thức chứa chữ (Khu vực 4)',
    color: 'violet',
  },
  {
    zoneNumber: 5,
    id: 'shard-treasure',
    codeSymbol: '★ × 3',
    nameEn: 'Treasure Code',
    nameVi: 'Mã Kho Báu',
    slotHintEn: '3-Step Word Problems (Zone 5)',
    slotHintVi: 'Bài toán ba bước tính (Khu vực 5)',
    color: 'amber',
  },
];

export const CITY_GAME_META = {
  id: CITY_OF_NUMBERS_GAME_ID,
  titleVi: 'Thành phố những con số',
  titleEn: 'The City of Numbers',
  subtitleVi: 'Chủ đề 1: Ôn tập và bổ sung · Lớp 4',
  subtitleEn: 'Topic 1: Review and Extension · Grade 4',
  storyIntroVi:
    'Hệ thống năng lượng toán học của Thành phố những con số vừa gặp sự cố! Các biển số bị đảo lộn, cỗ máy ngừng chạy và Cánh cổng Trung tâm bị khóa chặt. Hãy trở thành Nhà thám hiểm Toán học, vượt qua 5 khu vực để thu thập đủ 5 mảnh mật khẩu và khôi phục thành phố!',
  storyIntroEn:
    'The mathematical energy system of The City of Numbers has been scrambled! Street numbers are mixed up, factory gears have stopped, and the Central Math Gate is locked. Become a Math Explorer, complete all 5 city zones to collect the 5 password shards, and restore the city!',
  mapImageUrl: '/src/assets/images/city_numbers_map_bg_1796822248391.jpg',
  backgroundImageUrl: '/src/assets/images/topic1_game_background_1796823554971.jpg',
  totalQuestions: 15,
  maxScore: 330,
};

export const CITY_ZONES: GameZoneServer[] = [
  // ==================== ZONE 1: THE NUMBER SQUARE ====================
  {
    zoneNumber: 1,
    lessonRefVi: 'Bài 1. Ôn tập các số đến 100 000',
    lessonRefEn: 'Lesson 1. Numbers up to 100,000',
    nameVi: 'Quảng trường Số học',
    nameEn: 'The Number Square',
    characterNameVi: 'Bác Cú Thông Thái',
    characterNameEn: 'Wise Professor Owl',
    storyVi:
      'Quảng trường trung tâm đang hỗn loạn vì các con số trên những tòa nhà và biển báo bị đảo lộn. Hãy giúp Bác Cú sắp xếp lại trật tự hệ thống số!',
    storyEn:
      'The central plaza is in chaos because building plaques and signs are scrambled. Help Professor Owl restore the number order!',
    missionVi: 'Giải mã 3 câu đố để thu thập Mảnh mật khẩu thứ nhất – Number Code.',
    missionEn: 'Solve 3 puzzles to collect Password Shard #1 – Number Code.',
    imageUrl: '/src/assets/images/zone1_number_square_1796822247535.jpg',
    mapPosition: { xPercent: 50, yPercent: 52 },
    rewardShard: CITY_SHARDS[0],
    questions: [
      {
        id: 'city-q1',
        zoneNumber: 1,
        orderInGame: 1,
        orderInZone: 1,
        mechanism: 'fill_number',
        badgeEn: 'Decode Number · Fill In',
        badgeVi: 'Giải mã số · Điền số',
        promptEn:
          'Decode the central plaza sign! Find the number formed by: 40,000 + 3,000 + 500 + 20 + 6 = ?',
        promptVi:
          'Giải mã biển báo quảng trường trung tâm! Tìm số thích hợp: 40 000 + 3 000 + 500 + 20 + 6 = ?',
        hintEn:
          'Combine each place value from ten-thousands (4), thousands (3), hundreds (5), tens (2), to ones (6).',
        hintVi:
          'Ghép các chữ số từ hàng chục nghìn (4), nghìn (3), trăm (5), chục (2) đến đơn vị (6).',
        options: {
          placeholderEn: 'Enter 5-digit number...',
          placeholderVi: 'Nhập số có 5 chữ số...',
        },
        correctAnswer: { acceptedNumbers: ['43526'] },
        explanationEn: '40,000 + 3,000 + 500 + 20 + 6 = 43,526.',
        explanationVi: '40 000 + 3 000 + 500 + 20 + 6 = 43 526.',
        points: 10,
      },
      {
        id: 'city-q2',
        zoneNumber: 1,
        orderInGame: 2,
        orderInZone: 2,
        mechanism: 'ordering',
        badgeEn: 'Arrange Numbers · Drag & Order',
        badgeVi: 'Sắp xếp con số · Kéo thả thứ tự',
        promptEn:
          'The building plaques are mixed up! Drag (or use arrows) to arrange these numbers from SMALLEST to LARGEST:',
        promptVi:
          'Các biển số nhà đang bị xáo trộn! Kéo thả (hoặc nhấn mũi tên) để sắp xếp các số theo thứ tự TỪ BÉ ĐẾN LỚN:',
        hintEn:
          'Compare from the left: 24,850 has 4 thousands, while 28,450 and 28,540 have 8 thousands. Then compare hundreds!',
        hintVi:
          'So sánh từ trái sang phải: 24 850 bé nhất (4 nghìn), tiếp theo so sánh hàng trăm giữa 28 450 và 28 540.',
        options: {
          directionLabelEn: 'Order: Smallest (1) → Largest (4)',
          directionLabelVi: 'Thứ tự: Bé nhất (1) → Lớn nhất (4)',
          items: [
            { id: 'n28450', label: '28 450  (28,450)' },
            { id: 'n31200', label: '31 200  (31,200)' },
            { id: 'n24850', label: '24 850  (24,850)' },
            { id: 'n28540', label: '28 540  (28,540)' },
          ],
        },
        correctAnswer: { orderedIds: ['n24850', 'n28450', 'n28540', 'n31200'] },
        explanationEn: 'Ascending order: 24,850 < 28,450 < 28,540 < 31,200.',
        explanationVi: 'Thứ tự từ bé đến lớn: 24 850 < 28 450 < 28 540 < 31 200.',
        points: 10,
      },
      {
        id: 'city-q3',
        zoneNumber: 1,
        orderInGame: 3,
        orderInZone: 3,
        mechanism: 'multiple_choice',
        badgeEn: 'Digit Value · Multiple Choice',
        badgeVi: 'Giá trị chữ số · Trắc nghiệm',
        promptEn:
          'Look at the clock tower number 47,325. What is the VALUE of the digit 7 in this number?',
        promptVi:
          'Quan sát bảng số trên tháp đồng hồ: 47 325. Chữ số 7 trong số 47 325 có giá trị là bao nhiêu?',
        hintEn: 'Count the places from the right: 5 (ones), 2 (tens), 3 (hundreds), 7 (thousands).',
        hintVi: 'Đếm hàng từ phải sang trái: 5 (đơn vị), 2 (chục), 3 (trăm), 7 (nghìn).',
        options: [
          { id: 'a', textEn: '70', textVi: '70' },
          { id: 'b', textEn: '700', textVi: '700' },
          { id: 'c', textEn: '7,000', textVi: '7 000' },
          { id: 'd', textEn: '70,000', textVi: '70 000' },
        ],
        correctAnswer: { choiceId: 'c' },
        explanationEn: 'In 47,325, digit 7 is in the thousands place, so its value is 7,000.',
        explanationVi: 'Trong số 47 325, chữ số 7 ở hàng nghìn nên có giá trị là 7 000.',
        points: 10,
      },
    ],
  },

  // ==================== ZONE 2: THE CALCULATION FACTORY ====================
  {
    zoneNumber: 2,
    lessonRefVi: 'Bài 2. Ôn tập các phép tính trong phạm vi 100 000',
    lessonRefEn: 'Lesson 2. Operations within 100,000',
    nameVi: 'Nhà máy Tính toán',
    nameEn: 'The Calculation Factory',
    characterNameVi: 'Robot Tí Hon',
    characterNameEn: 'Robo-Calc Buddy',
    storyVi:
      'Nhà máy tính toán đã ngừng hoạt động vì các phép tính bị lỗi. Hãy giúp Robot Tí Hon khởi động lại hệ thống dây chuyền năng lượng!',
    storyEn:
      'The Calculation Factory stalled due to calculation errors! Help Robo-Calc Buddy fix the gears and restart city power.',
    missionVi: 'Hoàn thành 3 thử thách phép tính để nhận Mảnh mật khẩu thứ hai – Calculation Code.',
    missionEn: 'Solve 3 operation puzzles to earn Password Shard #2 – Calculation Code.',
    imageUrl: '/src/assets/images/zone2_calc_factory_1796822249406.jpg',
    mapPosition: { xPercent: 28, yPercent: 75 },
    rewardShard: CITY_SHARDS[1],
    questions: [
      {
        id: 'city-q4',
        zoneNumber: 2,
        orderInGame: 4,
        orderInZone: 1,
        mechanism: 'fill_number',
        badgeEn: 'Start Generator · Calculation',
        badgeVi: 'Khởi động cỗ máy · Tính toán',
        promptEn: 'Power up Generator #1! Calculate the exact sum: 36,450 + 28,375 = ?',
        promptVi: 'Khởi động máy phát điện số 1! Tính kết quả phép cộng: 36 450 + 28 375 = ?',
        hintEn: 'Add column by column from right to left, carrying 1 where needed (50+75=125).',
        hintVi: 'Đặt tính rồi cộng từ phải sang trái theo từng hàng, nhớ có nhớ ở hàng chục và hàng nghìn.',
        options: {
          placeholderEn: 'Enter total sum...',
          placeholderVi: 'Nhập kết quả phép cộng...',
        },
        correctAnswer: { acceptedNumbers: ['64825'] },
        explanationEn: '36,450 + 28,375 = 64,825.',
        explanationVi: '36 450 + 28 375 = 64 825.',
        points: 10,
      },
      {
        id: 'city-q5',
        zoneNumber: 2,
        orderInGame: 5,
        orderInZone: 2,
        mechanism: 'matching',
        badgeEn: 'Assemble System · Matching',
        badgeVi: 'Lắp ráp hệ thống · Ghép cặp',
        promptEn: 'Connect each factory pipe on the left to its exact calculation result on the right!',
        promptVi: 'Ghép nối mỗi đường ống phép tính bên trái với kết quả đúng bên phải để lắp ráp hệ thống!',
        hintEn: 'Compute 12,000 × 4, 63,000 ÷ 7, 45,600 − 15,200, and 25,000 + 18,500 carefully.',
        hintVi: 'Tính nhẩm nhanh phần nghìn: 12 × 4 = 48; 63 ÷ 7 = 9; rồi kiểm tra phép trừ và cộng.',
        options: {
          left: [
            { id: 'l1', textEn: '12,000 × 4', textVi: '12 000 × 4' },
            { id: 'l2', textEn: '63,000 ÷ 7', textVi: '63 000 : 7' },
            { id: 'l3', textEn: '45,600 − 15,200', textVi: '45 600 − 15 200' },
            { id: 'l4', textEn: '25,000 + 18,500', textVi: '25 000 + 18 500' },
          ],
          right: [
            { id: 'r1', textEn: '30,400', textVi: '30 400' },
            { id: 'r2', textEn: '48,000', textVi: '48 000' },
            { id: 'r3', textEn: '43,500', textVi: '43 500' },
            { id: 'r4', textEn: '9,000', textVi: '9 000' },
          ],
        },
        correctAnswer: {
          pairs: { l1: 'r2', l2: 'r4', l3: 'r1', l4: 'r3' },
        },
        explanationEn:
          '12,000 × 4 = 48,000; 63,000 ÷ 7 = 9,000; 45,600 − 15,200 = 30,400; 25,000 + 18,500 = 43,500.',
        explanationVi:
          '12 000 × 4 = 48 000; 63 000 : 7 = 9 000; 45 600 − 15 200 = 30 400; 25 000 + 18 500 = 43 500.',
        points: 10,
      },
      {
        id: 'city-q6',
        zoneNumber: 2,
        orderInGame: 6,
        orderInZone: 3,
        mechanism: 'find_error',
        badgeEn: 'Debug Computer · Spot Error',
        badgeVi: 'Sửa lỗi máy tính · Tìm lỗi sai',
        promptEn:
          'The factory computer evaluated 20,000 + 4,000 × 3 and got 72,000. Find the faulty step and pick the right fix!',
        promptVi:
          'Máy tính nhà máy tính 20 000 + 4 000 × 3 ra 72 000 (bị sai). Hãy chọn bước sai và chọn cách sửa đúng!',
        hintEn:
          'Remember order of operations: multiply and divide BEFORE adding and subtracting!',
        hintVi:
          'Quy tắc tính giá trị biểu thức: Nhân chia trước, cộng trừ sau!',
        options: {
          steps: [
            { id: 's1', textEn: 'Expression: 20,000 + 4,000 × 3', textVi: 'Biểu thức: 20 000 + 4 000 × 3' },
            {
              id: 's2',
              textEn: 'Step 1 (computer): 20,000 + 4,000 = 24,000',
              textVi: 'Bước 1 (máy tính): 20 000 + 4 000 = 24 000',
            },
            {
              id: 's3',
              textEn: 'Step 2 (computer): 24,000 × 3 = 72,000',
              textVi: 'Bước 2 (máy tính): 24 000 × 3 = 72 000',
            },
          ],
          correctionOptions: [
            {
              id: 'c1',
              textEn: 'Multiply first: 4,000 × 3 = 12,000, then 20,000 + 12,000 = 32,000',
              textVi: 'Thực hiện phép nhân trước: 4 000 × 3 = 12 000, rồi 20 000 + 12 000 = 32 000',
            },
            {
              id: 'c2',
              textEn: 'Add 20,000 + 3 = 20,003, then multiply by 4,000',
              textVi: 'Cộng 20 000 + 3 = 20 003 rồi nhân với 4 000',
            },
            {
              id: 'c3',
              textEn: 'The computer calculation 72,000 is already correct',
              textVi: 'Kết quả 72 000 của máy tính đã đúng rồi',
            },
          ],
        },
        correctAnswer: { errorStepId: 's2', correctionId: 'c1' },
        explanationEn:
          'Step 1 added before multiplying. Doing multiplication first gives 4,000 × 3 = 12,000, and 20,000 + 12,000 = 32,000.',
        explanationVi:
          'Bước 1 sai vì thực hiện cộng trước nhân. Đúng ra phải tính 4 000 × 3 = 12 000, rồi 20 000 + 12 000 = 32 000.',
        points: 10,
      },
    ],
  },

  // ==================== ZONE 3: THE EVEN AND ODD PARK ====================
  {
    zoneNumber: 3,
    lessonRefVi: 'Bài 3. Số chẵn, số lẻ',
    lessonRefEn: 'Lesson 3. Even and Odd Numbers',
    nameVi: 'Công viên Chẵn Lẻ',
    nameEn: 'The Even and Odd Park',
    characterNameVi: 'Bạn Sóc Nhanh Nhẹn',
    characterNameEn: 'Sparky Squirrel',
    storyVi:
      'Một cơn lốc vừa thổi bay các thẻ số khỏi hai khu vườn Số chẵn và Số lẻ. Hãy cùng Bạn Sóc phân loại và đưa các con số về đúng vườn!',
    storyEn:
      'A gust of wind scattered number tiles across the Even and Odd Gardens! Help Sparky Squirrel sort them back where they belong.',
    missionVi: 'Giải 3 thử thách Chẵn – Lẻ để nhận Mảnh mật khẩu thứ ba – Even & Odd Code.',
    missionEn: 'Complete 3 Even & Odd challenges to earn Password Shard #3 – Even & Odd Code.',
    imageUrl: '/src/assets/images/zone3_evenodd_park_1796822248101.jpg',
    mapPosition: { xPercent: 78, yPercent: 70 },
    rewardShard: CITY_SHARDS[2],
    questions: [
      {
        id: 'city-q7',
        zoneNumber: 3,
        orderInGame: 7,
        orderInZone: 1,
        mechanism: 'drag_buckets',
        badgeEn: 'Classify Numbers · Drag & Drop',
        badgeVi: 'Phân loại con số · Kéo thả',
        promptEn:
          'Drag (or tap) each scattered park number card into either the Even Numbers Garden or Odd Numbers Garden!',
        promptVi:
          'Kéo thả (hoặc chạm chọn) từng thẻ số vào đúng khu vườn: Số chẵn và Số lẻ!',
        hintEn:
          'Check the last digit: 0, 2, 4, 6, 8 are EVEN; 1, 3, 5, 7, 9 are ODD.',
        hintVi:
          'Xem chữ số tận cùng: 0, 2, 4, 6, 8 là số chẵn; 1, 3, 5, 7, 9 là số lẻ.',
        options: {
          tiles: ['142', '357', '608', '915', '1 024', '2 031'],
          buckets: [
            { id: 'even', labelEn: 'Even Numbers Garden', labelVi: 'Khu vườn Số chẵn' },
            { id: 'odd', labelEn: 'Odd Numbers Garden', labelVi: 'Khu vườn Số lẻ' },
          ],
        },
        correctAnswer: {
          bucketItems: {
            even: ['142', '608', '1 024'],
            odd: ['357', '915', '2 031'],
          },
        },
        explanationEn:
          'Even numbers end in 2, 8, 4: 142, 608, 1,024. Odd numbers end in 7, 5, 1: 357, 915, 2,031.',
        explanationVi:
          'Các số có tận cùng là 2, 8, 4 là số chẵn (142; 608; 1 024). Tận cùng là 7, 5, 1 là số lẻ (357; 915; 2 031).',
        points: 10,
      },
      {
        id: 'city-q8',
        zoneNumber: 3,
        orderInGame: 8,
        orderInZone: 2,
        mechanism: 'multiple_choice',
        badgeEn: 'Find Pattern · Multiple Choice',
        badgeVi: 'Tìm quy luật · Trắc nghiệm',
        promptEn:
          'Look at the park stepping stones: 2,462; 2,464; 2,466; ___. What is the next consecutive even number?',
        promptVi:
          'Quan sát quy luật dãy số trên lối đi công viên: 2 462; 2 464; 2 466; ___. Số chẵn liên tiếp tiếp theo là số nào?',
        hintEn: 'Consecutive even numbers increase by 2 each step: 2,466 + 2 = ?',
        hintVi: 'Hai số chẵn liên tiếp hơn kém nhau 2 đơn vị: 2 466 + 2 = ?',
        options: [
          { id: 'a', textEn: '2,467', textVi: '2 467' },
          { id: 'b', textEn: '2,468', textVi: '2 468' },
          { id: 'c', textEn: '2,469', textVi: '2 469' },
          { id: 'd', textEn: '2,470', textVi: '2 470' },
        ],
        correctAnswer: { choiceId: 'b' },
        explanationEn: 'Adding 2 to 2,466 gives the next consecutive even number: 2,468.',
        explanationVi: 'Thêm 2 đơn vị vào 2 466 ta được số chẵn liên tiếp tiếp theo là 2 468.',
        points: 10,
      },
      {
        id: 'city-q9',
        zoneNumber: 3,
        orderInGame: 9,
        orderInZone: 3,
        mechanism: 'multi_select',
        badgeEn: 'Number Challenge · Multi-Select',
        badgeVi: 'Thử thách tìm số · Chọn nhiều số',
        promptEn: 'Select ALL ODD numbers that are GREATER than 500 from the cards below:',
        promptVi: 'Từ nhóm thẻ số dưới đây, hãy chọn TẤT CẢ các SỐ LẺ lớn hơn 500:',
        hintEn: 'First check if the number is > 500, then check if its last digit is 1, 3, 5, 7, or 9.',
        hintVi: 'Kiểm tra hai điều kiện: vừa phải lớn hơn 500, vừa có tận cùng là 1, 3, 5, 7 hoặc 9.',
        options: {
          choices: [
            { id: '489', label: '489' },
            { id: '513', label: '513' },
            { id: '640', label: '640' },
            { id: '725', label: '725' },
            { id: '812', label: '812' },
            { id: '901', label: '901' },
          ],
        },
        correctAnswer: { selectedIds: ['513', '725', '901'] },
        explanationEn:
          '513, 725, and 901 are all greater than 500 and end in odd digits (3, 5, 1). (489 is < 500; 640 and 812 are even).',
        explanationVi:
          'Các số thỏa mãn cả hai điều kiện là 513, 725 và 901 (489 bé hơn 500; 640 và 812 là số chẵn).',
        points: 10,
      },
    ],
  },

  // ==================== ZONE 4: THE EXPRESSION ACADEMY ====================
  {
    zoneNumber: 4,
    lessonRefVi: 'Bài 4. Biểu thức chứa chữ',
    lessonRefEn: 'Lesson 4. Expressions with Letters',
    nameVi: 'Học viện Biểu thức',
    nameEn: 'The Expression Academy',
    characterNameVi: 'Thầy Mèo Phép Thuật',
    characterNameEn: 'Wizard Cat Mentor',
    storyVi:
      'Tại Học viện Biểu thức, các chữ cái phép thuật đang bị xáo trộn khiến cỗ máy tri thức ngủ yên. Hãy giúp Thầy Mèo giải mã các biểu thức!',
    storyEn:
      'Inside the Expression Academy, magic letter blocks were mixed up and the knowledge orbs went dark. Help Wizard Cat solve the expressions!',
    missionVi: 'Giải mã 3 biểu thức chứa chữ để nhận Mảnh mật khẩu thứ tư – Expression Code.',
    missionEn: 'Decode 3 letter-expression puzzles to earn Password Shard #4 – Expression Code.',
    imageUrl: '/src/assets/images/zone4_expr_academy_1796822249098.jpg',
    mapPosition: { xPercent: 82, yPercent: 32 },
    rewardShard: CITY_SHARDS[3],
    questions: [
      {
        id: 'city-q10',
        zoneNumber: 4,
        orderInGame: 10,
        orderInZone: 1,
        mechanism: 'fill_number',
        badgeEn: 'Evaluate Letter · Fill In',
        badgeVi: 'Tìm giá trị của chữ · Điền số',
        promptEn:
          'Unlock the magic scroll! Calculate the value of the expression: a + 125 × 2 when a = 250.',
        promptVi:
          'Giải mã cuộn giấy phép thuật! Tính giá trị của biểu thức: a + 125 × 2 với a = 250.',
        hintEn: 'Substitute a = 250, then multiply first: 125 × 2 = 250, then add 250 + 250.',
        hintVi: 'Thay a = 250 vào biểu thức: 250 + 125 × 2. Tính phép nhân 125 × 2 trước rồi cộng với 250.',
        options: {
          placeholderEn: 'Enter expression value...',
          placeholderVi: 'Nhập giá trị biểu thức...',
        },
        correctAnswer: { acceptedNumbers: ['500'] },
        explanationEn: 'With a = 250: 250 + 125 × 2 = 250 + 250 = 500.',
        explanationVi: 'Với a = 250: 250 + 125 × 2 = 250 + 250 = 500.',
        points: 10,
      },
      {
        id: 'city-q11',
        zoneNumber: 4,
        orderInGame: 11,
        orderInZone: 2,
        mechanism: 'drag_slots',
        badgeEn: 'Complete Formula · Drag Tiles',
        badgeVi: 'Điền ký hiệu còn thiếu · Kéo thả',
        promptEn:
          'Complete the magic perimeter formula P of a rectangle with length a and width b (same unit): P = ( [Slot 1] + [Slot 2] ) × [Slot 3].',
        promptVi:
          'Kéo thả (hoặc chạm) chữ cái và số còn thiếu để hoàn thành công thức chu vi hình chữ nhật chiều dài a, chiều rộng b: P = ( [Ô 1] + [Ô 2] ) × [Ô 3].',
        hintEn: 'Rectangle perimeter equals (length + width) multiplied by 2.',
        hintVi: 'Chu vi hình chữ nhật bằng chiều dài cộng chiều rộng (cùng đơn vị đo) rồi nhân với 2.',
        options: {
          tiles: ['a', 'b', '2', '4'],
          slots: [
            { id: 'slot1', labelEn: 'Slot 1 (length)', labelVi: 'Ô 1 (chiều dài)' },
            { id: 'slot2', labelEn: 'Slot 2 (width)', labelVi: 'Ô 2 (chiều rộng)' },
            { id: 'slot3', labelEn: 'Slot 3 (multiplier)', labelVi: 'Ô 3 (nhân với)' },
          ],
        },
        correctAnswer: {
          slotValues: { slot1: 'a', slot2: 'b', slot3: '2' },
          commutativeFirstTwo: true,
        },
        explanationEn: 'The perimeter formula of a rectangle is P = (a + b) × 2.',
        explanationVi: 'Công thức tính chu vi hình chữ nhật là P = (a + b) × 2.',
        points: 10,
      },
      {
        id: 'city-q12',
        zoneNumber: 4,
        orderInGame: 12,
        orderInZone: 3,
        mechanism: 'matching',
        badgeEn: 'Activate Orbs · Matching',
        badgeVi: 'Kích hoạt phép thuật · Ghép cặp',
        promptEn:
          'Activate the magic crystal orbs! Given m = 20 and n = 5, match each expression with its correct value.',
        promptVi:
          'Kích hoạt các quả cầu phép thuật! Với m = 20 và n = 5, hãy nối mỗi biểu thức với giá trị tương ứng.',
        hintEn: 'Substitute m = 20 and n = 5 into +, −, ×, and ÷.',
        hintVi: 'Thay m = 20 và n = 5 vào từng phép tính cộng, trừ, nhân, chia.',
        options: {
          left: [
            { id: 'e1', textEn: 'm + n', textVi: 'm + n' },
            { id: 'e2', textEn: 'm − n', textVi: 'm − n' },
            { id: 'e3', textEn: 'm × n', textVi: 'm × n' },
            { id: 'e4', textEn: 'm ÷ n', textVi: 'm : n' },
          ],
          right: [
            { id: 'v1', textEn: '15', textVi: '15' },
            { id: 'v2', textEn: '100', textVi: '100' },
            { id: 'v3', textEn: '25', textVi: '25' },
            { id: 'v4', textEn: '4', textVi: '4' },
          ],
        },
        correctAnswer: {
          pairs: { e1: 'v3', e2: 'v1', e3: 'v2', e4: 'v4' },
        },
        explanationEn: '20 + 5 = 25; 20 − 5 = 15; 20 × 5 = 100; 20 ÷ 5 = 4.',
        explanationVi: '20 + 5 = 25; 20 − 5 = 15; 20 × 5 = 100; 20 : 5 = 4.',
        points: 10,
      },
    ],
  },

  // ==================== ZONE 5: THE MATH TREASURE ISLAND ====================
  {
    zoneNumber: 5,
    lessonRefVi: 'Bài 5. Giải bài toán có ba bước tính',
    lessonRefEn: 'Lesson 5. Three-Step Word Problems',
    nameVi: 'Đảo Kho báu Toán học',
    nameEn: 'The Math Treasure Island',
    characterNameVi: 'Chú Vẹt Thuyền Trưởng',
    characterNameEn: 'Captain Parrot',
    storyVi:
      'Con tàu đã cập bến Đảo Kho báu bí mật! Hãy giải mã các bài toán có ba bước tính cùng Chú Vẹt Thuyền Trưởng để mở rương kho báu cuối cùng!',
    storyEn:
      'Your ship has reached Treasure Island! Solve three-step word problems with Captain Parrot to unlock the final chest!',
    missionVi: 'Hoàn thành 3 thử thách đảo kho báu để nhận Mảnh mật khẩu thứ năm – Treasure Code.',
    missionEn: 'Solve 3 island challenges to earn Password Shard #5 – Treasure Code.',
    imageUrl: '/src/assets/images/zone5_treasure_island_1796822251295.jpg',
    mapPosition: { xPercent: 14, yPercent: 40 },
    rewardShard: CITY_SHARDS[4],
    questions: [
      {
        id: 'city-q13',
        zoneNumber: 5,
        orderInGame: 13,
        orderInZone: 1,
        mechanism: 'multiple_choice',
        badgeEn: 'Read Treasure Map · Step 1',
        badgeVi: 'Đọc bản đồ kho báu · Phân tích',
        promptEn:
          'Read the treasure map: "A ship brings 120 gold coins on Day 1, twice as many on Day 2, and 40 fewer coins on Day 3 than Day 2." What is the FIRST step to find the total coins in all 3 days?',
        promptVi:
          'Đọc kỹ bản đồ kho báu: "Ngày 1 tàu chở 120 đồng vàng, Ngày 2 chở gấp đôi Ngày 1, Ngày 3 chở ít hơn Ngày 2 là 40 đồng." Bước tính ĐẦU TIÊN để tìm tổng số đồng vàng cả 3 ngày là gì?',
        hintEn: 'We know Day 1 = 120. Day 3 depends on Day 2, so find Day 2 first!',
        hintVi: 'Đã biết Ngày 1 là 120 đồng. Để tìm Ngày 3 (ít hơn Ngày 2) thì trước tiên phải tìm số đồng vàng Ngày 2.',
        options: [
          {
            id: 'a',
            textEn: 'Find Day 2 coins: 120 × 2 = 240 (coins)',
            textVi: 'Tìm số đồng vàng Ngày 2: 120 × 2 = 240 (đồng)',
          },
          {
            id: 'b',
            textEn: 'Find Day 3 coins: 120 − 40 = 80 (coins)',
            textVi: 'Tìm số đồng vàng Ngày 3: 120 − 40 = 80 (đồng)',
          },
          {
            id: 'c',
            textEn: 'Multiply 120 × 3 = 360 (coins)',
            textVi: 'Lấy 120 × 3 = 360 (đồng)',
          },
          {
            id: 'd',
            textEn: 'Add 120 + 40 = 160 (coins)',
            textVi: 'Lấy 120 + 40 = 160 (đồng)',
          },
        ],
        correctAnswer: { choiceId: 'a' },
        explanationEn: 'Step 1 finds Day 2 coins: 120 × 2 = 240 coins.',
        explanationVi: 'Bước 1 tìm số đồng vàng Ngày 2 chở được: 120 × 2 = 240 (đồng).',
        points: 10,
      },
      {
        id: 'city-q14',
        zoneNumber: 5,
        orderInGame: 14,
        orderInZone: 2,
        mechanism: 'ordering',
        badgeEn: 'Order Journey · 3 Steps',
        badgeVi: 'Sắp xếp hành trình · 3 bước',
        promptEn:
          'Arrange the 3 solution steps in the exact order to solve: "An explorer finds 3 chests with 45 gems each, and 2 pouches with 25 gems each. How many gems in total?"',
        promptVi:
          'Kéo thả hoặc sắp xếp 3 bước tính theo đúng trình tự giải bài toán: "Nhà thám hiểm tìm được 3 rương, mỗi rương có 45 viên ngọc và 2 túi, mỗi túi có 25 viên ngọc. Hỏi có tất cả bao nhiêu viên ngọc?"',
        hintEn: 'Find gems in chests and pouches first, then add both totals together at the final step.',
        hintVi: 'Tính riêng số ngọc trong 3 rương và 2 túi trước, bước cuối cùng mới cộng tổng tất cả.',
        options: {
          directionLabelEn: 'Sequence: Step 1 → Step 2 → Step 3',
          directionLabelVi: 'Trình tự giải: Bước 1 → Bước 2 → Bước 3',
          items: [
            {
              id: 'st3',
              label: 'Tổng số viên ngọc: 135 + 50 = 185 (viên) · Total gems: 135 + 50 = 185',
            },
            {
              id: 'st1',
              label: 'Số ngọc trong 3 rương: 45 × 3 = 135 (viên) · Gems in 3 chests: 45 × 3 = 135',
            },
            {
              id: 'st2',
              label: 'Số ngọc trong 2 túi: 25 × 2 = 50 (viên) · Gems in 2 pouches: 25 × 2 = 50',
            },
          ],
        },
        correctAnswer: { orderedIds: ['st1', 'st2', 'st3'] },
        explanationEn: 'Step 1: 45×3=135; Step 2: 25×2=50; Step 3: 135+50=185 gems.',
        explanationVi: 'Bước 1: 45 × 3 = 135; Bước 2: 25 × 2 = 50; Bước 3: 135 + 50 = 185 (viên ngọc).',
        points: 10,
      },
      {
        id: 'city-q15',
        zoneNumber: 5,
        orderInGame: 15,
        orderInZone: 3,
        mechanism: 'multiple_choice',
        badgeEn: 'Open Treasure Chest · 3-Step Problem',
        badgeVi: 'Mở rương kho báu · Toán 3 bước',
        promptEn:
          'Final Island Lock! A treasure chest holds 150 silver coins. Squad A adds twice that amount (150 × 2) of coins, then uses 85 coins to light the lighthouse. How many silver coins remain?',
        promptVi:
          'Mở rương kho báu cuối cùng! Trong rương có 150 đồng bạc. Đội A bỏ thêm vào rương số đồng bạc gấp 2 lần số ban đầu, sau đó lấy ra 85 đồng bạc để thắp sáng hải đăng. Hỏi trong rương còn lại bao nhiêu đồng bạc?',
        hintEn:
          'Step 1: Coins added = 150 × 2 = 300. Step 2: Total before lighthouse = 150 + 300. Step 3: Subtract 85.',
        hintVi:
          'Bước 1: Số đồng thêm vào = 150 × 2 = 300. Bước 2: Tổng số đồng = 150 + 300 = 450. Bước 3: Lấy 450 − 85.',
        options: [
          { id: 'a', textEn: '215 silver coins', textVi: '215 đồng bạc' },
          { id: 'b', textEn: '365 silver coins', textVi: '365 đồng bạc' },
          { id: 'c', textEn: '450 silver coins', textVi: '450 đồng bạc' },
          { id: 'd', textEn: '535 silver coins', textVi: '535 đồng bạc' },
        ],
        correctAnswer: { choiceId: 'b' },
        explanationEn: '150 × 2 = 300 added; 150 + 300 = 450 total; 450 − 85 = 365 silver coins left.',
        explanationVi: 'Thêm vào: 150 × 2 = 300; Tổng: 150 + 300 = 450; Còn lại: 450 − 85 = 365 đồng bạc.',
        points: 10,
      },
    ],
  },
];

function normalizeNumberString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .trim()
    .replace(/[\s,_]/g, '')
    .replace(/(?<=\d)\.(?=\d{3}(\D|$))/g, '');
}

export function findGameQuestionById(questionId: string): GameQuestionServer | null {
  for (const z of CITY_ZONES) {
    const found = z.questions.find((q) => q.id === questionId);
    if (found) return found;
  }
  return null;
}

export function gradeGameQuestion(
  question: GameQuestionServer,
  studentAnswer: any
): { isCorrect: boolean; inputErrorVi?: string; inputErrorEn?: string } {
  if (!studentAnswer) return { isCorrect: false };
  const mech: GameQuestionMechanism = question.mechanism;
  const correct = question.correctAnswer;

  switch (mech) {
    case 'fill_number': {
      const rawAccepted = (correct.acceptedNumbers || []) as string[];
      const allowFlex = rawAccepted.some((n) => /[.-]/.test(String(n)));
      const parsed = parseStrictWholeNumber(studentAnswer.value, allowFlex);
      if (!parsed.valid) {
        return {
          isCorrect: false,
          inputErrorVi: parsed.errorVi,
          inputErrorEn: parsed.errorEn,
        };
      }
      const accepted = rawAccepted.map(normalizeNumberString);
      return { isCorrect: accepted.includes(parsed.normalized) };
    }

    case 'multiple_choice': {
      return { isCorrect: studentAnswer.choiceId === correct.choiceId };
    }

    case 'ordering': {
      const expected = (correct.orderedIds || []) as string[];
      const actual = Array.isArray(studentAnswer.orderedIds) ? studentAnswer.orderedIds : [];
      return {
        isCorrect:
          expected.length === actual.length &&
          expected.every((id, idx) => actual[idx] === id),
      };
    }

    case 'matching': {
      const expected = (correct.pairs || {}) as Record<string, string>;
      const actual = (studentAnswer.pairs || {}) as Record<string, string>;
      const keys = Object.keys(expected);
      return {
        isCorrect: keys.length > 0 && keys.every((k) => actual[k] === expected[k]),
      };
    }

    case 'find_error': {
      return {
        isCorrect:
          studentAnswer.errorStepId === correct.errorStepId &&
          studentAnswer.correctionId === correct.correctionId,
      };
    }

    case 'drag_buckets': {
      const expectedBuckets = (correct.bucketItems || {}) as Record<string, string[]>;
      const actualBuckets = (studentAnswer.bucketItems || {}) as Record<string, string[]>;
      const keys = Object.keys(expectedBuckets);
      for (const k of keys) {
        const expSet = new Set((expectedBuckets[k] || []).map(normalizeNumberString));
        const actArr = (actualBuckets[k] || []).map(normalizeNumberString);
        const actSet = new Set(actArr);
        if (expSet.size !== actSet.size || actArr.length !== expSet.size) {
          return { isCorrect: false };
        }
        for (const item of expSet) {
          if (!actSet.has(item)) return { isCorrect: false };
        }
      }
      return { isCorrect: true };
    }

    case 'drag_slots': {
      const actual = (studentAnswer.slotValues || {}) as Record<string, string>;
      const expected = (correct.slotValues || {}) as Record<string, string>;
      if (correct.commutativeFirstTwo) {
        const s1 = String(actual.slot1 || '').trim().toLowerCase();
        const s2 = String(actual.slot2 || '').trim().toLowerCase();
        const s3 = String(actual.slot3 || '').trim().toLowerCase();
        const firstTwoOk = (s1 === 'a' && s2 === 'b') || (s1 === 'b' && s2 === 'a');
        return { isCorrect: firstTwoOk && s3 === String(expected.slot3).toLowerCase() };
      }
      const keys = Object.keys(expected);
      return {
        isCorrect: keys.every(
          (k) => String(actual[k] || '').trim().toLowerCase() === String(expected[k]).toLowerCase()
        ),
      };
    }

    case 'multi_select': {
      const expectedSet = new Set((correct.selectedIds || []).map(String));
      const actualArr = Array.isArray(studentAnswer.selectedIds)
        ? studentAnswer.selectedIds.map(String)
        : [];
      const actualSet = new Set(actualArr);
      if (expectedSet.size !== actualSet.size || actualArr.length !== expectedSet.size) {
        return { isCorrect: false };
      }
      for (const id of expectedSet) {
        if (!actualSet.has(id)) return { isCorrect: false };
      }
      return { isCorrect: true };
    }

    default:
      return { isCorrect: false };
  }
}

export function buildGameClientDefinition(): GamePayloadResponse['game'] {
  return {
    ...CITY_GAME_META,
    shards: CITY_SHARDS,
    zones: CITY_ZONES.map((z) => ({
      zoneNumber: z.zoneNumber,
      lessonRefVi: z.lessonRefVi,
      lessonRefEn: z.lessonRefEn,
      nameVi: z.nameVi,
      nameEn: z.nameEn,
      characterNameVi: z.characterNameVi,
      characterNameEn: z.characterNameEn,
      storyVi: z.storyVi,
      storyEn: z.storyEn,
      missionVi: z.missionVi,
      missionEn: z.missionEn,
      imageUrl: z.imageUrl,
      mapPosition: z.mapPosition,
      rewardShard: z.rewardShard,
      questions: z.questions.map((q) => ({
        id: q.id,
        zoneNumber: q.zoneNumber,
        orderInGame: q.orderInGame,
        orderInZone: q.orderInZone,
        mechanism: q.mechanism,
        badgeEn: q.badgeEn,
        badgeVi: q.badgeVi,
        promptEn: q.promptEn,
        promptVi: q.promptVi,
        hintEn: q.hintEn,
        hintVi: q.hintVi,
        options: q.options,
        points: q.points,
      })),
    })),
  };
}
