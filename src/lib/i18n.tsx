import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'en' | 'bn';

const STORAGE_KEY = 'cardpulse_lang_v1';

export interface Translations {
  // Navigation & Common
  navQuizzes: string;
  navClasses: string;
  navCards: string;
  navCardsShort: string;
  navReports: string;
  navLiveScan: string;
  active: string;
  cancel: string;
  confirm: string;
  create: string;
  done: string;
  reset: string;
  exit: string;
  previous: string;
  next: string;
  correct: string;
  incorrect: string;
  key: string;
  card: string;
  student: string;
  classLabel: string;
  quizLabel: string;
  switchLangLabel: string;
  switchLangAria: string;

  // Offline & PWA
  offlineBanner: string;
  installApp: string;
  installIOS: string;
  iosGuideTitle: string;
  iosStep1Pre: string;
  iosStep1Bold: string;
  iosStep1Post: string;
  iosStep2Pre: string;
  iosStep2Bold: string;
  iosStep2Post: string;
  iosStep3Pre: string;
  iosStep3Bold: string;
  iosStep3Post: string;
  gotIt: string;

  // Quizzes View
  quizzesTitle: string;
  quizzesSubtitle: string;
  generateWithAi: string;
  newQuiz: string;
  quizTitleLabel: string;
  quizTitlePlaceholder: string;
  notesOptionalLabel: string;
  notesPlaceholder: string;
  savedQuizzes: (count: number) => string;
  noQuizzesYet: string;
  questionsCount: (count: number) => string;
  selectOrCreateQuiz: string;
  optionalQuizNotesPlaceholder: string;
  present: string;
  scanQuiz: string;
  duplicateQuiz: string;
  deleteQuiz: string;
  questionN: (n: number) => string;
  scanThis: string;
  questionPromptPlaceholder: string;
  optionPlaceholder: (opt: string) => string;
  correctKeyBadge: (opt: string) => string;
  addQuestion: string;
  modeQuizBuilder: string;
  modeQuestionBank: string;
  topicTagLabel: string;
  topicTagPlaceholder: string;
  classTagLabel: string;
  classTagPlaceholder: string;
  searchQuizzesPlaceholder: string;
  searchBankPlaceholder: string;
  allTopicsFilter: string;
  untaggedFilter: string;
  allClassesFilter: string;
  noClassTagFilter: string;
  bankEmptyTitle: string;
  bankEmptySub: string;
  bankAddToActive: string;
  bankAddedNotice: string;
  bankEditSource: string;
  bankCountLabel: (shown: number, total: number) => string;
  shuffleOrderBtn: string;
  shuffleOptionsBtn: string;
  shuffledOrderNotice: string;
  shuffledOptionsNotice: string;
  confirmShuffleOptionsText: string;
  shuffleNowBtn: string;

  // AI Quiz Generator Modal
  aiModalTitle: string;
  aiModalSubtitle: string;
  aiTopicLabel: string;
  aiTopicPlaceholder: string;
  aiLanguageLabel: string;
  aiCountLabel: string;
  aiCountOption: (n: number) => string;
  aiGradeLabel: string;
  aiGradePlaceholder: string;
  aiTargetLabel: string;
  aiTargetNew: string;
  aiTargetAppend: string;
  aiGenerateBtn: string;
  aiGenerating: string;
  aiErrorGeneric: string;
  aiErrorNetwork: string;

  // Classes View
  classesTitle: string;
  classesSubtitle: string;
  newClass: string;
  classNameLabel: string;
  classNamePlaceholder: string;
  subjectOptionalLabel: string;
  subjectPlaceholder: string;
  yourClasses: (count: number) => string;
  noClassesYet: string;
  cardsRatio: (count: number, total: number) => string;
  selectOrCreateClass: string;
  addSubjectPlaceholder: string;
  importCsv: string;
  exportCsv: string;
  printCards: string;
  addStudentLabel: string;
  studentNamePlaceholder: string;
  cardNumberLabel: string;
  fullCards: string;
  addBtn: string;
  bulkBtn: string;
  bulkHelper: string;
  importNamesBtn: string;
  colCardHash: string;
  colStudentName: string;
  colRemove: string;
  noStudentsYet: string;
  errAllCardsUsed: string;
  errBulkLimit: (count: number) => string;
  msgAddedStudents: (count: number) => string;
  errCsvEmpty: string;
  msgCsvComplete: (added: number, updated: number) => string;
  errCsvSkipped: (skipped: number) => string;
  rosterSearchPlaceholder: string;
  rosterNoMatch: string;
  cardsRemainingLabel: (remaining: number) => string;

  // Card Generator View
  cardGenTitle: string;
  cardGenSubtitle: (count: number, pages: number) => string;
  printA4Cards: string;
  cardRangeLabel: string;
  to: string;
  presetActiveClass: string;
  presetAll60: string;
  a4LayoutLabel: string;
  twoPerPage: string;
  fourPerPage: string;
  showStudentNames: string;
  cutGuides: string;
  printingTip: string;
  sheetHeader: (sheet: number, total: number) => string;
  inspect: string;
  unassignedCard: string;
  answerPointingUp: string;
  topEdgeFacing: (opt: string) => string;
  previewHoldUp: string;
  downloadPng: string;
  jumpToSheetLabel: string;

  // Live Scanner View
  noClassesOption: string;
  noQuizzesOption: string;
  revealAnswer: string;
  answerRevealed: string;
  reportBtn: string;
  modeCamera: string;
  modeSimulator: string;
  modePhoto: string;
  inFrame: string;
  camRear: string;
  camFront: string;
  shuffleCards: string;
  requestingCamera: string;
  requestingCameraSub: string;
  cameraUnavailable: string;
  cameraErrUnsupported: string;
  cameraErrDenied: string;
  cameraErrGeneric: string;
  trySimulator: string;
  uploadPhoto: string;
  photoPromptTitle: string;
  photoPromptSub: string;
  chooseImage: string;
  uploadAnotherPhoto: string;
  photoNoCards: string;
  photoDetected: (count: number) => string;
  recordedToast: (label: string) => string;
  zoomLabel: string;
  flashlight: string;
  flashOn: string;
  allScannedBanner: (count: number) => string;
  missingLabel: (count: number) => string;
  moreCount: (count: number) => string;
  showAll: string;
  showLess: string;
  simBenchNote: string;
  questionOf: (current: number, total: number) => string;
  untitledQuestion: string;
  selectQuizWithQuestion: string;
  liveResponsesTitle: string;
  scannedCountLine: (scanned: number, total: number | string) => string;
  pctCorrect: (pct: number) => string;
  classChecklistTitle: string;
  tapToEdit: string;
  noStudentsInRoster: string;
  arAnswerStatus: (opt: string, isCorrect: boolean) => string;

  // Present Mode View
  scannedShort: (scanned: number, total: number) => string;
  timesUp: string;
  correctAnswerLabel: (opt: string) => string;
  votesCount: (count: number) => string;
  cardsReceivedNote: (scanned: number, total: number) => string;
  cardsStripBtn: string;
  revealGraphBtn: string;
  hideGraphBtn: string;
  shortcutHint: string;

  // Reports View
  reportsTitle: string;
  reportsSubtitle: string;
  printPdf: string;
  clearData: string;
  clearResultsConfirm: string;
  singleQuiz: string;
  multiQuizProgress: string;
  progressTitle: string;
  progressSubtitle: (count: number, className: string) => string;
  noQuizzesAssessedYet: string;
  openLiveScan: string;
  colAverage: string;
  classAccuracy: string;
  ofCorrect: (correct: number, total: number) => string;
  studentsRecorded: string;
  uniqueCardsScanned: string;
  totalScans: string;
  savedInBrowser: string;
  questionsMetric: string;
  mcqItems: string;
  reviewRecommended: (count: number) => string;
  reaskBtn: (n: number) => string;
  notScannedLine: (count: number) => string;
  noResponsesYet: string;
  noResponsesYetSub: string;
  questionBreakdown: string;
  scanLink: string;
  noScans: string;
  individualAccuracy: string;
  studentsCountLabel: (count: number) => string;
  colScore: string;
  colAccuracy: string;
  backupTitle: string;
  backupSubtitle: string;
  backupJsonBtn: string;
  restoreJsonBtn: string;
  resetDemoBtn: string;
  resetConfirmText: string;
  msgBackupDownloaded: string;
  msgStarterRestored: string;
  msgBackupRestored: string;
  readyToRestore: (classes: number, quizzes: number) => string;
  restoreNowBtn: string;
  printReportTitle: string;
  printReportMultiSub: string;
  printDateLabel: string;
  printOverallLabel: string;
  unassignedCardName: (num: number) => string;

  // Cloud Sync
  cloudSyncBtn: string;
  cloudSyncedShort: string;
  cloudSyncingShort: string;
  cloudErrorShort: string;
  cloudPanelTitle: string;
  cloudSignedOutDesc: string;
  cloudSignInGoogle: string;
  gmailSignInShort: string;
  gmailBannerTitle: string;
  gmailBannerDesc: string;
  gmailDismissAria: string;
  cloudSigningIn: string;
  cloudSignedInDesc: string;
  cloudUploadLocalBtn: string;
  cloudUploadingBtn: string;
  cloudUploadDone: (classes: number, quizzes: number, responses: number) => string;
  cloudSignOutBtn: string;
  cloudLocalOnlyNote: string;
  cloudEmptyRemoteNote: string;
  cloudFollowSessionLabel: string;
  cloudAuthError: string;
  cloudPopupClosed: string;

  // Gamification
  leaderboardTab: string;
  classQuestTitle: string;
  classLevelLabel: (lv: number) => string;
  totalXpLabel: (xp: number) => string;
  xpToNextLevel: (xp: number) => string;
  topStreakLabel: string;
  badgesUnlockedLabel: string;
  perfectQuizzesLabel: string;
  celebrateBtn: string;
  podiumTitle: string;
  xpLeaderboardTitle: string;
  colRank: string;
  colLevelXp: string;
  colStreak: string;
  colBadges: string;
  tierStarter: string;
  tierExplorer: string;
  tierScholar: string;
  tierChampion: string;
  tierMaster: string;
  badgeFirstScan: string;
  badgeFirstScanDesc: string;
  badgeSharpShooter: string;
  badgeSharpShooterDesc: string;
  badgeHotStreak: string;
  badgeHotStreakDesc: string;
  badgePerfectQuiz: string;
  badgePerfectQuizDesc: string;
  badgeActiveLearner: string;
  badgeActiveLearnerDesc: string;
  badgeXpLegend: string;
  badgeXpLegendDesc: string;
  gamificationEmptyTitle: string;
  gamificationEmptySub: string;
  xpRulesHint: string;
  badgeShowcaseTitle: string;
  streakSuffix: (n: number) => string;
  greatJobBanner: (pct: number) => string;

  // Classroom Joy Features (Team Battle, Wheel, Today's Stars, Drum-Roll)
  teamBattleTitle: string;
  teamBattleBtn: string;
  teamBattleSub: string;
  teamsCountOption: (n: number) => string;
  teamPointsLabel: (pts: number) => string;
  teamLeaderBadge: string;
  teamEmptySub: string;
  teamMembersCount: (n: number) => string;
  spinWheelBtn: string;
  spinWheelTitle: string;
  spinNowBtn: string;
  spinningText: string;
  avoidRepeatsLabel: string;
  resetWheelBtn: string;
  wheelWinnerLabel: string;
  spinAgainBtn: string;
  wheelAllPicked: string;
  wheelNoStudents: string;
  wheelRemainingLabel: (left: number, total: number) => string;
  todaysStarsBtn: string;
  todaysStarsTitle: string;
  todaysStarsSubtitle: string;
  celebrateAgainBtn: string;
  starTopStreak: string;
  starMostActive: string;
  starWinningTeam: string;
  starClassAccuracy: string;
  starNoDataYet: string;
  drumRollLabel: string;

  // Classroom Management Tools
  toolsBtn: string;
  toolsModalTitle: string;
  toolsModalSubtitle: string;
  toolNoiseTab: string;
  toolLightTab: string;
  toolBellTab: string;
  toolGroupsTab: string;
  toolJarTab: string;
  toolTimerTab: string;
  noiseStartMic: string;
  noiseStopMic: string;
  noiseSensitivity: string;
  noiseAlertSound: string;
  noiseStatusIdle: string;
  noiseStatusQuiet: string;
  noiseStatusModerate: string;
  noiseStatusLoud: string;
  noiseHintQuiet: string;
  noiseHintModerate: string;
  noiseHintLoud: string;
  noiseErrDenied: string;
  noiseErrUnsupported: string;
  lightRedTitle: string;
  lightRedDesc: string;
  lightYellowTitle: string;
  lightYellowDesc: string;
  lightGreenTitle: string;
  lightGreenDesc: string;
  bellBtnDesk: string;
  bellBtnChime: string;
  bellBtnClap: string;
  bellBtnWhistle: string;
  bellMsgEyes: string;
  bellMsgHands: string;
  bellMsgQuiet: string;
  bellMsgFreeze: string;
  bellCustomPlaceholder: string;
  bellTapHint: string;
  groupsSizeLabel: string;
  groupsShuffleBtn: string;
  groupsCopyBtn: string;
  groupsCopiedBtn: string;
  groupsLabel: (n: number) => string;
  groupsEmptySub: string;
  jarTitle: string;
  jarGoalLabel: string;
  jarProgressLabel: (cur: number, goal: number) => string;
  jarFullBanner: string;
  jarReasonFocus: string;
  jarReasonHelp: string;
  jarReasonReady: string;
  jarReasonTeam: string;
  jarResetBtn: string;
  timerActivityPlaceholder: string;
  timerStartBtn: string;
  timerPauseBtn: string;
  timerDoneBanner: string;
  timerPresetMin: (m: number) => string;
  timerCustomAdd: string;

  // Extra Classroom Joy Tools (Dice/Coin, Mystery Box, Cheer Burst, Brain Break, Bonus 2x, Mood Poll)
  toolDiceTab: string;
  toolGiftTab: string;
  toolBreakTab: string;
  toolMoodTab: string;
  toolCheerTab: string;
  diceModeLabel: string;
  coinModeLabel: string;
  diceOneLabel: string;
  diceTwoLabel: string;
  diceRollBtn: string;
  diceTotalLabel: (n: number) => string;
  coinFlipBtn: string;
  coinHeads: string;
  coinTails: string;
  giftTitle: string;
  giftSubtitle: string;
  giftShuffleBtn: string;
  giftBoxLabel: (n: number) => string;
  giftTapPrompt: string;
  breakTitle: string;
  breakPickBtn: string;
  breakStart30: string;
  breakStart60: string;
  breakDoneLabel: string;
  moodTitle: string;
  moodSubtitle: string;
  moodOptionA: string;
  moodOptionB: string;
  moodOptionC: string;
  moodOptionD: string;
  moodResetBtn: string;
  moodTapHint: string;
  cheerTitle: string;
  cheerSubtitle: string;
  cheerStar: string;
  cheerRocket: string;
  cheerHeart: string;
  cheerTrophy: string;
  cheerSparkle: string;
  bonusBtnLabel: string;
  bonusBannerTitle: string;

  // Kahoot-style Round Top 5 Leaderboard & Final Best 3 Podium
  kahootTop5Btn: string;
  kahootPodiumBtn: string;
  kahootTop5Title: string;
  kahootTop5Sub: (q: number, total: number) => string;
  kahootNextQuestionBtn: string;
  kahootShowPodiumBtn: string;
  kahootRoundPts: (pts: number) => string;
  kahootNoScansYet: string;
  kahootColRank: string;
  kahootColStudent: string;
  kahootColPoints: string;
  kahootColStreak: string;
  kahootCorrectPill: string;
  kahootWrongPill: string;
  kahootNewBadge: string;
  kahootPodiumTitle: string;
  kahootPodiumSubtitle: string;
  kahootChampionBadge: string;
  kahootRunnersUpTitle: string;
  kahootBackToScan: string;
  kahootOpenReport: string;
  kahootCorrectRatio: (c: number, t: number) => string;
  kahootRevealPodiumAgain: string;
  kahootPtsUnit: string;
  kahootFirstPlace: string;
  kahootSecondPlace: string;
  kahootThirdPlace: string;
  kahootDrumRollPrompt: string;
  kahootSkipRevealBtn: string;
  kahootAutoTip: string;

  // Quiz Background Music
  musicOnBtn: string;
  musicOffBtn: string;
  musicTensionBadge: string;

  // Printable Certificates
  certBtn: string;
  certTitle: string;
  certSubtitle: string;
  certSchoolPlaceholder: string;
  certTeacherPlaceholder: string;
  certAwardHeading: string;
  certPresentedTo: string;
  certForAchievement: string;
  certTeacherSign: string;
  certDateLabel: string;
  certDownloadPng: string;
  certPrintBtn: string;
  certSelectStudent: string;
  certSelectAward: string;
  certChampion: string;
  certRunnerUp2: string;
  certRunnerUp3: string;
  certTopStreak: string;
  certMostActive: string;
  certStarParticipant: string;
  certQuizScoreLine: (pts: number, acc: number) => string;

  // Missed Questions Revision Round
  revisionBtn: string;
  revisionTitle: string;
  revisionSubtitle: string;
  revisionThresholdLabel: string;
  revisionThresholdAll: string;
  revisionEmptyMsg: string;
  revisionShowAnswer: string;
  revisionHideAnswer: string;
  revisionExplanationLabel: string;
  revisionExplanationPlaceholder: string;
  revisionMarkReviewed: string;
  revisionReviewedDone: string;
  revisionProgressLabel: (done: number, total: number) => string;

  // Quick Attendance Mode
  toolAttendanceTab: string;
  attTitle: string;
  attSubtitle: string;
  attPresent: string;
  attLate: string;
  attAbsent: string;
  attUnmarked: string;
  attMarkAllPresent: string;
  attSyncFromScan: string;
  attCopySummary: string;
  attExportCsv: string;
  attCopiedMsg: string;
  attSyncedMsg: (n: number) => string;
  attNoStudents: string;
  attStatusCycleHint: string;

  // Parent Progress Report Cards
  parentReportBtn: string;
  parentReportTitle: string;
  parentReportSubtitle: string;
  parentTrendUp: string;
  parentTrendSteady: string;
  parentTrendPractice: string;
  parentQuizzesTaken: string;
  parentAvgAccuracy: string;
  parentBestStreak: string;
  parentTotalXp: string;
  parentQuizBreakdown: string;
  parentCopyMessage: string;
  parentMessageCopied: string;
  parentDownloadCard: string;
  parentNoQuizzesYet: string;
  parentSearchPlaceholder: string;

  // Theme & Welcome Onboarding
  themeToDark: string;
  themeToLight: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeStep1Title: string;
  welcomeStep1Desc: string;
  welcomeStep1Btn: string;
  welcomeStep2Title: string;
  welcomeStep2Desc: string;
  welcomeStep2Btn: string;
  welcomeStep3Title: string;
  welcomeStep3Desc: string;
  welcomeStep3Btn: string;
  welcomeLoadSample: string;
}

const EN: Translations = {
  navQuizzes: 'Quizzes',
  navClasses: 'Classes',
  navCards: 'Card Generator',
  navCardsShort: 'Cards',
  navReports: 'Reports',
  navLiveScan: 'Live Scan',
  active: 'Active',
  cancel: 'Cancel',
  confirm: 'Confirm',
  create: 'Create',
  done: 'Done',
  reset: 'Reset',
  exit: 'Exit',
  previous: 'Previous',
  next: 'Next',
  correct: 'Correct',
  incorrect: 'Incorrect',
  key: 'Key',
  card: 'Card',
  student: 'Student',
  classLabel: 'Class',
  quizLabel: 'Quiz',
  switchLangLabel: 'বাংলা',
  switchLangAria: 'Switch language to Bengali',

  offlineBanner: 'Offline mode — local scanning and reports stay available',
  installApp: 'Install App',
  installIOS: 'Install on iOS',
  iosGuideTitle: 'Install Handsupclass on iPhone / iPad',
  iosStep1Pre: 'Tap the ',
  iosStep1Bold: 'Share',
  iosStep1Post: ' button in the Safari toolbar.',
  iosStep2Pre: 'Scroll down and tap ',
  iosStep2Bold: 'Add to Home Screen',
  iosStep2Post: '.',
  iosStep3Pre: 'Tap ',
  iosStep3Bold: 'Add',
  iosStep3Post: ' to launch Handsupclass offline anytime.',
  gotIt: 'Got it',

  quizzesTitle: 'MCQ',
  quizzesSubtitle: 'Author four-option questions and mark the correct answer for real-time grading overlays.',
  generateWithAi: 'Generate with AI',
  newQuiz: 'New Quiz',
  quizTitleLabel: 'Quiz Title',
  quizTitlePlaceholder: 'e.g., Fractions Quick Check',
  notesOptionalLabel: 'Notes (optional)',
  notesPlaceholder: 'Short exit ticket description',
  savedQuizzes: (n) => `Saved Quizzes (${n})`,
  noQuizzesYet: 'No quizzes yet. Click "New Quiz" to create one.',
  questionsCount: (n) => `${n} ${n === 1 ? 'question' : 'questions'}`,
  selectOrCreateQuiz: 'Select or create a quiz to edit its questions.',
  optionalQuizNotesPlaceholder: 'Add optional quiz notes…',
  present: 'Present',
  scanQuiz: 'Scan Quiz',
  duplicateQuiz: 'Duplicate quiz',
  deleteQuiz: 'Delete quiz',
  questionN: (n) => `Question ${n}`,
  scanThis: 'Scan this',
  questionPromptPlaceholder: 'Enter your multiple-choice question…',
  optionPlaceholder: (opt) => `Option ${opt}`,
  correctKeyBadge: (opt) => `${opt} · Key`,
  addQuestion: 'Add Question',
  modeQuizBuilder: 'Quiz Builder',
  modeQuestionBank: 'Question Bank',
  topicTagLabel: 'Topic tag',
  topicTagPlaceholder: 'e.g., Photosynthesis, Fractions…',
  classTagLabel: 'Class tag',
  classTagPlaceholder: 'e.g., Grade 7 Science',
  searchQuizzesPlaceholder: 'Filter quizzes by title, class, or topic…',
  searchBankPlaceholder: 'Search questions, class, or topic…',
  allTopicsFilter: 'All topics',
  untaggedFilter: 'Untagged',
  allClassesFilter: 'All classes',
  noClassTagFilter: 'No class tag',
  bankEmptyTitle: 'No matching questions found',
  bankEmptySub: 'Try clearing the search query or selecting a different topic tag.',
  bankAddToActive: 'Add to Active Quiz',
  bankAddedNotice: 'Question added to active quiz.',
  bankEditSource: 'Open source quiz',
  bankCountLabel: (shown, total) => `Showing ${shown} of ${total} questions`,
  shuffleOrderBtn: 'Shuffle Order',
  shuffleOptionsBtn: 'Shuffle A/B/C/D',
  shuffledOrderNotice: 'Question order shuffled — saved student responses stay linked.',
  shuffledOptionsNotice: 'Answer options A/B/C/D shuffled and correct keys updated.',
  confirmShuffleOptionsText: 'This quiz already has scanned responses. Shuffling A/B/C/D letters will mismatch earlier scans.',
  shuffleNowBtn: 'Shuffle Anyway',

  aiModalTitle: 'AI Quiz Generator',
  aiModalSubtitle: 'Enter a topic or paste a paragraph from your lesson to draft ready-to-scan MCQ questions.',
  aiTopicLabel: 'Topic or Lesson Text',
  aiTopicPlaceholder: 'e.g., Photosynthesis process, or paste a short textbook paragraph...',
  aiLanguageLabel: 'Output Language',
  aiCountLabel: 'Number of Questions',
  aiCountOption: (n) => `${n} questions`,
  aiGradeLabel: 'Grade / Level (optional)',
  aiGradePlaceholder: 'e.g., Grade 7, SSC, Primary',
  aiTargetLabel: 'Where to add',
  aiTargetNew: 'New Quiz',
  aiTargetAppend: 'Add to Active',
  aiGenerateBtn: 'Generate Questions',
  aiGenerating: 'Generating…',
  aiErrorGeneric: 'Could not generate quiz questions.',
  aiErrorNetwork: 'Network error. Please check the server and try again.',

  classesTitle: 'Classes & Rosters',
  classesSubtitle: 'Assign student names to unique printable card numbers (1–60). Changes save automatically to this browser.',
  newClass: 'New Class',
  classNameLabel: 'Class Name',
  classNamePlaceholder: 'e.g., Grade 8 Math — Period 4',
  subjectOptionalLabel: 'Subject (optional)',
  subjectPlaceholder: 'e.g., Algebra',
  yourClasses: (n) => `Your Classes (${n})`,
  noClassesYet: 'No classes yet. Click "New Class" to create your first roster.',
  cardsRatio: (c, t) => `${c} / ${t} cards`,
  selectOrCreateClass: 'Select or create a class to manage its student roster.',
  addSubjectPlaceholder: 'Add subject or grade level…',
  importCsv: 'Import CSV',
  exportCsv: 'Export CSV',
  printCards: 'Print Cards',
  addStudentLabel: 'Add Student',
  studentNamePlaceholder: 'Student full name',
  cardNumberLabel: 'Card #',
  fullCards: 'Full (60/60)',
  addBtn: 'Add',
  bulkBtn: 'Bulk',
  bulkHelper: 'Paste student names (one per line — auto-assigns next available Card #)',
  importNamesBtn: 'Import Names',
  colCardHash: 'Card #',
  colStudentName: 'Student Name',
  colRemove: 'Remove',
  noStudentsYet: 'No students assigned yet. Add a student above or use Bulk import.',
  errAllCardsUsed: 'All 60 cards are currently assigned in this class.',
  errBulkLimit: (n) => `Imported ${n} students (maximum 60 cards per class reached).`,
  msgAddedStudents: (n) => `Added ${n} ${n === 1 ? 'student' : 'students'} to roster.`,
  errCsvEmpty: 'No student rows found in that CSV file.',
  msgCsvComplete: (added, updated) => {
    const parts: string[] = [];
    if (added > 0) parts.push(`added ${added}`);
    if (updated > 0) parts.push(`updated ${updated}`);
    return `CSV import complete: ${parts.join(', ') || 'no changes'}.`;
  },
  errCsvSkipped: (s) => `${s} row(s) skipped because the 60-card limit was reached.`,
  rosterSearchPlaceholder: 'Search student or card #…',
  rosterNoMatch: 'No student matches your search.',
  cardsRemainingLabel: (r) => `${r} cards free`,

  cardGenTitle: 'Printable Card Generator',
  cardGenSubtitle: (c, p) => `Unique 4×4 error-corrected markers for cards 1–60 · ${c} cards across ${p} A4 ${p === 1 ? 'sheet' : 'sheets'}`,
  printA4Cards: 'Print A4 Cards',
  cardRangeLabel: 'Card Range (1–60)',
  to: 'to',
  presetActiveClass: 'Active Class',
  presetAll60: 'All 60',
  a4LayoutLabel: 'A4 Page Layout',
  twoPerPage: '2 per page',
  fourPerPage: '4 per page',
  showStudentNames: 'Show student names',
  cutGuides: 'Cut guides',
  printingTip: 'Printing tip: Use matte cardstock or plain paper (avoid glossy laminating pouches) so classroom ceiling lights do not create glare on the black squares. Click any card below to inspect rotation or download its PNG.',
  sheetHeader: (s, t) => `A4 Sheet ${s} of ${t}`,
  inspect: 'Inspect',
  unassignedCard: 'Unassigned card',
  answerPointingUp: 'Answer pointing UP:',
  topEdgeFacing: (opt) => `Top edge facing camera: ${opt}`,
  previewHoldUp: 'Preview student holding answer UP:',
  downloadPng: 'Download PNG',
  jumpToSheetLabel: 'Sheets:',

  noClassesOption: 'No classes',
  noQuizzesOption: 'No quizzes',
  revealAnswer: 'Reveal Answer',
  answerRevealed: 'Answer Revealed',
  reportBtn: 'Report',
  modeCamera: 'Live Camera',
  modeSimulator: 'Test Simulator',
  modePhoto: 'Scan Photo',
  inFrame: 'In frame:',
  camRear: 'Rear',
  camFront: 'Front',
  shuffleCards: 'Shuffle Cards',
  requestingCamera: 'Requesting camera access…',
  requestingCameraSub: 'Point your rear camera at printed student cards so the black square borders are clearly visible.',
  cameraUnavailable: 'Camera Unavailable',
  cameraErrUnsupported: 'Camera access is not supported in this browser. Try Test Simulator or Upload Photo.',
  cameraErrDenied: 'Camera permission was denied. Allow camera access or switch to Test Simulator to try real-time card detection.',
  cameraErrGeneric: 'Could not start camera. Make sure no other app is using it, or try Test Simulator.',
  trySimulator: 'Try Test Simulator',
  uploadPhoto: 'Upload Card Photo',
  photoPromptTitle: 'Scan a photo of student cards',
  photoPromptSub: 'Upload a photo or snapshot showing printed cards; the detector will identify each student and their top-edge answer.',
  chooseImage: 'Choose Image',
  uploadAnotherPhoto: 'Upload Another Photo',
  photoNoCards: 'No cards detected in this photo. Ensure cards face the camera with good lighting.',
  photoDetected: (n) => `Detected and recorded ${n} ${n === 1 ? 'card' : 'cards'} from photo.`,
  recordedToast: (label) => `Recorded: ${label}`,
  zoomLabel: 'Zoom',
  flashlight: 'Flashlight',
  flashOn: 'Flash ON',
  allScannedBanner: (n) => `All ${n} students scanned for this question.`,
  missingLabel: (n) => `Missing (${n}):`,
  moreCount: (n) => `+${n} more`,
  showAll: 'Show all',
  showLess: 'Show less',
  simBenchNote: 'Live computer vision test bench: these virtual paper cards are decoded every frame by the real camera scanner engine. Click a student to rotate their card 90°.',
  questionOf: (cur, tot) => `Question ${cur} of ${tot}`,
  untitledQuestion: 'Untitled question',
  selectQuizWithQuestion: 'Select a quiz with at least one question above to record responses.',
  liveResponsesTitle: 'Live Responses',
  scannedCountLine: (s, t) => `${s} / ${t} scanned`,
  pctCorrect: (p) => `${p}% correct`,
  classChecklistTitle: 'Class Checklist',
  tapToEdit: 'Tap student to edit',
  noStudentsInRoster: 'No students in this class roster yet.',
  arAnswerStatus: (opt, isCorrect) => `Answer ${opt} · ${isCorrect ? 'Correct' : 'Incorrect'}`,

  scannedShort: (s, t) => `${s} / ${t} scanned`,
  timesUp: "Time's up — lock in your cards!",
  correctAnswerLabel: (opt) => `${opt} · Correct Answer`,
  votesCount: (n) => `${n} votes`,
  cardsReceivedNote: (s, t) => `Cards received (${s} / ${t}) — answers stay hidden until revealed`,
  cardsStripBtn: 'Cards Strip',
  revealGraphBtn: 'Reveal Graph',
  hideGraphBtn: 'Hide Graph',
  shortcutHint: 'Keys: ← → Prev/Next · Space Timer · G Graph · R Reveal · Esc Exit',

  reportsTitle: 'Scoreboard & Reports',
  reportsSubtitle: 'Review weak questions, track student accuracy across quizzes, and export CSV or PDF reports.',
  printPdf: 'Print PDF',
  clearData: 'Clear Data',
  clearResultsConfirm: 'Clear results?',
  singleQuiz: 'Single Quiz',
  multiQuizProgress: 'Multi-Quiz Progress',
  progressTitle: 'Student Progress Across Quizzes',
  progressSubtitle: (n, cls) => `${n} assessed ${n === 1 ? 'quiz' : 'quizzes'} in ${cls}`,
  noQuizzesAssessedYet: 'No quizzes have recorded responses for this class yet.',
  openLiveScan: 'Open Live Scan',
  colAverage: 'Average',
  classAccuracy: 'Class Accuracy',
  ofCorrect: (c, t) => `${c} of ${t} correct`,
  studentsRecorded: 'Students Recorded',
  uniqueCardsScanned: 'Unique cards scanned',
  totalScans: 'Total Scans',
  savedInBrowser: 'Saved in browser',
  questionsMetric: 'Questions',
  mcqItems: 'Multiple-choice items',
  reviewRecommended: (n) => `Review Recommended (${n} ${n === 1 ? 'question' : 'questions'} under 60% accuracy)`,
  reaskBtn: (n) => `Re-ask Q${n}`,
  notScannedLine: (n) => `Not scanned in this quiz (${n}):`,
  noResponsesYet: 'No scanned responses recorded yet for this class and quiz.',
  noResponsesYetSub: 'Head to Live Scan to capture student cards with your camera, upload a classroom photo, or test with the built-in simulator.',
  questionBreakdown: 'Question Breakdown',
  scanLink: 'Scan',
  noScans: 'No scans',
  individualAccuracy: 'Individual Student Accuracy',
  studentsCountLabel: (n) => `${n} students`,
  colScore: 'Score',
  colAccuracy: 'Accuracy',
  backupTitle: 'Data Backup & Restore',
  backupSubtitle: 'Download all classes, quizzes, and scan results as a single JSON file, or restore a previous backup on any browser.',
  backupJsonBtn: 'Backup JSON',
  restoreJsonBtn: 'Restore JSON',
  resetDemoBtn: 'Reset Demo',
  resetConfirmText: 'Reset to starter data?',
  msgBackupDownloaded: 'Backup JSON downloaded.',
  msgStarterRestored: 'Starter sample data restored.',
  msgBackupRestored: 'Backup restored successfully.',
  readyToRestore: (c, q) => `Ready to restore ${c} classes and ${q} quizzes. This will replace current browser data.`,
  restoreNowBtn: 'Restore Now',
  printReportTitle: 'Handsupclass Assessment Report',
  printReportMultiSub: 'Multi-Quiz Progress Overview',
  printDateLabel: 'Date:',
  printOverallLabel: 'Overall:',
  unassignedCardName: (num) => `Unassigned Card #${num}`,

  cloudSyncBtn: 'Sync',
  cloudSyncedShort: 'Synced',
  cloudSyncingShort: 'Syncing',
  cloudErrorShort: 'Sync Issue',
  cloudPanelTitle: 'Real-Time Cloud Sync',
  cloudSignedOutDesc: 'Sign in with your Gmail / Google account on both your phone and laptop/projector to save your private dashboard and sync scanned answers live across devices.',
  cloudSignInGoogle: 'Sign in with Gmail',
  gmailSignInShort: 'Gmail Sign in',
  gmailBannerTitle: 'Save & sync with your Gmail account',
  gmailBannerDesc: 'Sign in with Google to get your own private dashboard, cloud backup, and live phone-to-projector scanning.',
  gmailDismissAria: 'Dismiss Gmail sign-in banner',
  cloudSigningIn: 'Signing in…',
  cloudSignedInDesc: 'Sign in with this same Gmail / Google account on your phone and projector laptop for live multi-device sync.',
  cloudUploadLocalBtn: 'Upload Local Data to Cloud',
  cloudUploadingBtn: 'Uploading…',
  cloudUploadDone: (c, q, r) => `Uploaded ${c} ${c === 1 ? 'class' : 'classes'}, ${q} ${q === 1 ? 'quiz' : 'quizzes'}, and ${r} ${r === 1 ? 'scan' : 'scans'}.`,
  cloudSignOutBtn: 'Sign Out',
  cloudLocalOnlyNote: 'Working locally in this browser until you sign in.',
  cloudEmptyRemoteNote: 'Your fresh account is ready! Create your first class and quiz — everything syncs live across your devices.',
  cloudFollowSessionLabel: 'Sync active question across devices',
  cloudAuthError: 'Gmail / Google sign-in failed. Please try again.',
  cloudPopupClosed: 'Sign-in window was closed before finishing.',

  leaderboardTab: 'Leaderboard & Badges',
  classQuestTitle: 'Class Level & XP Quest',
  classLevelLabel: (lv) => `Class Level ${lv}`,
  totalXpLabel: (xp) => `${xp} XP`,
  xpToNextLevel: (xp) => `${xp} XP to next level`,
  topStreakLabel: 'Top Streak',
  badgesUnlockedLabel: 'Badges Earned',
  perfectQuizzesLabel: 'Perfect Quizzes',
  celebrateBtn: 'Celebrate',
  podiumTitle: 'Top 3 Champions',
  xpLeaderboardTitle: 'Student XP Leaderboard',
  colRank: 'Rank',
  colLevelXp: 'Level & XP',
  colStreak: 'Streak',
  colBadges: 'Badges',
  tierStarter: 'Starter',
  tierExplorer: 'Explorer',
  tierScholar: 'Scholar',
  tierChampion: 'Champion',
  tierMaster: 'Grandmaster',
  badgeFirstScan: 'First Step',
  badgeFirstScanDesc: '1+ card scan recorded',
  badgeSharpShooter: 'Sharp Shooter',
  badgeSharpShooterDesc: '80%+ accuracy (2+ answers)',
  badgeHotStreak: 'Hot Streak',
  badgeHotStreakDesc: '3+ correct in a row',
  badgePerfectQuiz: 'Perfect Score',
  badgePerfectQuizDesc: '100% on a quiz (2+ Qs)',
  badgeActiveLearner: 'Active Star',
  badgeActiveLearnerDesc: '5+ total answers scanned',
  badgeXpLegend: 'XP Legend',
  badgeXpLegendDesc: '200+ total XP earned',
  gamificationEmptyTitle: 'No XP earned yet for this class',
  gamificationEmptySub: 'Scan student cards in Live Scan or Test Simulator to unlock XP, hot streaks, achievement badges, and the 3D podium.',
  xpRulesHint: 'XP Guide: +10 participation · +25 correct · +15 streak bonus per consecutive hit',
  badgeShowcaseTitle: 'Achievement Badges',
  streakSuffix: (n) => `${n}× streak`,
  greatJobBanner: (pct) => `Awesome class score: ${pct}% correct!`,

  teamBattleTitle: 'Team Battle Race',
  teamBattleBtn: 'Teams',
  teamBattleSub: 'Cards are split evenly into colorful teams for friendly live competition.',
  teamsCountOption: (n) => `${n} Teams`,
  teamPointsLabel: (pts) => `${pts} pts`,
  teamLeaderBadge: 'Leading',
  teamEmptySub: 'Scan cards to start the live team race!',
  teamMembersCount: (n) => `${n} ${n === 1 ? 'member' : 'members'}`,
  spinWheelBtn: 'Wheel',
  spinWheelTitle: 'Spin the Student Wheel',
  spinNowBtn: 'Spin Wheel',
  spinningText: 'Spinning…',
  avoidRepeatsLabel: 'Avoid repeats',
  resetWheelBtn: 'Reset',
  wheelWinnerLabel: 'Spotlight Winner!',
  spinAgainBtn: 'Spin Again',
  wheelAllPicked: 'Everyone has been picked! Reset to spin again.',
  wheelNoStudents: 'Add students to this class roster first to spin the wheel.',
  wheelRemainingLabel: (left, total) => `${left} of ${total} remaining`,
  todaysStarsBtn: "Today's Stars",
  todaysStarsTitle: "Today's Classroom Stars",
  todaysStarsSubtitle: 'Celebrating effort, streaks, and teamwork!',
  celebrateAgainBtn: 'Celebrate Again',
  starTopStreak: 'Top Streak Star',
  starMostActive: 'Most Active Champ',
  starWinningTeam: 'Winning Team',
  starClassAccuracy: 'Class Accuracy',
  starNoDataYet: 'Scan a few answers to light up the celebration slide!',
  drumRollLabel: 'Drum roll…',

  toolsBtn: 'Tools',
  toolsModalTitle: 'Classroom Tools',
  toolsModalSubtitle: 'Fun, projector-ready helpers to keep the class joyful and focused.',
  toolNoiseTab: 'Noise Meter',
  toolLightTab: 'Traffic Light',
  toolBellTab: 'Attention Bell',
  toolGroupsTab: 'Group Maker',
  toolJarTab: 'Star Jar',
  toolTimerTab: 'Activity Timer',
  noiseStartMic: 'Start Microphone',
  noiseStopMic: 'Stop Mic',
  noiseSensitivity: 'Sensitivity',
  noiseAlertSound: 'Gentle alert chime',
  noiseStatusIdle: 'Ready to listen',
  noiseStatusQuiet: 'Super Quiet!',
  noiseStatusModerate: 'Whisper Level',
  noiseStatusLoud: 'Too Loud!',
  noiseHintQuiet: 'Awesome focus — keep it calm and steady.',
  noiseHintModerate: 'Nice gentle buzz — soft voices only.',
  noiseHintLoud: 'Whoa! Let us bring our voices down together.',
  noiseErrDenied: 'Microphone permission was denied. Allow mic access in your browser to use the live Noise Meter.',
  noiseErrUnsupported: 'Live microphone analysis is not supported in this browser.',
  lightRedTitle: 'Silent Work',
  lightRedDesc: 'Eyes on your own work — zero talking.',
  lightYellowTitle: 'Whisper Talk',
  lightYellowDesc: 'Soft indoor voices with your partner.',
  lightGreenTitle: 'Team Discussion',
  lightGreenDesc: 'Share ideas warmly with your group!',
  bellBtnDesk: 'Desk Bell',
  bellBtnChime: 'Magic Chime',
  bellBtnClap: 'Clap Signal',
  bellBtnWhistle: 'Whistle',
  bellMsgEyes: 'Eyes on the Board!',
  bellMsgHands: 'Hands Up, Please!',
  bellMsgQuiet: 'Quiet Voices!',
  bellMsgFreeze: 'Freeze & Listen!',
  bellCustomPlaceholder: 'Or type a custom projector banner message…',
  bellTapHint: 'Tap any sound button to play it and flash the message big on screen.',
  groupsSizeLabel: 'Group size',
  groupsShuffleBtn: 'Shuffle Groups',
  groupsCopyBtn: 'Copy List',
  groupsCopiedBtn: 'Copied!',
  groupsLabel: (n) => `Group ${n}`,
  groupsEmptySub: 'Add students to this class roster first to build random groups.',
  jarTitle: 'Class Star Jar',
  jarGoalLabel: 'Goal',
  jarProgressLabel: (cur, goal) => `${cur} / ${goal} stars`,
  jarFullBanner: 'Jar Full! Awesome class reward time!',
  jarReasonFocus: 'Great Focus',
  jarReasonHelp: 'Helpful Hands',
  jarReasonReady: 'Quick Ready',
  jarReasonTeam: 'Team Spirit',
  jarResetBtn: 'Empty Jar',
  timerActivityPlaceholder: 'Activity name (e.g., Group Reading, Writing…)',
  timerStartBtn: 'Start',
  timerPauseBtn: 'Pause',
  timerDoneBanner: "Time's up — wrap up together!",
  timerPresetMin: (m) => `${m}m`,
  timerCustomAdd: '+30s',

  toolDiceTab: 'Dice & Coin',
  toolGiftTab: 'Mystery Box',
  toolBreakTab: 'Brain Break',
  toolMoodTab: 'Mood Poll',
  toolCheerTab: 'Live Cheer',
  diceModeLabel: 'Dice',
  coinModeLabel: 'Coin Flip',
  diceOneLabel: '1 Die',
  diceTwoLabel: '2 Dice',
  diceRollBtn: 'Roll Dice',
  diceTotalLabel: (n) => `Total: ${n}`,
  coinFlipBtn: 'Flip Coin',
  coinHeads: 'HEADS',
  coinTails: 'TAILS',
  giftTitle: 'Mystery Gift Boxes',
  giftSubtitle: 'Pick a colorful box to unlock a joyful classroom surprise!',
  giftShuffleBtn: 'New Mystery Boxes',
  giftBoxLabel: (n) => `Box ${n}`,
  giftTapPrompt: 'Tap to open!',
  breakTitle: '1-Minute Brain Break',
  breakPickBtn: 'Pick Brain Break',
  breakStart30: 'Start 30s',
  breakStart60: 'Start 60s',
  breakDoneLabel: 'Awesome break — back to learning!',
  moodTitle: 'Quick Mood Check-In',
  moodSubtitle: 'Ask students to hold up their A / B / C / D card or tap to tally live!',
  moodOptionA: 'Super Happy',
  moodOptionB: 'Ready to Learn',
  moodOptionC: 'A Little Tired',
  moodOptionD: 'Need Help',
  moodResetBtn: 'Reset Tallies',
  moodTapHint: 'Tap any mood card to add a vote.',
  cheerTitle: 'Live Cheer Reactions',
  cheerSubtitle: 'Send joyful icons flying across the projector screen!',
  cheerStar: 'Star!',
  cheerRocket: 'Rocket!',
  cheerHeart: 'Love!',
  cheerTrophy: 'Champ!',
  cheerSparkle: 'Magic!',
  bonusBtnLabel: '2× Bonus',
  bonusBannerTitle: 'GOLDEN 2× BONUS QUESTION!',

  kahootTop5Btn: 'Top 5',
  kahootPodiumBtn: 'Podium',
  kahootTop5Title: 'Top 5 Leaderboard',
  kahootTop5Sub: (q, total) => `Scoreboard after Question ${q} of ${total}`,
  kahootNextQuestionBtn: 'Next Question',
  kahootShowPodiumBtn: 'Show Final Podium',
  kahootRoundPts: (pts) => `+${pts}`,
  kahootNoScansYet: 'Scan at least one student card to show the Top 5 leaderboard.',
  kahootColRank: 'Rank',
  kahootColStudent: 'Student',
  kahootColPoints: 'Points',
  kahootColStreak: 'Streak',
  kahootCorrectPill: 'Correct',
  kahootWrongPill: 'Missed',
  kahootNewBadge: 'NEW',
  kahootPodiumTitle: 'Final Champions Podium',
  kahootPodiumSubtitle: 'Top 3 superstars of this quiz!',
  kahootChampionBadge: 'CHAMPION',
  kahootRunnersUpTitle: 'Runners-Up',
  kahootBackToScan: 'Back to Scanner',
  kahootOpenReport: 'Full Report',
  kahootCorrectRatio: (c, t) => `${c}/${t} correct`,
  kahootRevealPodiumAgain: 'Replay Reveal',
  kahootPtsUnit: 'pts',
  kahootFirstPlace: '1st Place',
  kahootSecondPlace: '2nd Place',
  kahootThirdPlace: '3rd Place',
  kahootDrumRollPrompt: 'Drum roll... revealing our winners!',
  kahootSkipRevealBtn: 'Reveal All',
  kahootAutoTip: 'Points: +10 join · +100 right · +25 streak bonus',

  musicOnBtn: 'Music On',
  musicOffBtn: 'Music Off',
  musicTensionBadge: 'Final 10s!',

  certBtn: 'Certificates',
  certTitle: 'Award Certificates',
  certSubtitle: 'Download PNG for WhatsApp or print A4 certificates in one click.',
  certSchoolPlaceholder: 'School / Institute Name (optional)',
  certTeacherPlaceholder: 'Teacher Name (optional)',
  certAwardHeading: 'CERTIFICATE OF EXCELLENCE',
  certPresentedTo: 'PROUDLY PRESENTED TO',
  certForAchievement: 'For outstanding performance in',
  certTeacherSign: 'Teacher Signature',
  certDateLabel: 'Date',
  certDownloadPng: 'Download PNG',
  certPrintBtn: 'Print / PDF',
  certSelectStudent: 'Student',
  certSelectAward: 'Award Title',
  certChampion: '1st Place Champion',
  certRunnerUp2: '2nd Place Superstar',
  certRunnerUp3: '3rd Place Rising Star',
  certTopStreak: 'Best Streak Master',
  certMostActive: 'Most Active Learner',
  certStarParticipant: 'Star Participant',
  certQuizScoreLine: (pts, acc) => `${pts} points · ${acc}% accuracy`,

  revisionBtn: 'Revision',
  revisionTitle: 'Missed Questions Revision',
  revisionSubtitle: 'Review tricky questions together with class vote bars and explanation notes.',
  revisionThresholdLabel: 'Show below:',
  revisionThresholdAll: 'All',
  revisionEmptyMsg: 'Awesome! No questions fell below this threshold.',
  revisionShowAnswer: 'Reveal Answer',
  revisionHideAnswer: 'Hide Answer',
  revisionExplanationLabel: 'Quick Explanation Note (saved locally)',
  revisionExplanationPlaceholder: 'Write a short explanation or memory tip for students...',
  revisionMarkReviewed: 'Mark Reviewed',
  revisionReviewedDone: 'Reviewed',
  revisionProgressLabel: (done, total) => `${done}/${total} reviewed`,

  toolAttendanceTab: 'Attendance',
  attTitle: 'Quick Digital Attendance',
  attSubtitle: 'Tap any card to cycle Present → Late → Absent, or sync directly from quiz scans.',
  attPresent: 'Present',
  attLate: 'Late',
  attAbsent: 'Absent',
  attUnmarked: 'Unmarked',
  attMarkAllPresent: 'All Present',
  attSyncFromScan: 'Sync Scanned Cards',
  attCopySummary: 'Copy Summary',
  attExportCsv: 'Export CSV',
  attCopiedMsg: 'Attendance summary copied!',
  attSyncedMsg: (n) => `Marked ${n} scanned student(s) Present!`,
  attNoStudents: 'Add students in Classes first to take attendance.',
  attStatusCycleHint: 'Tap a student tile to switch Present / Late / Absent.',

  parentReportBtn: 'Parent Report',
  parentReportTitle: 'Parent Progress Cards',
  parentReportSubtitle: 'Generate shareable bilingual progress cards for parents.',
  parentTrendUp: 'Improving Trend',
  parentTrendSteady: 'Steady Progress',
  parentTrendPractice: 'Needs Extra Practice',
  parentQuizzesTaken: 'Quizzes',
  parentAvgAccuracy: 'Avg Score',
  parentBestStreak: 'Best Streak',
  parentTotalXp: 'Total XP',
  parentQuizBreakdown: 'Quiz-by-Quiz Progress',
  parentCopyMessage: 'Copy Message',
  parentMessageCopied: 'Parent message copied for WhatsApp!',
  parentDownloadCard: 'Download PNG',
  parentNoQuizzesYet: 'Scan at least one quiz to generate a student progress card.',
  parentSearchPlaceholder: 'Search student or card #...',

  themeToDark: 'Switch to dark glass mode',
  themeToLight: 'Switch to light glass mode',
  welcomeTitle: 'Welcome to Handsupclass',
  welcomeSubtitle: 'Get your classroom running in three simple steps — scan up to 60 student cards live from your phone.',
  welcomeStep1Title: '01. Create your class',
  welcomeStep1Desc: 'Add student names and assign unique card numbers from 1 to 60.',
  welcomeStep1Btn: 'Go to Classes',
  welcomeStep2Title: '02. Print marker cards',
  welcomeStep2Desc: 'Download crisp A4 printable cards (2 or 4 per page) with cut guides.',
  welcomeStep2Btn: 'Open Card Generator',
  welcomeStep3Title: '03. Launch an MCQ quiz',
  welcomeStep3Desc: 'Build a question set, show it on a projector, and scan answers live.',
  welcomeStep3Btn: 'Try Live Scan',
  welcomeLoadSample: 'Load sample class & quiz',
};

const BN: Translations = {
  navQuizzes: 'কুইজ',
  navClasses: 'ক্লাস',
  navCards: 'কার্ড জেনারেটর',
  navCardsShort: 'কার্ড',
  navReports: 'রিপোর্ট',
  navLiveScan: 'লাইভ স্ক্যান',
  active: 'সক্রিয়',
  cancel: 'বাতিল',
  confirm: 'নিশ্চিত',
  create: 'তৈরি করুন',
  done: 'সম্পন্ন',
  reset: 'রিসেট',
  exit: 'বের হন',
  previous: 'আগেরটি',
  next: 'পরেরটি',
  correct: 'সঠিক',
  incorrect: 'ভুল',
  key: 'উত্তর',
  card: 'কার্ড',
  student: 'শিক্ষার্থী',
  classLabel: 'ক্লাস',
  quizLabel: 'কুইজ',
  switchLangLabel: 'EN',
  switchLangAria: 'Switch language to English',

  offlineBanner: 'অফলাইন মোড — লোকাল স্ক্যানিং ও রিপোর্ট চালু আছে',
  installApp: 'অ্যাপ ইনস্টল',
  installIOS: 'iOS-এ ইনস্টল',
  iosGuideTitle: 'iPhone / iPad-এ Handsupclass ইনস্টল করুন',
  iosStep1Pre: 'Safari টুলবারে ',
  iosStep1Bold: 'Share',
  iosStep1Post: ' বাটনে ট্যাপ করুন।',
  iosStep2Pre: 'নিচে স্ক্রল করে ',
  iosStep2Bold: 'Add to Home Screen',
  iosStep2Post: '-এ ট্যাপ করুন।',
  iosStep3Pre: 'যেকোনো সময় অফলাইনে চালাতে ',
  iosStep3Bold: 'Add',
  iosStep3Post: ' ট্যাপ করুন।',
  gotIt: 'বুঝেছি',

  quizzesTitle: 'MCQ',
  quizzesSubtitle: 'চারটি অপশনসহ প্রশ্ন তৈরি করুন এবং লাইভ মূল্যায়নের জন্য সঠিক উত্তর নির্ধারণ করুন।',
  generateWithAi: 'AI দিয়ে তৈরি',
  newQuiz: 'নতুন কুইজ',
  quizTitleLabel: 'কুইজের নাম',
  quizTitlePlaceholder: 'যেমন: ভগ্নাংশ দ্রুত যাচাই',
  notesOptionalLabel: 'নোট (ঐচ্ছিক)',
  notesPlaceholder: 'সংক্ষিপ্ত বিবরণ লিখুন',
  savedQuizzes: (n) => `সংরক্ষিত কুইজ (${n})`,
  noQuizzesYet: 'এখনো কোনো কুইজ নেই। নতুন কুইজ তৈরি করতে "নতুন কুইজ" চাপুন।',
  questionsCount: (n) => `${n}টি প্রশ্ন`,
  selectOrCreateQuiz: 'প্রশ্ন সম্পাদনা করতে একটি কুইজ নির্বাচন করুন বা নতুন তৈরি করুন।',
  optionalQuizNotesPlaceholder: 'ঐচ্ছিক কুইজ নোট লিখুন…',
  present: 'প্রজেক্টর',
  scanQuiz: 'কুইজ স্ক্যান',
  duplicateQuiz: 'কুইজ কপি করুন',
  deleteQuiz: 'কুইজ মুছুন',
  questionN: (n) => `প্রশ্ন ${n}`,
  scanThis: 'এটি স্ক্যান',
  questionPromptPlaceholder: 'আপনার বহুনির্বাচনি প্রশ্নটি লিখুন…',
  optionPlaceholder: (opt) => `অপশন ${opt}`,
  correctKeyBadge: (opt) => `${opt} · সঠিক`,
  addQuestion: 'প্রশ্ন যোগ করুন',
  modeQuizBuilder: 'কুইজ বিল্ডার',
  modeQuestionBank: 'প্রশ্নব্যাংক',
  topicTagLabel: 'টপিক ট্যাগ',
  topicTagPlaceholder: 'যেমন: সালোকসংশ্লেষণ, ভগ্নাংশ…',
  classTagLabel: 'ক্লাস ট্যাগ',
  classTagPlaceholder: 'যেমন: সপ্তম শ্রেণি বিজ্ঞান',
  searchQuizzesPlaceholder: 'নাম, ক্লাস বা টপিক দিয়ে খুঁজুন…',
  searchBankPlaceholder: 'প্রশ্ন, ক্লাস বা টপিক খুঁজুন…',
  allTopicsFilter: 'সব টপিক',
  untaggedFilter: 'ট্যাগবিহীন',
  allClassesFilter: 'সব ক্লাস',
  noClassTagFilter: 'ক্লাসবিহীন',
  bankEmptyTitle: 'মিলে এমন কোনো প্রশ্ন পাওয়া যায়নি',
  bankEmptySub: 'অনুসন্ধান শব্দ মুছে ফেলুন বা অন্য একটি টপিক বেছে নিন।',
  bankAddToActive: 'সক্রিয় কুইজে যোগ করুন',
  bankAddedNotice: 'প্রশ্নটি সক্রিয় কুইজে যোগ হয়েছে।',
  bankEditSource: 'মূল কুইজ খুলুন',
  bankCountLabel: (shown, total) => `মোট ${total}টি প্রশ্নের মধ্যে ${shown}টি দেখানো হচ্ছে`,
  shuffleOrderBtn: 'ক্রম এলোমেলো',
  shuffleOptionsBtn: 'A/B/C/D এলোমেলো',
  shuffledOrderNotice: 'প্রশ্নের ক্রম এলোমেলো করা হয়েছে — আগের সব উত্তর অক্ষত রয়েছে।',
  shuffledOptionsNotice: 'A/B/C/D অপশনগুলো এলোমেলো করে সঠিক উত্তর আপডেট করা হয়েছে।',
  confirmShuffleOptionsText: 'এই কুইজে ইতোমধ্যে স্ক্যান করা উত্তর আছে। অপশন এলোমেলো করলে আগের স্ক্যানের সাথে অক্ষর মিলবে না।',
  shuffleNowBtn: 'তবুও শাফল করুন',

  aiModalTitle: 'AI কুইজ জেনারেটর',
  aiModalSubtitle: 'যেকোনো টপিক লিখুন বা পাঠ্যের অনুচ্ছেদ পেস্ট করুন — সাথে সাথে স্ক্যান-উপযোগী MCQ তৈরি হবে।',
  aiTopicLabel: 'টপিক বা পাঠ্য অংশ',
  aiTopicPlaceholder: 'যেমন: সালোকসংশ্লেষণ প্রক্রিয়া, অথবা পাঠ্যবইয়ের একটি অনুচ্ছেদ পেস্ট করুন...',
  aiLanguageLabel: 'প্রশ্নের ভাষা',
  aiCountLabel: 'প্রশ্নের সংখ্যা',
  aiCountOption: (n) => `${n}টি প্রশ্ন`,
  aiGradeLabel: 'শ্রেণি / স্তর (ঐচ্ছিক)',
  aiGradePlaceholder: 'যেমন: সপ্তম শ্রেণি, এসএসসি, প্রাথমিক',
  aiTargetLabel: 'কোথায় যোগ হবে',
  aiTargetNew: 'নতুন কুইজ',
  aiTargetAppend: 'সক্রিয় কুইজে যোগ',
  aiGenerateBtn: 'প্রশ্ন তৈরি করুন',
  aiGenerating: 'তৈরি হচ্ছে…',
  aiErrorGeneric: 'কুইজের প্রশ্ন তৈরি করা যায়নি।',
  aiErrorNetwork: 'নেটওয়ার্ক সমস্যা। অনুগ্রহ করে আবার চেষ্টা করুন।',

  classesTitle: 'ক্লাস ও শিক্ষার্থী তালিকা',
  classesSubtitle: 'শিক্ষার্থীদের নাম ইউনিক কার্ড নম্বরে (১–৬০) বরাদ্দ করুন। পরিবর্তনগুলো স্বয়ংক্রিয়ভাবে ব্রাউজারে সেভ হবে।',
  newClass: 'নতুন ক্লাস',
  classNameLabel: 'ক্লাসের নাম',
  classNamePlaceholder: 'যেমন: অষ্টম শ্রেণি — বিজ্ঞান',
  subjectOptionalLabel: 'বিষয় (ঐচ্ছিক)',
  subjectPlaceholder: 'যেমন: গণিত',
  yourClasses: (n) => `আপনার ক্লাসসমূহ (${n})`,
  noClassesYet: 'এখনো কোনো ক্লাস নেই। প্রথম তালিকা তৈরি করতে "নতুন ক্লাস" চাপুন।',
  cardsRatio: (c, t) => `${c} / ${t} কার্ড`,
  selectOrCreateClass: 'শিক্ষার্থী তালিকা পরিচালনা করতে একটি ক্লাস নির্বাচন বা তৈরি করুন।',
  addSubjectPlaceholder: 'বিষয় বা শ্রেণি লিখুন…',
  importCsv: 'CSV ইমপোর্ট',
  exportCsv: 'CSV এক্সপোর্ট',
  printCards: 'কার্ড প্রিন্ট',
  addStudentLabel: 'শিক্ষার্থী যোগ করুন',
  studentNamePlaceholder: 'শিক্ষার্থীর পূর্ণ নাম',
  cardNumberLabel: 'কার্ড #',
  fullCards: 'পূর্ণ (৬০/৬০)',
  addBtn: 'যোগ করুন',
  bulkBtn: 'বাল্ক',
  bulkHelper: 'প্রতি লাইনে একজন শিক্ষার্থীর নাম পেস্ট করুন — স্বয়ংক্রিয়ভাবে পরবর্তী খালি কার্ড নম্বর বসবে',
  importNamesBtn: 'নাম ইমপোর্ট',
  colCardHash: 'কার্ড #',
  colStudentName: 'শিক্ষার্থীর নাম',
  colRemove: 'মুছুন',
  noStudentsYet: 'এখনো কোনো শিক্ষার্থী যোগ হয়নি। উপরে নাম লিখুন অথবা বাল্ক/CSV ইমপোর্ট ব্যবহার করুন।',
  errAllCardsUsed: 'এই ক্লাসে ৬০টি কার্ডই বর্তমানে বরাদ্দ রয়েছে।',
  errBulkLimit: (n) => `${n} জন শিক্ষার্থী ইমপোর্ট হয়েছে (সর্বোচ্চ ৬০ কার্ডের সীমা পূর্ণ)।`,
  msgAddedStudents: (n) => `${n} জন শিক্ষার্থী তালিকায় যোগ করা হয়েছে।`,
  errCsvEmpty: 'এই CSV ফাইলে কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি।',
  msgCsvComplete: (added, updated) => {
    const parts: string[] = [];
    if (added > 0) parts.push(`যোগ ${added}`);
    if (updated > 0) parts.push(`আপডেট ${updated}`);
    return `CSV ইমপোর্ট সম্পন্ন: ${parts.join(', ') || 'কোনো পরিবর্তন নেই'}।`;
  },
  errCsvSkipped: (s) => `${s}টি সারি বাদ পড়েছে কারণ ৬০ কার্ডের সীমা পূর্ণ হয়েছে।`,
  rosterSearchPlaceholder: 'নাম বা কার্ড # খুঁজুন…',
  rosterNoMatch: 'খোঁজার সাথে মিলে এমন শিক্ষার্থী নেই।',
  cardsRemainingLabel: (r) => `${r}টি কার্ড খালি`,

  cardGenTitle: 'প্রিন্টযোগ্য কার্ড জেনারেটর',
  cardGenSubtitle: (c, p) => `কার্ড ১–৬০ এর ইউনিক ৪×৪ এরর-কারেক্টেড মার্কার · ${c}টি কার্ড, ${p}টি A4 পৃষ্ঠা`,
  printA4Cards: 'A4 কার্ড প্রিন্ট',
  cardRangeLabel: 'কার্ড রেঞ্জ (১–৬০)',
  to: 'থেকে',
  presetActiveClass: 'সক্রিয় ক্লাস',
  presetAll60: 'সব ৬০টি',
  a4LayoutLabel: 'A4 পৃষ্ঠা লেআউট',
  twoPerPage: 'প্রতি পৃষ্ঠায় ২টি',
  fourPerPage: 'প্রতি পৃষ্ঠায় ৪টি',
  showStudentNames: 'শিক্ষার্থীর নাম দেখান',
  cutGuides: 'কাটার দাগ দেখান',
  printingTip: 'প্রিন্ট টিপস: সাধারণ কাগজ বা ম্যাট কার্ডস্টক ব্যবহার করুন (চকচকে লেমিনেশন এড়িয়ে চলুন) যাতে লাইটের আলোতে কালো বক্সে ঝলক না পড়ে। যেকোনো কার্ডে ক্লিক করে ঘোরানো প্রিভিউ বা PNG ডাউনলোড করুন।',
  sheetHeader: (s, t) => `A4 পৃষ্ঠা ${s} / ${t}`,
  inspect: 'পরিদর্শন',
  unassignedCard: 'অবরাদ্দ কার্ড',
  answerPointingUp: 'উপরের দিকে থাকা উত্তর:',
  topEdgeFacing: (opt) => `ক্যামেরার উপরের প্রান্ত: ${opt}`,
  previewHoldUp: 'শিক্ষার্থী যে উত্তর উপরে ধরবে তার প্রিভিউ:',
  downloadPng: 'PNG ডাউনলোড',
  jumpToSheetLabel: 'পৃষ্ঠা:',

  noClassesOption: 'কোনো ক্লাস নেই',
  noQuizzesOption: 'কোনো কুইজ নেই',
  revealAnswer: 'উত্তর প্রকাশ',
  answerRevealed: 'উত্তর প্রকাশিত',
  reportBtn: 'রিপোর্ট',
  modeCamera: 'লাইভ ক্যামেরা',
  modeSimulator: 'টেস্ট সিমুলেটর',
  modePhoto: 'ছবি স্ক্যান',
  inFrame: 'ফ্রেমে:',
  camRear: 'পেছনের',
  camFront: 'সামনের',
  shuffleCards: 'কার্ড শাফল',
  requestingCamera: 'ক্যামেরার অনুমতি চাওয়া হচ্ছে…',
  requestingCameraSub: 'প্রিন্ট করা কার্ডগুলোর দিকে পেছনের ক্যামেরা ধরুন যাতে কালো বর্ডারগুলো পরিষ্কার দেখা যায়।',
  cameraUnavailable: 'ক্যামেরা চালু করা যায়নি',
  cameraErrUnsupported: 'এই ব্রাউজারে ক্যামেরা সাপোর্ট নেই। টেস্ট সিমুলেটর বা ছবি আপলোড ব্যবহার করুন।',
  cameraErrDenied: 'ক্যামেরার অনুমতি দেওয়া হয়নি। অনুমতি দিন অথবা টেস্ট সিমুলেটরে রিয়েল-টাইম স্ক্যান পরীক্ষা করুন।',
  cameraErrGeneric: 'ক্যামেরা শুরু করা যায়নি। অন্য কোনো অ্যাপ ক্যামেরা ব্যবহার করছে কিনা দেখুন বা টেস্ট সিমুলেটর চালান।',
  trySimulator: 'টেস্ট সিমুলেটর চালান',
  uploadPhoto: 'কার্ডের ছবি আপলোড',
  photoPromptTitle: 'শিক্ষার্থীদের কার্ডের ছবি স্ক্যান করুন',
  photoPromptSub: 'কার্ড দেখানো একটি ছবি আপলোড করুন; ডিটেক্টর প্রতিটি শিক্ষার্থী ও উপরের প্রান্তের উত্তর শনাক্ত করবে।',
  chooseImage: 'ছবি নির্বাচন করুন',
  uploadAnotherPhoto: 'আরেকটি ছবি আপলোড',
  photoNoCards: 'এই ছবিতে কোনো কার্ড শনাক্ত হয়নি। ভালো আলোতে কার্ডগুলো সোজা ধরে ছবি তুলুন।',
  photoDetected: (n) => `ছবি থেকে ${n}টি কার্ড শনাক্ত ও রেকর্ড করা হয়েছে।`,
  recordedToast: (label) => `রেকর্ড হয়েছে: ${label}`,
  zoomLabel: 'জুম',
  flashlight: 'ফ্ল্যাশলাইট',
  flashOn: 'ফ্ল্যাশ চালু',
  allScannedBanner: (n) => `এই প্রশ্নে ${n} জন শিক্ষার্থীর সবার কার্ড স্ক্যান হয়েছে।`,
  missingLabel: (n) => `বাকি (${n}):`,
  moreCount: (n) => `+${n} জন`,
  showAll: 'সব দেখান',
  showLess: 'কম দেখান',
  simBenchNote: 'লাইভ কম্পিউটার ভিশন টেস্ট বেঞ্চ: আসল ক্যামেরা স্ক্যানার ইঞ্জিন প্রতিটি ফ্রেমে এই ভার্চুয়াল কার্ডগুলো পড়ছে। কার্ড ৯০° ঘোরাতে শিক্ষার্থীর নামে ক্লিক করুন।',
  questionOf: (cur, tot) => `প্রশ্ন ${cur} / ${tot}`,
  untitledQuestion: 'শিরোনামহীন প্রশ্ন',
  selectQuizWithQuestion: 'উত্তর রেকর্ড করতে উপরে অন্তত একটি প্রশ্নসহ কুইজ নির্বাচন করুন।',
  liveResponsesTitle: 'লাইভ উত্তর',
  scannedCountLine: (s, t) => `${s} / ${t} স্ক্যান হয়েছে`,
  pctCorrect: (p) => `${p}% সঠিক`,
  classChecklistTitle: 'ক্লাস চেকলিস্ট',
  tapToEdit: 'বদলাতে ট্যাপ করুন',
  noStudentsInRoster: 'এই ক্লাসে এখনো কোনো শিক্ষার্থী নেই।',
  arAnswerStatus: (opt, isCorrect) => `উত্তর ${opt} · ${isCorrect ? 'সঠিক' : 'ভুল'}`,

  scannedShort: (s, t) => `${s} / ${t} স্ক্যান`,
  timesUp: 'সময় শেষ — কার্ড তুলে ধরুন!',
  correctAnswerLabel: (opt) => `${opt} · সঠিক উত্তর`,
  votesCount: (n) => `${n} ভোট`,
  cardsReceivedNote: (s, t) => `কার্ড পাওয়া গেছে (${s} / ${t}) — প্রকাশ না করা পর্যন্ত উত্তর গোপন থাকবে`,
  cardsStripBtn: 'কার্ড তালিকা',
  revealGraphBtn: 'গ্রাফ দেখান',
  hideGraphBtn: 'গ্রাফ লুকান',
  shortcutHint: 'কী: ← → আগে/পরে · Space টাইমার · G গ্রাফ · R উত্তর · Esc বের হন',

  reportsTitle: 'স্কোরবোর্ড ও রিপোর্ট',
  reportsSubtitle: 'কঠিন প্রশ্নগুলো পর্যালোচনা করুন, একাধিক কুইজে অগ্রগতি দেখুন এবং CSV বা PDF রিপোর্ট এক্সপোর্ট করুন।',
  printPdf: 'PDF প্রিন্ট',
  clearData: 'ডেটা মুছুন',
  clearResultsConfirm: 'ফলাফল মুছবেন?',
  singleQuiz: 'একক কুইজ',
  multiQuizProgress: 'একাধিক কুইজের অগ্রগতি',
  progressTitle: 'কুইজভেদে শিক্ষার্থীর অগ্রগতি',
  progressSubtitle: (n, cls) => `${cls}-এ মূল্যায়িত কুইজ: ${n}টি`,
  noQuizzesAssessedYet: 'এই ক্লাসের জন্য এখনো কোনো কুইজের উত্তর রেকর্ড হয়নি।',
  openLiveScan: 'লাইভ স্ক্যান খুলুন',
  colAverage: 'গড়',
  classAccuracy: 'ক্লাসের সঠিকতা',
  ofCorrect: (c, t) => `${t}টির মধ্যে ${c}টি সঠিক`,
  studentsRecorded: 'অংশগ্রহণকারী',
  uniqueCardsScanned: 'ইউনিক কার্ড স্ক্যান',
  totalScans: 'মোট স্ক্যান',
  savedInBrowser: 'ব্রাউজারে সংরক্ষিত',
  questionsMetric: 'প্রশ্ন সংখ্যা',
  mcqItems: 'বহুনির্বাচনি প্রশ্ন',
  reviewRecommended: (n) => `পুনরালোচনা প্রয়োজন (৬০%-এর নিচে ${n}টি প্রশ্ন)`,
  reaskBtn: (n) => `পুনরায় প্রশ্ন ${n}`,
  notScannedLine: (n) => `এই কুইজে স্ক্যান হয়নি (${n}):`,
  noResponsesYet: 'এই ক্লাস ও কুইজের জন্য এখনো কোনো স্ক্যান করা উত্তর নেই।',
  noResponsesYetSub: 'ক্যামেরা দিয়ে কার্ড স্ক্যান করতে, ছবি আপলোড করতে বা টেস্ট সিমুলেটর চালাতে লাইভ স্ক্যানে যান।',
  questionBreakdown: 'প্রশ্নভিত্তিক বিশ্লেষণ',
  scanLink: 'স্ক্যান',
  noScans: 'স্ক্যান নেই',
  individualAccuracy: 'ব্যক্তিগত ফলাফল',
  studentsCountLabel: (n) => `${n} জন শিক্ষার্থী`,
  colScore: 'স্কোর',
  colAccuracy: 'সঠিকতা',
  backupTitle: 'ডেটা ব্যাকআপ ও রিস্টোর',
  backupSubtitle: 'সব ক্লাস, কুইজ ও ফলাফল একটি JSON ফাইলে ডাউনলোড করুন অথবা আগের ব্যাকআপ যেকোনো ব্রাউজারে ফিরিয়ে আনুন।',
  backupJsonBtn: 'JSON ব্যাকআপ',
  restoreJsonBtn: 'JSON রিস্টোর',
  resetDemoBtn: 'ডেমো রিসেট',
  resetConfirmText: 'শুরুর নমুনা ডেটায় ফিরবেন?',
  msgBackupDownloaded: 'ব্যাকআপ JSON ডাউনলোড হয়েছে।',
  msgStarterRestored: 'নমুনা ডেটা ফিরিয়ে আনা হয়েছে।',
  msgBackupRestored: 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে।',
  readyToRestore: (c, q) => `${c}টি ক্লাস এবং ${q}টি কুইজ রিস্টোর করতে প্রস্তুত। এটি বর্তমান ব্রাউজার ডেটা প্রতিস্থাপন করবে।`,
  restoreNowBtn: 'এখনই রিস্টোর',
  printReportTitle: 'Handsupclass মূল্যায়ন রিপোর্ট',
  printReportMultiSub: 'একাধিক কুইজের অগ্রগতি সারাংশ',
  printDateLabel: 'তারিখ:',
  printOverallLabel: 'মোট সঠিকতা:',
  unassignedCardName: (num) => `অবরাদ্দ কার্ড #${num}`,

  cloudSyncBtn: 'সিঙ্ক',
  cloudSyncedShort: 'সিঙ্কড',
  cloudSyncingShort: 'সিঙ্ক হচ্ছে',
  cloudErrorShort: 'সিঙ্ক সমস্যা',
  cloudPanelTitle: 'রিয়েল-টাইম ক্লাউড সিঙ্ক',
  cloudSignedOutDesc: 'ফোন এবং ল্যাপটপ/প্রজেক্টরে একই Gmail / Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন — আপনার নিজস্ব ড্যাশবোর্ডে স্ক্যান করা উত্তর সাথে সাথে লাইভ দেখা যাবে।',
  cloudSignInGoogle: 'Gmail দিয়ে সাইন-ইন',
  gmailSignInShort: 'Gmail সাইন-ইন',
  gmailBannerTitle: 'আপনার Gmail অ্যাকাউন্ট দিয়ে সেভ ও সিঙ্ক করুন',
  gmailBannerDesc: 'নিজস্ব ড্যাশবোর্ড, ক্লাউড ব্যাকআপ এবং ফোন থেকে প্রজেক্টরে লাইভ স্ক্যানিংয়ের জন্য Gmail (Google) দিয়ে সাইন-ইন করুন।',
  gmailDismissAria: 'Gmail সাইন-ইন ব্যানার বন্ধ করুন',
  cloudSigningIn: 'সাইন-ইন হচ্ছে…',
  cloudSignedInDesc: 'লাইভ মাল্টি-ডিভাইস সিঙ্কের জন্য আপনার ফোন এবং প্রজেক্টর ল্যাপটপে এই একই Gmail / Google অ্যাকাউন্ট ব্যবহার করুন।',
  cloudUploadLocalBtn: 'লোকাল ডেটা ক্লাউডে আপলোড',
  cloudUploadingBtn: 'আপলোড হচ্ছে…',
  cloudUploadDone: (c, q, r) => `${c}টি ক্লাস, ${q}টি কুইজ এবং ${r}টি স্ক্যান ক্লাউডে আপলোড হয়েছে।`,
  cloudSignOutBtn: 'সাইন আউট',
  cloudLocalOnlyNote: 'সাইন-ইন না করা পর্যন্ত ডেটা কেবল এই ব্রাউজারে সেভ থাকবে।',
  cloudEmptyRemoteNote: 'আপনার নতুন ড্যাশবোর্ড প্রস্তুত! প্রথম ক্লাস ও কুইজ তৈরি করুন—সবকিছু আপনার সব ডিভাইসে লাইভ সিঙ্ক হবে।',
  cloudFollowSessionLabel: 'সব ডিভাইসে একই প্রশ্ন চালু রাখুন',
  cloudAuthError: 'Gmail / Google সাইন-ইন সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
  cloudPopupClosed: 'সম্পন্ন হওয়ার আগেই সাইন-ইন উইন্ডো বন্ধ করা হয়েছে।',

  leaderboardTab: 'লিডারবোর্ড ও ব্যাজ',
  classQuestTitle: 'ক্লাস লেভেল ও XP কোয়েস্ট',
  classLevelLabel: (lv) => `ক্লাস লেভেল ${lv}`,
  totalXpLabel: (xp) => `${xp} XP`,
  xpToNextLevel: (xp) => `পরবর্তী লেভেলে ${xp} XP বাকি`,
  topStreakLabel: 'সর্বোচ্চ স্ট্রিক',
  badgesUnlockedLabel: 'অর্জিত ব্যাজ',
  perfectQuizzesLabel: 'পারফেক্ট কুইজ',
  celebrateBtn: 'উদযাপন করুন',
  podiumTitle: 'শীর্ষ ৩ চ্যাম্পিয়ন',
  xpLeaderboardTitle: 'শিক্ষার্থীদের XP লিডারবোর্ড',
  colRank: 'র‍্যাংক',
  colLevelXp: 'লেভেল ও XP',
  colStreak: 'স্ট্রিক',
  colBadges: 'ব্যাজ',
  tierStarter: 'নতুন যাত্রী',
  tierExplorer: 'অভিযাত্রী',
  tierScholar: 'মেধাবী',
  tierChampion: 'চ্যাম্পিয়ন',
  tierMaster: 'গ্র্যান্ডমাস্টার',
  badgeFirstScan: 'প্রথম পদক্ষেপ',
  badgeFirstScanDesc: '১টি বা বেশি কার্ড স্ক্যান',
  badgeSharpShooter: 'শার্প শুটার',
  badgeSharpShooterDesc: '৮০%+ সঠিকতা (২+ উত্তর)',
  badgeHotStreak: 'হট স্ট্রিক',
  badgeHotStreakDesc: 'টানা ৩+ সঠিক উত্তর',
  badgePerfectQuiz: 'পারফেক্ট স্কোর',
  badgePerfectQuizDesc: 'যেকোনো কুইজে ১০০% (২+ প্রশ্ন)',
  badgeActiveLearner: 'সক্রিয় তারকা',
  badgeActiveLearnerDesc: 'মোট ৫+ উত্তর স্ক্যান',
  badgeXpLegend: 'XP লিজেন্ড',
  badgeXpLegendDesc: 'মোট ২০০+ XP অর্জন',
  gamificationEmptyTitle: 'এই ক্লাসে এখনো কোনো XP জমা হয়নি',
  gamificationEmptySub: 'XP, হট স্ট্রিক, অ্যাচিভমেন্ট ব্যাজ এবং ৩ডি পোডিয়াম আনলক করতে লাইভ স্ক্যান বা টেস্ট সিমুলেটরে কার্ড স্ক্যান করুন।',
  xpRulesHint: 'XP নিয়ম: অংশগ্রহণ +১০ · সঠিক উত্তর +২৫ · টানা সঠিক স্ট্রিক বোনাস +১৫',
  badgeShowcaseTitle: 'অ্যাচিভমেন্ট ব্যাজসমূহ',
  streakSuffix: (n) => `${n}× স্ট্রিক`,
  greatJobBanner: (pct) => `দারুণ ফলাফল! ক্লাসের ${pct}% উত্তর সঠিক হয়েছে!`,

  teamBattleTitle: 'টিম ব্যাটল রেস',
  teamBattleBtn: 'টিমস',
  teamBattleSub: 'আনন্দময় প্রতিযোগিতার জন্য শিক্ষার্থীদের সমানভাবে রঙিন দলে ভাগ করা হয়েছে।',
  teamsCountOption: (n) => `${n}টি দল`,
  teamPointsLabel: (pts) => `${pts} পয়েন্ট`,
  teamLeaderBadge: 'এগিয়ে',
  teamEmptySub: 'টিম রেস শুরু করতে কার্ড স্ক্যান করুন!',
  teamMembersCount: (n) => `${n} জন`,
  spinWheelBtn: 'হুইল',
  spinWheelTitle: 'স্পিন দ্য হুইল — ভাগ্যচক্র',
  spinNowBtn: 'চাকা ঘোরান',
  spinningText: 'ঘুরছে…',
  avoidRepeatsLabel: 'একই নাম বাদ দিন',
  resetWheelBtn: 'রিসেট',
  wheelWinnerLabel: 'আজকের ভাগ্যবান তারকা!',
  spinAgainBtn: 'আবার ঘোরান',
  wheelAllPicked: 'সবার নাম উঠে গেছে! আবার শুরু করতে রিসেট করুন।',
  wheelNoStudents: 'চাকা ঘোরাতে আগে এই ক্লাসে শিক্ষার্থী যোগ করুন।',
  wheelRemainingLabel: (left, total) => `${total} জনের মধ্যে ${left} জন বাকি`,
  todaysStarsBtn: 'আজকের তারকা',
  todaysStarsTitle: 'আজকের সেরা তারকারা',
  todaysStarsSubtitle: 'সবার চেষ্টা, স্ট্রিক ও দলীয় জয়ের আনন্দ উৎসব!',
  celebrateAgainBtn: 'আবার উদযাপন',
  starTopStreak: 'সর্বোচ্চ স্ট্রিক তারকা',
  starMostActive: 'সবচেয়ে সক্রিয় চ্যাম্প',
  starWinningTeam: 'বিজয়ী দল',
  starClassAccuracy: 'ক্লাসের সঠিকতা',
  starNoDataYet: 'সেলিব্রেশন স্লাইড সাজাতে কিছু উত্তর স্ক্যান করুন!',
  drumRollLabel: 'ড্রাম-রোল…',

  toolsBtn: 'টুলস',
  toolsModalTitle: 'ক্লাসরুম টুলস',
  toolsModalSubtitle: 'আনন্দের সাথে ক্লাস পরিচালনার ৬টি প্রজেক্টর-উপযোগী স্মার্ট টুল।',
  toolNoiseTab: 'নয়েজ মিটার',
  toolLightTab: 'ট্রাফিক লাইট',
  toolBellTab: 'মনোযোগ বেল',
  toolGroupsTab: 'গ্রুপ মেকার',
  toolJarTab: 'স্টার জার',
  toolTimerTab: 'টাইমার',
  noiseStartMic: 'মাইক্রোফোন চালু করুন',
  noiseStopMic: 'বন্ধ করুন',
  noiseSensitivity: 'সংবেদনশীলতা',
  noiseAlertSound: 'সতর্ক চিম চালু রাখুন',
  noiseStatusIdle: 'শোনার জন্য প্রস্তুত',
  noiseStatusQuiet: 'দারুণ শান্ত!',
  noiseStatusModerate: 'ফিসফিস মাত্রা',
  noiseStatusLoud: 'একটু বেশি শব্দ!',
  noiseHintQuiet: 'অসাধারণ মনোযোগ — এভাবেই শান্ত থাকুন।',
  noiseHintModerate: 'সুন্দর আলোচনা — নরম গলায় কথা বলুন।',
  noiseHintLoud: 'শব্দ বেড়ে গেছে! চলুন সবাই একটু শান্ত হই।',
  noiseErrDenied: 'মাইক্রোফোনের অনুমতি পাওয়া যায়নি। লাইভ নয়েজ মিটার চালাতে ব্রাউজারে মাইক্রোফোন অনুমতি দিন।',
  noiseErrUnsupported: 'এই ব্রাউজারে লাইভ মাইক্রোফোন সাপোর্ট নেই।',
  lightRedTitle: 'নীরব কাজ',
  lightRedDesc: 'নিজের কাজে মনোযোগ — একদম চুপচাপ।',
  lightYellowTitle: 'ফিসফিস আলোচনা',
  lightYellowDesc: 'পাশের বন্ধুর সাথে নরম স্বরে কথা বলুন।',
  lightGreenTitle: 'দলীয় আলোচনা',
  lightGreenDesc: 'দলের সবার সাথে আনন্দে মতবিনিময় করুন!',
  bellBtnDesk: 'ডেস্ক বেল',
  bellBtnChime: 'ম্যাজিক চিম',
  bellBtnClap: 'তালি সিগন্যাল',
  bellBtnWhistle: 'হুইসেল',
  bellMsgEyes: 'চোখ বোর্ডে!',
  bellMsgHands: 'সবাই হাত উপরে!',
  bellMsgQuiet: 'সবাই শান্ত হই!',
  bellMsgFreeze: 'স্থির হয়ে শুনুন!',
  bellCustomPlaceholder: 'অথবা নিজের মতো প্রজেক্টর বার্তা লিখুন…',
  bellTapHint: 'যেকোনো সাউন্ড বাটনে ট্যাপ করলে আওয়াজ বাজবে ও স্ক্রিনে বড় বার্তা দেখাবে।',
  groupsSizeLabel: 'দলের সদস্য',
  groupsShuffleBtn: 'নতুন গ্রুপ বানান',
  groupsCopyBtn: 'কপি করুন',
  groupsCopiedBtn: 'কপি হয়েছে!',
  groupsLabel: (n) => `দল ${n}`,
  groupsEmptySub: 'র‍্যান্ডম গ্রুপ বানাতে আগে এই ক্লাসে শিক্ষার্থী যোগ করুন।',
  jarTitle: 'ক্লাস স্টার জার',
  jarGoalLabel: 'লক্ষ্য',
  jarProgressLabel: (cur, goal) => `${cur} / ${goal} স্টার`,
  jarFullBanner: 'জার পূর্ণ! দারুণ পুরস্কারের সময়!',
  jarReasonFocus: 'দারুণ মনোযোগ',
  jarReasonHelp: 'সহায়তা',
  jarReasonReady: 'দ্রুত প্রস্তুতি',
  jarReasonTeam: 'টিম স্পিরিট',
  jarResetBtn: 'জার খালি করুন',
  timerActivityPlaceholder: 'কাজের নাম (যেমন: দলীয় পাঠ, লেখা…)',
  timerStartBtn: 'শুরু',
  timerPauseBtn: 'বিরতি',
  timerDoneBanner: 'সময় শেষ — সবাই একসাথে শেষ করুন!',
  timerPresetMin: (m) => `${m}মি`,
  timerCustomAdd: '+৩০সে',

  toolDiceTab: 'ডাইস ও কয়েন',
  toolGiftTab: 'মিস্ট্রি বক্স',
  toolBreakTab: 'ব্রেইন ব্রেক',
  toolMoodTab: 'মুড চেক-ইন',
  toolCheerTab: 'লাইভ চিয়ার',
  diceModeLabel: 'ছক্কা (ডাইস)',
  coinModeLabel: 'কয়েন টস',
  diceOneLabel: '১টি ছক্কা',
  diceTwoLabel: '২টি ছক্কা',
  diceRollBtn: 'ছক্কা গড়ান',
  diceTotalLabel: (n) => `মোট: ${n}`,
  coinFlipBtn: 'কয়েন টস করুন',
  coinHeads: 'হেড',
  coinTails: 'টেল',
  giftTitle: 'মিস্ট্রি গিফট বক্স',
  giftSubtitle: 'মজার সারপ্রাইজ খুলতে যেকোনো একটি রঙিন বক্স বেছে নিন!',
  giftShuffleBtn: 'নতুন গিফট বক্স',
  giftBoxLabel: (n) => `বক্স ${n}`,
  giftTapPrompt: 'খুলতে ট্যাপ করুন!',
  breakTitle: '১-মিনিট ব্রেইন ব্রেক',
  breakPickBtn: 'অ্যাক্টিভিটি বেছে নিন',
  breakStart30: '৩০ সেকেন্ড',
  breakStart60: '৬০ সেকেন্ড',
  breakDoneLabel: 'দারুণ বিরতি — এবার পড়াশোনায় ফিরি!',
  moodTitle: 'ক্লাস মুড চেক-ইন',
  moodSubtitle: 'শিক্ষার্থীদের A / B / C / D কার্ড তুলে ধরতে বলুন অথবা ট্যাপ করে গুনুন!',
  moodOptionA: 'দারুণ খুশি',
  moodOptionB: 'শেখার জন্য প্রস্তুত',
  moodOptionC: 'একটু ক্লান্ত',
  moodOptionD: 'আরেকবার বুঝিয়ে দিন',
  moodResetBtn: 'গণনা রিসেট',
  moodTapHint: 'ভোট যোগ করতে যেকোনো মুড কার্ডে ট্যাপ করুন।',
  cheerTitle: 'লাইভ চিয়ার রিয়্যাকশন',
  cheerSubtitle: 'এক ক্লিকেই প্রজেক্টর স্ক্রিনে আনন্দের আইকন উড়িয়ে দিন!',
  cheerStar: 'তারা!',
  cheerRocket: 'রকেট!',
  cheerHeart: 'ভালোবাসা!',
  cheerTrophy: 'চ্যাম্প!',
  cheerSparkle: 'ম্যাজিক!',
  bonusBtnLabel: '২× বোনাস',
  bonusBannerTitle: 'গোল্ডেন ২× বোনাস প্রশ্ন!',

  kahootTop5Btn: 'টপ ৫',
  kahootPodiumBtn: 'পোডিয়াম',
  kahootTop5Title: 'টপ ৫ লিডারবোর্ড',
  kahootTop5Sub: (q, total) => `${total}টির মধ্যে ${q} নং প্রশ্ন শেষে পয়েন্ট টেবিল`,
  kahootNextQuestionBtn: 'পরবর্তী প্রশ্ন',
  kahootShowPodiumBtn: 'চূড়ান্ত পোডিয়াম দেখান',
  kahootRoundPts: (pts) => `+${pts}`,
  kahootNoScansYet: 'টপ ৫ লিডারবোর্ড দেখতে অন্তত একটি কার্ড স্ক্যান করুন।',
  kahootColRank: 'র‍্যাংক',
  kahootColStudent: 'শিক্ষার্থী',
  kahootColPoints: 'পয়েন্ট',
  kahootColStreak: 'স্ট্রিক',
  kahootCorrectPill: 'সঠিক',
  kahootWrongPill: 'মিস হয়েছে',
  kahootNewBadge: 'নতুন',
  kahootPodiumTitle: 'চূড়ান্ত চ্যাম্পিয়ন্স পোডিয়াম',
  kahootPodiumSubtitle: 'এই কুইজের সেরা ৩ তারকা!',
  kahootChampionBadge: 'চ্যাম্পিয়ন',
  kahootRunnersUpTitle: 'রানার্স-আপ',
  kahootBackToScan: 'স্ক্যানারে ফিরুন',
  kahootOpenReport: 'পূর্ণ রিপোর্ট',
  kahootCorrectRatio: (c, t) => `${t}-এর মধ্যে ${c} সঠিক`,
  kahootRevealPodiumAgain: 'আবার রিভিল করুন',
  kahootPtsUnit: 'পয়েন্ট',
  kahootFirstPlace: '১ম স্থান',
  kahootSecondPlace: '২য় স্থান',
  kahootThirdPlace: '৩য় স্থান',
  kahootDrumRollPrompt: 'ড্রাম রোল চলছে... বিজয়ীদের নাম আসছে!',
  kahootSkipRevealBtn: 'সব দেখান',
  kahootAutoTip: 'পয়েন্ট: +১০ অংশগ্রহণ · +১০০ সঠিক · +২৫ স্ট্রিক বোনাস',

  musicOnBtn: 'মিউজিক চালু',
  musicOffBtn: 'মিউজিক বন্ধ',
  musicTensionBadge: 'শেষ ১০ সেকেন্ড!',

  certBtn: 'সার্টিফিকেট',
  certTitle: 'পুরস্কারের সার্টিফিকেট',
  certSubtitle: 'হোয়াটসঅ্যাপে পাঠাতে PNG ডাউনলোড করুন অথবা এক ক্লিকে A4 প্রিন্ট করুন।',
  certSchoolPlaceholder: 'বিদ্যালয় / প্রতিষ্ঠানের নাম (ঐচ্ছিক)',
  certTeacherPlaceholder: 'শিক্ষকের নাম (ঐচ্ছিক)',
  certAwardHeading: 'শ্রেষ্ঠত্বের সার্টিফিকেট',
  certPresentedTo: 'সসম্মানে প্রদান করা হলো',
  certForAchievement: 'অসাধারণ পারফরম্যান্সের জন্য:',
  certTeacherSign: 'শিক্ষকের স্বাক্ষর',
  certDateLabel: 'তারিখ',
  certDownloadPng: 'PNG ডাউনলোড',
  certPrintBtn: 'প্রিন্ট / PDF',
  certSelectStudent: 'শিক্ষার্থী',
  certSelectAward: 'পুরস্কারের ধরন',
  certChampion: '১ম স্থান — চ্যাম্পিয়ন',
  certRunnerUp2: '২য় স্থান — সুপারস্টার',
  certRunnerUp3: '৩য় স্থান — উদীয়মান তারকা',
  certTopStreak: 'সেরা স্ট্রিক মাস্টার',
  certMostActive: 'সবচেয়ে সক্রিয় শিক্ষার্থী',
  certStarParticipant: 'তারকা অংশগ্রহণকারী',
  certQuizScoreLine: (pts, acc) => `${pts} পয়েন্ট · ${acc}% সঠিক উত্তর`,

  revisionBtn: 'রিভিশন',
  revisionTitle: 'ভুল প্রশ্নের রিভিশন রাউন্ড',
  revisionSubtitle: 'কঠিন প্রশ্নগুলো ভোটের গ্রাফ ও সহজ ব্যাখ্যাসহ একসাথে রিভিশন নিন।',
  revisionThresholdLabel: 'সীমা:',
  revisionThresholdAll: 'সব',
  revisionEmptyMsg: 'দারুণ! এই সীমার নিচে কোনো ভুল প্রশ্ন নেই।',
  revisionShowAnswer: 'উত্তর দেখান',
  revisionHideAnswer: 'উত্তর লুকান',
  revisionExplanationLabel: 'ছোট ব্যাখ্যা / টিপস (সংরক্ষিত থাকবে)',
  revisionExplanationPlaceholder: 'শিক্ষার্থীদের মনে রাখার মতো সহজ ব্যাখ্যা লিখুন...',
  revisionMarkReviewed: 'রিভিশন সম্পন্ন',
  revisionReviewedDone: 'সম্পন্ন',
  revisionProgressLabel: (done, total) => `${total}-এর মধ্যে ${done}টি সম্পন্ন`,

  toolAttendanceTab: 'হাজিরা',
  attTitle: 'দ্রুত ডিজিটাল হাজিরা',
  attSubtitle: 'যেকোনো কার্ডে ট্যাপ করে উপস্থিত → দেরি → অনুপস্থিত বদলান অথবা কুইজ স্ক্যান থেকে সরাসরি সিংক করুন।',
  attPresent: 'উপস্থিত',
  attLate: 'দেরি',
  attAbsent: 'অনুপস্থিত',
  attUnmarked: 'অচিহ্নিত',
  attMarkAllPresent: 'সবাই উপস্থিত',
  attSyncFromScan: 'স্ক্যান থেকে হাজিরা',
  attCopySummary: 'সারাংশ কপি',
  attExportCsv: 'CSV ডাউনলোড',
  attCopiedMsg: 'হাজিরার সারাংশ কপি হয়েছে!',
  attSyncedMsg: (n) => `স্ক্যান করা ${n} জন শিক্ষার্থীকে উপস্থিত করা হয়েছে!`,
  attNoStudents: 'হাজিরা নিতে প্রথমে ক্লাস ট্যাবে শিক্ষার্থী যোগ করুন।',
  attStatusCycleHint: 'শিক্ষার্থীর কার্ডে ট্যাপ করে উপস্থিত / দেরি / অনুপস্থিত ঠিক করুন।',

  parentReportBtn: 'অভিভাবক রিপোর্ট',
  parentReportTitle: 'অভিভাবকদের জন্য প্রগ্রেস কার্ড',
  parentReportSubtitle: 'শেয়ারযোগ্য বাংলা/ইংরেজি প্রগ্রেস কার্ড তৈরি ও ডাউনলোড করুন।',
  parentTrendUp: 'ধারাবাহিক উন্নতি হচ্ছে',
  parentTrendSteady: 'স্থির অগ্রগতি',
  parentTrendPractice: 'আরও অনুশীলন প্রয়োজন',
  parentQuizzesTaken: 'মোট কুইজ',
  parentAvgAccuracy: 'গড় সঠিকতা',
  parentBestStreak: 'সেরা স্ট্রিক',
  parentTotalXp: 'মোট XP',
  parentQuizBreakdown: 'কুইজভিত্তিক ফলাফল',
  parentCopyMessage: 'মেসেজ কপি',
  parentMessageCopied: 'অভিভাবকের জন্য মেসেজ কপি হয়েছে!',
  parentDownloadCard: 'PNG ডাউনলোড',
  parentNoQuizzesYet: 'প্রগ্রেস কার্ড তৈরি করতে অন্তত একটি কুইজ স্ক্যান করুন।',
  parentSearchPlaceholder: 'নাম বা কার্ড # খুঁজুন...',

  themeToDark: 'ডার্ক গ্লাস মোড চালু করুন',
  themeToLight: 'লাইট গ্লাস মোড চালু করুন',
  welcomeTitle: 'Handsupclass-এ স্বাগতম',
  welcomeSubtitle: 'মাত্র তিনটি সহজ ধাপে আপনার স্মার্ট ক্লাসরুম শুরু করুন — ফোন দিয়ে ১ থেকে ৬০টি পর্যন্ত কার্ড লাইভ স্ক্যান করুন।',
  welcomeStep1Title: '০১. ক্লাস তৈরি করুন',
  welcomeStep1Desc: 'শিক্ষার্থীদের নাম যোগ করুন এবং ১ থেকে ৬০ পর্যন্ত কার্ড নম্বর বরাদ্দ করুন।',
  welcomeStep1Btn: 'ক্লাসে যান',
  welcomeStep2Title: '০২. কার্ড প্রিন্ট করুন',
  welcomeStep2Desc: 'কাটিং গাইডসহ পরিষ্কার A4 সাইজের কার্ড (পৃষ্ঠায় ২টি বা ৪টি) প্রিন্ট করুন।',
  welcomeStep2Btn: 'কার্ড জেনারেটর খুলুন',
  welcomeStep3Title: '০৩. MCQ কুইজ শুরু করুন',
  welcomeStep3Desc: 'প্রশ্ন তৈরি করুন, প্রজেক্টরে দেখান এবং লাইভ ক্যামেরায় উত্তর স্ক্যান করুন।',
  welcomeStep3Btn: 'লাইভ স্ক্যান দেখুন',
  welcomeLoadSample: 'নমুনা ক্লাস ও কুইজ লোড করুন',
};

const DICTIONARIES: Record<Language, Translations> = {
  en: EN,
  bn: BN,
};

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'en' ? 'bn' : 'en';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t: DICTIONARIES[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
