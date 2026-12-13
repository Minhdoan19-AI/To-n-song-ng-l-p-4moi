import type {
  NumberExpressBadgeTier,
  NumberExpressGameDefinition,
  NumberExpressProgressRecord,
  NumberExpressStageDef,
  NumberExpressStageId,
  NumberExpressTaskClient,
} from '../src/types.ts';
import { parseStrictWholeNumber } from './grading.ts';

function normalizeNumberString(val: unknown): string {
  return String(val ?? '').trim().replace(/[\s,.]/g, '');
}

export const NUMBER_EXPRESS_GAME_ID = 'number-express-topic-3' as const;

export const NUMBER_EXPRESS_STAGE_ORDER: NumberExpressStageId[] = [
  'sys-1',
  'sys-2',
  'sys-3',
  'sys-4',
  'sys-5',
  'sys-6',
  'grand-challenge',
];

export const NUMBER_EXPRESS_META = {
  id: NUMBER_EXPRESS_GAME_ID,
  titleVi: 'NUMBER EXPRESS – CHUYẾN TÀU SIÊU TỐC',
  titleEn: 'THE GREAT NUMBER EXPRESS',
  subtitleVi: 'Chủ đề 3: Số có nhiều chữ số (6 Hệ thống vận hành & Thử thách cuối)',
  subtitleEn: 'Topic 3: Multi-Digit Numbers (6 Train Systems & Grand Challenge)',
  descriptionVi:
    'Trở thành Trưởng ban Điều hành cùng trợ lý AI Numi khôi phục 6 hệ thống vận hành của đoàn tàu siêu tốc Number Express, đưa hàng triệu hành khách đến Nhà ga Trung tâm dự Đại hội Những Con Số!',
  descriptionEn:
    'Become Chief Operator alongside AI guide Numi! Restore all 6 Number Express train systems—from six-digit engine startup to natural number schedules—and complete the Grand Central Arrival Challenge.',
  backgroundImageUrl: '/src/assets/images/number_express_cover_1796979158320.jpg',
  controlRoomImageUrl: '/src/assets/images/number_express_control_room_1796979158988.jpg',
  numiAvatarUrl: '/src/assets/images/number_express_numi_1796979157811.jpg',
  grandStationImageUrl: '/src/assets/images/number_express_grand_station_1796979158743.jpg',
  totalZones: 7,
  totalQuestions: 21,
  maxScore: 540, // 21*10 + 6*30 + 50 + 100
};

interface InternalTaskDef extends NumberExpressTaskClient {
  answer: any;
  explanationVi: string;
  explanationEn: string;
  successVi: string;
  successEn: string;
  failHintVi?: string;
  failHintEn?: string;
}

interface InternalStageDef extends Omit<NumberExpressStageDef, 'tasks'> {
  tasks: InternalTaskDef[];
}

const INTERNAL_STAGES: InternalStageDef[] = [
  // ==================== SYSTEM 1: ENGINE STARTUP SYSTEM (Lesson 1) ====================
  {
    id: 'sys-1',
    orderNum: 1,
    lessonRefVi: 'Bài 1: Số có sáu chữ số. Số 1 000 000',
    lessonRefEn: 'Lesson 1: Six-Digit Numbers & 1,000,000',
    nameVi: 'Hệ thống 1: Khởi động đầu máy',
    nameEn: 'System 1: Engine Startup System',
    subtitleVi: 'Lắp ráp bảng số 6 chữ số & nạp năng lượng 1 000 000 kW',
    subtitleEn: 'Assemble 6-digit ignition panels & charge 1,000,000 kW boost',
    storyVi:
      'Đầu máy Number Express chưa thể khởi động vì bảng mã điện tử 6 chữ số bị xáo trộn. Hãy lắp ráp lại dữ liệu khởi động và nạp đúng mức 1 000 000 kW!',
    storyEn:
      'The Number Express locomotive cannot start because its 6-digit console codes are scrambled. Rebuild the ignition digits and charge the engine to 1,000,000 kW!',
    howToVi:
      'Kéo thả thẻ chữ số vào khe, nhập giá trị mạch điện tử và chọn gói tăng áp thích hợp rồi bấm Kiểm tra.',
    howToEn:
      'Drag or tap digit cards into slots, enter the highlighted circuit value, and choose the right booster pack.',
    completionConditionVi: 'Hoàn thành 3 nhiệm vụ khởi động đầu máy (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 engine startup tasks (+30 bonus points).',
    rewardTitleVi: 'Đầu máy đã chuyển bánh!',
    rewardTitleEn: 'Locomotive Ignited & Rolling!',
    rewardMessageVi:
      'Đèn pha đầu máy bật sáng, động cơ 1 000 000 kW đã đạt công suất chuẩn! Number Express chính thức rời ga!',
    rewardMessageEn:
      'Headlights are blazing and the 1,000,000 kW turbine is online! The Number Express has departed the station!',
    bonusPoints: 30,
    carColor: 'sky',
    backgroundImageUrl: '/src/assets/images/nx_sys1_engine_1796980859576.jpg',
    tasks: [
      {
        id: 'nx-s1-t1',
        stage: 'sys-1',
        orderInStage: 1,
        type: 'digit_assembler',
        badgeVi: 'Thao tác 1 · Lắp ráp bảng mã',
        badgeEn: 'Task 1 · Code Assembler',
        titleVi: 'Lắp ráp mật mã khởi động 6 chữ số',
        titleEn: 'Assemble the 6-Digit Ignition Code',
        promptVi:
          'Kéo thả (hoặc chạm) các thẻ chữ số vào 6 khe từ Trăm nghìn đến Đơn vị để tạo thành mã khởi động: "Sáu trăm hai mươi tư nghìn không trăm linh tám".',
        promptEn:
          'Drag (or tap) digit cards into the 6 engine slots from Hundred Thousands to Ones to build: "Six hundred twenty-four thousand and eight".',
        hintVi:
          '6 trăm nghìn, 2 chục nghìn, 4 nghìn, 0 trăm, 0 chục và 8 đơn vị. Đừng quên hai chữ số 0 ở hàng trăm và hàng chục nhé!',
        hintEn:
          '6 hundred-thousands, 2 ten-thousands, 4 thousands, 0 hundreds, 0 tens, and 8 ones.',
        points: 10,
        config: {
          tiles: ['6', '2', '4', '0', '0', '8', '5', '9'],
          slots: [
            { id: 'ht', labelVi: 'Trăm nghìn', labelEn: 'H.Thous' },
            { id: 'tt', labelVi: 'Chục nghìn', labelEn: 'T.Thous' },
            { id: 'th', labelVi: 'Nghìn', labelEn: 'Thous' },
            { id: 'h', labelVi: 'Trăm', labelEn: 'Hund' },
            { id: 't', labelVi: 'Chục', labelEn: 'Tens' },
            { id: 'o', labelVi: 'Đơn vị', labelEn: 'Ones' },
          ],
        },
        answer: {
          slotValues: { ht: '6', tt: '2', th: '4', h: '0', t: '0', o: '8' },
        },
        explanationVi:
          '"Sáu trăm hai mươi tư nghìn không trăm linh tám" viết là 624 008 (gồm 6 trăm nghìn, 2 chục nghìn, 4 nghìn, 0 trăm, 0 chục, 8 đơn vị).',
        explanationEn:
          '"Six hundred twenty-four thousand and eight" is written 624,008 (6 hundred-thousands, 2 ten-thousands, 4 thousands, 0 hundreds, 0 tens, 8 ones).',
        successVi: 'Bảng mã 624 008 đã khớp! Mạch điều khiển đầu máy vừa sáng đèn!',
        successEn: 'Code 624,008 locked in! The ignition circuit just lit up!',
      },
      {
        id: 'nx-s1-t2',
        stage: 'sys-1',
        orderInStage: 2,
        type: 'digit_value_input',
        badgeVi: 'Thao tác 2 · Van nhiên liệu',
        badgeEn: 'Task 2 · Fuel Valve Value',
        titleVi: 'Xác định giá trị mạch chữ số sáng đèn',
        titleEn: 'Determine the Glowing Digit Value',
        promptVi:
          'Trên đồng hồ công suất hiển thị số 839 415. Chữ số 3 được đánh dấu màu hổ phách đang đứng ở hàng nào và có giá trị bằng bao nhiêu?',
        promptEn:
          'The engine gauge displays 839,415. What is the place value of the highlighted amber digit 3?',
        hintVi:
          'Đếm từ phải sang trái: 5 (đơn vị), 1 (chục), 4 (trăm), 9 (nghìn), 3 (chục nghìn). Vậy 3 chục nghìn bằng bao nhiêu?',
        hintEn:
          'Count from right to left: 5 (ones), 1 (tens), 4 (hundreds), 9 (thousands), 3 (ten thousands).',
        points: 10,
        config: {
          digits: [
            { digit: '8', placeVi: 'Trăm nghìn', placeEn: 'Hundred Thous.', highlight: false },
            { digit: '3', placeVi: 'Chục nghìn', placeEn: 'Ten Thous.', highlight: true },
            { digit: '9', placeVi: 'Nghìn', placeEn: 'Thousands', highlight: false },
            { digit: '4', placeVi: 'Trăm', placeEn: 'Hundreds', highlight: false },
            { digit: '1', placeVi: 'Chục', placeEn: 'Tens', highlight: false },
            { digit: '5', placeVi: 'Đơn vị', placeEn: 'Ones', highlight: false },
          ],
          unitVi: 'đơn vị năng lượng',
          unitEn: 'energy units',
        },
        answer: { acceptedNumbers: ['30000'] },
        explanationVi:
          'Trong số 839 415, chữ số 3 đứng ở hàng chục nghìn nên có giá trị là 30 000.',
        explanationEn:
          'In 839,415, the digit 3 is in the ten thousands place, so its value is 30,000.',
        successVi: 'Chính xác! Giá trị 30 000 đã mở van nhiên liệu chính!',
        successEn: 'Correct! Value 30,000 opened the main fuel valve!',
      },
      {
        id: 'nx-s1-t3',
        stage: 'sys-1',
        orderInStage: 3,
        type: 'million_booster',
        badgeVi: 'Thao tác 3 · Kích hoạt 1 000 000',
        badgeEn: 'Task 3 · 1,000,000 Turbine Boost',
        titleVi: 'Đạt mốc năng lượng 1 000 000 kW',
        titleEn: 'Reach 1,000,000 kW Power Level',
        promptVi:
          'Đồng hồ tua-bin đang ở mức 999 990 kW. Hãy chọn gói pin nạp vừa đủ để đạt đúng 1 000 000 kW và cho biết 1 000 000 bằng bao nhiêu trăm nghìn.',
        promptEn:
          'The turbine meter reads 999,990 kW. Pick the booster pack needed to hit 1,000,000 kW, then enter how many hundred-thousands equal 1,000,000.',
        hintVi:
          '999 990 + 10 = 1 000 000. Và 10 trăm nghìn ghép lại thành 1 triệu (1 000 000).',
        hintEn:
          '999,990 + 10 = 1,000,000. Also, 10 hundred-thousands make 1,000,000.',
        points: 10,
        config: {
          currentPower: 999990,
          targetPower: 1000000,
          packs: [
            { id: 'p1', addValue: 1, labelVi: '+1 kW', labelEn: '+1 kW' },
            { id: 'p10', addValue: 10, labelVi: '+10 kW', labelEn: '+10 kW' },
            { id: 'p100', addValue: 100, labelVi: '+100 kW', labelEn: '+100 kW' },
            { id: 'p1000', addValue: 1000, labelVi: '+1 000 kW', labelEn: '+1,000 kW' },
          ],
          questionVi: '1 000 000 bằng bao nhiêu trăm nghìn?',
          questionEn: 'How many hundred-thousands equal 1,000,000?',
        },
        answer: { packId: 'p10', hundredThousandsCount: '10' },
        explanationVi:
          '999 990 + 10 = 1 000 000. Một triệu (1 000 000) gồm 10 trăm nghìn.',
        explanationEn:
          '999,990 + 10 = 1,000,000. One million (1,000,000) equals 10 hundred-thousands.',
        successVi: 'Tua-bin đạt chuẩn 1 000 000 kW! Đầu máy sẵn sàng tăng tốc!',
        successEn: 'Turbine hit 1,000,000 kW! Locomotive ready for launch!',
      },
    ],
  },

  // ==================== SYSTEM 2: DATA ANALYSIS CENTER (Lesson 2) ====================
  {
    id: 'sys-2',
    orderNum: 2,
    lessonRefVi: 'Bài 2: Hàng và lớp',
    lessonRefEn: 'Lesson 2: Places and Periods',
    nameVi: 'Hệ thống 2: Trung tâm phân tích dữ liệu',
    nameEn: 'System 2: Data Analysis Center',
    subtitleVi: 'Bảng hàng và lớp tương tác (Lớp triệu · Lớp nghìn · Lớp đơn vị)',
    subtitleEn: 'Interactive Period & Place Table (Millions · Thousands · Ones)',
    storyVi:
      'Bảng phân tích số liệu hành khách và thiết bị tại trung tâm bị xáo trộn. Hãy đưa từng chữ số vào đúng hàng và đúng lớp trên bảng tương tác 9 cột!',
    storyEn:
      'The passenger and equipment analysis board at the Data Center got scrambled. Route every digit into its exact place and period on the 9-column chart!',
    howToVi:
      'Chạm vào các ô trong bảng hàng và lớp để xem màu lớp, tên hàng và giá trị chữ số; kéo thả hoặc chạm chọn ô đúng.',
    howToEn:
      'Tap cells in the 9-column Period & Place table to inspect colors, place names, and values; drag digits or tap cells as requested.',
    completionConditionVi: 'Hoàn thành cả 3 nhiệm vụ phân tích hàng và lớp (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 place-and-period tasks (+30 bonus points).',
    rewardTitleVi: 'Trung tâm dữ liệu đã đồng bộ!',
    rewardTitleEn: 'Data Analysis Center Synchronized!',
    rewardMessageVi:
      'Ba lớp số liệu đã sáng màu phân biệt rõ ràng! Toa phân tích dữ liệu vừa kết nối hoàn hảo với đầu máy!',
    rewardMessageEn:
      'All three number periods are glowing cleanly! The Data Analysis car just linked up with the engine!',
    bonusPoints: 30,
    carColor: 'violet',
    backgroundImageUrl: '/src/assets/images/nx_sys2_data_center_1796980860808.jpg',
    tasks: [
      {
        id: 'nx-s2-t1',
        stage: 'sys-2',
        orderInStage: 1,
        type: 'place_period_board',
        badgeVi: 'Thao tác 1 · Điền bảng hàng và lớp',
        badgeEn: 'Task 1 · Period & Place Board',
        titleVi: 'Phân bổ số hành khách 25 408 710 vào bảng 3 lớp',
        titleEn: 'Route 25,408,710 Passengers into the Place-Value Table',
        promptVi:
          'Kéo thả (hoặc chạm) các thẻ chữ số vào 8 ô trống của Bảng hàng và lớp để biểu diễn số hành khách: 25 408 710 (ô Trăm triệu để trống).',
        promptEn:
          'Drag (or tap) digit cards into the 8 active slots of the Period & Place table to represent 25,408,710 passengers (Hundred Millions stays blank).',
        hintVi:
          'Lớp triệu có 25 (2 chục triệu, 5 triệu); Lớp nghìn có 408 (4 trăm nghìn, 0 chục nghìn, 8 nghìn); Lớp đơn vị có 710 (7 trăm, 1 chục, 0 đơn vị).',
        hintEn:
          'Millions period: 25 (2 ten-millions, 5 millions); Thousands: 408; Ones: 710.',
        points: 10,
        config: {
          tiles: ['0', '1', '2', '4', '5', '7', '8'],
          lockedColumnId: 'hm',
          columns: [
            { id: 'hm', period: 'millions', placeVi: 'Trăm triệu', placeEn: 'H.Mill', lockedValue: '—' },
            { id: 'tm', period: 'millions', placeVi: 'Chục triệu', placeEn: 'T.Mill' },
            { id: 'm', period: 'millions', placeVi: 'Triệu', placeEn: 'Millions' },
            { id: 'ht', period: 'thousands', placeVi: 'Trăm nghìn', placeEn: 'H.Thous' },
            { id: 'tt', period: 'thousands', placeVi: 'Chục nghìn', placeEn: 'T.Thous' },
            { id: 'th', period: 'thousands', placeVi: 'Nghìn', placeEn: 'Thous' },
            { id: 'h', period: 'ones', placeVi: 'Trăm', placeEn: 'Hund' },
            { id: 't', period: 'ones', placeVi: 'Chục', placeEn: 'Tens' },
            { id: 'o', period: 'ones', placeVi: 'Đơn vị', placeEn: 'Ones' },
          ],
        },
        answer: {
          slotValues: {
            tm: '2',
            m: '5',
            ht: '4',
            tt: '0',
            th: '8',
            h: '7',
            t: '1',
            o: '0',
          },
        },
        explanationVi:
          'Số 25 408 710 gồm: 2 chục triệu, 5 triệu (Lớp triệu); 4 trăm nghìn, 0 chục nghìn, 8 nghìn (Lớp nghìn); 7 trăm, 1 chục, 0 đơn vị (Lớp đơn vị).',
        explanationEn:
          '25,408,710 has 2 ten-millions, 5 millions (Millions); 4 hundred-thousands, 0 ten-thousands, 8 thousands (Thousands); 7 hundreds, 1 ten, 0 ones (Ones).',
        successVi: 'Tuyệt vời! Toàn bộ 8 cột số liệu hành khách đã vào đúng hàng và lớp!',
        successEn: 'Awesome! All 8 passenger digits are in their exact place and period!',
      },
      {
        id: 'nx-s2-t2',
        stage: 'sys-2',
        orderInStage: 2,
        type: 'table_cell_inspector',
        badgeVi: 'Thao tác 2 · Truy vấn hàng & lớp',
        badgeEn: 'Task 2 · Place & Period Scanner',
        titleVi: 'Xác định chữ số hàng chục triệu và lớp của chữ số 6',
        titleEn: 'Inspect Ten Millions Digit & Period of Digit 6',
        promptVi:
          'Quan sát số thiết bị 147 620 935 trên bảng hàng và lớp: (1) Chạm trực tiếp vào ô thuộc HÀNG CHỤC TRIỆU; (2) Chọn tên LỚP chứa chữ số 6.',
        promptEn:
          'Look at 147,620,935 in the table: (1) Tap the cell in the TEN MILLIONS place; (2) Choose which PERIOD contains digit 6.',
        hintVi:
          'Nhóm đầu tiên (147) thuộc Lớp triệu; chữ số đứng giữa nhóm này là hàng chục triệu. Nhóm giữa (620) thuộc Lớp nghìn.',
        hintEn:
          'The leftmost 3 digits (147) are the Millions period; the middle digit is Ten Millions. The middle group (620) is the Thousands period.',
        points: 10,
        config: {
          cells: [
            { id: 'hm', digit: '1', period: 'millions', placeVi: 'Trăm triệu', placeEn: 'H.Mill' },
            { id: 'tm', digit: '4', period: 'millions', placeVi: 'Chục triệu', placeEn: 'T.Mill' },
            { id: 'm', digit: '7', period: 'millions', placeVi: 'Triệu', placeEn: 'Millions' },
            { id: 'ht', digit: '6', period: 'thousands', placeVi: 'Trăm nghìn', placeEn: 'H.Thous' },
            { id: 'tt', digit: '2', period: 'thousands', placeVi: 'Chục nghìn', placeEn: 'T.Thous' },
            { id: 'th', digit: '0', period: 'thousands', placeVi: 'Nghìn', placeEn: 'Thous' },
            { id: 'h', digit: '9', period: 'ones', placeVi: 'Trăm', placeEn: 'Hund' },
            { id: 't', digit: '3', period: 'ones', placeVi: 'Chục', placeEn: 'Tens' },
            { id: 'o', digit: '5', period: 'ones', placeVi: 'Đơn vị', placeEn: 'Ones' },
          ],
          periodChoices: [
            { id: 'millions', labelVi: 'Lớp triệu', labelEn: 'Millions period' },
            { id: 'thousands', labelVi: 'Lớp nghìn', labelEn: 'Thousands period' },
            { id: 'ones', labelVi: 'Lớp đơn vị', labelEn: 'Ones period' },
          ],
        },
        answer: { cellId: 'tm', periodId: 'thousands' },
        explanationVi:
          'Trong số 147 620 935, chữ số 4 đứng ở hàng chục triệu (giá trị 40 000 000), còn chữ số 6 đứng ở hàng trăm nghìn thuộc Lớp nghìn.',
        explanationEn:
          'In 147,620,935, digit 4 is in the Ten Millions place (40,000,000), and digit 6 is in the Hundred Thousands place inside the Thousands period.',
        successVi: 'Chuẩn xác! Máy quét hàng và lớp đã đánh dấu đúng vị trí 4 và lớp nghìn!',
        successEn: 'Spot on! Scanner locked digit 4 (Ten Millions) and the Thousands period!',
      },
      {
        id: 'nx-s2-t3',
        stage: 'sys-2',
        orderInStage: 3,
        type: 'manifest_audit',
        badgeVi: 'Thao tác 3 · Kiểm định bảng dữ liệu',
        badgeEn: 'Task 3 · Manifest Table Audit',
        titleVi: 'Chọn bảng phân tích đúng cho số 9 305 480',
        titleEn: 'Select the Accurate Breakdown Table for 9,305,480',
        promptVi:
          'Có 3 bảng phân tích số kiện hàng 9 305 480 gửi từ kho trung tâm, nhưng 2 bảng đã xếp sai vị trí chữ số 0. Hãy chọn BẢNG ĐÚNG.',
        promptEn:
          'Three cargo breakdown boards claim to show 9,305,480 parcels, but two misplaced the zeros. Select the ONE accurate table.',
        hintVi:
          '9 305 480 có: 9 triệu, 3 trăm nghìn, 0 chục nghìn, 5 nghìn, 4 trăm, 8 chục, 0 đơn vị.',
        hintEn:
          '9,305,480 has 9 millions, 3 hundred-thousands, 0 ten-thousands, 5 thousands, 4 hundreds, 8 tens, 0 ones.',
        points: 10,
        config: {
          targetNumber: '9 305 480',
          boards: [
            {
              id: 'b1',
              labelVi: 'Bảng A',
              labelEn: 'Board A',
              digits: { m: '9', ht: '0', tt: '3', th: '5', h: '4', t: '8', o: '0' },
            },
            {
              id: 'b2',
              labelVi: 'Bảng B',
              labelEn: 'Board B',
              digits: { m: '9', ht: '3', tt: '0', th: '5', h: '4', t: '8', o: '0' },
            },
            {
              id: 'b3',
              labelVi: 'Bảng C',
              labelEn: 'Board C',
              digits: { m: '9', ht: '3', tt: '5', th: '0', h: '4', t: '0', o: '8' },
            },
          ],
        },
        answer: { boardId: 'b2' },
        explanationVi:
          'Bảng B đúng vì Lớp nghìn là 305 (3 trăm nghìn, 0 chục nghìn, 5 nghìn) và Lớp đơn vị là 480 (4 trăm, 8 chục, 0 đơn vị).',
        explanationEn:
          'Board B is correct: Thousands period is 305 (3 hundred-thousands, 0 ten-thousands, 5 thousands) and Ones period is 480.',
        successVi: 'Bảng B chuẩn xác! Hệ thống phân tích hàng và lớp vừa chuyển sang trạng thái xanh!',
        successEn: 'Board B verified! Data Analysis Center is now fully green!',
      },
    ],
  },

  // ==================== SYSTEM 3: GLOBAL NUMBER DATA CENTER (Lesson 3) ====================
  {
    id: 'sys-3',
    orderNum: 3,
    lessonRefVi: 'Bài 3: Các số trong phạm vi lớp triệu',
    lessonRefEn: 'Lesson 3: Numbers in the Millions Period',
    nameVi: 'Hệ thống 3: Màn hình dữ liệu toàn cầu',
    nameEn: 'System 3: Global Number Data Center',
    subtitleVi: 'Giải mã bản tin dân số & sản lượng hàng triệu của các thành phố',
    subtitleEn: 'Decode city passenger & production telemetry in the millions',
    storyVi:
      'Number Express nhận bản tin thống kê từ các thành phố đối tác. Hãy giải mã cách đọc, nối đúng mã trạm và sửa màn hình hiển thị bị sai!',
    storyEn:
      'Partner cities are beaming millions-scale passenger feeds to our Global Data Center. Decode the readings, link station monitors, and catch a glitched display!',
    howToVi:
      'Nhập số đúng chuẩn từ bản tin chữ, nối các cặp trạm tương ứng và chọn màn hình bị lỗi để sửa.',
    howToEn:
      'Type numbers from word broadcasts, pair city monitors with numeric codes, and fix the corrupted telemetry screen.',
    completionConditionVi: 'Hoàn thành 3 nhiệm vụ dữ liệu lớp triệu (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 millions-period tasks (+30 bonus points).',
    rewardTitleVi: 'Dữ liệu toàn cầu đã đồng bộ!',
    rewardTitleEn: 'Global Telemetry Synchronized!',
    rewardMessageVi:
      'Màn hình toàn cầu hiển thị rõ ràng từng nhóm 3 chữ số theo ba màu lớp! Đoàn tàu sẵn sàng sang Hệ thống Dự báo!',
    rewardMessageEn:
      'Global screens now glow with crisp three-digit periods! Train accelerating toward Prediction Control!',
    bonusPoints: 30,
    carColor: 'indigo',
    backgroundImageUrl: '/src/assets/images/nx_sys3_global_screens_1796980861959.jpg',
    tasks: [
      {
        id: 'nx-s3-t1',
        stage: 'sys-3',
        orderInStage: 1,
        type: 'period_decoder',
        badgeVi: 'Thao tác 1 · Giải mã điện báo',
        badgeEn: 'Task 1 · City Broadcast Decoder',
        titleVi: 'Nhập số dân từ bản tin Thành phố Cảng',
        titleEn: 'Decode Port City Population Broadcast',
        promptVi:
          'Bản tin Thành phố Cảng gửi về: "Bảy mươi hai triệu không trăm ba mươi lăm nghìn bốn trăm linh một". Hãy nhập đúng con số lên màn hình toàn cầu.',
        promptEn:
          'Port City broadcast: "Seventy-two million, thirty-five thousand, four hundred and one". Enter the exact number on the global monitor.',
        hintVi:
          'Tách thành 3 lớp: Lớp triệu là 72; Lớp nghìn là 035; Lớp đơn vị là 401.',
        hintEn:
          'Split into 3 periods: Millions = 72; Thousands = 035; Ones = 401.',
        points: 10,
        config: {
          stationLabelVi: 'Bản tin Thành phố Cảng',
          stationLabelEn: 'Port City Telemetry Feed',
          broadcastVi: 'Bảy mươi hai triệu không trăm ba mươi lăm nghìn bốn trăm linh một',
          broadcastEn: 'Seventy-two million, thirty-five thousand, four hundred and one',
          placeholderVi: 'Ví dụ: 72 035 401 hoặc 72035401',
          placeholderEn: 'e.g. 72,035,401 or 72035401',
        },
        answer: { acceptedNumbers: ['72035401'] },
        explanationVi:
          'Lớp triệu = 72, Lớp nghìn = 035, Lớp đơn vị = 401 → Viết là 72 035 401.',
        explanationEn:
          'Millions = 72, Thousands = 035, Ones = 401 → Written as 72,035,401.',
        successVi: 'Đã giải mã 72 035 401! Màn hình Thành phố Cảng tách màu 3 lớp chuẩn xác!',
        successEn: 'Decoded 72,035,401! Port City feed is crystal clear!',
      },
      {
        id: 'nx-s3-t2',
        stage: 'sys-3',
        orderInStage: 2,
        type: 'station_match',
        badgeVi: 'Thao tác 2 · Nối trạm phát sóng',
        badgeEn: 'Task 2 · Link Station Monitors',
        titleVi: 'Ghép 4 bản tin nhà ga với mã số lớp triệu',
        titleEn: 'Link 4 Station Readouts to Their Numbers',
        promptVi:
          'Chạm một bản tin bên trái rồi chạm mã số tương ứng bên phải để kết nối đủ 4 màn hình nhà ga.',
        promptEn:
          'Tap a station readout on the left and its matching millions-period number on the right.',
        hintVi:
          'Chú ý phân biệt "Mười bốn triệu" (14...) với "Một trăm bốn mươi triệu" (140...).',
        hintEn:
          'Watch carefully: "Fourteen million" (14...) vs "One hundred forty million" (140...).',
        points: 10,
        config: {
          left: [
            { id: 'st1', labelVi: 'Mười bốn triệu không trăm linh tám nghìn năm trăm', labelEn: 'Fourteen million, eight thousand, five hundred' },
            { id: 'st2', labelVi: 'Một trăm bốn mươi triệu tám trăm nghìn không trăm năm mươi', labelEn: 'One hundred forty million, eight hundred thousand, fifty' },
            { id: 'st3', labelVi: 'Bốn trăm linh năm triệu không trăm bảy mươi nghìn không trăm linh chín', labelEn: 'Four hundred five million, seventy thousand, nine' },
            { id: 'st4', labelVi: 'Sáu mươi ba triệu hai trăm mười nghìn bốn trăm', labelEn: 'Sixty-three million, two hundred ten thousand, four hundred' },
          ],
          right: [
            { id: 'n3', label: '405 070 009' },
            { id: 'n1', label: '14 008 500' },
            { id: 'n4', label: '63 210 400' },
            { id: 'n2', label: '140 800 050' },
          ],
        },
        answer: { pairs: { st1: 'n1', st2: 'n2', st3: 'n3', st4: 'n4' } },
        explanationVi:
          '14 008 500; 140 800 050; 405 070 009; 63 210 400 được đọc đúng theo từng lớp từ trái sang phải.',
        explanationEn:
          'Each 3-digit period maps directly from words to digits: 14,008,500; 140,800,050; 405,070,009; 63,210,400.',
        successVi: 'Cả 4 trạm phát sóng đã đồng bộ dây cáp dữ liệu!',
        successEn: 'All 4 station telemetry links established!',
      },
      {
        id: 'nx-s3-t3',
        stage: 'sys-3',
        orderInStage: 3,
        type: 'screen_fix',
        badgeVi: 'Thao tác 3 · Sửa màn hình sai lệch',
        badgeEn: 'Task 3 · Fix Glitched Screen',
        titleVi: 'Phát hiện và sửa màn hình hiển thị sai cách đọc',
        titleEn: 'Spot & Fix the Mismatched City Screen',
        promptVi:
          'Trong 3 màn hình thống kê vé tàu sau, có 1 màn hình ghi sai số so với dòng chữ đọc. Hãy chạm chọn màn hình BỊ LỖI và chọn cách viết đúng.',
        promptEn:
          'One of these 3 city ticket screens shows a number that does NOT match its word readout. Select the GLITCHED screen and choose its true number.',
        hintVi:
          'Kiểm tra kỹ lớp nghìn: "bốn mươi nghìn" phải viết là 040 hay 400?',
        hintEn:
          'Check the thousands period carefully: does "forty thousand" write as 040 or 400?',
        points: 10,
        config: {
          screens: [
            {
              id: 'sc1',
              cityVi: 'Ga Hòa Bình',
              cityEn: 'Harmony Station',
              numberText: '50 300 020',
              wordVi: 'Năm mươi triệu ba trăm nghìn không trăm hai mươi',
              wordEn: 'Fifty million, three hundred thousand, twenty',
            },
            {
              id: 'sc2',
              cityVi: 'Ga Ánh Sáng',
              cityEn: 'Sunlight Station',
              numberText: '215 400 300',
              wordVi: 'Hai trăm mười lăm triệu không trăm bốn mươi nghìn ba trăm',
              wordEn: 'Two hundred fifteen million, forty thousand, three hundred',
            },
            {
              id: 'sc3',
              cityVi: 'Ga Đại Dương',
              cityEn: 'Ocean Station',
              numberText: '8 004 190',
              wordVi: 'Tám triệu không trăm linh bốn nghìn một trăm chín mươi',
              wordEn: 'Eight million, four thousand, one hundred ninety',
            },
          ],
          fixChoices: [
            { id: 'f1', label: '215 040 300' },
            { id: 'f2', label: '215 004 300' },
            { id: 'f3', label: '50 030 020' },
          ],
        },
        answer: { screenId: 'sc2', fixId: 'f1' },
        explanationVi:
          'Ga Ánh Sáng đọc "không trăm bốn mươi nghìn" (lớp nghìn = 040) nhưng màn hình lại ghi 400. Số đúng phải là 215 040 300.',
        explanationEn:
          'Sunlight Station says "forty thousand" (thousands period = 040), not 400. The correct number is 215,040,300.',
        successVi: 'Đã sửa lỗi Ga Ánh Sáng thành 215 040 300! Màn hình dữ liệu toàn cầu hoạt động hoàn hảo!',
        successEn: 'Sunlight Station patched to 215,040,300! Global Data Center is online!',
      },
    ],
  },

  // ==================== SYSTEM 4: PREDICTION CONTROL CENTER (Lesson 4) ====================
  {
    id: 'sys-4',
    orderNum: 4,
    lessonRefVi: 'Bài 4: Làm tròn số đến hàng trăm nghìn',
    lessonRefEn: 'Lesson 4: Rounding to Nearest Hundred Thousand',
    nameVi: 'Hệ thống 4: Trung tâm dự báo',
    nameEn: 'System 4: Prediction Control Center',
    subtitleVi: 'Trục số tương tác làm tròn số lượng hành khách & hàng hóa',
    subtitleEn: 'Interactive Number Line for rounding passenger & freight forecasts',
    storyVi:
      'Hệ thống dự báo cần ước lượng số lượng hành khách và hàng hóa bằng cách làm tròn đến hàng trăm nghìn trên trục số tương tác.',
    storyEn:
      'Prediction Control needs quick hundred-thousand estimates of passenger and freight volume using our interactive rounding number line!',
    howToVi:
      'Quan sát số ban đầu trên trục số, kiểm tra chữ số hàng chục nghìn (< 5 hay ≥ 5) rồi chạm chọn mốc tròn trăm nghìn gần nhất.',
    howToEn:
      'Inspect the starting number on the proportional number line, check the ten-thousands digit (< 5 or ≥ 5), and snap the cursor to the nearest landmark.',
    completionConditionVi: 'Hoàn thành 3 nhiệm vụ dự báo làm tròn số (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 rounding forecast tasks (+30 bonus points).',
    rewardTitleVi: 'Hệ thống dự báo đã hiệu chuẩn!',
    rewardTitleEn: 'Prediction Control Calibrated!',
    rewardMessageVi:
      'Trục số dự báo khớp từng vạch! Phương án toa tàu cho hành khách đã được phê duyệt!',
    rewardMessageEn:
      'Forecast tracks snapped cleanly! Passenger carriage allocations are approved!',
    bonusPoints: 30,
    carColor: 'amber',
    backgroundImageUrl: '/src/assets/images/nx_sys4_forecast_1796980861085.jpg',
    tasks: [
      {
        id: 'nx-s4-t1',
        stage: 'sys-4',
        orderInStage: 1,
        type: 'rounding_number_line',
        badgeVi: 'Thao tác 1 · Trục số dự báo hành khách',
        badgeEn: 'Task 1 · Interactive Rounding Track',
        titleVi: 'Làm tròn dự báo 1 638 200 hành khách đến hàng trăm nghìn',
        titleEn: 'Round 1,638,200 Passengers to Nearest Hundred Thousand',
        promptVi:
          'Quan sát vị trí số 1 638 200 trên trục số giữa hai mốc 1 600 000 và 1 700 000. Hãy chạm chọn kết quả làm tròn đúng để kéo con trỏ về mốc tương ứng.',
        promptEn:
          'Observe 1,638,200 on the number line between 1,600,000 and 1,700,000. Tap the correct hundred-thousand landmark to snap the forecast cursor.',
        hintVi:
          'Nhìn chữ số hàng chục nghìn: trong 1 638 200, chữ số hàng chục nghìn là 3 (< 5), và điểm 1 638 200 nằm bên trái mốc chính giữa 1 650 000.',
        hintEn:
          'Check the ten-thousands digit: 3 < 5, and 1,638,200 sits to the left of midpoint 1,650,000.',
        points: 10,
        config: {
          originalVal: 1638200,
          minLandmark: 1600000,
          maxLandmark: 1700000,
          highlightDigitIndex: 2, // '3' in '1638200'
          displayDigits: ['1', '6', '3', '8', '2', '0', '0'],
          choices: [
            { id: 'down', value: 1600000, label: '1 600 000' },
            { id: 'up', value: 1700000, label: '1 700 000' },
          ],
        },
        answer: { choiceId: 'down' },
        explanationVi:
          'Chữ số hàng chục nghìn là 3 (< 5) và 1 638 200 gần 1 600 000 hơn 1 700 000, nên làm tròn xuống thành 1 600 000.',
        explanationEn:
          'The ten-thousands digit is 3 (< 5) and 1,638,200 is closer to 1,600,000, so it rounds down to 1,600,000.',
        successVi: 'Con trỏ trượt mượt về 1 600 000! Dự báo hành khách đã chính xác!',
        successEn: 'Cursor snapped to 1,600,000! Passenger estimate locked!',
      },
      {
        id: 'nx-s4-t2',
        stage: 'sys-4',
        orderInStage: 2,
        type: 'rounding_number_line',
        badgeVi: 'Thao tác 2 · Trục số dự báo hàng hóa',
        badgeEn: 'Task 2 · Freight Rounding Track',
        titleVi: 'Làm tròn khối lượng 2 354 900 kg đến hàng trăm nghìn',
        titleEn: 'Round 2,354,900 kg Freight to Nearest Hundred Thousand',
        promptVi:
          'Khối lượng hàng hóa ước tính là 2 354 900 kg (vượt qua mốc chính giữa 2 350 000). Hãy kéo con trỏ trục số về kết quả làm tròn đúng.',
        promptEn:
          'Estimated cargo is 2,354,900 kg (past midpoint 2,350,000). Snap the number-line cursor to the right hundred-thousand landmark.',
        hintVi:
          'Chữ số hàng chục nghìn là 5 (5 ≥ 5), nên ta làm tròn lên hàng trăm nghìn!',
        hintEn:
          'The ten-thousands digit is 5 (≥ 5), so round up to the next hundred thousand!',
        points: 10,
        config: {
          originalVal: 2354900,
          minLandmark: 2300000,
          maxLandmark: 2400000,
          highlightDigitIndex: 2,
          displayDigits: ['2', '3', '5', '4', '9', '0', '0'],
          choices: [
            { id: 'down', value: 2300000, label: '2 300 000' },
            { id: 'up', value: 2400000, label: '2 400 000' },
          ],
        },
        answer: { choiceId: 'up' },
        explanationVi:
          'Trong số 2 354 900, chữ số hàng chục nghìn là 5 (≥ 5), nên làm tròn lên thành 2 400 000.',
        explanationEn:
          'In 2,354,900, the ten-thousands digit is 5 (≥ 5), so it rounds up to 2,400,000.',
        successVi: 'Tuyệt vời! Con trỏ đã chuyển sang 2 400 000 kg!',
        successEn: 'Awesome! Forecast cursor snapped to 2,400,000 kg!',
      },
      {
        id: 'nx-s4-t3',
        stage: 'sys-4',
        orderInStage: 3,
        type: 'rounding_buckets',
        badgeVi: 'Thao tác 3 · Phân loại trạm dự báo',
        badgeEn: 'Task 3 · Forecast Classifier',
        titleVi: 'Phân loại 4 số liệu theo hướng làm tròn đến hàng trăm nghìn',
        titleEn: 'Sort 4 Station Forecasts: Round Down vs Round Up',
        promptVi:
          'Khi làm tròn đến hàng trăm nghìn, hãy kéo thả (hoặc chạm) 4 thẻ số liệu vào đúng khoang "Làm tròn xuống" hoặc "Làm tròn lên".',
        promptEn:
          'When rounding to the nearest hundred thousand, place each of the 4 forecasts into "Round Down" or "Round Up".',
        hintVi:
          'Xem chữ số hàng chục nghìn của mỗi số: nhỏ hơn 5 → Làm tròn xuống; từ 5 trở lên → Làm tròn lên.',
        hintEn:
          'Check each ten-thousands digit: < 5 → Round Down; ≥ 5 → Round Up.',
        points: 10,
        config: {
          tiles: ['419 800', '752 100', '1 248 900', '3 891 000'],
          buckets: [
            { id: 'down', labelVi: 'Làm tròn xuống (chục nghìn < 5)', labelEn: 'Round Down (ten-thous < 5)' },
            { id: 'up', labelVi: 'Làm tròn lên (chục nghìn ≥ 5)', labelEn: 'Round Up (ten-thous ≥ 5)' },
          ],
        },
        answer: {
          bucketItems: {
            down: ['419 800', '1 248 900'],
            up: ['752 100', '3 891 000'],
          },
        },
        explanationVi:
          '419 800 (chục nghìn là 1 < 5) và 1 248 900 (chục nghìn là 4 < 5) làm tròn xuống; 752 100 (5 ≥ 5) và 3 891 000 (9 ≥ 5) làm tròn lên.',
        explanationEn:
          '419,800 (ten-thousands 1) & 1,248,900 (4) round down; 752,100 (5) & 3,891,000 (9) round up.',
        successVi: 'Trung tâm dự báo đã hoàn tất hiệu chuẩn toàn tuyến!',
        successEn: 'Prediction Control Center is 100% calibrated!',
      },
    ],
  },

  // ==================== SYSTEM 5: OPERATION DISPATCH CONTROL (Lesson 5) ====================
  {
    id: 'sys-5',
    orderNum: 5,
    lessonRefVi: 'Bài 5: So sánh các số có nhiều chữ số',
    lessonRefEn: 'Lesson 5: Comparing Multi-Digit Numbers',
    nameVi: 'Hệ thống 5: Bảng điều phối vận hành',
    nameEn: 'System 5: Operation Dispatch Control',
    subtitleVi: 'So sánh tải trọng, sắp xếp toa tàu và bắt lỗi báo cáo sai',
    subtitleEn: 'Compare loads, order train cars, and catch faulty reports',
    storyVi:
      'Bảng điều phối nhận được nhiều báo cáo tải trọng và lượng hành khách nhưng đang bị kẹt cổng so sánh. Hãy phân tích và ra quyết định điều phối chuẩn xác!',
    storyEn:
      'Dispatch Control has jammed comparison gates and unsorted cargo cars. Compare capacities, order freight cars, and catch an incorrect dispatch report!',
    howToVi:
      'Chọn dấu (<, =, >) cho từng cổng, sắp xếp 4 toa tàu từ lớn đến bé và nhấp chọn báo cáo sai.',
    howToEn:
      'Pick <, =, or > switches, arrange 4 train cars from greatest to least, and click the faulty report.',
    completionConditionVi: 'Hoàn thành 3 nhiệm vụ điều phối vận hành (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 dispatch comparison tasks (+30 bonus points).',
    rewardTitleVi: 'Bảng điều phối đã thông suốt!',
    rewardTitleEn: 'Dispatch Control Cleared!',
    rewardMessageVi:
      'Các toa hàng sắp xếp gọn gàng theo đúng tải trọng! Đoàn tàu băng qua đường hầm điều phối với tốc độ cao!',
    rewardMessageEn:
      'Freight cars are balanced and sorted! Number Express clears the Dispatch Tunnel at high speed!',
    bonusPoints: 30,
    carColor: 'emerald',
    backgroundImageUrl: '/src/assets/images/nx_sys5_dispatch_1796980860981.jpg',
    tasks: [
      {
        id: 'nx-s5-t1',
        stage: 'sys-5',
        orderInStage: 1,
        type: 'dispatch_compare',
        badgeVi: 'Thao tác 1 · Công tắc so sánh',
        badgeEn: 'Task 1 · Comparison Gates',
        titleVi: 'Chọn dấu <, =, > để mở 3 cổng điều phối',
        titleEn: 'Set <, =, > Switches on 3 Dispatch Gates',
        promptVi:
          'Chạm chọn dấu so sánh đúng (<, = hoặc >) cho cả 3 cặp dữ liệu tải trọng trên bảng điều phối.',
        promptEn:
          'Select the right comparison symbol (<, =, or >) for all 3 freight capacity pairs.',
        hintVi:
          'Đếm số chữ số trước; nếu bằng nhau thì so sánh từ hàng cao nhất sang phải.',
        hintEn:
          'Count total digits first; if equal, compare place-by-place from left to right.',
        points: 10,
        config: {
          rows: [
            { id: 'r1', left: '998 750', right: '1 012 000' },
            { id: 'r2', left: '5 462 900', right: '5 459 999' },
            { id: 'r3', left: '3 000 000 + 200 000 + 40 000', right: '3 240 000' },
          ],
        },
        answer: { signs: { r1: '<', r2: '>', r3: '=' } },
        explanationVi:
          '998 750 (6 chữ số) < 1 012 000 (7 chữ số); 5 462 900 > 5 459 999 (hàng chục nghìn 6 > 5); 3 000 000 + 200 000 + 40 000 = 3 240 000.',
        explanationEn:
          '998,750 (6 digits) < 1,012,000 (7 digits); 5,462,900 > 5,459,999 (6 > 5 in ten-thousands); 3,000,000 + 200,000 + 40,000 = 3,240,000.',
        successVi: 'Cả 3 cổng so sánh đã bật đèn xanh!',
        successEn: 'All 3 dispatch gates unlocked!',
      },
      {
        id: 'nx-s5-t2',
        stage: 'sys-5',
        orderInStage: 2,
        type: 'car_ordering',
        badgeVi: 'Thao tác 2 · Xếp toa tàu',
        badgeEn: 'Task 2 · Order Freight Cars',
        titleVi: 'Sắp xếp 4 toa hàng theo thứ tự TỪ LỚN ĐẾN BÉ',
        titleEn: 'Order 4 Freight Cars from GREATEST to LEAST',
        promptVi:
          'Để tàu chạy êm nhất, hãy sắp xếp 4 toa hàng từ trên xuống dưới theo sức chứa GIẢM DẦN (từ lớn đến bé).',
        promptEn:
          'Arrange the 4 train cars from top to bottom in DECREASING order of capacity (greatest to least).',
        hintVi:
          'Số 6 999 800 chỉ có 7 chữ số nhưng bắt đầu bằng 6 triệu, bé hơn các số 7 triệu. Trong nhóm 7 triệu, so sánh hàng trăm nghìn (1 với 0) rồi hàng chục nghìn!',
        hintEn:
          '6,999,800 starts with 6 million so it is smallest. Among the 7-million cars, compare hundred-thousands (1 vs 0) and then ten-thousands!',
        points: 10,
        config: {
          directionVi: 'Từ lớn đến bé (Toa đầu → Toa cuối)',
          directionEn: 'Greatest to Least (Front Car → Rear Car)',
          items: [
            { id: 'c2', label: '7 104 500 kg', subVi: 'Toa Cam', subEn: 'Amber Car' },
            { id: 'c4', label: '6 999 800 kg', subVi: 'Toa Tím', subEn: 'Violet Car' },
            { id: 'c1', label: '7 140 200 kg', subVi: 'Toa Xanh', subEn: 'Cyan Car' },
            { id: 'c3', label: '7 098 999 kg', subVi: 'Toa Ngọc', subEn: 'Emerald Car' },
          ],
        },
        answer: { orderedIds: ['c1', 'c2', 'c3', 'c4'] },
        explanationVi:
          'Thứ tự giảm dần đúng là: 7 140 200 > 7 104 500 > 7 098 999 > 6 999 800.',
        explanationEn:
          'Greatest to least: 7,140,200 > 7,104,500 > 7,098,999 > 6,999,800.',
        successVi: 'Các toa hàng đã nối khớp thứ tự cân bằng tối ưu!',
        successEn: 'Freight cars coupled in optimal weight order!',
      },
      {
        id: 'nx-s5-t3',
        stage: 'sys-5',
        orderInStage: 3,
        type: 'dispatch_bug_hunt',
        badgeVi: 'Thao tác 3 · Bắt lỗi báo cáo',
        badgeEn: 'Task 3 · Spot Faulty Report',
        titleVi: 'Tìm báo cáo có phép so sánh sai và chọn kết quả đúng',
        titleEn: 'Catch the Wrong Comparison Report & Pick the Fix',
        promptVi:
          'Trong 3 báo cáo điều phối sau, có 1 báo cáo so sánh SAI. Hãy chọn báo cáo sai đó và chọn phép so sánh đúng.',
        promptEn:
          'One of these 3 dispatch reports contains a FALSE comparison. Select the wrong report and choose the corrected comparison.',
        hintVi:
          'Hãy so sánh kỹ hàng trăm nghìn của cặp số 8 054 200 và 8 102 000 (0 so với 1).',
        hintEn:
          'Look closely at the hundred-thousands digits of 8,054,200 and 8,102,000 (0 vs 1).',
        points: 10,
        config: {
          reports: [
            { id: 'rep1', text: '2 500 000 > 2 499 999' },
            { id: 'rep2', text: '8 054 200 > 8 102 000' },
            { id: 'rep3', text: '9 810 000 < 10 000 000' },
          ],
          fixes: [
            { id: 'fix1', text: '8 054 200 < 8 102 000' },
            { id: 'fix2', text: '8 054 200 = 8 102 000' },
            { id: 'fix3', text: '9 810 000 > 10 000 000' },
          ],
        },
        answer: { reportId: 'rep2', fixId: 'fix1' },
        explanationVi:
          'Hai số 8 054 200 và 8 102 000 đều có 7 chữ số và cùng 8 triệu, nhưng ở hàng trăm nghìn có 0 < 1 nên 8 054 200 < 8 102 000.',
        explanationEn:
          'Both 8,054,200 and 8,102,000 have 7 digits and 8 millions, but in hundred-thousands 0 < 1, so 8,054,200 < 8,102,000.',
        successVi: 'Đã sửa lỗi điều phối! Đoàn tàu tăng tốc hướng về Hệ thống Lập lịch!',
        successEn: 'Dispatch report corrected! Express rushing to Automatic Schedule!',
      },
    ],
  },

  // ==================== SYSTEM 6: AUTOMATIC SCHEDULE SYSTEM (Lesson 6) ====================
  {
    id: 'sys-6',
    orderNum: 6,
    lessonRefVi: 'Bài 6: Làm quen với dãy số tự nhiên',
    lessonRefEn: 'Lesson 6: Introduction to Natural Number Sequences',
    nameVi: 'Hệ thống 6: Bộ lập lịch tự động',
    nameEn: 'System 6: Automatic Schedule System',
    subtitleVi: 'Khôi phục chuỗi lịch trình tàu, tia số tự nhiên & tìm số sai quy luật',
    subtitleEn: 'Restore natural sequences, locate track points & fix anomalies',
    storyVi:
      'Bộ lập lịch tự động của Number Express bị gián đoạn các chuỗi số. Hãy điền số liền sau/liền trước, xác định cột mốc trên tia số và loại bỏ mã tàu sai quy luật!',
    storyEn:
      'Automatic Schedule sequences have gaps and glitches. Fill missing schedule codes, mark positions on the railway number line, and fix the anomaly!',
    howToVi:
      'Điền số còn thiếu vào ô lịch trình, chạm vào điểm đúng trên tia số và chọn toa số sai quy luật.',
    howToEn:
      'Enter missing sequence numbers, tap the exact point on the railway number line, and fix the broken sequence item.',
    completionConditionVi: 'Hoàn thành 3 nhiệm vụ lập lịch tự động để mở Thử thách Cuối (+30 điểm thưởng).',
    completionConditionEn: 'Complete all 3 schedule tasks to unlock the Grand Challenge (+30 bonus points).',
    rewardTitleVi: 'Lịch trình toàn tuyến đã khôi phục!',
    rewardTitleEn: 'Full Route Schedule Restored!',
    rewardMessageVi:
      'Mọi toa tàu chạy đúng nhịp điệu! Phía trước đã nhìn thấy ánh đèn rực rỡ của Nhà ga Trung tâm — sẵn sàng cho Thử thách Cuối!',
    rewardMessageEn:
      'Every carriage is synchronized! The bright lights of Grand Central Station are ahead—time for the Grand Challenge!',
    bonusPoints: 30,
    carColor: 'cyan',
    backgroundImageUrl: '/src/assets/images/nx_sys6_schedule_1796980860494.jpg',
    tasks: [
      {
        id: 'nx-s6-t1',
        stage: 'sys-6',
        orderInStage: 1,
        type: 'schedule_fill',
        badgeVi: 'Thao tác 1 · Lịch trình nối tiếp',
        badgeEn: 'Task 1 · Sequence Slots',
        titleVi: 'Điền số còn thiếu vào hai chuỗi lịch trình tàu',
        titleEn: 'Complete Two Automated Train Schedules',
        promptVi:
          'Quan sát quy luật của từng tuyến tàu và điền số thích hợp vào mỗi ô trống (ô 1: số tự nhiên liên tiếp; ô 2: tăng đều 10 000).',
        promptEn:
          'Find the rule for each train line and enter the missing number (Slot 1: consecutive natural numbers; Slot 2: +10,000 each step).',
        hintVi:
          'Số liền sau của 1 999 999 là thêm 1 đơn vị. Tuyến B cộng thêm 10 000 vào 4 280 000.',
        hintEn:
          'Add 1 to 1,999,999 for Line A. Add 10,000 to 4,280,000 for Line B.',
        points: 10,
        config: {
          lines: [
            {
              id: 'lineA',
              titleVi: 'Tuyến A (liên tiếp +1)',
              titleEn: 'Line A (+1 consecutive)',
              items: ['1 999 998', '1 999 999', '__INPUT__', '2 000 001'],
            },
            {
              id: 'lineB',
              titleVi: 'Tuyến B (tăng đều +10 000)',
              titleEn: 'Line B (+10,000 step)',
              items: ['4 270 000', '4 280 000', '__INPUT__', '4 300 000'],
            },
          ],
        },
        answer: {
          values: { lineA: ['2000000'], lineB: ['4290000'] },
        },
        explanationVi:
          'Tuyến A: 1 999 999 + 1 = 2 000 000. Tuyến B: 4 280 000 + 10 000 = 4 290 000.',
        explanationEn:
          'Line A: 1,999,999 + 1 = 2,000,000. Line B: 4,280,000 + 10,000 = 4,290,000.',
        successVi: 'Cả hai chuỗi lịch trình Tuyến A và Tuyến B đã khôi phục!',
        successEn: 'Line A and Line B schedules are back online!',
      },
      {
        id: 'nx-s6-t2',
        stage: 'sys-6',
        orderInStage: 2,
        type: 'track_marker',
        badgeVi: 'Thao tác 2 · Cột mốc tia số',
        badgeEn: 'Task 2 · Railway Number Line',
        titleVi: 'Chạm đúng vị trí của số 4 750 000 trên tia số đường ray',
        titleEn: 'Tap the Position of 4,750,000 on the Track Number Line',
        promptVi:
          'Quan sát tia số tự nhiên từ 4 000 000 đến 5 000 000. Hãy chạm vào cột mốc (A, B, C hoặc D) biểu diễn vị trí của số 4 750 000.',
        promptEn:
          'Look at the track number line from 4,000,000 to 5,000,000. Tap the signal marker (A, B, C, or D) representing 4,750,000.',
        hintVi:
          '4 500 000 nằm ở chính giữa; 4 750 000 nằm ở chính giữa khoảng từ 4 500 000 đến 5 000 000.',
        hintEn:
          '4,500,000 is the midpoint; 4,750,000 is halfway between 4,500,000 and 5,000,000.',
        points: 10,
        config: {
          minPos: 4000000,
          maxPos: 5000000,
          ticks: [
            { pos: 4000000, label: '4 000 000' },
            { pos: 4250000, label: '', choiceId: 'a' },
            { pos: 4500000, label: '4 500 000', choiceId: 'b' },
            { pos: 4750000, label: '', choiceId: 'c' },
            { pos: 4900000, label: '', choiceId: 'd' },
            { pos: 5000000, label: '5 000 000' },
          ],
        },
        answer: { choiceId: 'c' },
        explanationVi:
          'Điểm A là 4 250 000, B là 4 500 000, C là 4 750 000 (chính giữa 4 500 000 và 5 000 000), D là 4 900 000.',
        explanationEn:
          'Point A = 4,250,000, B = 4,500,000, C = 4,750,000 (halfway between 4,500,000 and 5,000,000), D = 4,900,000.',
        successVi: 'Đèn tín hiệu C sáng xanh! Tàu xác định đúng vị trí 4 750 000!',
        successEn: 'Signal C turned green! Train locked onto 4,750,000!',
      },
      {
        id: 'nx-s6-t3',
        stage: 'sys-6',
        orderInStage: 3,
        type: 'schedule_anomaly',
        badgeVi: 'Thao tác 3 · Sửa dãy sai quy luật',
        badgeEn: 'Task 3 · Schedule Anomaly Fix',
        titleVi: 'Tìm toa tàu có mã số sai quy luật +500 và sửa lại',
        titleEn: 'Spot & Fix the Car Breaking the +500 Rule',
        promptVi:
          'Chuỗi toa tàu theo quy luật "mỗi toa sau hơn toa trước 500". Hãy chạm vào toa sai quy luật và chọn mã số đúng cho toa đó.',
        promptEn:
          'The train cars follow the rule "each next car is +500". Tap the glitched car and choose its correct number.',
        hintVi:
          'Kiểm tra từng bước từ trái sang phải: 6 120 000 → 6 120 500 → 6 120 500 + 500 = ?',
        hintEn:
          'Check step by step: 6,120,000 → 6,120,500 → 6,120,500 + 500 = ?',
        points: 10,
        config: {
          cars: [
            { id: 'car1', number: '6 120 000' },
            { id: 'car2', number: '6 120 500' },
            { id: 'car3', number: '6 121 200' },
            { id: 'car4', number: '6 121 500' },
            { id: 'car5', number: '6 122 000' },
          ],
          fixes: [
            { id: 'fx1', label: '6 121 000' },
            { id: 'fx2', label: '6 120 900' },
            { id: 'fx3', label: '6 121 100' },
          ],
        },
        answer: { carId: 'car3', fixId: 'fx1' },
        explanationVi:
          '6 120 500 + 500 = 6 121 000 (không phải 6 121 200). Và 6 121 000 + 500 = 6 121 500 khớp với toa thứ tư.',
        explanationEn:
          '6,120,500 + 500 = 6,121,000 (not 6,121,200), and 6,121,000 + 500 = 6,121,500 matches the fourth car.',
        successVi: 'Cả 6 hệ thống vận hành đã sáng đèn xanh! Sẵn sàng tiến vào Thử thách Cuối!',
        successEn: 'All 6 train systems are green! Grand Challenge unlocked!',
      },
    ],
  },

  // ==================== STAGE 7: NUMBER EXPRESS GRAND CHALLENGE ====================
  {
    id: 'grand-challenge',
    orderNum: 7,
    lessonRefVi: 'Tổng hợp 6 bài học Chủ đề 3',
    lessonRefEn: 'Comprehensive Topic 3 Finale',
    nameVi: 'Thử thách cuối: Number Express Grand Challenge',
    nameEn: 'Grand Challenge: Central Station Arrival',
    subtitleVi: '3 bước liên kết tổng hợp dữ liệu đưa tàu cập bến Nhà ga Trung tâm',
    subtitleEn: '3 linked multi-skill missions to bring the Express into Grand Central',
    storyVi:
      'Number Express đang tiến sát Nhà ga Trung tâm dự Đại hội Những Con Số! Hãy thực hiện 3 bước kiểm tra liên kết dựa trên cùng một Bảng Thống Kê Nhà Ga để cập bến vinh quang!',
    storyEn:
      'Grand Central Station is in sight! Complete 3 connected telemetry steps using the shared Congress Station Bulletin to bring the Express home!',
    howToVi:
      'Thực hiện lần lượt 3 bước liên kết (giá trị chữ số & làm tròn → so sánh & sắp xếp → dãy số chào mừng) dựa trên Bảng Thống Kê Hành Khách.',
    howToEn:
      'Complete the 3 linked steps (place value & rounding → cross-station ranking → arrival signal sequence) using the shared Passenger Bulletin.',
    completionConditionVi:
      'Hoàn thành cả 3 bước Thử thách Cuối để nhận +50 điểm Thử thách cuối và +100 điểm Hoàn thành hành trình!',
    completionConditionEn:
      'Complete all 3 Grand Challenge steps for +50 Finale points + 100 Full Journey bonus points!',
    rewardTitleVi: 'NUMBER EXPRESS MASTER!',
    rewardTitleEn: 'NUMBER EXPRESS MASTER!',
    rewardMessageVi:
      'Number Express đã cập bến Nhà ga Trung tâm rực rỡ pháo hoa! Chúc mừng Trưởng ban Điều hành!',
    rewardMessageEn:
      'Number Express arrived at Grand Central amidst fireworks! Congratulations, Chief Operator!',
    bonusPoints: 50,
    carColor: 'rose',
    backgroundImageUrl: '/src/assets/images/number_express_grand_station_1796979158743.jpg',
    tasks: [
      {
        id: 'nx-gf-t1',
        stage: 'grand-challenge',
        orderInStage: 1,
        type: 'grand_linked_step',
        badgeVi: 'Bước liên kết 1/3 · Phân tích & Làm tròn',
        badgeEn: 'Linked Step 1/3 · Analyze & Round',
        titleVi: 'Xác định giá trị chữ số & làm tròn số liệu Ga Bắc',
        titleEn: 'Analyze Place Value & Round North Station Volume',
        promptVi:
          'Từ Bảng Thống Kê Hành Khách: Ga Bắc đón 1 468 250 hành khách. Hãy tìm: (1) Giá trị của chữ số 6; (2) Kết quả làm tròn số hành khách Ga Bắc đến hàng trăm nghìn.',
        promptEn:
          'From the Congress Bulletin, North Station served 1,468,250 passengers. Find: (1) Value of digit 6; (2) North Station passengers rounded to the nearest hundred thousand.',
        hintVi:
          'Chữ số 6 đứng ở hàng chục nghìn (60 000). Vì 6 ≥ 5 nên 1 468 250 làm tròn lên thành 1 500 000.',
        hintEn:
          'Digit 6 is in the ten-thousands place (60,000). Because 6 ≥ 5, 1,468,250 rounds up to 1,500,000.',
        points: 10,
        config: {
          stepNumber: 1,
          bulletin: [
            { id: 'north', nameVi: 'Ga Bắc (North)', nameEn: 'North Station', valDisplay: '1 468 250' },
            { id: 'south', nameVi: 'Ga Nam (South)', nameEn: 'South Station', valDisplay: '1 482 900' },
            { id: 'east', nameVi: 'Ga Đông (East)', nameEn: 'East Station', valDisplay: '995 600' },
            {
              id: 'west',
              nameVi: 'Ga Tây (West)',
              nameEn: 'West Station',
              valDisplayVi: 'Một triệu bốn trăm bảy mươi nghìn',
              valDisplayEn: 'One million four hundred seventy thousand',
            },
          ],
          inputs: [
            { id: 'digit6Value', labelVi: '(1) Giá trị chữ số 6 trong 1 468 250:', labelEn: '(1) Value of digit 6 in 1,468,250:' },
            { id: 'northRounded', labelVi: '(2) Làm tròn 1 468 250 đến hàng trăm nghìn:', labelEn: '(2) 1,468,250 rounded to nearest hundred thousand:' },
          ],
        },
        answer: {
          stepNumber: 1,
          inputs: { digit6Value: ['60000'], northRounded: ['1500000'] },
        },
        explanationVi:
          'Trong 1 468 250, chữ số 6 ở hàng chục nghìn có giá trị 60 000. Vì 6 ≥ 5 nên làm tròn đến hàng trăm nghìn được 1 500 000.',
        explanationEn:
          'In 1,468,250, digit 6 is ten-thousands (60,000). Since 6 ≥ 5, rounding to hundred-thousands gives 1,500,000.',
        successVi: 'Bước 1 xong! Dữ liệu làm tròn 1 500 000 đã chuyển sang Bước 2!',
        successEn: 'Step 1 cleared! Rounded estimate 1,500,000 forwarded to Step 2!',
      },
      {
        id: 'nx-gf-t2',
        stage: 'grand-challenge',
        orderInStage: 2,
        type: 'grand_linked_step',
        badgeVi: 'Bước liên kết 2/3 · Đọc số & Xếp hạng',
        badgeEn: 'Linked Step 2/3 · Decode & Rank',
        titleVi: 'Giải mã Ga Tây & xếp thứ tự 4 nhà ga TỪ BÉ ĐẾN LỚN',
        titleEn: 'Decode West Station & Order All 4 Stations LEAST to GREATEST',
        promptVi:
          'Ga Tây báo về "Một triệu bốn trăm bảy mươi nghìn" (1 470 000). Hãy sắp xếp 4 nhà ga theo số hành khách TỪ BÉ ĐẾN LỚN (trên xuống dưới) để ưu tiên tàu đón khách.',
        promptEn:
          'West Station reports "One million four hundred seventy thousand" (1,470,000). Order all 4 stations from LEAST to GREATEST passenger volume.',
        hintVi:
          'Ga Đông chỉ có 6 chữ số (995 600) nên bé nhất. Sau đó so sánh 3 số 1 468 250, 1 470 000 và 1 482 900 ở hàng chục nghìn (6 < 7 < 8).',
        hintEn:
          'East Station has 6 digits (995,600) so it is least. Then compare 1,468,250, 1,470,000, and 1,482,900 at ten-thousands (6 < 7 < 8).',
        points: 10,
        config: {
          stepNumber: 2,
          bulletin: [
            { id: 'north', nameVi: 'Ga Bắc (North)', nameEn: 'North Station', valDisplay: '1 468 250' },
            { id: 'south', nameVi: 'Ga Nam (South)', nameEn: 'South Station', valDisplay: '1 482 900' },
            { id: 'east', nameVi: 'Ga Đông (East)', nameEn: 'East Station', valDisplay: '995 600' },
            { id: 'west', nameVi: 'Ga Tây (West)', nameEn: 'West Station', valDisplay: '1 470 000' },
          ],
          orderItems: [
            { id: 'south', labelVi: 'Ga Nam (1 482 900)', labelEn: 'South Station (1,482,900)' },
            { id: 'east', labelVi: 'Ga Đông (995 600)', labelEn: 'East Station (995,600)' },
            { id: 'west', labelVi: 'Ga Tây (1 470 000)', labelEn: 'West Station (1,470,000)' },
            { id: 'north', labelVi: 'Ga Bắc (1 468 250)', labelEn: 'North Station (1,468,250)' },
          ],
        },
        answer: {
          stepNumber: 2,
          orderedIds: ['east', 'north', 'west', 'south'],
        },
        explanationVi:
          '995 600 < 1 468 250 < 1 470 000 < 1 482 900 → Thứ tự từ bé đến lớn: Ga Đông → Ga Bắc → Ga Tây → Ga Nam.',
        explanationEn:
          '995,600 < 1,468,250 < 1,470,000 < 1,482,900 → East → North → West → South.',
        successVi: 'Tuyệt vời! Bảng xếp hạng 4 nhà ga đã truyền sang cổng đón tàu trung tâm!',
        successEn: 'Station rankings transmitted to Grand Central arrival gate!',
      },
      {
        id: 'nx-gf-t3',
        stage: 'grand-challenge',
        orderInStage: 3,
        type: 'grand_linked_step',
        badgeVi: 'Bước liên kết 3/3 · Kích hoạt cổng sân ga',
        badgeEn: 'Linked Step 3/3 · Grand Arrival Signal',
        titleVi: 'Hoàn thành dãy số chào mừng từ mốc làm tròn 1 500 000',
        titleEn: 'Complete the Grand Arrival Sequence from 1,500,000',
        promptVi:
          'Sử dụng mốc làm tròn 1 500 000 từ Bước 1 để mở khóa cổng sân ga trung tâm: (1) Tìm số tự nhiên liền trước của 1 500 000; (2) Điền số tiếp theo trong dãy đếm tiến 100 000: 1 500 000 → 1 600 000 → ___.',
        promptEn:
          'Using the 1,500,000 benchmark from Step 1 to open Grand Central Gate: (1) Find the natural predecessor of 1,500,000; (2) Enter the next number in the +100,000 sequence: 1,500,000 → 1,600,000 → ___.',
        hintVi:
          'Số liền trước của 1 500 000 là 1 500 000 − 1. Dãy tăng 100 000 tiếp theo sau 1 600 000 là 1 600 000 + 100 000.',
        hintEn:
          'Predecessor = 1,500,000 − 1. Next in +100,000 sequence = 1,600,000 + 100,000.',
        points: 10,
        config: {
          stepNumber: 3,
          sequenceDisplay: ['1 500 000', '1 600 000', '___'],
          inputs: [
            { id: 'predecessor', labelVi: '(1) Số liền trước của 1 500 000:', labelEn: '(1) Predecessor of 1,500,000:' },
            { id: 'nextTerm', labelVi: '(2) Số tiếp theo sau 1 600 000 (+100 000):', labelEn: '(2) Next number after 1,600,000 (+100,000):' },
          ],
        },
        answer: {
          stepNumber: 3,
          inputs: { predecessor: ['1499999'], nextTerm: ['1700000'] },
        },
        explanationVi:
          'Số liền trước của 1 500 000 là 1 499 999; 1 600 000 + 100 000 = 1 700 000.',
        explanationEn:
          'Predecessor of 1,500,000 is 1,499,999; 1,600,000 + 100,000 = 1,700,000.',
        successVi:
          'HOÀN THÀNH XUẤT SẮC! Number Express đã tiến vào Nhà ga Trung tâm trong ánh pháo hoa rực rỡ!',
        successEn:
          'MAGNIFICENT! The Number Express rolls into Grand Central Station under dazzling fireworks!',
      },
    ],
  },
];

export function buildNumberExpressDefinition(): NumberExpressGameDefinition {
  return {
    id: NUMBER_EXPRESS_GAME_ID,
    titleVi: NUMBER_EXPRESS_META.titleVi,
    titleEn: NUMBER_EXPRESS_META.titleEn,
    subtitleVi: NUMBER_EXPRESS_META.subtitleVi,
    subtitleEn: NUMBER_EXPRESS_META.subtitleEn,
    storyIntroVi:
      'Thành phố MathsWorld chuẩn bị khai mạc ĐẠI HỘI NHỮNG CON SỐ! Cùng trợ lý AI Numi khôi phục 6 hệ thống điều hành của đoàn tàu siêu tốc Number Express và chinh phục Thử thách Cuối để đưa hàng triệu hành khách cập bến an toàn!',
    storyIntroEn:
      'MathsWorld City is opening THE GREAT NUMBER CONGRESS! Join AI guide Numi to restore all 6 Number Express control systems and beat the Grand Challenge to bring millions of passengers safely to Grand Central Station!',
    coverImageUrl: NUMBER_EXPRESS_META.backgroundImageUrl,
    controlRoomImageUrl: NUMBER_EXPRESS_META.controlRoomImageUrl,
    numiAvatarUrl: NUMBER_EXPRESS_META.numiAvatarUrl,
    grandStationImageUrl: NUMBER_EXPRESS_META.grandStationImageUrl,
    maxScore: NUMBER_EXPRESS_META.maxScore,
    totalTasks: NUMBER_EXPRESS_META.totalQuestions,
    stages: INTERNAL_STAGES.map((st) => ({
      id: st.id,
      orderNum: st.orderNum,
      lessonRefVi: st.lessonRefVi,
      lessonRefEn: st.lessonRefEn,
      nameVi: st.nameVi,
      nameEn: st.nameEn,
      subtitleVi: st.subtitleVi,
      subtitleEn: st.subtitleEn,
      storyVi: st.storyVi,
      storyEn: st.storyEn,
      howToVi: st.howToVi,
      howToEn: st.howToEn,
      completionConditionVi: st.completionConditionVi,
      completionConditionEn: st.completionConditionEn,
      rewardTitleVi: st.rewardTitleVi,
      rewardTitleEn: st.rewardTitleEn,
      rewardMessageVi: st.rewardMessageVi,
      rewardMessageEn: st.rewardMessageEn,
      bonusPoints: st.bonusPoints,
      carColor: st.carColor,
      backgroundImageUrl: st.backgroundImageUrl,
      tasks: st.tasks.map(({ answer: _ans, explanationVi: _ev, explanationEn: _ee, successVi: _sv, successEn: _se, ...clientTask }) => clientTask),
    })),
  };
}

export function findNumberExpressTask(taskId: string): InternalTaskDef | undefined {
  for (const st of INTERNAL_STAGES) {
    const found = st.tasks.find((t) => t.id === taskId);
    if (found) return found;
  }
  return undefined;
}

export function isNumberExpressStageUnlocked(
  stageId: NumberExpressStageId,
  completedSystemIds: NumberExpressStageId[]
): boolean {
  const idx = NUMBER_EXPRESS_STAGE_ORDER.indexOf(stageId);
  if (idx <= 0) return true;
  const prevStageId = NUMBER_EXPRESS_STAGE_ORDER[idx - 1];
  return completedSystemIds.includes(prevStageId);
}

export function computeNumberExpressBadgeTier(
  correctCount: number,
  wrongAttempts: number,
  completedFinal: boolean
): NumberExpressBadgeTier {
  if (!completedFinal) return 'none';
  const totalAttempts = Math.max(1, correctCount + wrongAttempts);
  const accuracyPct = (correctCount / totalAttempts) * 100;
  if (accuracyPct >= 90) return 'gold';
  if (accuracyPct >= 75) return 'silver';
  if (accuracyPct >= 60) return 'bronze';
  return 'none';
}

export function buildNumberExpressTitle(tier: NumberExpressBadgeTier): string {
  switch (tier) {
    case 'gold':
      return 'NUMBER EXPRESS MASTER – Gold Dispatcher';
    case 'silver':
      return 'NUMBER EXPRESS MASTER – Silver Dispatcher';
    case 'bronze':
      return 'NUMBER EXPRESS MASTER – Bronze Dispatcher';
    default:
      return 'NUMBER EXPRESS MASTER – Bậc thầy điều hành số học';
  }
}

export function gradeNumberExpressTask(
  task: InternalTaskDef,
  studentAnswer: any
): {
  isCorrect: boolean;
  feedbackVi: string;
  feedbackEn: string;
  explanationVi: string;
  explanationEn: string;
} {
  if (!studentAnswer || typeof studentAnswer !== 'object') {
    return {
      isCorrect: false,
      feedbackVi: 'Em hãy hoàn thành thao tác trên bảng điều khiển trước khi kiểm tra nhé!',
      feedbackEn: 'Complete the control console action before checking!',
      explanationVi: '',
      explanationEn: '',
    };
  }

  let ok = false;
  let customErrVi = '';
  let customErrEn = '';

  switch (task.type) {
    case 'digit_assembler':
    case 'place_period_board': {
      const expected = task.answer.slotValues as Record<string, string>;
      const actual = (studentAnswer.slotValues || {}) as Record<string, string>;
      const keys = Object.keys(expected);
      ok =
        keys.length > 0 &&
        keys.every((k) => normalizeNumberString(actual[k]) === normalizeNumberString(expected[k]));
      break;
    }

    case 'digit_value_input':
    case 'period_decoder': {
      const parsed = parseStrictWholeNumber(studentAnswer.value, false);
      if (!parsed.valid) {
        customErrVi = parsed.errorVi || 'Em hãy nhập một số tự nhiên hợp lệ.';
        customErrEn = parsed.errorEn || 'Please enter a valid whole number.';
      } else {
        const accepted = (task.answer.acceptedNumbers as string[]).map(normalizeNumberString);
        ok = accepted.includes(parsed.normalized);
      }
      break;
    }

    case 'million_booster': {
      const parsedCount = parseStrictWholeNumber(studentAnswer.hundredThousandsCount, false);
      if (!parsedCount.valid) {
        customErrVi = parsedCount.errorVi || 'Hãy nhập số trăm nghìn hợp lệ.';
        customErrEn = parsedCount.errorEn || 'Enter a valid number of hundred-thousands.';
      } else {
        ok =
          studentAnswer.packId === task.answer.packId &&
          parsedCount.normalized === normalizeNumberString(task.answer.hundredThousandsCount);
      }
      break;
    }

    case 'table_cell_inspector': {
      ok =
        studentAnswer.cellId === task.answer.cellId &&
        studentAnswer.periodId === task.answer.periodId;
      break;
    }

    case 'manifest_audit': {
      ok = studentAnswer.boardId === task.answer.boardId;
      break;
    }

    case 'station_match': {
      const expected = task.answer.pairs as Record<string, string>;
      const actual = (studentAnswer.pairs || {}) as Record<string, string>;
      const keys = Object.keys(expected);
      ok = keys.length > 0 && keys.every((k) => actual[k] === expected[k]);
      break;
    }

    case 'screen_fix': {
      ok =
        studentAnswer.screenId === task.answer.screenId &&
        studentAnswer.fixId === task.answer.fixId;
      break;
    }

    case 'rounding_number_line':
    case 'track_marker': {
      ok = studentAnswer.choiceId === task.answer.choiceId;
      break;
    }

    case 'rounding_buckets': {
      const expectedBuckets = task.answer.bucketItems as Record<string, string[]>;
      const actualBuckets = (studentAnswer.bucketItems || {}) as Record<string, string[]>;
      const bucketKeys = Object.keys(expectedBuckets);
      ok = bucketKeys.every((bKey) => {
        const expSet = new Set((expectedBuckets[bKey] || []).map(normalizeNumberString));
        const actArr = (actualBuckets[bKey] || []).map(normalizeNumberString);
        const actSet = new Set(actArr);
        if (expSet.size !== actSet.size || actArr.length !== expSet.size) return false;
        for (const item of expSet) {
          if (!actSet.has(item)) return false;
        }
        return true;
      });
      break;
    }

    case 'dispatch_compare': {
      const expected = task.answer.signs as Record<string, string>;
      const actual = (studentAnswer.signs || {}) as Record<string, string>;
      const keys = Object.keys(expected);
      ok = keys.length > 0 && keys.every((k) => actual[k] === expected[k]);
      break;
    }

    case 'car_ordering': {
      const exp = task.answer.orderedIds as string[];
      const act = Array.isArray(studentAnswer.orderedIds) ? studentAnswer.orderedIds : [];
      ok = exp.length === act.length && exp.every((id, idx) => act[idx] === id);
      break;
    }

    case 'dispatch_bug_hunt': {
      ok =
        studentAnswer.reportId === task.answer.reportId &&
        studentAnswer.fixId === task.answer.fixId;
      break;
    }

    case 'schedule_fill': {
      const expectedMap = task.answer.values as Record<string, string[]>;
      const actualMap = (studentAnswer.values || {}) as Record<string, string>;
      const keys = Object.keys(expectedMap);
      const errsVi: string[] = [];
      const errsEn: string[] = [];
      let allMatched = keys.length > 0;
      keys.forEach((k, idx) => {
        const parsed = parseStrictWholeNumber(actualMap[k], false);
        if (!parsed.valid) {
          allMatched = false;
          errsVi.push(`Ô ${idx + 1}: ${parsed.errorVi}`);
          errsEn.push(`Slot ${idx + 1}: ${parsed.errorEn}`);
        } else if (!expectedMap[k].map(normalizeNumberString).includes(parsed.normalized)) {
          allMatched = false;
        }
      });
      ok = allMatched;
      if (errsVi.length > 0) {
        customErrVi = errsVi.join(' · ');
        customErrEn = errsEn.join(' · ');
      }
      break;
    }

    case 'schedule_anomaly': {
      ok =
        studentAnswer.carId === task.answer.carId &&
        studentAnswer.fixId === task.answer.fixId;
      break;
    }

    case 'grand_linked_step': {
      const stepNum = task.answer.stepNumber;
      if (stepNum === 2) {
        const exp = task.answer.orderedIds as string[];
        const act = Array.isArray(studentAnswer.orderedIds) ? studentAnswer.orderedIds : [];
        ok = exp.length === act.length && exp.every((id, idx) => act[idx] === id);
      } else {
        const expectedMap = task.answer.inputs as Record<string, string[]>;
        const actualMap = (studentAnswer.inputs || {}) as Record<string, string>;
        const keys = Object.keys(expectedMap);
        const errsVi: string[] = [];
        const errsEn: string[] = [];
        let allMatched = keys.length > 0;
        keys.forEach((k, idx) => {
          const parsed = parseStrictWholeNumber(actualMap[k], false);
          if (!parsed.valid) {
            allMatched = false;
            errsVi.push(`Phần (${idx + 1}): ${parsed.errorVi}`);
            errsEn.push(`Part (${idx + 1}): ${parsed.errorEn}`);
          } else if (!expectedMap[k].map(normalizeNumberString).includes(parsed.normalized)) {
            allMatched = false;
          }
        });
        ok = allMatched;
        if (errsVi.length > 0) {
          customErrVi = errsVi.join(' · ');
          customErrEn = errsEn.join(' · ');
        }
      }
      break;
    }

    default:
      ok = false;
  }

  if (ok) {
    return {
      isCorrect: true,
      feedbackVi: task.successVi,
      feedbackEn: task.successEn,
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  return {
    isCorrect: false,
    feedbackVi:
      customErrVi ||
      `Chưa chính xác rồi, không bị trừ điểm đâu! Gợi ý từ Numi: ${task.hintVi}`,
    feedbackEn:
      customErrEn ||
      `Not quite yet—no points deducted! Numi's hint: ${task.hintEn}`,
    explanationVi: '',
    explanationEn: '',
  };
}

export function sanitizeIncomingNumberExpressProgress(raw: any): NumberExpressProgressRecord {
  const now = new Date().toISOString();
  const validStageIds = new Set<NumberExpressStageId>(NUMBER_EXPRESS_STAGE_ORDER);
  const validTaskIds = new Set<string>();
  for (const st of INTERNAL_STAGES) {
    for (const t of st.tasks) validTaskIds.add(t.id);
  }

  const completedTaskIds: string[] = Array.isArray(raw?.completedTaskIds)
    ? Array.from(
        new Set<string>(
          raw.completedTaskIds.map(String).filter((id: string) => validTaskIds.has(id))
        )
      )
    : [];

  const completedSystemIds: NumberExpressStageId[] = [];
  for (const st of INTERNAL_STAGES) {
    if (st.tasks.every((t) => completedTaskIds.includes(t.id))) {
      completedSystemIds.push(st.id);
    }
  }

  const completedFinal = completedSystemIds.includes('grand-challenge');
  const wrongAttempts = Math.max(0, Math.min(10000, Math.round(Number(raw?.wrongAttempts) || 0)));
  const elapsedSeconds = Math.max(0, Math.min(86400, Math.round(Number(raw?.elapsedSeconds) || 0)));
  const attemptsCount = Math.max(1, Math.min(10000, Math.round(Number(raw?.attemptsCount) || 1)));

  // Recompute authoritative score from completedTaskIds & completedSystemIds (prevents tampering or duplicate points!)
  let computedScore = completedTaskIds.length * 10;
  for (const sysId of completedSystemIds) {
    if (sysId === 'grand-challenge') computedScore += 50;
    else computedScore += 30;
  }
  const allSixDone = ['sys-1', 'sys-2', 'sys-3', 'sys-4', 'sys-5', 'sys-6'].every((id) =>
    completedSystemIds.includes(id as NumberExpressStageId)
  );
  const allDone = completedFinal && allSixDone;
  if (allDone) {
    computedScore += 100;
  }

  const badgeTier = computeNumberExpressBadgeTier(
    completedTaskIds.length,
    wrongAttempts,
    allDone
  );
  const titleEarned = allDone ? buildNumberExpressTitle(badgeTier) : '';

  const rawStage = String(raw?.currentStage || 'sys-1') as NumberExpressStageId;
  const currentStage = validStageIds.has(rawStage) ? rawStage : 'sys-1';
  const prevBest = Math.max(0, Math.min(NUMBER_EXPRESS_META.maxScore, Math.round(Number(raw?.bestScore) || 0)));

  return {
    gameId: NUMBER_EXPRESS_GAME_ID,
    status: allDone ? 'completed' : 'in_progress',
    currentStage,
    completedSystemIds,
    completedTaskIds,
    completedFinal: allDone,
    score: Math.min(NUMBER_EXPRESS_META.maxScore, computedScore),
    bestScore: Math.max(prevBest, Math.min(NUMBER_EXPRESS_META.maxScore, computedScore)),
    correctCount: completedTaskIds.length,
    wrongAttempts,
    attemptsCount,
    elapsedSeconds,
    badgeTier,
    titleEarned,
    startedAt: typeof raw?.startedAt === 'string' && raw.startedAt ? raw.startedAt : now,
    updatedAt: now,
    completedAt: allDone && typeof raw?.completedAt === 'string' && raw.completedAt ? raw.completedAt : allDone ? now : null,
  };
}

export function applyNumberExpressRewards(
  progress: NumberExpressProgressRecord,
  task: InternalTaskDef
): {
  nextProgress: NumberExpressProgressRecord;
  pointsEarned: number;
  bonusAwarded: number;
  stageJustCompleted: NumberExpressStageId | null;
  nextStageUnlocked: NumberExpressStageId | null;
  justCompletedGame: boolean;
} {
  const now = new Date().toISOString();
  const completedTaskSet = new Set(progress.completedTaskIds);
  let pointsEarned = 0;

  if (!completedTaskSet.has(task.id)) {
    completedTaskSet.add(task.id);
    pointsEarned = task.points;
  }

  const completedTaskList = Array.from(completedTaskSet);
  const completedSysSet = new Set<NumberExpressStageId>(progress.completedSystemIds);

  let bonusAwarded = 0;
  let stageJustCompleted: NumberExpressStageId | null = null;
  let nextStageUnlocked: NumberExpressStageId | null = null;
  let justCompletedGame = false;

  const stageDef = INTERNAL_STAGES.find((s) => s.id === task.stage)!;
  const stageAllDone = stageDef.tasks.every((t) => completedTaskSet.has(t.id));

  if (stageAllDone && !completedSysSet.has(stageDef.id)) {
    completedSysSet.add(stageDef.id);
    stageJustCompleted = stageDef.id;
    bonusAwarded += stageDef.bonusPoints; // +30 for sys-1..sys-6, +50 for grand-challenge

    const idx = NUMBER_EXPRESS_STAGE_ORDER.indexOf(stageDef.id);
    if (idx >= 0 && idx + 1 < NUMBER_EXPRESS_STAGE_ORDER.length) {
      nextStageUnlocked = NUMBER_EXPRESS_STAGE_ORDER[idx + 1];
    }
  }

  const allSixDone = ['sys-1', 'sys-2', 'sys-3', 'sys-4', 'sys-5', 'sys-6'].every((id) =>
    completedSysSet.has(id as NumberExpressStageId)
  );
  const grandDone = completedSysSet.has('grand-challenge');
  const fullComplete = allSixDone && grandDone;

  if (fullComplete && !progress.completedFinal) {
    justCompletedGame = true;
    bonusAwarded += 100; // +100 full journey completion bonus
  }

  const nextScore = Math.min(
    NUMBER_EXPRESS_META.maxScore,
    progress.score + pointsEarned + bonusAwarded
  );
  const nextBest = Math.max(progress.bestScore, nextScore);
  const nextBadgeTier = computeNumberExpressBadgeTier(
    completedTaskList.length,
    progress.wrongAttempts,
    fullComplete
  );
  const nextTitle = fullComplete
    ? buildNumberExpressTitle(nextBadgeTier)
    : progress.titleEarned;

  const nextCurrentStage =
    nextStageUnlocked && progress.currentStage === stageDef.id
      ? nextStageUnlocked
      : progress.currentStage;

  return {
    nextProgress: {
      ...progress,
      status: fullComplete ? 'completed' : 'in_progress',
      currentStage: nextCurrentStage,
      completedSystemIds: NUMBER_EXPRESS_STAGE_ORDER.filter((id) => completedSysSet.has(id)),
      completedTaskIds: completedTaskList,
      completedFinal: fullComplete,
      score: nextScore,
      bestScore: nextBest,
      correctCount: completedTaskList.length,
      badgeTier: nextBadgeTier,
      titleEarned: nextTitle,
      updatedAt: now,
      completedAt: fullComplete ? progress.completedAt || now : null,
    },
    pointsEarned,
    bonusAwarded,
    stageJustCompleted,
    nextStageUnlocked,
    justCompletedGame,
  };
}
