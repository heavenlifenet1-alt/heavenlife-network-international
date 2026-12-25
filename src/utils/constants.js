// Supported languages for the application
export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sw', label: 'Swahili', flag: '🇹🇿' },
  { code: 'es', label: 'Spanish', flag: '🇪🇸' },
  { code: 'ar', label: 'Arabic', flag: '🇸🇦' },
  { code: 'fr', label: 'French', flag: '🇫🇷' }
]

// Default About page translations
export const createDefaultAboutTranslations = () => ({
  en: {
    founderName: 'Pastor John Doe',
    founderTitle: 'Founder & Senior Pastor',
    founderBio1: 'Pastor John Doe is the visionary founder of Heavenlife Network International Ministry. With over 25 years of pastoral experience and a deep passion for global evangelism, he has dedicated his life to spreading the Gospel and building communities of faith.',
    founderBio2: 'His leadership has been instrumental in establishing branches across multiple continents, creating impactful outreach programs, and developing resources that help believers grow in their spiritual journey. He is known for his dynamic preaching, compassionate heart, and unwavering commitment to biblical truth.',
    founderBio3: 'Under his guidance, Heavenlife Network has become a beacon of hope and spiritual enlightenment for thousands of believers worldwide. His vision continues to inspire the ministry\'s expansion and innovation in reaching the lost and discipling the found.'
  },
  sw: {
    founderName: 'Mchungaji John Doe',
    founderTitle: 'Mwanzilishi na Mchungaji Mkuu',
    founderBio1: 'Mchungaji John Doe ni mwanzilishi wa maono wa Jumuiya ya Kimataifa ya Mtandao wa Heavenlife. Kwa zaidi ya miaka 25 ya uzoefu wa uchungaji na shauku kubwa kwa uinjilisti wa kimataifa, amewaisha maisha yake kusambaza Injili na kujenga jamii za imani.',
    founderBio2: 'Uongozi wake umekuwa muhimu katika kuanzisha matawi katika mabara mbalimbali, kuunda programu za huduma zenye athari, na kuunda rasilimali zinazowasaidia waamini kukua katika safari yao ya kiroho. Anajulikana kwa mahubiri yake ya nguvu, moyo wa huruma, na kujikita katika kweli za Biblia.',
    founderBio3: 'Chini ya mwongozo wake, Mtandao wa Heavenlife umekuwa taa ya matumaini na mwangaza wa kiroho kwa maelfu ya waamini duniani kote. Maono yake yanabaki kuhamasisha upanuzi na ubunifu wa huduma katika kufikia waliopotea na kufundisha waliopata.'
  },
  es: {
    founderName: 'Pastor John Doe',
    founderTitle: 'Fundador y Pastor Principal',
    founderBio1: 'El Pastor John Doe es el fundador visionario del Ministerio Internacional Red Heavenlife. Con más de 25 años de experiencia pastoral y una profunda pasión por el evangelismo global, ha dedicado su vida a difundir el Evangelio y construir comunidades de fe.',
    founderBio2: 'Su liderazgo ha sido fundamental para establecer sucursales en múltiples continentes, crear programas de alcance impactantes y desarrollar recursos que ayudan a los creyentes a crecer en su viaje espiritual. Es conocido por su predicación dinámica, corazón compasivo y compromiso inquebrantable con la verdad bíblica.',
    founderBio3: 'Bajo su guía, Heavenlife Network se ha convertido en un faro de esperanza e iluminación espiritual para miles de creyentes en todo el mundo. Su visión continúa inspirando la expansión e innovación del ministerio para alcanzar a los perdidos y discipular a los encontrados.'
  },
  ar: {
    founderName: 'الراعي جون دو',
    founderTitle: 'المؤسس والكاهن الأكبر',
    founderBio1: 'الراعي جون دو هو المؤسس الرؤية لوزارة Heavenlife Network International. بفضل أكثر من 25 عامًا من الخبرة الرعوية وشغف عميق بالإنجيل العالمي، قدّم حياته لنشر الإنجيل وبناء مجتمعات الإيمان.',
    founderBio2: 'كانت قيادته أساسية في تأسيس فروع عبر قارات متعددة، وإنشاء برامج إنسانية مؤثرة، وتطوير موارد تساعد المؤمنين على النمو في رحلتهم الروحية. وهو معروف بالوعظ الحيوي والقلب الرحيم والالتزام الثابت بالحق الرسولي.',
    founderBio3: 'تحت قيادته، أصبح Heavenlife Network منارة للأمل والضياء الروحي لآلاف المؤمنين في جميع أنحاء العالم. وتستمر رؤيته في إلهام توسع الوزارة وابتكارها في الوصول إلى الضائع وتدريب الموجودين.'
  },
  fr: {
    founderName: 'Pasteur John Doe',
    founderTitle: 'Fondateur et Pasteur Principal',
    founderBio1: 'Le pasteur John Doe est le fondateur visionnaire du ministère international Heavenlife Network. Avec plus de 25 ans d\'expérience pastorale et une passion profonde pour l\'évangélisation mondiale, il a consacré sa vie à répandre l\'Évangile et à construire des communautés de foi.',
    founderBio2: 'Son leadership a été déterminant pour l\'établissement de succursales sur plusieurs continents, la création de programmes d\'impact et le développement de ressources qui aident les croyants à grandir dans leur cheminement spirituel. Il est connu pour sa prédication dynamique, son cœur compatissant et son engagement inébranlable à la vérité biblique.',
    founderBio3: 'Sous sa direction, Heavenlife Network est devenu un phare d\'espoir et d\'éclairage spirituel pour des milliers de croyants à travers le monde. Sa vision continue d\'inspirer l\'expansion et l\'innovation du ministère pour atteindre les perdus et discipler les retrouvés.'
  }
})

// Default Download page translations
export const createDefaultDownloadTranslations = () => ({
  en: {
    heroTitle: 'Download Lifehub',
    heroSubtitle: 'Take Heavenlife Network with you wherever you go. Access devotionals, sermons, community features, and more on your favorite device.',
    availableBadge: 'Available on all platforms',
    choosePlatformTitle: 'Choose Your Platform',
    choosePlatformDesc: 'Download Lifehub for your preferred device and stay connected with our community.',
    whyDownloadTitle: 'Why Download Lifehub?',
    whyDownloadDesc: 'Experience all the features of Heavenlife Network right at your fingertips.',
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: 'Start Your Journey Today',
    ctaDesc: 'Download Lifehub now and join thousands of believers who are growing in their faith together.',
    ctaButton: 'Back to Download Options'
  },
  sw: {
    heroTitle: 'Pakua Lifehub',
    heroSubtitle: 'Mchukue Heavenlife Network popote unapoenda. Pata devotions, mihadhara, vipengele vya jamii, na zaidi kwenye kifaa chako unachopendelea.',
    availableBadge: 'Inapatikana kwenye mifumo yote',
    choosePlatformTitle: 'Chagua Mfumo Wako',
    choosePlatformDesc: 'Pakua Lifehub kwa kifaa chako unachopendelea na ubaki umeunganishwa na jamii yetu.',
    whyDownloadTitle: 'Kwa nini Pakua Lifehub?',
    whyDownloadDesc: 'Pata vipengele vyote vya Heavenlife Network mkononi mwako.',
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: 'Anza Safari Yako Leo',
    ctaDesc: 'Pakua Lifehub sasa na ujiunge na maelfu ya waamini wanaokua imani pamoja.',
    ctaButton: 'Rudi kwenye Chaguzi za Upakuaji'
  },
  es: {
    heroTitle: 'Descarga Lifehub',
    heroSubtitle: 'Lleva Heavenlife Network contigo a donde vayas. Accede a devocionales, sermones, funciones de la comunidad y más en tu dispositivo favorito.',
    availableBadge: 'Disponible en todas las plataformas',
    choosePlatformTitle: 'Elige tu plataforma',
    choosePlatformDesc: 'Descarga Lifehub para tu dispositivo preferido y mantente conectado con nuestra comunidad.',
    whyDownloadTitle: '¿Por qué descargar Lifehub?',
    whyDownloadDesc: 'Experimenta todas las funciones de Heavenlife Network al alcance de tus manos.',
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: 'Comienza tu viaje hoy',
    ctaDesc: 'Descarga Lifehub ahora y únete a miles de creyentes que crecen en su fe juntos.',
    ctaButton: 'Volver a las opciones de descarga'
  },
  ar: {
    heroTitle: 'تنزيل Lifehub',
    heroSubtitle: 'خذ Heavenlife Network معك أينما ذهبت. الوصول إلى الرسائل اليومية والخطب وميزات المجتمع وغير ذلك على جهازك المفضل.',
    availableBadge: 'متوفر على جميع المنصات',
    choosePlatformTitle: 'اختر نظامك',
    choosePlatformDesc: 'تنزيل Lifehub لجهازك المفضل وابق على اتصال بمجتمعنا.',
    whyDownloadTitle: 'لماذا تنزيل Lifehub؟',
    whyDownloadDesc: 'اكتشف كل ميزات Heavenlife Network بين يديك.',
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: 'ابدأ رحلتك اليوم',
    ctaDesc: 'تنزيل Lifehub الآن وانضم إلى آلاف المؤمنين الذين ينمون في إيمانهم معًا.',
    ctaButton: 'العودة إلى خيارات التنزيل'
  },
  fr: {
    heroTitle: 'Télécharger Lifehub',
    heroSubtitle: 'Emportez Heavenlife Network partout où vous allez. Accédez aux dévotionnels, sermons, fonctionnalités communautaires et plus encore sur votre appareil préféré.',
    availableBadge: 'Disponible sur toutes les plateformes',
    choosePlatformTitle: 'Choisissez votre plateforme',
    choosePlatformDesc: 'Téléchargez Lifehub sur votre appareil préféré et restez connecté à notre communauté.',
    whyDownloadTitle: 'Pourquoi télécharger Lifehub ?',
    whyDownloadDesc: 'Découvrez toutes les fonctionnalités de Heavenlife Network à portée de main.',
    stats: {
      activeUsers: '50K+',
      appRating: '4.9',
      support: '24/7'
    },
    ctaTitle: 'Commencez votre parcours aujourd\'hui',
    ctaDesc: 'Téléchargez Lifehub maintenant et rejoignez des milliers de croyants qui grandissent ensemble dans leur foi.',
    ctaButton: 'Retour aux options de téléchargement'
  }
})

// Default download settings
export const DEFAULT_DOWNLOAD_SETTINGS = {
  appLogo: '',
  heroMedia: [],
  heroTitle: 'Download Lifehub',
  heroSubtitle: 'Take Heavenlife Network with you wherever you go. Access devotionals, sermons, community features, and more on your favorite device.',
  availableBadge: 'Available on all platforms',
  choosePlatformTitle: 'Choose Your Platform',
  choosePlatformDesc: 'Download Lifehub for your preferred device and stay connected with our community.',
  whyDownloadTitle: 'Why Download Lifehub?',
  whyDownloadDesc: 'Experience all the features of Heavenlife Network right at your fingertips.',
  stats: {
    activeUsers: '50K+',
    appRating: '4.9',
    support: '24/7'
  },
  ctaTitle: 'Start Your Journey Today',
  ctaDesc: 'Download Lifehub now and join thousands of believers who are growing in their faith together.',
  ctaButton: 'Back to Download Options'
}

// Default platforms
export const DEFAULT_PLATFORMS = [
  { id: 1, name: 'Windows', description: 'Windows 10/11', badge: 'EXE', downloadUrl: '', comingSoon: false, enabled: true },
  { id: 2, name: 'Mac', description: 'macOS 11+', badge: 'DMG', downloadUrl: '', comingSoon: false, enabled: true },
  { id: 3, name: 'Android', description: 'Android 8.0+', badge: 'APK', downloadUrl: '', comingSoon: false, enabled: true },
  { id: 4, name: 'iPhone', description: 'iOS 14+', badge: 'APP', downloadUrl: '', comingSoon: false, enabled: true }
]

// Default features
export const DEFAULT_FEATURES = [
  { id: 1, title: 'Daily Devotionals', description: 'Access inspiring daily devotionals and spiritual content to strengthen your faith journey.', enabled: true },
  { id: 2, title: 'Community Connection', description: 'Connect with fellow believers, join prayer groups, and participate in community events.', enabled: true },
  { id: 3, title: 'Sermon Library', description: 'Browse and listen to sermons from our pastors anytime, anywhere.', enabled: true },
  { id: 4, title: 'Event Notifications', description: 'Stay updated with church events, services, and special programs with push notifications.', enabled: true },
  { id: 5, title: 'Fast & Reliable', description: 'Lightning-fast performance with offline support for seamless access.', enabled: true },
  { id: 6, title: 'Secure & Private', description: 'Your data is protected with enterprise-grade security and privacy features.', enabled: true },
  { id: 7, title: 'Real-time Updates', description: 'Get instant updates on new content, events, and community activities.', enabled: true }
]

// Helper function to create default translations for devotionals
export const createDefaultDevotionalTranslations = (fallback = {}) => 
  Object.fromEntries(SUPPORTED_LANGUAGES.map((language) => [language.code, { ...fallback }]))

// Helper function to create default translations for download page
export const createDefaultTranslations = (fallback = {}) => 
  Object.fromEntries(SUPPORTED_LANGUAGES.map((language) => [language.code, { ...fallback }]))
