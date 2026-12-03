import { EventTemplatePreset, GuestWishItem, WeddingConfig } from '../types/wedding';

export const MEDICAL_BG_MAIN =
  '/src/assets/images/doctor_wedding_bg_main_1796159567647.jpg';
export const MEDICAL_BG_SECONDARY =
  '/src/assets/images/doctor_wedding_bg_secondary_1796159568434.jpg';

export const EVENT_TEMPLATES: {
  id: EventTemplatePreset;
  label: string;
  subtitle: string;
  defaultTheme: 'royal' | 'ivory' | 'obsidian';
}[] = [
  {
    id: 'classic',
    label: 'كلاسيكي ملكي',
    subtitle: 'ظرف ختم شمعي وأزرق ملكي ذهبي (مناسب لكل الأعراس)',
    defaultTheme: 'royal',
  },
  {
    id: 'emerald',
    label: 'زمردي أندلسي',
    subtitle: 'ظرف أنيق بلون زمردي فاخر ولمسات ذهبية',
    defaultTheme: 'ivory',
  },
  {
    id: 'obsidian_rose',
    label: 'مخملي ليلي',
    subtitle: 'إطلالة مسائية فاخرة بخلفية كحلية وذهبية',
    defaultTheme: 'obsidian',
  },
  {
    id: 'medical',
    label: 'طراز طبي فاخر',
    subtitle: 'فيديو فتح الظرف والسمّاعات الطبية (لحفلات الأطباء)',
    defaultTheme: 'royal',
  },
];

export const DEFAULT_WEDDING_CONFIG: WeddingConfig = {
  groomName: 'د. مهند',
  brideName: 'د. نور',
  groomFamily: 'أسرة العريس',
  brideFamily: 'أسرة العروسة',
  monogram: 'د.م · د.ن',
  verse:
    '﴿ وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ﴾',
  invitationLead:
    'نتشرف بدعوتكم لحضور حفل زفاف د. مهند ود. نور وتناول طعام العشاء، مشاركين إيانا فرحة العمر في أمسية تفيض بالمحبة والامتنان.',
  eventDateIso: '2026-12-23T20:00',
  displayDateAr: 'الأربعاء ٢٣ ديسمبر ٢٠٢٦',
  displayTimeAr: 'الساعة ٨:٠٠ مساءً',
  city: 'بحري',
  venueName: 'قاعة درة بحري',
  venueAddress: 'قاعة درة بحري — الموقع المحدد عبر خرائط قوقل',
  mapsUrl: 'https://maps.app.goo.gl/vLy8UeMDaAg4SRyZA',
  whatsappPhone: '',
  theme: 'royal',
  requireOfficialInvite: false,
  template: 'medical',
};

export const INITIAL_GUESTBOOK_ENTRIES: GuestWishItem[] = [
  {
    id: 'seed-1',
    guestName: 'د. أحمد الطيب',
    attending: 'yes',
    guestsCount: 2,
    wish: 'بارك الله لكما وبارك عليكما وجمع بينكما في خير، ألف مبروك د. مهند ود. نور.',
    approved: true,
    createdAt: '2026-11-28T18:20:00Z',
  },
  {
    id: 'seed-2',
    guestName: 'د. سارة محمد',
    attending: 'yes',
    guestsCount: 1,
    wish: 'أجمل التهاني وأصدق الأمنيات لزميلينا الغاليين بحياة مليئة بالسعادة والمودة الدائمة.',
    approved: true,
    createdAt: '2026-11-29T14:05:00Z',
  },
  {
    id: 'seed-3',
    guestName: 'عمر حسن',
    attending: 'yes',
    guestsCount: 3,
    wish: 'دامت دياركم عامرة بالأفراح والمسرات، سنكون أول الحاضرين بإذن الله.',
    approved: true,
    createdAt: '2026-11-30T20:40:00Z',
  },
];
