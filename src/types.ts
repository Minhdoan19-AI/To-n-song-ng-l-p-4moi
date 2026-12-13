export type Language = 'vi' | 'en';
export type UserRole = 'student' | 'admin';
export type UserStatus = 'active' | 'locked';

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  usernameNormalized?: string;
  className: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  soundEffects: boolean;
  bgMusic: boolean;
  volume: number;
  topic1Celebrated: boolean;
}

export interface SiteSettings {
  heroImageUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  updatedAt: string;
}

export interface TopicSummary {
  id: string;
  orderNum: number;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  imageUrl: string;
  lessonCount: number;
  completedLessonsCount: number;
  topicCompleted: boolean;
  topic1Celebrated: boolean;
}

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export interface LessonSummary {
  id: string;
  topicId: string;
  orderNum: number;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  imageUrl: string;
  questionCount: number;
  status: LessonStatus;
  latestScore: number | null;
  bestScore: number | null;
  attemptCount: number;
}

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_number'
  | 'drag_drop'
  | 'matching'
  | 'ordering'
  | 'find_error'
  | 'visual_table'
  | 'essay'
  | 'word_problem';

export interface QuestionClient {
  id: string;
  lessonId: string;
  orderNum: number;
  type: QuestionType;
  promptEn: string;
  promptVi: string;
  hintEn: string;
  hintVi: string;
  options: any;
  visualData: any | null;
  rubric: Array<{ id: string; criterionEn: string; criterionVi: string }> | null;
  points: number;
}

export interface QuestionFull extends QuestionClient {
  correctAnswer: any;
  explanationEn: string;
  explanationVi: string;
  reviewTopicEn: string;
  reviewTopicVi: string;
}

export interface QuestionResultDetail {
  questionId: string;
  orderNum: number;
  type: QuestionType;
  promptEn: string;
  promptVi: string;
  studentAnswer: any;
  correctAnswer: any;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  explanationEn: string;
  explanationVi: string;
  reviewTopicEn: string;
  reviewTopicVi: string;
  rubric: Array<{ id: string; criterionEn: string; criterionVi: string }> | null;
}

export interface LearningResultRecord {
  id: string;
  userId: string;
  lessonId: string;
  lessonOrderNum?: number;
  lessonTitleVi: string;
  lessonTitleEn: string;
  topicId: string;
  startedAt: string;
  completedAt: string;
  score: number;
  correctCount: number;
  incorrectCount: number;
  status: string;
  details?: QuestionResultDetail[];
  reviewTopics?: Array<{ en: string; vi: string }>;
}

export interface TopicCompletionSummary {
  topicId: string;
  titleVi: string;
  titleEn: string;
  lessons: Array<{
    lessonId: string;
    orderNum: number;
    titleVi: string;
    titleEn: string;
    bestScore: number;
    latestScore: number;
    attempts: number;
  }>;
  totalAttempts: number;
  totalCorrectAnswers: number;
  completionPercent: number;
}

// ==================== GAME SUBSYSTEM TYPES ====================

export type GameQuestionMechanism =
  | 'fill_number'
  | 'ordering'
  | 'multiple_choice'
  | 'matching'
  | 'find_error'
  | 'drag_buckets'
  | 'drag_slots'
  | 'multi_select';

export interface GameCodeShard {
  zoneNumber: number;
  id: string;
  codeSymbol: string;
  nameEn: string;
  nameVi: string;
  slotHintEn: string;
  slotHintVi: string;
  color: 'sky' | 'orange' | 'emerald' | 'violet' | 'amber';
}

export interface GameQuestionClient {
  id: string;
  zoneNumber: number;
  orderInGame: number;
  orderInZone: number;
  mechanism: GameQuestionMechanism;
  badgeEn: string;
  badgeVi: string;
  promptEn: string;
  promptVi: string;
  hintEn: string;
  hintVi: string;
  options: any;
  points: number;
}

export interface GameZoneClient {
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
  questions: GameQuestionClient[];
}

export interface GameProgressRecord {
  gameId: string;
  status: 'in_progress' | 'completed';
  unlockedZone: number;
  completedZones: number[];
  solvedQuestionIds: string[];
  earnedCodes: string[];
  gateUnlocked: boolean;
  wrongAttempts: number;
  correctCount: number;
  score: number;
  titleEarned: string;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface GamePayloadResponse {
  game: {
    id: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    storyIntroVi: string;
    storyIntroEn: string;
    mapImageUrl: string;
    backgroundImageUrl: string;
    totalQuestions: number;
    maxScore: number;
    zones: GameZoneClient[];
    shards: GameCodeShard[];
  };
  progress: GameProgressRecord;
}

export interface GameCatalogTopicItem {
  topicId: string;
  orderNum: number;
  topicTitleVi: string;
  topicTitleEn: string;
  topicDescriptionVi: string;
  topicDescriptionEn: string;
  lessonCount: number;
  completedLessonsCount: number;
  topicCompleted: boolean;
  game: {
    id: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    backgroundImageUrl: string;
    totalZones: number;
    totalQuestions: number;
    maxScore: number;
    unitLabelVi?: string;
    unitLabelEn?: string;
    itemLabelVi?: string;
    itemLabelEn?: string;
    stat2LabelVi?: string;
    stat2LabelEn?: string;
    stat3LabelVi?: string;
    stat3LabelEn?: string;
    stat2Value?: string;
    stat3Value?: string;
    revisitLabelVi?: string;
    revisitLabelEn?: string;
    unlocked: boolean;
    unlockRequirementVi: string;
    unlockRequirementEn: string;
    progress: {
      status: 'in_progress' | 'completed';
      score: number;
      correctCount: number;
      completedZonesCount: number;
      earnedShardsCount: number;
      gateUnlocked: boolean;
      titleEarned: string;
    };
  } | null;
}

// ==================== ROBOANGLE (TOPIC 2 GAME) TYPES ====================

export type RoboAngleSpaceId = 'calibration' | 'assembly' | 'arena';

export type AngleCategory = 'acute' | 'right' | 'obtuse' | 'straight';

export type RoboAngleTaskType =
  | 'protractor_measure'
  | 'angle_repair'
  | 'joint_calibration'
  | 'joint_sorting'
  | 'robot_pose'
  | 'angle_inspector'
  | 'arena_classify';

export interface RoboAngleCustomization {
  bodyColor: string;
  eyeStyle: string;
  antennaStyle: string;
  hatStyle: string;
  badgeStyle: string;
}

export interface RoboAngleProgressRecord {
  gameId: 'roboangle-topic-2';
  status: 'in_progress' | 'completed';
  currentSpace: RoboAngleSpaceId;
  completedMission1: boolean;
  completedMission2: boolean;
  completedFinal: boolean;
  completedTaskIds: string[];
  unlockedParts: string[];
  unlockedAccessories: string[];
  customization: RoboAngleCustomization;
  score: number;
  bestScore: number;
  attemptsCount: number;
  wrongAttempts: number;
  titleEarned: string;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface RoboAngleRunRecord {
  id: string;
  userId: string;
  gameId: 'roboangle-topic-2';
  attemptNumber: number;
  score: number;
  completedMission1: boolean;
  completedMission2: boolean;
  completedFinal: boolean;
  wrongAttempts: number;
  titleEarned: string;
  startedAt: string;
  completedAt: string;
}

export interface RoboAngleTaskClient {
  id: string;
  space: RoboAngleSpaceId;
  orderInSpace: number;
  type: RoboAngleTaskType;
  badgeVi: string;
  badgeEn: string;
  titleVi: string;
  titleEn: string;
  promptVi: string;
  promptEn: string;
  hintVi: string;
  hintEn: string;
  points: number;
  config: any;
}

export interface RoboAngleSpaceDef {
  id: RoboAngleSpaceId;
  lessonRefVi: string;
  lessonRefEn: string;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  storyVi: string;
  storyEn: string;
  backgroundImageUrl: string;
  rewardTitleVi: string;
  rewardTitleEn: string;
  rewardMessageVi: string;
  rewardMessageEn: string;
  rewardPartId: string;
  bonusPoints: number;
  tasks: RoboAngleTaskClient[];
}

export interface RoboAngleCustomizationOption {
  id: string;
  category: keyof RoboAngleCustomization;
  labelVi: string;
  labelEn: string;
  swatch?: string;
  unlockHintVi: string;
  unlockHintEn: string;
  defaultUnlocked: boolean;
}

export interface RoboAngleGameDefinition {
  id: 'roboangle-topic-2';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  storyIntroVi: string;
  storyIntroEn: string;
  coverImageUrl: string;
  robiAvatarUrl: string;
  maxScore: number;
  totalTasks: number;
  spaces: RoboAngleSpaceDef[];
  customizationCatalog: RoboAngleCustomizationOption[];
}

// ==================== NUMBER EXPRESS (TOPIC 3 GAME) TYPES ====================

export type NumberExpressStageId =
  | 'sys-1'
  | 'sys-2'
  | 'sys-3'
  | 'sys-4'
  | 'sys-5'
  | 'sys-6'
  | 'grand-challenge';

export type NumberExpressTaskType =
  | 'digit_assembler'
  | 'digit_value_input'
  | 'million_booster'
  | 'place_period_board'
  | 'table_cell_inspector'
  | 'manifest_audit'
  | 'period_decoder'
  | 'station_match'
  | 'screen_fix'
  | 'rounding_number_line'
  | 'rounding_buckets'
  | 'dispatch_compare'
  | 'car_ordering'
  | 'dispatch_bug_hunt'
  | 'schedule_fill'
  | 'track_marker'
  | 'schedule_anomaly'
  | 'grand_linked_step';

export type NumberExpressBadgeTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface NumberExpressProgressRecord {
  gameId: 'number-express-topic-3';
  status: 'in_progress' | 'completed';
  currentStage: NumberExpressStageId;
  completedSystemIds: NumberExpressStageId[];
  completedTaskIds: string[];
  completedFinal: boolean;
  score: number;
  bestScore: number;
  correctCount: number;
  wrongAttempts: number;
  attemptsCount: number;
  elapsedSeconds: number;
  badgeTier: NumberExpressBadgeTier;
  titleEarned: string;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface NumberExpressRunRecord {
  id: string;
  userId: string;
  gameId: 'number-express-topic-3';
  attemptNumber: number;
  score: number;
  correctCount: number;
  wrongAttempts: number;
  completedSystemsCount: number;
  completedFinal: boolean;
  elapsedSeconds: number;
  badgeTier: NumberExpressBadgeTier;
  titleEarned: string;
  startedAt: string;
  completedAt: string;
}

export interface NumberExpressTaskClient {
  id: string;
  stage: NumberExpressStageId;
  orderInStage: number;
  type: NumberExpressTaskType;
  badgeVi: string;
  badgeEn: string;
  titleVi: string;
  titleEn: string;
  promptVi: string;
  promptEn: string;
  hintVi: string;
  hintEn: string;
  points: number;
  config: any;
}

export interface NumberExpressStageDef {
  id: NumberExpressStageId;
  orderNum: number;
  lessonRefVi: string;
  lessonRefEn: string;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  storyVi: string;
  storyEn: string;
  howToVi: string;
  howToEn: string;
  completionConditionVi: string;
  completionConditionEn: string;
  rewardTitleVi: string;
  rewardTitleEn: string;
  rewardMessageVi: string;
  rewardMessageEn: string;
  bonusPoints: number;
  carColor: string;
  backgroundImageUrl?: string;
  tasks: NumberExpressTaskClient[];
}

export interface NumberExpressGameDefinition {
  id: 'number-express-topic-3';
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  storyIntroVi: string;
  storyIntroEn: string;
  coverImageUrl: string;
  controlRoomImageUrl: string;
  numiAvatarUrl: string;
  grandStationImageUrl: string;
  maxScore: number;
  totalTasks: number;
  stages: NumberExpressStageDef[];
}

