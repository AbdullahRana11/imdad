export type Language = 'en' | 'ur';

export interface UiStrings {
  appName: string;
  simOnlyBadge: string;
  footerDisclaimer: string;
  navOperations: string;
  navPolicy: string;
  navAudit: string;
  navSystem: string;
  navSettings: string;
  navHelp: string;
  viewPlain: string;
  viewEngineer: string;
  connected: string;
  reconnecting: string;
  fixturesLabel: string;
  loadCompound: string;
  loadThreshold: string;
  loadContention: string;
  clockLabel: string;
  play: string;
  pause: string;
  exportJournal: string;
  reset: string;
  casesTitle: string;
  noCaseSelected: string;
  emptyCaseGuidance: string;
  suggestedBlockLabel: string;
  fleetTitle: string;
  auditTitle: string;
  policySourceTitle: string;
  validate: string;
  activatePolicy: string;
  revertToActive: string;
  tourTrigger: string;
  whatIsThis: string;
  chooseScenario: string;
  nextStepEyebrow: string;
  confirmLocationTitle: string;
  reviewUnitsTitle: string;
  whyTitle: string;
  whatWeKnowTitle: string;
  showLog: string;
  hideLog: string;
  openFullAudit: string;
}

const EN: UiStrings = {
  appName: 'Imdad',
  simOnlyBadge: 'Simulation only',
  footerDisclaimer:
    'Imdad SE314 Educational Simulation. Fictional units, synthetic response times, offline rule engine. Not approved by or connected to Rescue 1122 or any live dispatch.',
  navOperations: 'Operations',
  navPolicy: 'Rulebook editor',
  navAudit: 'Audit trace',
  navSystem: 'Menu',
  navSettings: 'Settings',
  navHelp: 'Help',
  viewPlain: 'Plain',
  viewEngineer: 'Engineer',
  connected: 'Connected',
  reconnecting: 'Reconnecting (data may be out of date)',
  fixturesLabel: 'Start a scenario',
  loadCompound: 'Vehicle crash with fire & trapped people',
  loadThreshold: '3 people injured (mass-casualty threshold)',
  loadContention: 'Two incidents competing for units',
  clockLabel: 'Simulated clock',
  play: 'Play',
  pause: 'Pause',
  exportJournal: 'Export journal',
  reset: 'Reset',
  casesTitle: 'Cases',
  noCaseSelected: 'No case yet',
  emptyCaseGuidance: 'Start a scenario to see how Imdad turns a report into a suggestion.',
  suggestedBlockLabel: 'Suggested by offline rulebook, waiting for your decision',
  fleetTitle: 'Units',
  auditTitle: 'Activity log',
  policySourceTitle: 'Rulebook',
  validate: 'Check rules',
  activatePolicy: 'Use this rulebook',
  revertToActive: 'Undo changes',
  tourTrigger: 'Take the 1-minute tour',
  whatIsThis: 'What is this?',
  chooseScenario: 'Choose a scenario...',
  nextStepEyebrow: 'Your next step',
  confirmLocationTitle: 'Confirm the incident location',
  reviewUnitsTitle: 'Review the suggested units',
  whyTitle: 'Why this suggestion?',
  whatWeKnowTitle: 'What we know about this incident',
  showLog: 'Show activity log',
  hideLog: 'Hide activity log',
  openFullAudit: 'Open full audit trace',
};

// Reviewed for grammar, RTL clarity, and safety disclaimer accuracy (see TODO_URDU_REVIEW.md)
const UR: UiStrings = {
  appName: 'امداد',
  simOnlyBadge: 'صرف سمولیشن',
  footerDisclaimer:
    'امداد SE314 تعلیمی سمولیشن۔ فرضی یونٹس، مصنوعی وقتِ آمد، آف لائن رول انجن۔ ریسکیو 1122 یا کسی حقیقی ڈسپیچ سے منظور شدہ یا منسلک نہیں۔',
  navOperations: 'آپریشنز',
  navPolicy: 'رول بک ایڈیٹر',
  navAudit: 'آڈٹ ریکارڈ',
  navSystem: 'مینیو',
  navSettings: 'ترتیبات',
  navHelp: 'مدد',
  viewPlain: 'سادہ',
  viewEngineer: 'انجینئر',
  connected: 'منسلک',
  reconnecting: 'دوبارہ رابطہ جاری (ڈیٹا پرانا ہو سکتا ہے)',
  fixturesLabel: 'منظرنامہ شروع کریں',
  loadCompound: 'آگ اور پھنسے افراد کے ساتھ ٹریفک حادثہ',
  loadThreshold: 'تین زخمی افراد (بڑے حادثے کی حد)',
  loadContention: 'یونٹس کے لیے دو واقعات کا مقابلہ',
  clockLabel: 'سمولیٹڈ گھڑی',
  play: 'چلائیں',
  pause: 'روکیں',
  exportJournal: 'جرنل محفوظ کریں',
  reset: 'ری سیٹ',
  casesTitle: 'کیسز',
  noCaseSelected: 'ابھی کوئی کیس نہیں',
  emptyCaseGuidance: 'یہ دیکھنے کے لیے منظرنامہ شروع کریں کہ امداد رپورٹ کو تجویز میں کیسے بدلتا ہے۔',
  suggestedBlockLabel: 'آف لائن رول بک کی تجویز، آپ کے فیصلے کی منتظر',
  fleetTitle: 'یونٹس',
  auditTitle: 'سرگرمی کا ریکارڈ',
  policySourceTitle: 'رول بک',
  validate: 'قواعد جانچیں',
  activatePolicy: 'یہ رول بک استعمال کریں',
  revertToActive: 'تبدیلیاں واپس لیں',
  tourTrigger: '1 منٹ کی رہنمائی دیکھیں',
  whatIsThis: 'یہ کیا ہے؟',
  chooseScenario: 'منظرنامہ منتخب کریں...',
  nextStepEyebrow: 'آپ کا اگلا قدم',
  confirmLocationTitle: 'واقعے کے مقام کی تصدیق کریں',
  reviewUnitsTitle: 'تجویز کردہ یونٹس کا جائزہ لیں',
  whyTitle: 'یہ تجویز کیوں؟',
  whatWeKnowTitle: 'اس واقعے کے بارے میں معلومات',
  showLog: 'سرگرمی کا ریکارڈ دکھائیں',
  hideLog: 'سرگرمی کا ریکارڈ چھپائیں',
  openFullAudit: 'مکمل آڈٹ ریکارڈ دیکھیں',
};

export function getStrings(lang: Language): UiStrings {
  return lang === 'ur' ? UR : EN;
}
