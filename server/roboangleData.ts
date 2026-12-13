import type {
  AngleCategory,
  RoboAngleCustomization,
  RoboAngleCustomizationOption,
  RoboAngleGameDefinition,
  RoboAngleProgressRecord,
  RoboAngleSpaceId,
  RoboAngleTaskClient,
} from '../src/types.ts';

export const ROBOANGLE_GAME_ID = 'roboangle-topic-2' as const;

export const DEFAULT_ROBOANGLE_CUSTOMIZATION: RoboAngleCustomization = {
  bodyColor: 'color_sky',
  eyeStyle: 'eyes_happy',
  antennaStyle: 'antenna_orb',
  hatStyle: 'hat_none',
  badgeStyle: 'badge_gear',
};

export const ROBOANGLE_META = {
  id: ROBOANGLE_GAME_ID,
  titleVi: 'ROBOANGLE – XƯỞNG CHẾ TẠO ROBOT',
  titleEn: 'ROBOANGLE – THE ROBOT ENGINEERING LAB',
  subtitleVi: 'Chủ đề 2: Góc và đơn vị đo góc (Hiệu chuẩn · Lắp ráp · Kiểm định)',
  subtitleEn: 'Topic 2: Angles & Angle Units (Calibrate · Assemble · Showdown)',
  descriptionVi:
    'Bước vào Xưởng chế tạo Robot tương lai! Vận dụng thước đo góc, hiệu chuẩn khớp nối và lắp ráp robot hoàn chỉnh với các góc nhọn, góc tù, góc bẹt để tỏa sáng tại Sân khấu Kiểm định.',
  descriptionEn:
    'Enter the futuristic Robot Engineering Lab! Master interactive protractors, calibrate robotic joints, classify acute/obtuse/straight angles, and command your assembled robot on the Testing Arena.',
  backgroundImageUrl: '/src/assets/images/roboangle_lab_cover_1796921854534.jpg',
  robiAvatarUrl: '/src/assets/images/roboangle_guide_robi_1796921856144.jpg',
  totalZones: 3,
  totalQuestions: 13,
  maxScore: 240,
};

export const ROBOANGLE_CUSTOMIZATION_CATALOG: RoboAngleCustomizationOption[] = [
  // Body Colors
  {
    id: 'color_sky',
    category: 'bodyColor',
    labelVi: 'Xanh Kỹ Sư',
    labelEn: 'Lab Cyan',
    swatch: '#0ea5e9',
    unlockHintVi: 'Mở sẵn từ đầu',
    unlockHintEn: 'Unlocked by default',
    defaultUnlocked: true,
  },
  {
    id: 'color_orange',
    category: 'bodyColor',
    labelVi: 'Cam Năng Lượng',
    labelEn: 'Solar Orange',
    swatch: '#f97316',
    unlockHintVi: 'Mở khi xong Phòng Hiệu Chuẩn',
    unlockHintEn: 'Unlocks after Calibration Lab',
    defaultUnlocked: false,
  },
  {
    id: 'color_mint',
    category: 'bodyColor',
    labelVi: 'Xanh Bạc Hà',
    labelEn: 'Neon Mint',
    swatch: '#10b981',
    unlockHintVi: 'Mở khi xong Khu Lắp Ráp',
    unlockHintEn: 'Unlocks after Assembly Zone',
    defaultUnlocked: false,
  },
  {
    id: 'color_gold',
    category: 'bodyColor',
    labelVi: 'Vàng Vô Địch',
    labelEn: 'Champion Gold',
    swatch: '#eab308',
    unlockHintVi: 'Mở khi vượt Sân Khấu Kiểm Định',
    unlockHintEn: 'Unlocks after Testing Arena',
    defaultUnlocked: false,
  },
  // Eye Styles
  {
    id: 'eyes_happy',
    category: 'eyeStyle',
    labelVi: 'Mắt Vui Vẻ',
    labelEn: 'Happy LED',
    unlockHintVi: 'Mở sẵn từ đầu',
    unlockHintEn: 'Unlocked by default',
    defaultUnlocked: true,
  },
  {
    id: 'eyes_visor',
    category: 'eyeStyle',
    labelVi: 'Kính Cảm Biến',
    labelEn: 'Cyber Visor',
    unlockHintVi: 'Mở khi xong Phòng Hiệu Chuẩn',
    unlockHintEn: 'Unlocks after Calibration Lab',
    defaultUnlocked: false,
  },
  {
    id: 'eyes_star',
    category: 'eyeStyle',
    labelVi: 'Mắt Ngôi Sao',
    labelEn: 'Starry Eyes',
    unlockHintVi: 'Mở khi vượt Sân Khấu Kiểm Định',
    unlockHintEn: 'Unlocks after Testing Arena',
    defaultUnlocked: false,
  },
  // Antennas
  {
    id: 'antenna_orb',
    category: 'antennaStyle',
    labelVi: 'Ăng-ten Tròn',
    labelEn: 'Orb Antenna',
    unlockHintVi: 'Mở sẵn từ đầu',
    unlockHintEn: 'Unlocked by default',
    defaultUnlocked: true,
  },
  {
    id: 'antenna_bolt',
    category: 'antennaStyle',
    labelVi: 'Ăng-ten Tia Sét',
    labelEn: 'Bolt Antenna',
    unlockHintVi: 'Mở khi xong Khu Lắp Ráp',
    unlockHintEn: 'Unlocks after Assembly Zone',
    defaultUnlocked: false,
  },
  {
    id: 'antenna_dual',
    category: 'antennaStyle',
    labelVi: 'Ăng-ten Đôi',
    labelEn: 'Twin Radar',
    unlockHintVi: 'Mở khi vượt Sân Khấu Kiểm Định',
    unlockHintEn: 'Unlocks after Testing Arena',
    defaultUnlocked: false,
  },
  // Hats
  {
    id: 'hat_none',
    category: 'hatStyle',
    labelVi: 'Không Đội Mũ',
    labelEn: 'No Helmet',
    unlockHintVi: 'Mở sẵn từ đầu',
    unlockHintEn: 'Unlocked by default',
    defaultUnlocked: true,
  },
  {
    id: 'hat_engineer',
    category: 'hatStyle',
    labelVi: 'Mũ Kỹ Sư',
    labelEn: 'Engineer Helmet',
    unlockHintVi: 'Mở khi xong Khu Lắp Ráp',
    unlockHintEn: 'Unlocks after Assembly Zone',
    defaultUnlocked: false,
  },
  {
    id: 'hat_crown',
    category: 'hatStyle',
    labelVi: 'Vương Miện Robot',
    labelEn: 'Robo Crown',
    unlockHintVi: 'Mở khi vượt Sân Khấu Kiểm Định',
    unlockHintEn: 'Unlocks after Testing Arena',
    defaultUnlocked: false,
  },
  // Badges
  {
    id: 'badge_gear',
    category: 'badgeStyle',
    labelVi: 'Huy Hiệu Bánh Răng',
    labelEn: 'Gear Core',
    unlockHintVi: 'Mở sẵn từ đầu',
    unlockHintEn: 'Unlocked by default',
    defaultUnlocked: true,
  },
  {
    id: 'badge_protractor',
    category: 'badgeStyle',
    labelVi: 'Huy Hiệu Thước Góc',
    labelEn: 'Protractor Core',
    unlockHintVi: 'Mở khi xong Phòng Hiệu Chuẩn',
    unlockHintEn: 'Unlocks after Calibration Lab',
    defaultUnlocked: false,
  },
  {
    id: 'badge_rocket',
    category: 'badgeStyle',
    labelVi: 'Huy Hiệu Tên Lửa',
    labelEn: 'Rocket Core',
    unlockHintVi: 'Mở khi vượt Sân Khấu Kiểm Định',
    unlockHintEn: 'Unlocks after Testing Arena',
    defaultUnlocked: false,
  },
];

interface InternalTaskDef extends RoboAngleTaskClient {
  answerKey: any;
  explanationVi: string;
  explanationEn: string;
}

const CALIBRATION_TASKS: InternalTaskDef[] = [
  {
    id: 'cal_protractor_1',
    space: 'calibration',
    orderInSpace: 1,
    type: 'protractor_measure',
    badgeVi: 'Thước đo góc · Nhiệm vụ 1',
    badgeEn: 'Protractor · Task 1',
    titleVi: 'Đo góc cảm biến thứ nhất',
    titleEn: 'Measure Sensor Angle #1',
    promptVi:
      'Kéo tâm thước đo góc vào đúng đỉnh O, xoay vạch 0° trùng với cạnh OA rồi đọc và nhập số đo góc AOB (độ).',
    promptEn:
      'Drag the protractor center onto vertex O, align the 0° baseline with ray OA, then read and enter the measure of angle AOB (degrees).',
    hintVi:
      'Đặt chấm tâm thước trùng điểm O, vạch 0° nằm dọc theo tia OA. Sau đó nhìn tia OB chỉ vạch bao nhiêu độ trên vòng cung nhé!',
    hintEn:
      'Align the protractor center dot with vertex O and the 0° line along ray OA. Then read the degree mark crossed by ray OB!',
    points: 10,
    config: {
      angleName: 'AOB',
      vertexLabel: 'O',
      ray1Label: 'A',
      ray2Label: 'B',
      vertexX: 220,
      vertexY: 225,
      baseAngleDeg: 0,
      targetDeg: 60,
      toleranceDeg: 2,
      centerTolerancePx: 26,
      alignToleranceDeg: 8,
    },
    answerKey: { targetDeg: 60, baseAngleDeg: 0, vertexX: 220, vertexY: 225 },
    explanationVi: 'Tâm thước trùng đỉnh O, vạch 0° trùng cạnh OA và cạnh OB chỉ đúng 60°.',
    explanationEn: 'Protractor center sits on O, 0° aligns with ray OA, and ray OB reads 60°.',
  },
  {
    id: 'cal_protractor_2',
    space: 'calibration',
    orderInSpace: 2,
    type: 'protractor_measure',
    badgeVi: 'Thước đo góc · Nhiệm vụ 2',
    badgeEn: 'Protractor · Task 2',
    titleVi: 'Đo góc cảm biến nghiêng',
    titleEn: 'Measure Tilted Sensor Angle',
    promptVi:
      'Góc MON hơi nghiêng! Hãy kéo tâm thước vào đỉnh O, xoay thước để vạch 0° trùng tia OM và đo góc MON.',
    promptEn:
      'Angle MON is tilted! Drag the protractor center to vertex O, rotate the 0° baseline onto ray OM, and measure angle MON.',
    hintVi:
      'Đừng quên xoay thước bằng nút xoay tròn để cạnh đáy thước nằm khít trên tia OM trước khi đọc số đo ở tia ON nhé!',
    hintEn:
      'Remember to rotate the protractor using its handle so the baseline aligns with ray OM before reading ray ON!',
    points: 10,
    config: {
      angleName: 'MON',
      vertexLabel: 'O',
      ray1Label: 'M',
      ray2Label: 'N',
      vertexX: 220,
      vertexY: 220,
      baseAngleDeg: 15,
      targetDeg: 120,
      toleranceDeg: 2,
      centerTolerancePx: 26,
      alignToleranceDeg: 8,
    },
    answerKey: { targetDeg: 120, baseAngleDeg: 15, vertexX: 220, vertexY: 220 },
    explanationVi: 'Khi đặt tâm tại O và xoay vạch 0° theo tia OM (nghiêng 15°), tia ON chỉ đúng 120°.',
    explanationEn: 'With the center on O and 0° aligned along ray OM (tilted 15°), ray ON points to 120°.',
  },
  {
    id: 'cal_repair_1',
    space: 'calibration',
    orderInSpace: 3,
    type: 'angle_repair',
    badgeVi: 'Sửa bảng thông số góc',
    badgeEn: 'Angle Blueprint Repair',
    titleVi: 'Khôi phục nhãn đỉnh, cạnh và đơn vị đo góc',
    titleEn: 'Restore Vertex, Sides & Degree Unit',
    promptVi:
      'Bảng thông số góc BAC bị mất ký hiệu! Hãy ghép đúng Đỉnh, hai Cạnh, đơn vị đo góc và sửa đơn vị sai trên đồng hồ.',
    promptEn:
      'Angle BAC schematic lost its labels! Match the correct Vertex, two Sides, degree unit symbol, and fix the wrong unit on the gauge.',
    hintVi:
      'Góc BAC có đỉnh ở giữa là A, hai cạnh xuất phát từ A là AB và AC. Đơn vị đo góc là độ (ký hiệu °).',
    hintEn:
      'Angle BAC has vertex A in the middle and two rays AB and AC starting from A. Angles are measured in degrees (°).',
    points: 10,
    config: {
      vertexLabel: 'A',
      ray1Label: 'B',
      ray2Label: 'C',
      measureDeg: 70,
      brokenGaugeText: '90 cm',
      vertexOptions: ['A', 'B', 'C', 'O'],
      sideOptions: ['AB', 'AC', 'BC', 'OA'],
      unitOptions: ['°', 'cm', 'kg', 'ml'],
      gaugeFixOptions: ['90°', '90 cm', '90 dm', '90 g'],
    },
    answerKey: {
      vertex: 'A',
      sides: ['AB', 'AC'],
      unit: '°',
      gaugeFix: '90°',
    },
    explanationVi:
      'Góc BAC có đỉnh A, hai cạnh AB và AC; đơn vị đo góc là độ (°), vì vậy đồng hồ phải hiển thị 90°.',
    explanationEn:
      'Angle BAC has vertex A and sides AB, AC; angles are measured in degrees (°), so the gauge must show 90°.',
  },
  {
    id: 'cal_joint_1',
    space: 'calibration',
    orderInSpace: 4,
    type: 'joint_calibration',
    badgeVi: 'Hiệu chuẩn khớp · Cánh tay',
    badgeEn: 'Joint Calibration · Arm',
    titleVi: 'Xoay khớp cánh tay đạt đúng 60°',
    titleEn: 'Calibrate Arm Joint to 60°',
    promptVi:
      'Kéo đầu cánh tay robot (hoặc chỉnh núm xoay) để góc tạo bởi cánh tay và trục ngang đạt đúng 60° (±3°).',
    promptEn:
      'Drag the robotic arm tip (or turn the fine dial) so the joint angle equals 60° (±3°).',
    hintVi: 'Nhìn số đo góc trực tiếp đang thay đổi khi em kéo cánh tay và dừng lại khi đạt 60°!',
    hintEn: 'Watch the live degree readout update as you drag the arm tip, and lock it in at 60°!',
    points: 10,
    config: {
      jointLabelVi: 'Khớp Khuỷu Tay Phải',
      jointLabelEn: 'Right Elbow Joint',
      initialDeg: 20,
      targetDeg: 60,
      toleranceDeg: 3,
      minDeg: 10,
      maxDeg: 175,
    },
    answerKey: { targetDeg: 60, toleranceDeg: 3 },
    explanationVi: 'Khớp khuỷu tay đã khóa ở 60° — đây là một góc nhọn nhỏ hơn 90°.',
    explanationEn: 'Elbow joint locked at 60° — an acute angle smaller than 90°.',
  },
  {
    id: 'cal_joint_2',
    space: 'calibration',
    orderInSpace: 5,
    type: 'joint_calibration',
    badgeVi: 'Hiệu chuẩn khớp · Tay nâng',
    badgeEn: 'Joint Calibration · Lift',
    titleVi: 'Xoay khớp vai nâng đạt đúng 135°',
    titleEn: 'Calibrate Shoulder Joint to 135°',
    promptVi:
      'Hiệu chuẩn khớp vai robot mở rộng đến đúng 135° (±3°) để cảm biến góc hoàn tất kiểm tra.',
    promptEn:
      'Rotate the shoulder joint open to 135° (±3°) to complete the angle sensor check.',
    hintVi: '135° lớn hơn 90° nhưng nhỏ hơn 180°. Hãy kéo cánh tay mở rộng qua vạch 90° nhé!',
    hintEn: '135° is larger than 90° and smaller than 180°. Swing the arm past the 90° mark!',
    points: 10,
    config: {
      jointLabelVi: 'Khớp Vai Robot',
      jointLabelEn: 'Robot Shoulder Joint',
      initialDeg: 45,
      targetDeg: 135,
      toleranceDeg: 3,
      minDeg: 10,
      maxDeg: 175,
    },
    answerKey: { targetDeg: 135, toleranceDeg: 3 },
    explanationVi: 'Khớp vai đã đạt 135° — Bộ cảm biến góc sẵn sàng gắn lên khung Robot!',
    explanationEn: 'Shoulder joint calibrated to 135° — Angle Sensor is ready to mount!',
  },
];

const ASSEMBLY_TASKS: InternalTaskDef[] = [
  {
    id: 'asm_sort_1',
    space: 'assembly',
    orderInSpace: 1,
    type: 'joint_sorting',
    badgeVi: 'Phân loại khớp nối',
    badgeEn: 'Joint Sorting',
    titleVi: 'Phân loại 6 khớp nối theo Góc nhọn, Góc tù, Góc bẹt',
    titleEn: 'Sort 6 Joints into Acute, Obtuse & Straight',
    promptVi:
      'Kéo hoặc chạm để đưa từng khớp cơ khí vào đúng hộp loại góc. Có thể bật thước góc vuông kiểm tra nếu cần!',
    promptEn:
      'Drag or assign each mechanical joint into the matching angle bin. Toggle the Right-Angle Helper tool if needed!',
    hintVi:
      'Góc nhọn bé hơn góc vuông (< 90°); Góc tù lớn hơn góc vuông nhưng bé hơn góc bẹt (90° < x < 180°); Góc bẹt bằng 180° (hai cạnh thẳng hàng).',
    hintEn:
      'Acute < 90°; Obtuse is between 90° and 180°; Straight = 180° (two rays form a straight line).',
    points: 10,
    config: {
      joints: [
        { id: 'j_35', label: 'K-01', deg: 35, tiltDeg: -10 },
        { id: 'j_110', label: 'K-02', deg: 110, tiltDeg: 0 },
        { id: 'j_180', label: 'K-03', deg: 180, tiltDeg: 0 },
        { id: 'j_75', label: 'K-04', deg: 75, tiltDeg: 15 },
        { id: 'j_150', label: 'K-05', deg: 150, tiltDeg: -12 },
        { id: 'j_50', label: 'K-06', deg: 50, tiltDeg: 5 },
      ],
    },
    answerKey: {
      j_35: 'acute',
      j_110: 'obtuse',
      j_180: 'straight',
      j_75: 'acute',
      j_150: 'obtuse',
      j_50: 'acute',
    },
    explanationVi:
      '35°, 75°, 50° đều bé hơn 90° (góc nhọn); 110°, 150° lớn hơn 90° và bé hơn 180° (góc tù); 180° là góc bẹt.',
    explanationEn:
      '35°, 75°, 50° are < 90° (acute); 110°, 150° are between 90° and 180° (obtuse); 180° is straight.',
  },
  {
    id: 'asm_pose_1',
    space: 'assembly',
    orderInSpace: 2,
    type: 'robot_pose',
    badgeVi: 'Tạo dáng Robot · Thử thách 1',
    badgeEn: 'Robot Pose · Challenge 1',
    titleVi: 'Điều chỉnh khớp khuỷu tay phải tạo GÓC NHỌN',
    titleEn: 'Pose Right Arm Elbow to form an ACUTE ANGLE',
    promptVi:
      'Kéo tay phải của Robot sao cho góc tại khớp khuỷu tay phải là Góc nhọn (nhỏ hơn 90°, trong khoảng 25° – 84°).',
    promptEn:
      'Drag the Robot’s right arm so its right elbow joint forms an Acute Angle (smaller than 90°, between 25° and 84°).',
    hintVi: 'Gập cánh tay phải lại gần vai để độ mở góc tại khuỷu tay nhỏ hơn 90° nhé!',
    hintEn: 'Fold the right forearm closer toward the upper arm so the elbow angle is strictly under 90°!',
    points: 10,
    config: {
      targetLimb: 'rightElbow',
      targetCategory: 'acute' as AngleCategory,
      minValidDeg: 25,
      maxValidDeg: 84,
      initialPose: {
        leftShoulderDeg: 35,
        leftElbowDeg: 135,
        rightShoulderDeg: 35,
        rightElbowDeg: 120,
        leftHipDeg: 25,
        rightHipDeg: 25,
      },
    },
    answerKey: { targetLimb: 'rightElbow', targetCategory: 'acute', minValidDeg: 25, maxValidDeg: 84 },
    explanationVi: 'Tuyệt vời! Khớp khuỷu tay phải có số đo nhỏ hơn 90° nên là Góc nhọn.',
    explanationEn: 'Awesome! The right elbow measures less than 90°, forming a clear Acute Angle.',
  },
  {
    id: 'asm_pose_2',
    space: 'assembly',
    orderInSpace: 3,
    type: 'robot_pose',
    badgeVi: 'Tạo dáng Robot · Thử thách 2',
    badgeEn: 'Robot Pose · Challenge 2',
    titleVi: 'Điều chỉnh khớp chân trái tạo GÓC TÙ',
    titleEn: 'Pose Left Leg Hip/Knee to form an OBTUSE ANGLE',
    promptVi:
      'Kéo chân trái của Robot sao cho góc tạo bởi thân và chân trái là Góc tù (lớn hơn 90° và nhỏ hơn 180°, từ 96° – 165°).',
    promptEn:
      'Drag the Robot’s left leg so the highlighted hip angle forms an Obtuse Angle (between 96° and 165°).',
    hintVi: 'Mở chân trái rộng qua vạch góc vuông 90° nhưng chưa duỗi thẳng thành 180° nhé!',
    hintEn: 'Swing the left leg open past 90° without reaching 180°!',
    points: 10,
    config: {
      targetLimb: 'leftHip',
      targetCategory: 'obtuse' as AngleCategory,
      minValidDeg: 96,
      maxValidDeg: 165,
      initialPose: {
        leftShoulderDeg: 35,
        leftElbowDeg: 65,
        rightShoulderDeg: 35,
        rightElbowDeg: 65,
        leftHipDeg: 45,
        rightHipDeg: 25,
      },
    },
    answerKey: { targetLimb: 'leftHip', targetCategory: 'obtuse', minValidDeg: 96, maxValidDeg: 165 },
    explanationVi: 'Chính xác! Góc mở của chân trái lớn hơn 90° và bé hơn 180°, tạo thành Góc tù vững chắc.',
    explanationEn: 'Correct! The left hip angle is greater than 90° and less than 180° — an Obtuse Angle.',
  },
  {
    id: 'asm_pose_3',
    space: 'assembly',
    orderInSpace: 4,
    type: 'robot_pose',
    badgeVi: 'Tạo dáng Robot · Thử thách 3',
    badgeEn: 'Robot Pose · Challenge 3',
    titleVi: 'Duỗi thẳng khớp khuỷu tay trái tạo GÓC BẸT (180°)',
    titleEn: 'Extend Left Elbow to form a STRAIGHT ANGLE (180°)',
    promptVi:
      'Kéo cánh tay trái duỗi thẳng hàng với phần tay trên để khớp khuỷu tay trái tạo thành Góc bẹt (176° – 180°).',
    promptEn:
      'Straighten the left forearm so the left elbow joint forms a Straight Angle (176° – 180°).',
    hintVi: 'Duỗi thẳng hoàn toàn cẳng tay trái và cánh tay trên thành một đường thẳng 180°!',
    hintEn: 'Extend the left forearm completely straight with the upper arm to hit 180°!',
    points: 10,
    config: {
      targetLimb: 'leftElbow',
      targetCategory: 'straight' as AngleCategory,
      minValidDeg: 176,
      maxValidDeg: 180,
      initialPose: {
        leftShoulderDeg: 85,
        leftElbowDeg: 105,
        rightShoulderDeg: 85,
        rightElbowDeg: 65,
        leftHipDeg: 30,
        rightHipDeg: 30,
      },
    },
    answerKey: { targetLimb: 'leftElbow', targetCategory: 'straight', minValidDeg: 176, maxValidDeg: 180 },
    explanationVi: 'Chuẩn 180°! Hai đoạn cánh tay nằm trên cùng một đường thẳng, tạo nên Góc bẹt.',
    explanationEn: 'Spot on at 180°! Both arm segments form one straight line — a Straight Angle.',
  },
  {
    id: 'asm_inspect_1',
    space: 'assembly',
    orderInSpace: 5,
    type: 'angle_inspector',
    badgeVi: 'Kiểm tra lỗi lắp ráp',
    badgeEn: 'Angle Inspector',
    titleVi: 'Phát hiện và sửa nhãn góc bị gắn sai trên 3 Robot mẫu',
    titleEn: 'Spot & Fix Mislabeled Angles on 3 Prototype Robots',
    promptVi:
      'Kiểm tra kỹ số đo góc trên từng bản thiết kế Robot mẫu và chọn lại tên loại góc đúng cho cả 3 trường hợp.',
    promptEn:
      'Inspect the measured angle on each prototype schematic and pick the accurate angle classification for all 3 cases.',
    hintVi:
      'So sánh số đo với 90° và 180°: 45° < 90°; 90° < 125° < 180°; 180° là góc bẹt.',
    hintEn:
      'Compare each angle against 90° and 180°: 45° < 90°; 90° < 125° < 180°; 180° is a straight angle.',
    points: 10,
    config: {
      cases: [
        {
          id: 'case_a',
          robotNameVi: 'Robot Mẫu A (Khớp Vai)',
          robotNameEn: 'Prototype A (Shoulder)',
          deg: 45,
          wrongLabelVi: 'Góc tù',
          wrongLabelEn: 'Obtuse angle',
        },
        {
          id: 'case_b',
          robotNameVi: 'Robot Mẫu B (Khớp Gối)',
          robotNameEn: 'Prototype B (Knee)',
          deg: 125,
          wrongLabelVi: 'Góc nhọn',
          wrongLabelEn: 'Acute angle',
        },
        {
          id: 'case_c',
          robotNameVi: 'Robot Mẫu C (Cánh Tay)',
          robotNameEn: 'Prototype C (Arm Span)',
          deg: 180,
          wrongLabelVi: 'Góc vuông',
          wrongLabelEn: 'Right angle',
        },
      ],
    },
    answerKey: {
      case_a: 'acute',
      case_b: 'obtuse',
      case_c: 'straight',
    },
    explanationVi:
      '45° là Góc nhọn (không phải góc tù); 125° là Góc tù (không phải góc nhọn); 180° là Góc bẹt (không phải góc vuông).',
    explanationEn:
      '45° is Acute (not obtuse); 125° is Obtuse (not acute); 180° is Straight (not right).',
  },
];

const ARENA_TASKS: InternalTaskDef[] = [
  {
    id: 'arena_1',
    space: 'arena',
    orderInSpace: 1,
    type: 'protractor_measure',
    badgeVi: 'Vòng 1 · Đo góc Hologram',
    badgeEn: 'Round 1 · Hologram Measurement',
    titleVi: 'Đo chùm tia Hologram góc HKL trên sân khấu',
    titleEn: 'Measure Stage Hologram Angle HKL',
    promptVi:
      'Đặt tâm thước đo góc vào đỉnh K, xoay vạch 0° trùng tia KH và đo chính xác số đo góc HKL.',
    promptEn:
      'Place the protractor center on vertex K, align the 0° baseline with ray KH, and enter the exact degree measure of angle HKL.',
    hintVi: 'Góc HKL nghiêng 15°; xoay thước khớp với tia KH trước rồi đọc vạch độ tại tia KL!',
    hintEn: 'Angle HKL is tilted by 15°; align the protractor with ray KH first, then read ray KL!',
    points: 10,
    config: {
      angleName: 'HKL',
      vertexLabel: 'K',
      ray1Label: 'H',
      ray2Label: 'L',
      vertexX: 220,
      vertexY: 220,
      baseAngleDeg: -15,
      targetDeg: 75,
      toleranceDeg: 2,
      centerTolerancePx: 26,
      alignToleranceDeg: 8,
    },
    answerKey: { targetDeg: 75, baseAngleDeg: -15, vertexX: 220, vertexY: 220 },
    explanationVi: 'Tia sáng sân khấu tạo góc HKL = 75° (góc nhọn). Robot đã nạp năng lượng vòng 1!',
    explanationEn: 'Stage laser angle HKL measures 75° (acute). Round 1 energy charged!',
  },
  {
    id: 'arena_2',
    space: 'arena',
    orderInSpace: 2,
    type: 'arena_classify',
    badgeVi: 'Vòng 2 · Nhận diện góc Robot',
    badgeEn: 'Round 2 · Angle Recognition',
    titleVi: 'Nhận diện góc trình diễn trên Robot',
    titleEn: 'Identify the Robot’s Stage Pose Angle',
    promptVi:
      'Robot đang trình diễn tư thế phát sáng ở khớp tay phải với số đo 130°. Khớp này tạo thành loại góc nào?',
    promptEn:
      'The Robot strikes a glowing stage pose with its right arm joint measuring 130°. Which type of angle is this?',
    hintVi: 'So sánh 130° với 90° (góc vuông) và 180° (góc bẹt): 90° < 130° < 180°.',
    hintEn: 'Compare 130° with 90° (right) and 180° (straight): 90° < 130° < 180°.',
    points: 10,
    config: {
      highlightJoint: 'rightElbow',
      displayDeg: 130,
      pose: {
        leftShoulderDeg: 40,
        leftElbowDeg: 80,
        rightShoulderDeg: 70,
        rightElbowDeg: 130,
        leftHipDeg: 28,
        rightHipDeg: 28,
      },
      options: [
        { id: 'acute', labelVi: 'Góc nhọn', labelEn: 'Acute angle' },
        { id: 'right', labelVi: 'Góc vuông', labelEn: 'Right angle' },
        { id: 'obtuse', labelVi: 'Góc tù', labelEn: 'Obtuse angle' },
        { id: 'straight', labelVi: 'Góc bẹt', labelEn: 'Straight angle' },
      ],
    },
    answerKey: 'obtuse',
    explanationVi: '130° lớn hơn 90° và nhỏ hơn 180° nên đây là Góc tù!',
    explanationEn: '130° is greater than 90° and smaller than 180°, so it is an Obtuse angle!',
  },
  {
    id: 'arena_3',
    space: 'arena',
    orderInSpace: 3,
    type: 'robot_pose',
    badgeVi: 'Vòng 3 · Điều khiển Robot',
    badgeEn: 'Round 3 · Direct Robot Control',
    titleVi: 'Điều khiển cánh tay phải tạo Góc tù để kích hoạt Cúp Kiểm Định',
    titleEn: 'Command Right Arm to an Obtuse Angle to Power the Trophy',
    promptVi:
      'Điều khiển trực tiếp khớp khuỷu tay phải của Robot đạt một Góc tù (trong khoảng 105° – 155°) để kích hoạt năng lượng tối đa!',
    promptEn:
      'Directly manipulate the Robot’s right elbow joint into an Obtuse Angle (105° – 155°) to trigger full power!',
    hintVi: 'Kéo cẳng tay phải mở rộng lớn hơn 90° (từ 105° đến 155°) rồi nhấn Xác nhận nhé!',
    hintEn: 'Drag the right forearm open past 90° (between 105° and 155°), then press Confirm!',
    points: 10,
    config: {
      targetLimb: 'rightElbow',
      targetCategory: 'obtuse' as AngleCategory,
      minValidDeg: 105,
      maxValidDeg: 155,
      initialPose: {
        leftShoulderDeg: 55,
        leftElbowDeg: 135,
        rightShoulderDeg: 75,
        rightElbowDeg: 55,
        leftHipDeg: 32,
        rightHipDeg: 32,
      },
    },
    answerKey: { targetLimb: 'rightElbow', targetCategory: 'obtuse', minValidDeg: 105, maxValidDeg: 155 },
    explanationVi:
      'Xuất sắc! Robot đã kích hoạt toàn bộ năng lượng và đạt danh hiệu KỸ SƯ ROBOT NHÍ!',
    explanationEn:
      'Brilliant! Your Robot reached full power and earned the JUNIOR ROBOT ENGINEER title!',
  },
];

const ALL_TASKS: InternalTaskDef[] = [...CALIBRATION_TASKS, ...ASSEMBLY_TASKS, ...ARENA_TASKS];

function toClientTask(t: InternalTaskDef): RoboAngleTaskClient {
  return {
    id: t.id,
    space: t.space,
    orderInSpace: t.orderInSpace,
    type: t.type,
    badgeVi: t.badgeVi,
    badgeEn: t.badgeEn,
    titleVi: t.titleVi,
    titleEn: t.titleEn,
    promptVi: t.promptVi,
    promptEn: t.promptEn,
    hintVi: t.hintVi,
    hintEn: t.hintEn,
    points: t.points,
    config: t.config,
  };
}

export function buildRoboAngleDefinition(): RoboAngleGameDefinition {
  return {
    id: ROBOANGLE_GAME_ID,
    titleVi: ROBOANGLE_META.titleVi,
    titleEn: ROBOANGLE_META.titleEn,
    subtitleVi: ROBOANGLE_META.subtitleVi,
    subtitleEn: ROBOANGLE_META.subtitleEn,
    storyIntroVi:
      'Chào mừng em đến với Xưởng chế tạo Robot ROBOANGLE! Hãy cùng ROBI hiệu chuẩn thiết bị đo góc, lắp ráp các khớp góc nhọn – góc tù – góc bẹt và bước lên Sân khấu Kiểm định nhé!',
    storyIntroEn:
      'Welcome to the ROBOANGLE Robot Engineering Lab! Join ROBI to calibrate angle instruments, assemble acute/obtuse/straight joints, and shine at the Testing Arena!',
    coverImageUrl: ROBOANGLE_META.backgroundImageUrl,
    robiAvatarUrl: ROBOANGLE_META.robiAvatarUrl,
    maxScore: ROBOANGLE_META.maxScore,
    totalTasks: ALL_TASKS.length,
    spaces: [
      {
        id: 'calibration',
        lessonRefVi: 'Bài 1: Góc và đơn vị đo góc',
        lessonRefEn: 'Lesson 1: Angles & Degree Units',
        nameVi: '1. Phòng Hiệu Chuẩn',
        nameEn: '1. Calibration Lab',
        subtitleVi: 'Đo góc bằng thước · Sửa nhãn góc · Hiệu chuẩn khớp',
        subtitleEn: 'Protractor Control · Angle Repair · Joint Calibration',
        storyVi:
          'Các thiết bị đo góc trong xưởng bị lệch thông số! Hãy giúp ROBI đo chính xác từng góc và sửa bảng mạch để nhận Bộ cảm biến góc.',
        storyEn:
          'The lab’s angle instruments are misaligned! Help ROBI measure each angle accurately and repair the gauges to earn the Angle Sensor.',
        backgroundImageUrl: '/src/assets/images/roboangle_calibration_bg_1796921854345.jpg',
        rewardTitleVi: 'Bộ cảm biến góc',
        rewardTitleEn: 'Angle Sensor',
        rewardMessageVi: 'Hiệu chuẩn thành công! Các thiết bị đo góc đã hoạt động trở lại.',
        rewardMessageEn: 'Calibration successful! All angle measuring devices are back online.',
        rewardPartId: 'angle_sensor',
        bonusPoints: 30,
        tasks: CALIBRATION_TASKS.map(toClientTask),
      },
      {
        id: 'assembly',
        lessonRefVi: 'Bài 2: Góc nhọn, góc tù, góc bẹt',
        lessonRefEn: 'Lesson 2: Acute, Obtuse & Straight Angles',
        nameVi: '2. Khu Lắp Ráp Robot',
        nameEn: '2. Robot Assembly Zone',
        subtitleVi: 'Phân loại khớp · Tạo dáng Robot · Kiểm tra lỗi góc',
        subtitleEn: 'Joint Sorting · Robot Pose Challenge · Angle Inspector',
        storyVi:
          'Đã có Bộ cảm biến góc! Giờ hãy phân loại các khớp nối cơ khí, điều chỉnh tư thế robot và rà soát lỗi để hoàn thiện Bộ khung Robot.',
        storyEn:
          'With the Angle Sensor ready, sort the mechanical joints, pose the articulated robot, and spot assembly errors to finish the Robot Frame.',
        backgroundImageUrl: '/src/assets/images/roboangle_assembly_bg_1796921856224.jpg',
        rewardTitleVi: 'Bộ khung Robot hoàn chỉnh',
        rewardTitleEn: 'Complete Robot Frame',
        rewardMessageVi: 'Robot đã được lắp ráp thành công! Sẵn sàng bước vào sân khấu kiểm định.',
        rewardMessageEn: 'Robot assembly complete! Ready to enter the Testing Arena.',
        rewardPartId: 'robot_frame',
        bonusPoints: 30,
        tasks: ASSEMBLY_TASKS.map(toClientTask),
      },
      {
        id: 'arena',
        lessonRefVi: 'Tổng hợp Chủ đề 2 · Robot Showdown',
        lessonRefEn: 'Topic 2 Showdown · Final Verification',
        nameVi: '3. Sân Khấu Kiểm Định',
        nameEn: '3. Robot Testing Arena',
        subtitleVi: 'Đo góc Hologram · Nhận diện góc · Điều khiển Robot',
        subtitleEn: 'Hologram Measure · Angle Recognition · Direct Control',
        storyVi:
          'Robot đã hoàn chỉnh! Vượt qua 3 thử thách trực tiếp trên sân khấu ánh sáng để nhận danh hiệu KỸ SƯ ROBOT NHÍ và mở xưởng tùy biến!',
        storyEn:
          'Your Robot is assembled! Pass 3 live stage challenges to earn the JUNIOR ROBOT ENGINEER title and unlock the Customization Studio!',
        backgroundImageUrl: '/src/assets/images/roboangle_arena_bg_1796921855084.jpg',
        rewardTitleVi: 'Huy hiệu Kỹ sư Robot Nhí',
        rewardTitleEn: 'Junior Robot Engineer Badge',
        rewardMessageVi:
          'Chúc mừng! Robot đạt chuẩn kỹ thuật và chính thức tốt nghiệp Xưởng ROBOANGLE!',
        rewardMessageEn:
          'Congratulations! Your Robot passed every test and graduated from ROBOANGLE Lab!',
        rewardPartId: 'golden_badge',
        bonusPoints: 50,
        tasks: ARENA_TASKS.map(toClientTask),
      },
    ],
    customizationCatalog: ROBOANGLE_CUSTOMIZATION_CATALOG,
  };
}

export function findRoboAngleTask(taskId: string): InternalTaskDef | undefined {
  return ALL_TASKS.find((t) => t.id === taskId);
}

function normalizeAngleDeltaDeg(a: number, b: number): number {
  let diff = ((a - b) % 360 + 540) % 360 - 180;
  return Math.abs(diff);
}

export interface RoboAngleVerifyOutcome {
  isCorrect: boolean;
  feedbackVi: string;
  feedbackEn: string;
  explanationVi: string;
  explanationEn: string;
}

export function gradeRoboAngleTask(task: InternalTaskDef, answer: any): RoboAngleVerifyOutcome {
  if (task.type === 'protractor_measure') {
    const centerDist = Number(answer?.centerDistPx);
    const baselineDiff = Number(answer?.baselineDiffDeg);
    const measuredDeg = Number(answer?.measuredDeg);

    if (!Number.isFinite(centerDist) || !Number.isFinite(baselineDiff)) {
      return {
        isCorrect: false,
        feedbackVi:
          'Hãy kéo thước đo góc đặt lên góc cần đo trước khi kiểm tra kết quả nhé!',
        feedbackEn:
          'Please drag and place the protractor onto the angle before checking!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    if (centerDist > Number(task.config.centerTolerancePx ?? 26)) {
      return {
        isCorrect: false,
        feedbackVi: `Tâm thước đo góc vẫn chưa đặt đúng vào đỉnh ${task.config.vertexLabel}. Hãy kéo tâm thước (chấm đỏ) sát vào đỉnh ${task.config.vertexLabel} nhé!`,
        feedbackEn: `The protractor center is not aligned with vertex ${task.config.vertexLabel}. Drag the red center dot onto vertex ${task.config.vertexLabel}!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    const alignTol = Number(task.config.alignToleranceDeg ?? 8);
    // Baseline aligns if protractor rotation is within tolerance of baseAngleDeg OR baseAngleDeg + 180 (either half of baseline lies along ray)
    const alignedRay1 =
      normalizeAngleDeltaDeg(Number(answer?.protractorRotDeg ?? 0), Number(task.config.baseAngleDeg ?? 0)) <=
        alignTol ||
      normalizeAngleDeltaDeg(
        Number(answer?.protractorRotDeg ?? 0),
        Number(task.config.baseAngleDeg ?? 0) + 180
      ) <= alignTol;

    if (!alignedRay1 && baselineDiff > alignTol) {
      return {
        isCorrect: false,
        feedbackVi: `Vạch 0° của thước chưa trùng với cạnh ${task.config.vertexLabel}${task.config.ray1Label}. Hãy xoay thước để cạnh đáy thước nằm khít theo cạnh góc nhé!`,
        feedbackEn: `The 0° baseline is not aligned with ray ${task.config.vertexLabel}${task.config.ray1Label}. Rotate the protractor so its baseline sits along the ray!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    if (!Number.isFinite(measuredDeg)) {
      return {
        isCorrect: false,
        feedbackVi: 'Em hãy nhập số đo góc đọc được từ thước đo góc vào ô đáp án nhé!',
        feedbackEn: 'Enter the degree measure you read from the protractor into the answer box!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    const tol = Number(task.config.toleranceDeg ?? 2);
    if (Math.abs(measuredDeg - Number(task.answerKey.targetDeg)) > tol) {
      return {
        isCorrect: false,
        feedbackVi: `Thước đã đặt đúng vị trí rồi, nhưng số đo ${measuredDeg}° chưa chính xác. Hãy đọc lại vạch mà cạnh ${task.config.vertexLabel}${task.config.ray2Label} đi qua (tính từ vạch 0° ở cạnh ${task.config.vertexLabel}${task.config.ray1Label})!`,
        feedbackEn: `Great protractor placement, but ${measuredDeg}° is off. Read the scale starting from 0° on ray ${task.config.vertexLabel}${task.config.ray1Label} up to ray ${task.config.vertexLabel}${task.config.ray2Label}!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: 'Tuyệt vời! Đặt thước chuẩn xác và đọc đúng số đo góc!',
      feedbackEn: 'Spot on! Accurate protractor placement and degree reading!',
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'angle_repair') {
    const vertex = String(answer?.vertex || '').trim().toUpperCase();
    const sidesRaw = Array.isArray(answer?.sides) ? answer.sides.map((s: any) => String(s).trim().toUpperCase()) : [];
    const unit = String(answer?.unit || '').trim();
    const gaugeFix = String(answer?.gaugeFix || '').trim();

    const expectedSides: string[] = task.answerKey.sides;
    const sidesValid =
      sidesRaw.length === 2 &&
      new Set(sidesRaw).size === 2 &&
      expectedSides.every((s) => sidesRaw.includes(s));

    if (!vertex || sidesRaw.length < 2 || !unit || !gaugeFix) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy chọn đầy đủ Đỉnh, 2 Cạnh, Đơn vị đo góc và Sửa nhãn đồng hồ nhé!',
        feedbackEn: 'Please fill in the Vertex, 2 Sides, Degree Unit, and Gauge Fix!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    if (
      vertex !== task.answerKey.vertex ||
      !sidesValid ||
      unit !== task.answerKey.unit ||
      gaugeFix !== task.answerKey.gaugeFix
    ) {
      return {
        isCorrect: false,
        feedbackVi:
          'Có thông số sửa chữa chưa khớp! Hãy kiểm tra lại: đỉnh nằm ở giữa tên góc, 2 cạnh xuất phát từ đỉnh và góc đo bằng độ (°).',
        feedbackEn:
          'Some repair tags do not match yet! Remember: the vertex is the middle letter, sides start at the vertex, and angles use degrees (°).',
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: 'Bảng thông số góc đã được sửa hoàn chỉnh!',
      feedbackEn: 'Angle schematic fully repaired!',
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'joint_calibration') {
    const deg = Number(answer?.angleDeg);
    if (!Number.isFinite(deg)) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy xoay khớp cánh tay đến vị trí yêu cầu trước khi xác nhận!',
        feedbackEn: 'Rotate the arm joint to the target angle before confirming!',
        explanationVi: '',
        explanationEn: '',
      };
    }
    const target = Number(task.answerKey.targetDeg);
    const tol = Number(task.answerKey.toleranceDeg ?? 3);
    if (Math.abs(deg - target) > tol) {
      const hintDirVi = deg < target ? 'tăng thêm' : 'giảm bớt';
      const hintDirEn = deg < target ? 'increase' : 'decrease';
      return {
        isCorrect: false,
        feedbackVi: `Khớp đang ở ${Math.round(deg)}°. Hãy ${hintDirVi} một chút để đạt đúng ${target}° (±${tol}°)!`,
        feedbackEn: `Joint is at ${Math.round(deg)}°. ${hintDirEn.charAt(0).toUpperCase() + hintDirEn.slice(1)} it slightly to reach ${target}° (±${tol}°)!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: `Hiệu chuẩn khớp chính xác ở ${Math.round(deg)}°!`,
      feedbackEn: `Joint calibrated accurately at ${Math.round(deg)}°!`,
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'joint_sorting') {
    const placements = answer?.placements && typeof answer.placements === 'object' ? answer.placements : {};
    const expected = task.answerKey as Record<string, string>;
    const keys = Object.keys(expected);
    const allAssigned = keys.every((k) => Boolean(placements[k]));
    if (!allAssigned) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy phân loại đủ cả 6 khớp nối vào 3 hộp Góc nhọn, Góc tù, Góc bẹt trước khi kiểm tra!',
        feedbackEn: 'Please sort all 6 joints into Acute, Obtuse, or Straight bins first!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    const wrongCount = keys.filter((k) => placements[k] !== expected[k]).length;
    if (wrongCount > 0) {
      return {
        isCorrect: false,
        feedbackVi: `Còn ${wrongCount} khớp nối đặt nhầm hộp. Em có thể bật công cụ "So sánh góc vuông 90°" để kiểm tra lại nhé!`,
        feedbackEn: `${wrongCount} joint(s) are in the wrong bin. Try toggling the "90° Right-Angle Helper" to double-check!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: 'Cả 6 khớp nối cơ khí đã được phân loại chính xác!',
      feedbackEn: 'All 6 mechanical joints sorted accurately!',
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'robot_pose') {
    const deg = Number(answer?.angleDeg);
    const { targetCategory, minValidDeg, maxValidDeg } = task.answerKey;
    if (!Number.isFinite(deg)) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy kéo bộ phận Robot được đánh dấu để tạo tư thế góc theo yêu cầu!',
        feedbackEn: 'Drag the highlighted robot limb to form the requested angle!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    if (deg < minValidDeg || deg > maxValidDeg) {
      const catVi =
        targetCategory === 'acute'
          ? 'Góc nhọn (< 90°)'
          : targetCategory === 'obtuse'
          ? 'Góc tù (90° < góc < 180°)'
          : 'Góc bẹt (180°)';
      const catEn =
        targetCategory === 'acute'
          ? 'an Acute angle (< 90°)'
          : targetCategory === 'obtuse'
          ? 'an Obtuse angle (90° < angle < 180°)'
          : 'a Straight angle (180°)';
      return {
        isCorrect: false,
        feedbackVi: `Khớp hiện đang đo ${Math.round(deg)}°, chưa đạt ${catVi} (yêu cầu ${minValidDeg}°–${maxValidDeg}°). Hãy kéo chỉnh lại khớp nhé!`,
        feedbackEn: `Current joint reads ${Math.round(deg)}°, which does not match ${catEn} (requires ${minValidDeg}°–${maxValidDeg}°). Adjust the limb!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: `Robot đã tạo tư thế chuẩn ở ${Math.round(deg)}°!`,
      feedbackEn: `Robot pose locked in at ${Math.round(deg)}°!`,
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'angle_inspector') {
    const selections = answer?.selections && typeof answer.selections === 'object' ? answer.selections : {};
    const expected = task.answerKey as Record<string, string>;
    const keys = Object.keys(expected);
    if (!keys.every((k) => Boolean(selections[k]))) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy chọn nhãn góc đúng cho cả 3 Robot mẫu trước khi xác nhận!',
        feedbackEn: 'Please select the corrected angle classification for all 3 prototype robots!',
        explanationVi: '',
        explanationEn: '',
      };
    }

    const wrong = keys.filter((k) => selections[k] !== expected[k]).length;
    if (wrong > 0) {
      return {
        isCorrect: false,
        feedbackVi: `Vẫn còn ${wrong} mẫu robot chưa sửa đúng nhãn góc. Nhớ so sánh với 90° và 180° nhé!`,
        feedbackEn: `${wrong} prototype robot tag(s) still need correction. Compare each number with 90° and 180°!`,
        explanationVi: '',
        explanationEn: '',
      };
    }

    return {
      isCorrect: true,
      feedbackVi: 'Đã phát hiện và sửa sạch lỗi lắp ráp cho cả 3 Robot mẫu!',
      feedbackEn: 'All 3 prototype angle labels corrected!',
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  if (task.type === 'arena_classify') {
    const choice = String(answer?.choice || '').trim();
    if (!choice) {
      return {
        isCorrect: false,
        feedbackVi: 'Hãy chọn loại góc phù hợp với tư thế Robot trên sân khấu!',
        feedbackEn: 'Please choose the angle type matching the Robot pose on stage!',
        explanationVi: '',
        explanationEn: '',
      };
    }
    if (choice !== task.answerKey) {
      return {
        isCorrect: false,
        feedbackVi: 'Chưa chính xác! Hãy quan sát số đo 130° so với góc vuông 90° và góc bẹt 180° nhé.',
        feedbackEn: 'Not quite! Compare 130° against a 90° right angle and a 180° straight angle.',
        explanationVi: '',
        explanationEn: '',
      };
    }
    return {
      isCorrect: true,
      feedbackVi: 'Chính xác! Đó là một Góc tù 130°!',
      feedbackEn: 'Correct! That pose forms a 130° Obtuse angle!',
      explanationVi: task.explanationVi,
      explanationEn: task.explanationEn,
    };
  }

  return {
    isCorrect: false,
    feedbackVi: 'Không xác định được nhiệm vụ.',
    feedbackEn: 'Unknown task type.',
    explanationVi: '',
    explanationEn: '',
  };
}

export function sanitizeIncomingRoboAngleProgress(raw: any): RoboAngleProgressRecord {
  const now = new Date().toISOString();
  const spaceRaw = String(raw?.currentSpace || 'calibration') as RoboAngleSpaceId;
  const currentSpace: RoboAngleSpaceId =
    spaceRaw === 'assembly' || spaceRaw === 'arena' ? spaceRaw : 'calibration';

  const completedTaskIds: string[] = Array.isArray(raw?.completedTaskIds)
    ? Array.from(new Set<string>((raw.completedTaskIds as unknown[]).map(String))).slice(0, 40)
    : [];
  const unlockedParts: string[] = Array.isArray(raw?.unlockedParts)
    ? Array.from(new Set<string>((raw.unlockedParts as unknown[]).map(String))).slice(0, 10)
    : [];
  const unlockedAccessories: string[] = Array.isArray(raw?.unlockedAccessories)
    ? Array.from(new Set<string>((raw.unlockedAccessories as unknown[]).map(String))).slice(0, 20)
    : [];

  const cust = raw?.customization && typeof raw.customization === 'object' ? raw.customization : {};
  const customization: RoboAngleCustomization = {
    bodyColor: String(cust.bodyColor || DEFAULT_ROBOANGLE_CUSTOMIZATION.bodyColor).slice(0, 32),
    eyeStyle: String(cust.eyeStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.eyeStyle).slice(0, 32),
    antennaStyle: String(cust.antennaStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.antennaStyle).slice(0, 32),
    hatStyle: String(cust.hatStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.hatStyle).slice(0, 32),
    badgeStyle: String(cust.badgeStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.badgeStyle).slice(0, 32),
  };

  const score = Math.max(0, Math.min(500, Math.round(Number(raw?.score ?? 0))));
  const bestScore = Math.max(score, Math.min(500, Math.round(Number(raw?.bestScore ?? score))));

  return {
    gameId: ROBOANGLE_GAME_ID,
    status: raw?.status === 'completed' ? 'completed' : 'in_progress',
    currentSpace,
    completedMission1: Boolean(raw?.completedMission1),
    completedMission2: Boolean(raw?.completedMission2),
    completedFinal: Boolean(raw?.completedFinal),
    completedTaskIds,
    unlockedParts,
    unlockedAccessories,
    customization,
    score,
    bestScore,
    attemptsCount: Math.max(1, Math.min(10000, Math.round(Number(raw?.attemptsCount ?? 1)))),
    wrongAttempts: Math.max(0, Math.min(10000, Math.round(Number(raw?.wrongAttempts ?? 0)))),
    titleEarned: String(raw?.titleEarned || '').slice(0, 120),
    startedAt: typeof raw?.startedAt === 'string' && raw.startedAt ? raw.startedAt.slice(0, 64) : now,
    updatedAt: now,
    completedAt: typeof raw?.completedAt === 'string' && raw.completedAt ? raw.completedAt.slice(0, 64) : null,
  };
}

export function applyRoboAngleCompletionRewards(
  progress: RoboAngleProgressRecord,
  task: InternalTaskDef
): {
  nextProgress: RoboAngleProgressRecord;
  pointsEarned: number;
  bonusAwarded: number;
  missionJustCompleted: RoboAngleSpaceId | null;
  justCompletedGame: boolean;
} {
  const taskSet = new Set(progress.completedTaskIds);
  let pointsEarned = 0;
  if (!taskSet.has(task.id)) {
    taskSet.add(task.id);
    pointsEarned = task.points;
  }

  let completedMission1 = progress.completedMission1;
  let completedMission2 = progress.completedMission2;
  let completedFinal = progress.completedFinal;
  let bonusAwarded = 0;
  let missionJustCompleted: RoboAngleSpaceId | null = null;
  let justCompletedGame = false;

  const partsSet = new Set(progress.unlockedParts);
  const accSet = new Set(progress.unlockedAccessories);

  if (!completedMission1 && CALIBRATION_TASKS.every((t) => taskSet.has(t.id))) {
    completedMission1 = true;
    bonusAwarded += 30;
    missionJustCompleted = 'calibration';
    partsSet.add('angle_sensor');
    accSet.add('color_orange');
    accSet.add('eyes_visor');
    accSet.add('badge_protractor');
  }

  if (!completedMission2 && ASSEMBLY_TASKS.every((t) => taskSet.has(t.id))) {
    completedMission2 = true;
    bonusAwarded += 30;
    missionJustCompleted = 'assembly';
    partsSet.add('robot_frame');
    accSet.add('color_mint');
    accSet.add('antenna_bolt');
    accSet.add('hat_engineer');
  }

  let nextStatus = progress.status;
  let titleEarned = progress.titleEarned;
  let completedAt = progress.completedAt;

  if (!completedFinal && ARENA_TASKS.every((t) => taskSet.has(t.id))) {
    completedFinal = true;
    bonusAwarded += 50;
    missionJustCompleted = 'arena';
    justCompletedGame = true;
    nextStatus = 'completed';
    titleEarned = 'Junior Robot Engineer – Kỹ sư Robot Nhí';
    completedAt = new Date().toISOString();
    partsSet.add('golden_badge');
    accSet.add('color_gold');
    accSet.add('eyes_star');
    accSet.add('antenna_dual');
    accSet.add('hat_crown');
    accSet.add('badge_rocket');
  }

  const nextScore = Math.min(500, progress.score + pointsEarned + bonusAwarded);
  const nextBest = Math.max(progress.bestScore, nextScore);

  return {
    nextProgress: {
      ...progress,
      status: nextStatus,
      completedMission1,
      completedMission2,
      completedFinal,
      completedTaskIds: Array.from(taskSet),
      unlockedParts: Array.from(partsSet),
      unlockedAccessories: Array.from(accSet),
      score: nextScore,
      bestScore: nextBest,
      titleEarned,
      completedAt,
      updatedAt: new Date().toISOString(),
    },
    pointsEarned,
    bonusAwarded,
    missionJustCompleted,
    justCompletedGame,
  };
}
