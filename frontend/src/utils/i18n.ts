export type SupportedLang = "en" | "ml" | "ta" | "te" | "kn" | "hi" | "ar" | "ur";

export const LANGUAGE_OPTIONS: { code: SupportedLang; label: string; native: string; rtl?: boolean }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "ar", label: "Arabic (RTL)", native: "العربية", rtl: true },
  { code: "ur", label: "Urdu (RTL)", native: "اردو", rtl: true },
];

const DICTIONARY: Record<string, Record<string, string>> = {
  en: {
    heroTitle: "Your Love Story Deserves a Beautiful Invitation.",
    heroSub: "Create extraordinary wedding invitations and personalised wedding videos that make every celebration unforgettable.",
    createInvite: "Create Your Invitation",
    exploreVideos: "Explore Wedding Videos",
    browseTemplates: "Browse Templates",
    rsvpHeading: "Kindly Respond",
    wishesHeading: "Blessings & Wishes",
    eventsHeading: "Wedding Celebrations",
    countdownHeading: "Counting Every Moment",
    giftHeading: "Blessings & Digital Shagun",
  },
  ml: {
    heroTitle: "നിങ്ങളുടെ പ്രണയകഥയ്ക്ക് മനോഹരമായ ഒരു ക്ഷണക്കത്ത്.",
    heroSub: "ഏതൊരു ആഘോഷവും അവിസ്മരണീയമാക്കുന്ന ഡിജിറ്റൽ വിവാഹ ക്ഷണക്കത്തുകളും വീഡിയോകളും സൃഷ്ടിക്കൂ.",
    createInvite: "ക്ഷണക്കത്ത് തയ്യാറാക്കൂ",
    exploreVideos: "വിവാഹ വീഡിയോകൾ കാണൂ",
    browseTemplates: "ടെംപ്ലേറ്റുകൾ കാണൂ",
    rsvpHeading: "സാന്നിധ്യം അറിയിക്കുക (RSVP)",
    wishesHeading: "ആശംസകളും അനുഗ്രഹങ്ങളും",
    eventsHeading: "വിവാഹ ചടങ്ങുകൾ",
    countdownHeading: "ശുഭമുഹൂർത്തത്തിലേക്ക്",
    giftHeading: "സമ്മാനവും ആശംസയും",
  },
  ta: {
    heroTitle: "உங்கள் காதல் கதைக்கு ஒரு அழகிய அழைப்பிதழ்.",
    heroSub: "ஒவ்வொரு கொண்டாட்டத்தையும் மறக்க முடியாததாக்கும் டிஜிட்டல் திருமண அழைப்பிதழ்கள் மற்றும் வீடியோக்களை உருவாக்குங்கள்.",
    createInvite: "அழைப்பிதழை உருவாக்கு",
    exploreVideos: "திருமண வீடியோக்கள்",
    browseTemplates: "வடிவமைப்புகளைப் பார்க்க",
    rsvpHeading: "வருகை உறுதிப்படுத்தல் (RSVP)",
    wishesHeading: "நல்வாழ்த்துக்கள்",
    eventsHeading: "திருமண நிகழ்வுகள்",
    countdownHeading: "நன்னாளுக்கான கவுண்டவுன்",
    giftHeading: "அன்பளிப்பு விவரங்கள்",
  },
  te: {
    heroTitle: "మీ ప్రేమకథకు అందమైన ఆహ్వాన పత్రిక.",
    heroSub: "ప్రతి వేడుకను మధుర జ్ఞాపకంగా మార్చే డిజిటల్ పెళ్లి కార్డులు మరియు వీడియోలను రూపొందించండి.",
    createInvite: "ఆహ్వానం రూపొందించండి",
    exploreVideos: "పెళ్లి వీడియోలు చూడండి",
    browseTemplates: "నమూనాలు చూడండి",
    rsvpHeading: "హాజరు నిర్ధారణ (RSVP)",
    wishesHeading: "ఆశీర్వాదాలు & శుభాకాంక్షలు",
    eventsHeading: "వేడుకల వివరాలు",
    countdownHeading: "శుభ ముహూర్తానికి కౌంట్‌డౌన్",
    giftHeading: "ఆశీర్వాద బహుమతి",
  },
  kn: {
    heroTitle: "ನಿಮ್ಮ ಪ್ರೇಮಕಥೆಗೆ ಸುಂದರವಾದ ಆಮಂತ್ರಣ ಪತ್ರಿಕೆ.",
    heroSub: "ಪ್ರತಿ ಸಂಭ್ರಮವನ್ನು ಅವಿಸ್ಮರಣೀಯವಾಗಿಸುವ ಡಿಜಿಟಲ್ ಮದುವೆ ಆಮಂತ್ರಣಗಳು ಮತ್ತು ವೀಡಿಯೋಗಳನ್ನು ರಚಿಸಿ.",
    createInvite: "ಆಮಂತ್ರಣ ರಚಿಸಿ",
    exploreVideos: "ಮದುವೆ ವೀಡಿಯೋಗಳು",
    browseTemplates: "ವಿನ್ಯಾಸಗಳನ್ನು ನೋಡಿ",
    rsvpHeading: "ಹಾಜರಾತಿ ತಿಳಿಸಿ (RSVP)",
    wishesHeading: "ಶುಭಾಶಯಗಳು",
    eventsHeading: "ಮದುವೆ ಸಮಾರಂಭಗಳು",
    countdownHeading: "ಶುಭಗಳಿಗೆಗೆ ಕ್ಷಣಗಣನೆ",
    giftHeading: "ಶುಭ ಹಾರೈಕೆ ಕಾಣಿಕೆ",
  },
  hi: {
    heroTitle: "आपकी प्रेम कहानी एक खूबसूरत निमंत्रण की हकदार है।",
    heroSub: "हर उत्सव को अविस्मरणीय बनाने वाले डिजिटल विवाह निमंत्रण और कस्टम वेडिंग वीडियो बनाएं।",
    createInvite: "निमंत्रण बनाएं",
    exploreVideos: "वेडिंग वीडियो देखें",
    browseTemplates: "टेम्पलेट्स देखें",
    rsvpHeading: "कृपया अपनी उपस्थिति दर्ज करें",
    wishesHeading: "शुभकामनाएं और आशीर्वाद",
    eventsHeading: "विवाह समारोह",
    countdownHeading: "शुभ घड़ी की प्रतीक्षा",
    giftHeading: "शगुन और आशीर्वाद",
  },
  ar: {
    heroTitle: "قصة حبكم تستحق دعوة زفاف استثنائية.",
    heroSub: "صمم دعوات زفاف رقمية وفيديوهات مخصصة تجعل كل احتفال لا يُنسى.",
    createInvite: "أنشئ دعوتك",
    exploreVideos: "استكشف فيديوهات الزفاف",
    browseTemplates: "تصفح القوالب",
    rsvpHeading: "تأكيد الحضور",
    wishesHeading: "التهاني والأمنيات",
    eventsHeading: "فعاليات الزفاف",
    countdownHeading: "العد التنازلي للحظة السعيدة",
    giftHeading: "الهدايا والمباركات",
  },
  ur: {
    heroTitle: "آپ کی محبت کی کہانی ایک خوبصورت دعوت نامے کی مستحق ہے۔",
    heroSub: "اپنی شادی کی تقریبات کو یادگار بنانے کے لیے ڈیجیٹل دعوت نامے اور ویڈیوز بنائیں۔",
    createInvite: "دعوت نامہ بنائیں",
    exploreVideos: "شادی کی ویڈیوز دیکھیں",
    browseTemplates: "ٹیمپلیٹس دیکھیں",
    rsvpHeading: "تشریف آوری کی تصدیق",
    wishesHeading: "دعائیں اور مبارکباد",
    eventsHeading: "شادی کی تقریبات",
    countdownHeading: "خوشی کے لمحات کا انتظار",
    giftHeading: "سلامی اور تحائف",
  },
};

export function t(lang: string, key: string): string {
  return DICTIONARY[lang]?.[key] || DICTIONARY.en[key] || key;
}

export function isRtlLang(lang: string): boolean {
  return lang === "ar" || lang === "ur";
}

export function formatMoneyMinor(
  amountMinor: number,
  currency = "INR",
  displayCurrency?: "INR" | "USD"
): string {
  if (amountMinor === 0) return "Free";
  const target = displayCurrency || (currency as "INR" | "USD");
  if (target === "USD" && currency === "INR") {
    const usd = (amountMinor / 100) / 84;
    return `$${usd.toFixed(0)}`;
  }
  const major = amountMinor / 100;
  return new Intl.NumberFormat(target === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency: target,
    maximumFractionDigits: 0,
  }).format(major);
}

export function formatRegionalDate(isoDate: string | null | undefined, lang = "en"): string {
  if (!isoDate) return "Date To Be Announced";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const locale = lang === "en" ? "en-IN" : `${lang}-IN`;
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return d.toDateString();
  }
}
