/**
 * Culture-specific sample content for template demos.
 *
 * A demo combines a Tradition (rituals, schedule, wording, imagery) with a Locale (names, places,
 * payment methods). Names and venues are illustrative samples, not real people or bookings.
 */
import type { CultureGroup } from "./demoImages";

export interface DemoEvent {
  type: string;
  name: string;
  offsetDays: number;
  start: string;
  end: string;
  venue: "ceremony" | "reception";
  dress?: string;
}

export interface Tradition {
  imageGroup: CultureGroup;
  opening: string;
  blessing: string;
  announcement: string;
  envelope: string;
  events: DemoEvent[];
  schedule: [string, string][];
  dressCode: string;
  story: string;
  thankYou: string;
  wishes: string[];
  rsvpQuestions: { key: string; label: string; answer_type: "yes_no" | "text" }[];
  parentTitle: string;
}

export interface Locale {
  grooms: string[];
  brides: string[];
  groomSurnames: string[];
  brideSurnames: string[];
  fathers: string[];
  mothers: string[];
  homes: string[];
  ceremonyVenues: string[];
  receptionVenues: string[];
  guests: [string, string][];
  gifts: { method: string; label: string; handle: (g: string, b: string) => string; bank?: string }[];
  /** "given-family" (default) or "family-given" name order. */
  nameOrder?: "family-given";
  /** Parent names already carry the family name (e.g. "Sardar Harjit Singh"). */
  parentsIncludeSurname?: boolean;
}

const yesNo = (key: string, label: string) => ({ key, label, answer_type: "yes_no" as const });
const textQ = (key: string, label: string) => ({ key, label, answer_type: "text" as const });

export const TRADITIONS: Record<string, Tradition> = {
  hindu_south: {
    imageGroup: "indian",
    opening: "SHUBHA VIVAHAM",
    blessing: "With the blessings of the Almighty and our elders",
    announcement: "WE JOYFULLY INVITE YOU TO\nTHE AUSPICIOUS WEDDING OF OUR CHILDREN",
    envelope: "With love and blessings",
    events: [
      { type: "haldi", name: "Mehendi & Haldi", offsetDays: -1, start: "16:00", end: "20:00", venue: "reception", dress: "Yellow & green" },
      { type: "ceremony", name: "Muhurtham", offsetDays: 0, start: "09:15", end: "10:30", venue: "ceremony", dress: "Traditional silk" },
      { type: "reception", name: "Wedding Reception", offsetDays: 0, start: "18:30", end: "22:00", venue: "reception" },
    ],
    schedule: [["08:30", "Welcome of the baraat & guests"], ["09:15", "Muhurtham — tying of the thaali"], ["10:00", "Saptapadi & blessings"], ["11:30", "Wedding sadya / feast"], ["18:30", "Reception & family photos"], ["20:00", "Dinner"]],
    dressCode: "Traditional silk — kasavu, pattu & kurta",
    story: "Our families met over a cup of filter coffee, and two years of long phone calls later, here we are — ready to begin our journey together with your blessings.",
    thankYou: "Your presence and blessings will make our day complete.",
    wishes: ["May Lord Guruvayurappan bless you both with a lifetime of happiness!", "Wishing you a home full of love, laughter and prosperity.", "So happy for you both — see you at the muhurtham!", "Blessings from all of us for a beautiful married life."],
    rsvpQuestions: [yesNo("sadya", "Will you join us for the wedding feast?"), textQ("diet", "Any dietary needs we should know about?")],
    parentTitle: "Mr. & Mrs.",
  },
  hindu_north: {
    imageGroup: "indian",
    opening: "|| SHRI GANESHAYA NAMAH ||",
    blessing: "With the blessings of Lord Ganesha and our families",
    announcement: "REQUEST THE PLEASURE OF YOUR COMPANY\nAT THE WEDDING OF OUR CHILDREN",
    envelope: "Sadar Amantran",
    events: [
      { type: "mehendi", name: "Mehendi", offsetDays: -2, start: "15:00", end: "19:00", venue: "reception", dress: "Green & pink" },
      { type: "sangeet", name: "Sangeet Night", offsetDays: -1, start: "19:30", end: "23:30", venue: "reception", dress: "Indo-western glam" },
      { type: "ceremony", name: "Baraat & Pheras", offsetDays: 0, start: "19:00", end: "23:00", venue: "ceremony", dress: "Traditional Indian" },
    ],
    schedule: [["18:00", "Baraat procession"], ["19:30", "Milni & Varmala"], ["20:30", "Dinner"], ["22:00", "Pheras"], ["00:30", "Vidaai"]],
    dressCode: "Traditional Indian — lehengas, sarees & sherwanis",
    story: "From college canteen debates to planning a lifetime together — our families couldn't be happier, and neither could we.",
    thankYou: "Aapka aashirwad hi hamara sabse bada uphaar hai.",
    wishes: ["Bahut bahut badhai! Wishing you a lifetime of togetherness.", "Can't wait to dance at the sangeet!", "May your jodi stay blessed forever.", "Heartiest congratulations to both families!"],
    rsvpQuestions: [yesNo("sangeet", "Will you attend the Sangeet night?"), textQ("song", "Which song gets you on the dance floor?")],
    parentTitle: "Shri & Smt.",
  },
  hindu_bengali: {
    imageGroup: "indian",
    opening: "SHUBHO BIBAHO",
    blessing: "With the blessings of Maa Durga and our elders",
    announcement: "WE CORDIALLY INVITE YOU TO\nTHE WEDDING OF OUR CHILDREN",
    envelope: "Sadar Nimantran",
    events: [
      { type: "haldi", name: "Gaye Holud", offsetDays: 0, start: "08:00", end: "11:00", venue: "ceremony", dress: "Yellow" },
      { type: "ceremony", name: "Bibaho — Wedding", offsetDays: 0, start: "19:30", end: "23:30", venue: "ceremony", dress: "Banarasi & dhoti-panjabi" },
      { type: "reception", name: "Bou Bhaat Reception", offsetDays: 2, start: "19:00", end: "22:30", venue: "reception" },
    ],
    schedule: [["19:00", "Bor Jatri arrives"], ["19:45", "Subho Drishti"], ["20:30", "Mala Bodol & Sampradan"], ["21:30", "Saat Paak & Sindoor Daan"], ["22:30", "Dinner"]],
    dressCode: "Traditional Bengali attire",
    story: "We met at a Durga Puja pandal in Kolkata — and the rest is a story of adda, mishti and a lot of love.",
    thankYou: "Your blessings mean the world to us.",
    wishes: ["Shubho bibaho! Wishing you endless happiness.", "May your life together be as sweet as rosogolla!", "Congratulations to both families!", "See you at the Bou Bhaat!"],
    rsvpQuestions: [yesNo("boubhaat", "Will you join the Bou Bhaat reception?")],
    parentTitle: "Sri & Smt.",
  },
  sikh: {
    imageGroup: "indian",
    opening: "IK ONKAR",
    blessing: "With the grace of Waheguru and the blessings of our families",
    announcement: "REQUEST YOUR GRACIOUS PRESENCE\nAT THE ANAND KARAJ OF OUR CHILDREN",
    envelope: "Sat Sri Akal",
    events: [
      { type: "mehendi", name: "Mehndi & Jaggo", offsetDays: -1, start: "18:00", end: "23:00", venue: "reception", dress: "Bright Punjabi" },
      { type: "ceremony", name: "Anand Karaj", offsetDays: 0, start: "09:00", end: "12:00", venue: "ceremony", dress: "Heads covered in the Gurdwara" },
      { type: "reception", name: "Reception", offsetDays: 0, start: "19:00", end: "23:30", venue: "reception" },
    ],
    schedule: [["08:30", "Milni"], ["09:30", "Anand Karaj — four Laavan"], ["11:00", "Langar"], ["19:00", "Reception & bhangra"], ["21:00", "Dinner"]],
    dressCode: "Punjabi traditional — please carry a head covering for the Gurdwara",
    story: "Two families, one big Punjabi celebration — we're so grateful to begin this journey surrounded by the people we love.",
    thankYou: "Your presence is our greatest blessing.",
    wishes: ["Lakh lakh vadhaiyan! Waheguru mehar kare.", "Ready for the bhangra at the jaggo!", "Wishing you both a lifetime of chardi kala.", "So much love to the new couple!"],
    rsvpQuestions: [yesNo("langar", "Will you join us for langar?"), yesNo("jaggo", "Will you attend the Jaggo night?")],
    parentTitle: "S. & Smt.",
  },
  jain: {
    imageGroup: "indian",
    opening: "JAI JINENDRA",
    blessing: "With the blessings of the Tirthankaras and our elders",
    announcement: "CORDIALLY INVITE YOU TO GRACE\nTHE WEDDING OF OUR CHILDREN",
    envelope: "Jai Jinendra",
    events: [
      { type: "mehendi", name: "Mehendi & Garba", offsetDays: -1, start: "17:00", end: "22:00", venue: "reception", dress: "Chaniya choli & kediyu" },
      { type: "ceremony", name: "Lagna Vidhi", offsetDays: 0, start: "11:00", end: "14:00", venue: "ceremony", dress: "Traditional" },
      { type: "reception", name: "Reception", offsetDays: 0, start: "19:00", end: "22:00", venue: "reception" },
    ],
    schedule: [["10:30", "Varghodo — groom's arrival"], ["11:15", "Madhuparka & Kanyadaan"], ["12:30", "Pheras"], ["13:30", "Jain lunch (before sunset)"], ["19:00", "Reception"]],
    dressCode: "Traditional Gujarati / Rajasthani",
    story: "Our families have known each other for years — and now our story begins with your blessings.",
    thankYou: "Thank you for blessing our new beginning.",
    wishes: ["Jai Jinendra! Wishing you a peaceful and joyful life together.", "Can't wait for the garba night!", "Many blessings to the newlyweds.", "Congratulations to the whole family!"],
    rsvpQuestions: [yesNo("lunch", "Will you join us for the wedding lunch?")],
    parentTitle: "Shri & Smt.",
  },
  muslim: {
    imageGroup: "muslim",
    opening: "BISMILLAH IR-RAHMAN IR-RAHIM",
    blessing: "With the blessings of Allah and our families",
    announcement: "REQUEST THE HONOUR OF YOUR PRESENCE\nAT THE NIKAH OF OUR CHILDREN",
    envelope: "Assalamu Alaikum",
    events: [
      { type: "mehendi", name: "Mehndi", offsetDays: -1, start: "18:00", end: "22:00", venue: "reception", dress: "Green & gold" },
      { type: "ceremony", name: "Nikah", offsetDays: 0, start: "16:00", end: "18:00", venue: "ceremony", dress: "Modest formal" },
      { type: "reception", name: "Walima", offsetDays: 1, start: "19:30", end: "23:00", venue: "reception" },
    ],
    schedule: [["15:30", "Arrival of guests"], ["16:00", "Nikah ceremony"], ["17:00", "Dua & blessings"], ["17:30", "Rukhsati"], ["19:30", "Dinner"]],
    dressCode: "Elegant modest attire",
    story: "Alhamdulillah — after our families met over Eid, we knew this was written for us.",
    thankYou: "JazakAllah khair for your duas and presence.",
    wishes: ["Barakallahu lakuma wa baraka alaikuma! Mubarak ho!", "May Allah bless your union with sakinah and rahmah.", "So happy for you both — see you at the Walima!", "Mabrook to both families!"],
    rsvpQuestions: [yesNo("walima", "Will you attend the Walima?")],
    parentTitle: "Mr. & Mrs.",
  },
  christian: {
    imageGroup: "western",
    opening: "TOGETHER WITH THEIR FAMILIES",
    blessing: "By the grace of God",
    announcement: "REQUEST THE HONOUR OF YOUR PRESENCE\nAT THE HOLY MATRIMONY OF THEIR CHILDREN",
    envelope: "You are invited",
    events: [
      { type: "ceremony", name: "Holy Matrimony", offsetDays: 0, start: "15:00", end: "16:30", venue: "ceremony", dress: "Formal" },
      { type: "reception", name: "Wedding Reception", offsetDays: 0, start: "18:00", end: "23:00", venue: "reception" },
    ],
    schedule: [["14:30", "Guests arrive at the church"], ["15:00", "Holy Mass & exchange of vows"], ["16:30", "Photographs with family"], ["18:00", "Cocktail hour"], ["19:00", "Grand entrance & first dance"], ["19:30", "Dinner & toasts"], ["21:00", "Cake cutting & dancing"]],
    dressCode: "Formal — pastels welcome",
    story: "We met in the church choir, and we've been singing the same song ever since.",
    thankYou: "Your presence would be the greatest gift we could receive!",
    wishes: ["God bless your marriage with faith, hope and love!", "So excited to celebrate with you both!", "Wishing you a lifetime of happiness together.", "Congratulations — can't wait for the first dance!"],
    rsvpQuestions: [yesNo("plusone", "Will you bring a plus-one?"), textQ("meal", "Any meal preferences?")],
    parentTitle: "Mr. & Mrs.",
  },
  buddhist: {
    imageGroup: "east_asian",
    opening: "WITH THE BLESSINGS OF THE TRIPLE GEM",
    blessing: "With loving-kindness and the blessings of our families",
    announcement: "INVITE YOU TO SHARE IN\nTHE WEDDING OF OUR CHILDREN",
    envelope: "With metta and joy",
    events: [
      { type: "ceremony", name: "Blessing Ceremony", offsetDays: 0, start: "08:30", end: "11:00", venue: "ceremony", dress: "White & modest" },
      { type: "reception", name: "Wedding Celebration", offsetDays: 0, start: "18:00", end: "22:00", venue: "reception" },
    ],
    schedule: [["08:30", "Alms offering to the monks"], ["09:30", "Water-pouring blessing"], ["10:30", "Lunch with family"], ["18:00", "Celebration dinner"], ["20:00", "Music & dancing"]],
    dressCode: "Light colours — white or pastel",
    story: "We met volunteering at a temple festival, and every year since has felt like a blessing.",
    thankYou: "May you be well and happy — thank you for being with us.",
    wishes: ["May your life together be filled with peace and compassion.", "Wishing you both endless happiness!", "So happy to celebrate with you!", "Many blessings to the new couple."],
    rsvpQuestions: [yesNo("morning", "Will you join the morning blessing?")],
    parentTitle: "Mr. & Mrs.",
  },
  chinese: {
    imageGroup: "east_asian",
    opening: "DOUBLE HAPPINESS",
    blessing: "With joy and the blessings of our families",
    announcement: "REQUEST THE PLEASURE OF YOUR COMPANY\nAT THE WEDDING BANQUET OF THEIR CHILDREN",
    envelope: "Joyfully invites",
    events: [
      { type: "ceremony", name: "Tea Ceremony", offsetDays: 0, start: "10:00", end: "12:00", venue: "ceremony", dress: "Red & gold welcome" },
      { type: "reception", name: "Wedding Banquet", offsetDays: 0, start: "19:00", end: "22:30", venue: "reception" },
    ],
    schedule: [["09:00", "Door games & fetching the bride"], ["10:00", "Tea ceremony with elders"], ["19:00", "Banquet reception"], ["19:30", "Grand entrance"], ["20:00", "Eight-course dinner"], ["21:30", "Yam seng toast"]],
    dressCode: "Formal — red is lucky, please avoid all-white",
    story: "We met at a friend's Lunar New Year dinner — one shared dumpling later, we were inseparable.",
    thankYou: "Thank you for sharing our double happiness!",
    wishes: ["Bai nian hao he — a hundred years of harmony!", "Wishing you double happiness always!", "Yam seng! So happy for you two.", "Congratulations to both families!"],
    rsvpQuestions: [yesNo("tea", "Will you join the tea ceremony?")],
    parentTitle: "Mr. & Mrs.",
  },
  vietnamese: {
    imageGroup: "east_asian",
    opening: "SONG HỶ",
    blessing: "With the blessings of our ancestors and families",
    announcement: "TRÂN TRỌNG KÍNH MỜI\nTO THE WEDDING OF OUR CHILDREN",
    envelope: "Trân trọng kính mời",
    events: [
      { type: "ceremony", name: "Lễ Vu Quy — Engagement Ceremony", offsetDays: 0, start: "08:00", end: "10:00", venue: "ceremony", dress: "Áo dài welcome" },
      { type: "reception", name: "Tiệc Cưới — Wedding Banquet", offsetDays: 0, start: "18:00", end: "21:30", venue: "reception" },
    ],
    schedule: [["08:00", "Procession of gift trays"], ["08:30", "Ancestral altar ceremony"], ["09:30", "Tea & blessings"], ["18:00", "Guests arrive"], ["18:30", "Couple's entrance"], ["19:00", "Banquet"]],
    dressCode: "Áo dài or formal attire",
    story: "We met on a rainy afternoon in Hội An — and decided we'd walk under the same umbrella forever.",
    thankYou: "Thank you for celebrating with our families.",
    wishes: ["Trăm năm hạnh phúc! Wishing you a hundred years of happiness.", "Congratulations to the beautiful couple!", "So excited for the banquet!", "Love and blessings to you both."],
    rsvpQuestions: [yesNo("banquet", "Will you attend the banquet?")],
    parentTitle: "Ông & Bà",
  },
  japanese: {
    imageGroup: "east_asian",
    opening: "WITH JOY",
    blessing: "With gratitude to our families",
    announcement: "WE WOULD BE HONOURED BY YOUR PRESENCE\nAT OUR WEDDING",
    envelope: "Warm invitation",
    events: [
      { type: "ceremony", name: "Shinto Ceremony", offsetDays: 0, start: "11:00", end: "12:00", venue: "ceremony", dress: "Formal" },
      { type: "reception", name: "Hiroen Reception", offsetDays: 0, start: "13:30", end: "16:30", venue: "reception" },
    ],
    schedule: [["10:30", "Guests gather at the shrine"], ["11:00", "San-san-kudo sake ceremony"], ["13:30", "Reception & toasts"], ["14:30", "Kagami-biraki"], ["16:00", "Letters to our parents"]],
    dressCode: "Formal — dark suits & dresses",
    story: "We met under the cherry blossoms in Ueno Park, and every spring since has been ours.",
    thankYou: "Thank you from the bottom of our hearts.",
    wishes: ["Omedetou gozaimasu! Wishing you a lifetime of happiness.", "So happy to celebrate you both!", "May every spring be as beautiful as today.", "Congratulations to the lovely couple!"],
    rsvpQuestions: [textQ("allergy", "Any food allergies?")],
    parentTitle: "Mr. & Mrs.",
  },
  latin: {
    imageGroup: "latin",
    opening: "NUESTRA BODA",
    blessing: "Con la bendición de Dios y de nuestros padres",
    announcement: "TIENEN EL HONOR DE INVITARLE\nAL MATRIMONIO DE SUS HIJOS",
    envelope: "Con cariño",
    events: [
      { type: "ceremony", name: "Ceremonia Religiosa", offsetDays: 0, start: "17:00", end: "18:00", venue: "ceremony", dress: "Formal" },
      { type: "reception", name: "Recepción", offsetDays: 0, start: "19:30", end: "02:00", venue: "reception" },
    ],
    schedule: [["17:00", "Misa y lazo nupcial"], ["18:30", "Coctel de bienvenida"], ["19:30", "Entrada de los novios"], ["20:00", "Cena"], ["21:30", "Vals & baile"], ["00:00", "Hora loca"]],
    dressCode: "Formal — colores alegres",
    story: "Nos conocimos en las fiestas de San Miguel — un baile bastó para saber que era para siempre.",
    thankYou: "¡Gracias por acompañarnos en este día tan especial!",
    wishes: ["¡Felicidades a los novios! Que vivan muchos años de amor.", "¡Nos vemos en la hora loca!", "Les deseamos toda la felicidad del mundo.", "¡Qué bonita pareja! Felicidades."],
    rsvpQuestions: [yesNo("plusone", "¿Asistirá con acompañante?"), textQ("song", "¿Qué canción no puede faltar?")],
    parentTitle: "Sr. & Sra.",
  },
  african: {
    imageGroup: "western",
    opening: "KARIBU — WELCOME",
    blessing: "With the blessings of God and our families",
    announcement: "JOYFULLY INVITE YOU TO\nTHE WEDDING OF THEIR CHILDREN",
    envelope: "Karibu sana",
    events: [
      { type: "ceremony", name: "Ruracio — Dowry Ceremony", offsetDays: -14, start: "11:00", end: "17:00", venue: "reception", dress: "Kitenge & traditional prints" },
      { type: "ceremony", name: "Wedding Ceremony", offsetDays: 0, start: "11:00", end: "13:00", venue: "ceremony", dress: "Formal" },
      { type: "reception", name: "Reception", offsetDays: 0, start: "15:00", end: "21:00", venue: "reception" },
    ],
    schedule: [["10:30", "Guests arrive"], ["11:00", "Vows"], ["13:00", "Photos in the gardens"], ["15:00", "Reception & speeches"], ["17:00", "Dinner"], ["18:30", "Dancing"]],
    dressCode: "Formal — African prints celebrated",
    story: "We met on a safari weekend in Naivasha, and we've been on an adventure ever since.",
    thankYou: "Asante sana for celebrating with us!",
    wishes: ["Hongera! Wishing you a lifetime of love.", "Can't wait to dance with you both!", "Blessings to the new family!", "So proud of you two — congratulations!"],
    rsvpQuestions: [yesNo("ruracio", "Will you attend the Ruracio?")],
    parentTitle: "Mr. & Mrs.",
  },
  western: {
    imageGroup: "western",
    opening: "WELCOME TO OUR WEDDING",
    blessing: "Together with their families",
    announcement: "WE JOYFULLY ANNOUNCE\nTHE WEDDING OF OUR CHILDREN",
    envelope: "You are invited",
    events: [
      { type: "ceremony", name: "Ceremony", offsetDays: 0, start: "16:00", end: "17:00", venue: "ceremony", dress: "Cocktail attire" },
      { type: "reception", name: "Reception", offsetDays: 0, start: "18:00", end: "23:30", venue: "reception" },
    ],
    schedule: [["15:30", "Guests arrive"], ["16:00", "Ceremony"], ["17:00", "Cocktail hour"], ["18:00", "Grand entrance & first dance"], ["18:30", "Dinner & toasts"], ["20:00", "Cake cutting"], ["20:30", "Dancing"]],
    dressCode: "Cocktail attire",
    story: "We met through friends on a rainy Saturday, and have been planning adventures together ever since.",
    thankYou: "Your presence would be the greatest gift we could receive!",
    wishes: ["Congratulations! Wishing you a lifetime of love and laughter.", "Can't wait to celebrate with you both!", "So happy for you two — cheers to forever!", "Save me a spot on the dance floor!"],
    rsvpQuestions: [yesNo("plusone", "Will you bring a plus-one?"), textQ("song", "What song will get you dancing?")],
    parentTitle: "Mr. & Mrs.",
  },
};

const inr = [
  { method: "UPI", label: "UPI", handle: (g: string, b: string) => `${g.toLowerCase()}.${b.toLowerCase()}@okbank` },
  { method: "Bank", label: "Bank transfer", handle: () => "A/C 0012 3456 7890 · IFSC SAMP0001234", bank: "Sample Bank of India" },
];

export const LOCALES: Record<string, Locale> = {
  kerala: {
    grooms: ["Arjun", "Vishnu", "Rahul", "Nikhil"], brides: ["Meera", "Anjali", "Lakshmi", "Gayathri"],
    groomSurnames: ["Menon", "Nair", "Pillai"], brideSurnames: ["Nair", "Varma", "Kurup"],
    fathers: ["Suresh", "Ramesh", "Gopakumar", "Unnikrishnan"], mothers: ["Latha", "Geetha", "Sreedevi", "Radhika"],
    homes: ["Thrissur, Kerala", "Kochi, Kerala", "Palakkad, Kerala"],
    ceremonyVenues: ["Temple Kalyana Mandapam, Guruvayur", "Sree Krishna Auditorium, Thrissur"],
    receptionVenues: ["Lakeside Convention Centre, Kochi", "Backwater Palace Hall, Kumarakom"],
    guests: [["Deepa Menon", "Cousin"], ["Ravi Krishnan", "College friend"], ["Sindhu Aunty", "Family"], ["Hari & Neethu", "Friends"]],
    gifts: inr,
  },
  tamil: {
    grooms: ["Karthik", "Pranav", "Surya", "Vignesh"], brides: ["Divya", "Priya", "Keerthana", "Nandhini"],
    groomSurnames: ["Subramanian", "Raghavan", "Venkatesan"], brideSurnames: ["Iyer", "Krishnan", "Sundaram"],
    fathers: ["Raghavan", "Sundaram", "Venkatesh", "Murali"], mothers: ["Kamala", "Vasanthi", "Meenakshi", "Uma"],
    homes: ["Mylapore, Chennai", "Madurai, Tamil Nadu", "Coimbatore, Tamil Nadu"],
    ceremonyVenues: ["Sri Kalyana Mahal, Chennai", "Meenakshi Kalyana Mandapam, Madurai"],
    receptionVenues: ["Marina Grand Ballroom, Chennai", "Heritage Courtyard, Kumbakonam"],
    guests: [["Lakshmi Mami", "Family"], ["Arun Prasad", "School friend"], ["Revathi", "Cousin"], ["Team Infotech", "Colleagues"]],
    gifts: inr,
  },
  telugu: {
    grooms: ["Sai Krishna", "Venkat", "Rohit", "Charan"], brides: ["Sravani", "Harika", "Lasya", "Bhavana"],
    groomSurnames: ["Reddy", "Rao", "Chowdary"], brideSurnames: ["Naidu", "Varma", "Reddy"],
    fathers: ["Srinivas", "Ramana", "Prasad", "Mohan"], mothers: ["Padmavathi", "Sujatha", "Lakshmi", "Aruna"],
    homes: ["Hyderabad, Telangana", "Vijayawada, Andhra Pradesh", "Warangal, Telangana"],
    ceremonyVenues: ["Sri Venkateswara Kalyana Mandapam, Hyderabad", "Godavari Function Hall, Rajahmundry"],
    receptionVenues: ["Pearl City Convention Centre, Hyderabad", "Riverside Gardens, Vijayawada"],
    guests: [["Kalyan", "Childhood friend"], ["Pinni & Babai", "Family"], ["Swathi", "Cousin"], ["Ravi Teja", "Colleague"]],
    gifts: inr,
  },
  kannada: {
    grooms: ["Abhishek", "Manjunath", "Kiran", "Sharath"], brides: ["Sneha", "Pooja", "Kavya", "Rashmi"],
    groomSurnames: ["Gowda", "Hegde", "Shetty"], brideSurnames: ["Rao", "Bhat", "Kulkarni"],
    fathers: ["Nagaraj", "Shivakumar", "Ramesh", "Prakash"], mothers: ["Shobha", "Vijayalakshmi", "Sumitra", "Nalini"],
    homes: ["Mysuru, Karnataka", "Bengaluru, Karnataka", "Udupi, Karnataka"],
    ceremonyVenues: ["Chamundi Kalyana Mantapa, Mysuru", "Sri Krishna Choultry, Udupi"],
    receptionVenues: ["Palace Grounds Pavilion, Bengaluru", "Garden City Convention Hall, Bengaluru"],
    guests: [["Deepak", "College friend"], ["Doddamma", "Family"], ["Anusha", "Cousin"], ["Sunil & Ramya", "Friends"]],
    gifts: inr,
  },
  bengali: {
    grooms: ["Arnab", "Sayan", "Rohan", "Debojit"], brides: ["Ananya", "Riya", "Ishani", "Moumita"],
    groomSurnames: ["Chatterjee", "Banerjee", "Mukherjee"], brideSurnames: ["Sen", "Ghosh", "Bose"],
    fathers: ["Subhash", "Partha", "Amitava", "Tapas"], mothers: ["Mitali", "Sharmila", "Rina", "Chandana"],
    homes: ["Ballygunge, Kolkata", "Salt Lake, Kolkata", "Shantiniketan, West Bengal"],
    ceremonyVenues: ["Thakurbari Heritage House, Kolkata", "Gangatir Banquet, Kolkata"],
    receptionVenues: ["Rajbari Lawns, Kolkata", "Lakeview Banquet, Salt Lake"],
    guests: [["Mashi", "Family"], ["Sourav Da", "Neighbour"], ["Tania", "Best friend"], ["Pishi", "Family"]],
    gifts: inr,
  },
  north: {
    grooms: ["Aditya", "Rohan", "Kunal", "Siddharth"], brides: ["Aishwarya", "Neha", "Tanvi", "Shreya"],
    groomSurnames: ["Sharma", "Agarwal", "Malhotra"], brideSurnames: ["Gupta", "Verma", "Kapoor"],
    fathers: ["Rajesh", "Anil", "Vinod", "Sanjay"], mothers: ["Sunita", "Anita", "Kavita", "Rekha"],
    homes: ["Jaipur, Rajasthan", "Lucknow, Uttar Pradesh", "New Delhi"],
    ceremonyVenues: ["Rajmahal Heritage Lawns, Jaipur", "Sheesh Mahal Banquet, Lucknow"],
    receptionVenues: ["The Grand Durbar Hall, New Delhi", "Haveli Courtyard, Udaipur"],
    guests: [["Bua ji", "Family"], ["Mohit", "College friend"], ["Pinky Didi", "Cousin"], ["Ankit & Riya", "Friends"]],
    gifts: inr,
  },
  marathi: {
    grooms: ["Aniket", "Omkar", "Sahil", "Tejas"], brides: ["Sayali", "Gauri", "Rutuja", "Pradnya"],
    groomSurnames: ["Deshpande", "Patil", "Joshi"], brideSurnames: ["Kulkarni", "Gokhale", "Pawar"],
    fathers: ["Vijay", "Sudhir", "Prakash", "Dilip"], mothers: ["Sunanda", "Madhuri", "Vaishali", "Smita"],
    homes: ["Pune, Maharashtra", "Nashik, Maharashtra", "Dadar, Mumbai"],
    ceremonyVenues: ["Shubh Mangal Karyalay, Pune", "Ganesh Kalyan Mandap, Nashik"],
    receptionVenues: ["Shaniwar Wada Lawns, Pune", "Seaside Banquet, Mumbai"],
    guests: [["Aatya", "Family"], ["Nilesh", "Friend"], ["Mama & Mami", "Family"], ["Shruti", "Cousin"]],
    gifts: inr,
  },
  gujarati: {
    grooms: ["Harsh", "Jay", "Parth", "Dhruv"], brides: ["Krupa", "Hetal", "Riddhi", "Nidhi"],
    groomSurnames: ["Shah", "Mehta", "Desai"], brideSurnames: ["Patel", "Parikh", "Doshi"],
    fathers: ["Bharat", "Kirit", "Mukesh", "Jayesh"], mothers: ["Hema", "Daksha", "Jyoti", "Bhavna"],
    homes: ["Ahmedabad, Gujarat", "Surat, Gujarat", "Vadodara, Gujarat"],
    ceremonyVenues: ["Shubh Laxmi Party Plot, Ahmedabad", "Navrang Vadi, Surat"],
    receptionVenues: ["Sabarmati Riverside Lawns, Ahmedabad", "Diamond Banquet, Surat"],
    guests: [["Masi", "Family"], ["Chirag", "Friend"], ["Foi", "Family"], ["Bhavik & Komal", "Friends"]],
    gifts: inr,
  },
  punjabi: {
    grooms: ["Harjot", "Gurpreet", "Arjan", "Manveer"], brides: ["Simran", "Harleen", "Jasleen", "Navneet"],
    groomSurnames: ["Singh"], brideSurnames: ["Kaur"],
    fathers: ["Harjit Singh Gill", "Kuldeep Singh Sandhu", "Balwinder Singh Dhillon"],
    mothers: ["Manjit Kaur", "Rajinder Kaur", "Paramjit Kaur"],
    homes: ["Amritsar, Punjab", "Ludhiana, Punjab", "Jalandhar, Punjab"],
    ceremonyVenues: ["Gurdwara Sahib, Amritsar", "Gurdwara Singh Sabha, Ludhiana"],
    receptionVenues: ["Phulkari Banquet, Amritsar", "Golden Fields Resort, Ludhiana"],
    guests: [["Bhua ji", "Family"], ["Jassi", "College friend"], ["Pammi Chachi", "Family"], ["Rajveer", "Cousin"]],
    gifts: inr,
    parentsIncludeSurname: true,
  },
  goan: {
    grooms: ["Joel", "Ryan", "Aaron", "Clive"], brides: ["Alisha", "Sonia", "Melissa", "Tanya"],
    groomSurnames: ["Fernandes", "D'Souza", "Rodrigues"], brideSurnames: ["Pereira", "Gomes", "Noronha"],
    fathers: ["Anthony", "Francis", "Joseph", "Peter"], mothers: ["Maria", "Agnes", "Rosy", "Lorraine"],
    homes: ["Margao, Goa", "Panjim, Goa", "Mangaluru, Karnataka"],
    ceremonyVenues: ["Our Lady of Grace Church, Margao", "St. Francis Chapel, Panjim"],
    receptionVenues: ["Sunset Bay Lawns, Candolim", "Heritage Villa Gardens, Assagao"],
    guests: [["Aunty Lena", "Family"], ["Dean", "Best man"], ["Freda", "Cousin"], ["The Choir Gang", "Friends"]],
    gifts: inr,
  },
  syrian_christian: {
    grooms: ["Jacob", "Abraham", "Thomas", "Mathew"], brides: ["Anna", "Mariam", "Susan", "Elizabeth"],
    groomSurnames: ["Kurian", "Varghese", "Chacko"], brideSurnames: ["George", "Philip", "Thomas"],
    fathers: ["Kurian", "George", "Mathew", "Philip"], mothers: ["Mariamma", "Annamma", "Rachel", "Sosamma"],
    homes: ["Kottayam, Kerala", "Thiruvalla, Kerala", "Kochi, Kerala"],
    ceremonyVenues: ["St. Mary's Church, Kottayam", "St. Thomas Church, Thiruvalla"],
    receptionVenues: ["Riverside Convention Centre, Kottayam", "Backwater Lawns, Kumarakom"],
    guests: [["Ammachi", "Family"], ["Binu", "College friend"], ["Reena", "Cousin"], ["Youth Fellowship", "Friends"]],
    gifts: inr,
  },
  indian_muslim: {
    grooms: ["Ayaan", "Faizan", "Imran", "Rehan"], brides: ["Zara", "Ayesha", "Sana", "Mehreen"],
    groomSurnames: ["Khan", "Siddiqui", "Qureshi"], brideSurnames: ["Sheikh", "Ansari", "Hussain"],
    fathers: ["Javed", "Saleem", "Rafiq", "Nasir"], mothers: ["Shabana", "Nasreen", "Farida", "Rukhsana"],
    homes: ["Hyderabad, Telangana", "Lucknow, Uttar Pradesh", "Kozhikode, Kerala"],
    ceremonyVenues: ["Nizam Heritage Hall, Hyderabad", "Noor Mahal Banquet, Lucknow"],
    receptionVenues: ["Charminar View Lawns, Hyderabad", "Awadh Grand Ballroom, Lucknow"],
    guests: [["Khala Jaan", "Family"], ["Arif", "College friend"], ["Nazia", "Cousin"], ["Sameer & Hina", "Friends"]],
    gifts: inr,
  },
  gulf: {
    grooms: ["Omar", "Khalid", "Yousef", "Hamdan"], brides: ["Layla", "Noura", "Mariam", "Fatima"],
    groomSurnames: ["Al Mansoori", "Al Hashimi", "Al Suwaidi"], brideSurnames: ["Al Falasi", "Al Nuaimi", "Al Kaabi"],
    fathers: ["Ahmed", "Saeed", "Rashid", "Abdullah"], mothers: ["Aisha", "Hessa", "Moza", "Shamma"],
    homes: ["Jumeirah, Dubai", "Al Bateen, Abu Dhabi", "Sharjah"],
    ceremonyVenues: ["Al Noor Majlis, Dubai", "Pearl Palace Hall, Abu Dhabi"],
    receptionVenues: ["Desert Rose Ballroom, Dubai", "Corniche Palace Gardens, Abu Dhabi"],
    guests: [["Umm Saeed", "Family"], ["Hamad", "Friend"], ["Reem", "Cousin"], ["Abu Khalid", "Family"]],
    gifts: [{ method: "Bank", label: "Bank transfer", handle: () => "IBAN AE07 0331 2345 6789 0123 456", bank: "Sample Gulf Bank" }, { method: "Message", label: "Gift message", handle: () => "Your duas are our gift" }],
  },
  chinese: {
    grooms: ["Wei", "Jun", "Hao", "Ming"], brides: ["Mei", "Xin", "Ling", "Yan"],
    groomSurnames: ["Chen", "Lim", "Wong"], brideSurnames: ["Tan", "Lee", "Ng"],
    fathers: ["Kok Leong", "Wei Ming", "Ah Seng", "Chee Keong"], mothers: ["Siew Lan", "Mei Ling", "Bee Hoon", "Lai Fong"],
    homes: ["Singapore", "Penang, Malaysia", "Hong Kong"],
    ceremonyVenues: ["Family Home, Tanjong Bungah", "Jade Garden Residence, Singapore"],
    receptionVenues: ["Imperial Jade Ballroom, Singapore", "Golden Phoenix Banquet Hall, Penang"],
    guests: [["Auntie Mei", "Family"], ["Kelvin", "Groomsman"], ["Jia Hui", "Bridesmaid"], ["Uncle Ah Hock", "Family"]],
    gifts: [{ method: "Bank", label: "Bank transfer", handle: () => "Acct 123-45678-9", bank: "Sample Asia Bank" }, { method: "Message", label: "Ang Bao", handle: () => "Red packets warmly received at the banquet" }],
    nameOrder: "family-given",
  },
  vietnamese: {
    grooms: ["Minh", "Huy", "Khoa", "Nam"], brides: ["Lan", "Linh", "Thảo", "Mai"],
    groomSurnames: ["Nguyễn", "Trần", "Lê"], brideSurnames: ["Phạm", "Hoàng", "Võ"],
    fathers: ["Văn Hùng", "Văn Thành", "Đức Long", "Quốc Bảo"], mothers: ["Thị Hoa", "Thị Hạnh", "Thị Lan", "Thị Mai"],
    homes: ["Hội An, Quảng Nam", "Huế", "Hà Nội"],
    ceremonyVenues: ["Family Home, Hội An", "Ancestral House, Huế"],
    receptionVenues: ["Lotus Garden Banquet, Đà Nẵng", "Riverside Palace, Huế"],
    guests: [["Cô Hạnh", "Family"], ["Tuấn", "Friend"], ["Ngọc", "Cousin"], ["Chú Bảy", "Family"]],
    gifts: [{ method: "VietQR", label: "VietQR", handle: () => "0123456789 · Sample Bank", bank: "Sample Bank VN" }, { method: "Message", label: "Mừng cưới", handle: () => "Gift envelopes received at the banquet" }],
    nameOrder: "family-given",
  },
  japanese: {
    grooms: ["Haruto", "Ren", "Daiki", "Sota"], brides: ["Yui", "Sakura", "Aoi", "Hana"],
    groomSurnames: ["Tanaka", "Sato", "Suzuki"], brideSurnames: ["Takahashi", "Watanabe", "Ito"],
    fathers: ["Hiroshi", "Takeshi", "Kenji", "Makoto"], mothers: ["Yoko", "Keiko", "Naoko", "Emi"],
    homes: ["Kyoto", "Tokyo", "Kanazawa"],
    ceremonyVenues: ["Hillside Shrine, Kyoto", "Garden Shrine, Kamakura"],
    receptionVenues: ["Sakura Garden Hall, Kyoto", "Bayview Banquet, Yokohama"],
    guests: [["Kenta", "University friend"], ["Obasan", "Family"], ["Miho", "Colleague"], ["Yuki", "Best friend"]],
    gifts: [{ method: "Message", label: "Goshugi", handle: () => "Gift envelopes received at reception" }],
  },
  thai: {
    grooms: ["Krit", "Nattapong", "Pong", "Arthit"], brides: ["Ploy", "Nok", "Fah", "Mali"],
    groomSurnames: ["Srisuk", "Chaiyaporn", "Wongsa"], brideSurnames: ["Rattanakul", "Somboon", "Kittisak"],
    fathers: ["Somchai", "Prasert", "Wichai", "Anan"], mothers: ["Malee", "Siriporn", "Pranee", "Ratana"],
    homes: ["Chiang Mai", "Bangkok", "Colombo, Sri Lanka"],
    ceremonyVenues: ["Riverside Temple Pavilion, Chiang Mai", "Lotus Pond Sala, Bangkok"],
    receptionVenues: ["Orchid Garden Ballroom, Bangkok", "Lanna Courtyard, Chiang Mai"],
    guests: [["Auntie Noi", "Family"], ["Beam", "Friend"], ["Ning", "Cousin"], ["Uncle Somsak", "Family"]],
    gifts: [{ method: "Bank", label: "Bank transfer", handle: () => "Acct 123-4-56789-0", bank: "Sample Siam Bank" }],
  },
  sikkim: {
    grooms: ["Tenzing", "Karma", "Pema", "Sonam"], brides: ["Dolma", "Yangchen", "Diki", "Choden"],
    groomSurnames: ["Bhutia", "Lepcha", "Sherpa"], brideSurnames: ["Lama", "Tamang", "Bhutia"],
    fathers: ["Norbu", "Dorjee", "Phurba", "Tashi"], mothers: ["Pema", "Lhamu", "Doma", "Kunzang"],
    homes: ["Gangtok, Sikkim", "Darjeeling, West Bengal", "Pelling, Sikkim"],
    ceremonyVenues: ["Hilltop Monastery Courtyard, Gangtok", "Prayer Hall, Rumtek"],
    receptionVenues: ["Kanchenjunga View Lawns, Gangtok", "Mountain Lodge Hall, Pelling"],
    guests: [["Ama la", "Family"], ["Nima", "Friend"], ["Tshering", "Cousin"], ["Uncle Wangdi", "Family"]],
    gifts: inr,
  },
  india_modern: {
    grooms: ["Kabir", "Vivaan", "Aarav", "Ishaan"], brides: ["Tara", "Myra", "Naina", "Anaya"],
    groomSurnames: ["Mehra", "Kapoor", "Rao"], brideSurnames: ["Sen", "Fernandes", "Iyer"],
    fathers: ["Ravi", "Arun", "Ashok", "Vikram"], mothers: ["Nisha", "Meena", "Sangeeta", "Shalini"],
    homes: ["Bandra, Mumbai", "Indiranagar, Bengaluru", "Gurugram, Haryana"],
    ceremonyVenues: ["The Glasshouse Garden, Bengaluru", "Art Deco Terrace, Mumbai"],
    receptionVenues: ["The Courtyard Ballroom, Mumbai", "Hillside Estate, Lonavala"],
    guests: [["Zoya", "Best friend"], ["Rohit & Sara", "Friends"], ["Chachi", "Family"], ["Team Studio", "Colleagues"]],
    gifts: inr,
  },
  us: {
    grooms: ["Ethan", "Lucas", "Noah", "Daniel"], brides: ["Olivia", "Emma", "Grace", "Hannah"],
    groomSurnames: ["Carter", "Bennett", "Hayes"], brideSurnames: ["Brooks", "Parker", "Collins"],
    fathers: ["Michael", "David", "Robert", "James"], mothers: ["Jennifer", "Susan", "Karen", "Laura"],
    homes: ["Charleston, South Carolina", "Austin, Texas", "Napa, California"],
    ceremonyVenues: ["Magnolia Garden Chapel, Charleston", "Hillside Vineyard Lawn, Napa"],
    receptionVenues: ["The Carriage House, Charleston", "Oak Barn Estate, Austin"],
    guests: [["Aunt Carol", "Family"], ["Jake", "Best man"], ["Madison", "Maid of honor"], ["The Millers", "Neighbors"]],
    gifts: [{ method: "Zelle", label: "Zelle", handle: (g, b) => `${g.toLowerCase()}and${b.toLowerCase()}@email.com` }, { method: "Venmo", label: "Venmo", handle: (g, b) => `@${g}-${b}-Wedding` }, { method: "Gift registry", label: "Gift registry", handle: () => "registry.example.com/our-wedding" }],
  },
  uk: {
    grooms: ["Oliver", "Harry", "George", "Thomas"], brides: ["Charlotte", "Amelia", "Sophie", "Isla"],
    groomSurnames: ["Whitmore", "Ashford", "Hartley"], brideSurnames: ["Pembroke", "Ellis", "Fairfax"],
    fathers: ["Richard", "Edward", "William", "Andrew"], mothers: ["Elizabeth", "Victoria", "Catherine", "Helen"],
    homes: ["Cotswolds, Gloucestershire", "Bath, Somerset", "Edinburgh, Scotland"],
    ceremonyVenues: ["St. Andrew's Parish Church, Cotswolds", "Abbey Chapel, Bath"],
    receptionVenues: ["Rosewood Manor Orangery, Cotswolds", "The Assembly Rooms, Bath"],
    guests: [["Auntie Jane", "Family"], ["Freddie", "Best man"], ["Poppy", "Bridesmaid"], ["The Hendersons", "Friends"]],
    gifts: [{ method: "Bank", label: "Bank transfer", handle: () => "Sort code 00-11-22 · Acct 12345678", bank: "Sample Bank UK" }, { method: "Wise", label: "Wise", handle: (g, b) => `@${g}${b}` }],
  },
  australia: {
    grooms: ["Jack", "Liam", "Cooper", "Mitchell"], brides: ["Chloe", "Ruby", "Matilda", "Zoe"],
    groomSurnames: ["Walsh", "Fraser", "McKenzie"], brideSurnames: ["Taylor", "Murray", "Kelly"],
    fathers: ["Greg", "Steve", "Craig", "Mark"], mothers: ["Kerry", "Michelle", "Leanne", "Tracey"],
    homes: ["Byron Bay, NSW", "Fremantle, WA", "Noosa, QLD"],
    ceremonyVenues: ["Headland Lawn, Byron Bay", "Seaside Chapel, Noosa"],
    receptionVenues: ["The Boathouse, Byron Bay", "Vineyard Pavilion, Margaret River"],
    guests: [["Aunty Sue", "Family"], ["Davo", "Best mate"], ["Jess", "Bridesmaid"], ["The Kellys", "Friends"]],
    gifts: [{ method: "Bank", label: "Bank transfer", handle: () => "BSB 012-345 · Acct 123456789", bank: "Sample Bank AU" }],
  },
  france: {
    grooms: ["Louis", "Hugo", "Antoine", "Julien"], brides: ["Camille", "Léa", "Chloé", "Juliette"],
    groomSurnames: ["Lefèvre", "Moreau", "Dubois"], brideSurnames: ["Laurent", "Bernard", "Fontaine"],
    fathers: ["Philippe", "Pierre", "Jean-Marc", "François"], mothers: ["Isabelle", "Catherine", "Sophie", "Nathalie"],
    homes: ["Paris", "Lyon", "Bordeaux"],
    ceremonyVenues: ["Chapelle Saint-Louis, Loire Valley", "Mairie du 7e, Paris"],
    receptionVenues: ["Château des Roses, Loire Valley", "Domaine de la Riviera, Nice"],
    guests: [["Tante Marie", "Family"], ["Maxime", "Témoin"], ["Inès", "Best friend"], ["Les Martin", "Friends"]],
    gifts: [{ method: "SEPA", label: "SEPA transfer", handle: () => "IBAN FR76 3000 6000 0112 3456 7890 189", bank: "Banque Exemple" }, { method: "PayPal", label: "PayPal", handle: (g, b) => `paypal.me/${g}${b}` }],
  },
  italy: {
    grooms: ["Marco", "Luca", "Alessandro", "Matteo"], brides: ["Giulia", "Francesca", "Chiara", "Sofia"],
    groomSurnames: ["Rossi", "Bianchi", "Conti"], brideSurnames: ["Romano", "Ricci", "Marino"],
    fathers: ["Giuseppe", "Paolo", "Roberto", "Stefano"], mothers: ["Maria", "Anna", "Lucia", "Paola"],
    homes: ["Florence, Tuscany", "Siena, Tuscany", "Como, Lombardy"],
    ceremonyVenues: ["Chiesa di San Lorenzo, Florence", "Villa Chapel, Lake Como"],
    receptionVenues: ["Villa degli Ulivi, Tuscany", "Terrazza sul Lago, Como"],
    guests: [["Zia Rosa", "Family"], ["Davide", "Testimone"], ["Elena", "Best friend"], ["I Ferrari", "Friends"]],
    gifts: [{ method: "SEPA", label: "Bonifico", handle: () => "IBAN IT60 X054 2811 1010 0000 0123 456", bank: "Banca Esempio" }],
  },
  austria: {
    grooms: ["Maximilian", "Felix", "Leopold", "Jakob"], brides: ["Sophie", "Anna", "Valentina", "Elisabeth"],
    groomSurnames: ["Huber", "Gruber", "Wagner"], brideSurnames: ["Bauer", "Steiner", "Hofer"],
    fathers: ["Franz", "Wolfgang", "Johann", "Karl"], mothers: ["Brigitte", "Monika", "Christine", "Andrea"],
    homes: ["Vienna", "Salzburg", "Innsbruck"],
    ceremonyVenues: ["Karlskirche, Vienna", "Mirabell Chapel, Salzburg"],
    receptionVenues: ["Palais Rosengarten, Vienna", "Schloss Seeblick, Salzburg"],
    guests: [["Tante Gerti", "Family"], ["Lukas", "Trauzeuge"], ["Lena", "Best friend"], ["Familie Berger", "Friends"]],
    gifts: [{ method: "SEPA", label: "SEPA transfer", handle: () => "IBAN AT61 1904 3002 3457 3201", bank: "Beispielbank" }],
  },
  greece: {
    grooms: ["Nikos", "Giorgos", "Dimitris", "Alexandros"], brides: ["Eleni", "Maria", "Katerina", "Sofia"],
    groomSurnames: ["Papadopoulos", "Georgiou", "Konstantinou"], brideSurnames: ["Nikolaou", "Vlachou", "Dimitriou"],
    fathers: ["Yiannis", "Kostas", "Petros", "Vasilis"], mothers: ["Despina", "Anna", "Georgia", "Irini"],
    homes: ["Athens", "Thessaloniki", "Santorini"],
    ceremonyVenues: ["Agios Nikolaos Chapel, Santorini", "Panagia Church, Mykonos"],
    receptionVenues: ["Caldera Terrace, Oia", "Aegean Sunset Villa, Santorini"],
    guests: [["Theia Voula", "Family"], ["Stavros", "Koumbaros"], ["Ioanna", "Best friend"], ["Oikogeneia Pappas", "Friends"]],
    gifts: [{ method: "SEPA", label: "Bank transfer", handle: () => "IBAN GR16 0110 1250 0000 0001 2300 695", bank: "Sample Bank GR" }],
  },
  sweden: {
    grooms: ["Erik", "Oscar", "Axel", "Gustav"], brides: ["Elsa", "Astrid", "Freja", "Maja"],
    groomSurnames: ["Lindqvist", "Berg", "Sandberg"], brideSurnames: ["Andersson", "Nyström", "Holm"],
    fathers: ["Lars", "Anders", "Johan", "Per"], mothers: ["Karin", "Ingrid", "Annika", "Lena"],
    homes: ["Stockholm", "Gothenburg", "Uppsala"],
    ceremonyVenues: ["Archipelago Chapel, Sandhamn", "Old Town Church, Stockholm"],
    receptionVenues: ["Lakeside Manor, Sigtuna", "The Glass Pavilion, Stockholm"],
    guests: [["Moster Eva", "Family"], ["Viktor", "Best man"], ["Ebba", "Best friend"], ["Familjen Ek", "Friends"]],
    gifts: [{ method: "SEPA", label: "Bank transfer", handle: () => "IBAN SE45 5000 0000 0583 9825 7466", bank: "Exempelbanken" }],
  },
  mexico: {
    grooms: ["Javier", "Diego", "Santiago", "Mateo"], brides: ["Paola", "Valeria", "Camila", "Sofía"],
    groomSurnames: ["Hernández", "García", "Ramírez"], brideSurnames: ["López", "Martínez", "Torres"],
    fathers: ["José Luis", "Francisco", "Miguel Ángel", "Jorge"], mothers: ["Guadalupe", "María Elena", "Rosa", "Patricia"],
    homes: ["San Miguel de Allende, Guanajuato", "Oaxaca", "Guadalajara, Jalisco"],
    ceremonyVenues: ["Parroquia de San Miguel Arcángel, San Miguel de Allende", "Templo de Santo Domingo, Oaxaca"],
    receptionVenues: ["Hacienda Las Bugambilias, Guanajuato", "Jardín Casa Azul, Oaxaca"],
    guests: [["Tía Lupe", "Familia"], ["El Primo Beto", "Familia"], ["Mariana", "Dama de honor"], ["Los Pérez", "Amigos"]],
    gifts: [{ method: "Bank", label: "Transferencia", handle: () => "CLABE 0121 8000 1234 5678 90", bank: "Banco Ejemplo" }, { method: "Gift registry", label: "Mesa de regalos", handle: () => "registry.example.com/boda" }],
  },
  kenya: {
    grooms: ["Brian", "Kevin", "Daniel", "Collins"], brides: ["Wanjiku", "Akinyi", "Njeri", "Achieng"],
    groomSurnames: ["Kamau", "Otieno", "Mwangi"], brideSurnames: ["Wambui", "Odhiambo", "Njoroge"],
    fathers: ["Joseph", "Peter", "Samuel", "John"], mothers: ["Grace", "Mary", "Esther", "Jane"],
    homes: ["Nairobi", "Nakuru", "Kisumu"],
    ceremonyVenues: ["All Saints Garden Chapel, Nairobi", "Lakeview Gardens, Naivasha"],
    receptionVenues: ["Acacia Grove Gardens, Nairobi", "Savanna Lodge Lawns, Naivasha"],
    guests: [["Shosho", "Family"], ["Mike", "Best man"], ["Faith", "Bridesmaid"], ["The Kariukis", "Friends"]],
    gifts: [{ method: "Message", label: "M-Pesa", handle: () => "Till 123456 · Wedding Committee" }, { method: "Bank", label: "Bank transfer", handle: () => "Acct 0123456789", bank: "Sample Bank KE" }],
  },
};

/** Picks the tradition and locale that fit a template's religion, region, country and style. */
export function resolveProfile(t: {
  slug: string;
  name: string;
  religion?: string | null;
  country?: string | null;
  state?: string | null;
  region?: string | null;
  style?: string | null;
}): { tradition: string; locale: string } {
  const rel = (t.religion || "").toLowerCase();
  const country = (t.country || "").toLowerCase();
  const state = (t.state || "").toLowerCase();
  const region = (t.region || "").toLowerCase();
  const style = (t.style || "").toLowerCase();
  const name = `${t.name} ${t.slug}`.toLowerCase();

  if (country === "india") {
    if (rel === "sikh") return { tradition: "sikh", locale: "punjabi" };
    if (rel === "jain") return { tradition: "jain", locale: "gujarati" };
    if (rel === "muslim") return { tradition: "muslim", locale: "indian_muslim" };
    if (rel === "buddhist") return { tradition: "buddhist", locale: "sikkim" };
    if (rel === "christian") {
      if (state === "goa" || region === "west india") return { tradition: "christian", locale: "goan" };
      return { tradition: "christian", locale: "syrian_christian" };
    }
    if (rel === "interfaith" || rel === "secular") {
      if (state === "goa") return { tradition: "christian", locale: "goan" };
      return { tradition: "western", locale: "india_modern" };
    }
    const south: Record<string, string> = { kerala: "kerala", "tamil nadu": "tamil", telangana: "telugu", "andhra pradesh": "telugu", karnataka: "kannada" };
    if (south[state]) return { tradition: "hindu_south", locale: south[state] };
    if (state === "west bengal" || state === "odisha" || state === "assam" || region === "east india") return { tradition: "hindu_bengali", locale: "bengali" };
    if (state === "punjab") return { tradition: "hindu_north", locale: "north" };
    if (state === "maharashtra") return { tradition: "hindu_north", locale: "marathi" };
    if (state === "gujarat") return { tradition: "hindu_north", locale: "gujarati" };
    if (region === "south india") return { tradition: "hindu_south", locale: ["kerala", "tamil", "telugu", "kannada"][hash(t.slug) % 4] };
    return { tradition: "hindu_north", locale: "north" };
  }

  if (rel === "muslim" || style === "arabic" || region === "middle east" || country === "uae") {
    if (name.includes("wanderer") || name.includes("nomad")) return { tradition: "western", locale: "us" };
    return { tradition: "muslim", locale: "gulf" };
  }
  if (country === "japan" || name.includes("sakura")) return { tradition: "japanese", locale: "japanese" };
  if (name.includes("heritage-bride") || name.includes("imperial-robe") || name.includes("mountain-weave")) return { tradition: "vietnamese", locale: "vietnamese" };
  if (rel === "buddhist" || name.includes("kamal")) return { tradition: "buddhist", locale: "thai" };
  if (region === "asia" || style.includes("dragon") || (style === "traditional" && region !== "europe")) return { tradition: "chinese", locale: "chinese" };
  if (country === "mexico") return { tradition: "latin", locale: "mexico" };
  if (country === "kenya" || region === "africa") return { tradition: "african", locale: "kenya" };
  if (country === "france") return { tradition: rel === "christian" ? "christian" : "western", locale: "france" };
  if (country === "italy") return { tradition: "christian", locale: "italy" };
  if (country === "austria" || country === "switzerland") return { tradition: "christian", locale: "austria" };
  if (country === "greece") return { tradition: "christian", locale: "greece" };
  if (country === "sweden") return { tradition: "western", locale: "sweden" };
  if (country === "united kingdom") return { tradition: rel === "christian" ? "christian" : "western", locale: "uk" };
  if (country === "australia") return { tradition: "western", locale: "australia" };
  if (rel === "christian") return { tradition: "christian", locale: region === "europe" ? "uk" : "us" };
  if (region === "europe") return { tradition: "western", locale: ["france", "italy", "uk", "austria"][hash(t.slug) % 4] };
  return { tradition: "western", locale: "us" };
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
