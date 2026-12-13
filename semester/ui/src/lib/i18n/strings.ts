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
}

const EN: UiStrings = {
  appName: 'Imdad',
  simOnlyBadge: 'SIMULATION ONLY',
  footerDisclaimer:
    'Imdad SE314 Educational Simulation. Fictional rosters, synthetic ETAs, offline symbolic IDRL engine. Not Rescue 1122 approved or connected to live dispatch.',
  navOperations: 'Operations',
  navPolicy: 'Policy Editor',
  navAudit: 'Audit Trace',
  navSystem: 'System',
  navSettings: 'Settings',
  navHelp: 'Help',
  connected: 'Connected',
  reconnecting: 'Reconnecting (data may be stale)',
  fixturesLabel: 'Scenario',
  loadCompound: 'Load Compound',
  loadThreshold: 'Load Threshold',
  loadContention: 'Load Contention',
  clockLabel: 'Simulated Clock',
  play: 'Play',
  pause: 'Pause',
  exportJournal: 'Export Journal',
  reset: 'Reset',
  casesTitle: 'Active & Closed Cases',
  noCaseSelected: 'No case selected',
  emptyCaseGuidance:
    'Load a simulation scenario or stream an incident via the Python facts bridge.',
  suggestedBlockLabel: 'Suggested by Offline Symbolic Policy Agent, pending operator review',
  fleetTitle: 'Simulated Fleet',
  auditTitle: 'Audit Trace',
  policySourceTitle: 'IDRL Policy Source',
  validate: 'Validate',
  activatePolicy: 'Activate Policy',
  revertToActive: 'Revert to Active',
};

// TODO(urdu-review): Human review required on all safety wording below (see TODO_URDU_REVIEW.md)
const UR: UiStrings = {
  appName: 'امداد',
  simOnlyBadge: 'فقط سمولیشن (آزمائشی)',
  footerDisclaimer:
    'امداد SE314 تعلیمی سمولیشن۔ فرضی فہرستیں، مصنوعی وقتِ آمد، آف لائن علامتی IDRL انجن۔ ریسکیو 1122 سے منظور شدہ یا حقیقی ڈسپیچ سے منسلک نہیں۔',
  navOperations: 'آپریشنز',
  navPolicy: 'پالیسی ایڈیٹر',
  navAudit: 'آڈٹ ریکارڈ',
  navSystem: 'نظام',
  navSettings: 'ترتیبات',
  navHelp: 'مدد',
  connected: 'منسلک',
  reconnecting: 'دوبارہ رابطہ جاری (ڈیٹا پرانا ہو سکتا ہے)',
  fixturesLabel: 'منظرنامہ',
  loadCompound: 'کمپاؤنڈ لوڈ کریں',
  loadThreshold: 'تھریش ہولڈ لوڈ کریں',
  loadContention: 'کنٹینشن لوڈ کریں',
  clockLabel: 'سمولیٹڈ گھڑی',
  play: 'چلائیں',
  pause: 'روکیں',
  exportJournal: 'جرنل برآمد کریں',
  reset: 'ری سیٹ',
  casesTitle: 'فعال اور بند کیسز',
  noCaseSelected: 'کوئی کیس منتخب نہیں',
  emptyCaseGuidance:
    'سمولیشن منظرنامہ لوڈ کریں یا پائتھن برج کے ذریعے واقعہ بھیجیں۔',
  suggestedBlockLabel: 'آف لائن علامتی پالیسی ایجنٹ کی تجویز، آپریٹر کے جائزے کے تحت',
  fleetTitle: 'سمولیٹڈ فلیٹ',
  auditTitle: 'آڈٹ ٹریس',
  policySourceTitle: 'IDRL پالیسی سورس',
  validate: 'تصدیق کریں',
  activatePolicy: 'پالیسی فعال کریں',
  revertToActive: 'فعال پالیسی پر واپس',
};

export function getStrings(lang: Language): UiStrings {
  return lang === 'ur' ? UR : EN;
}
