/**

 * Maandishi yote ya UI kwa Kiswahili sanifu.

 */

export const STRINGS = {

  appName: 'NITUME MIMI',

  retry: 'Jaribu Tena',

  offlineTitle: 'Hakuna Muunganisho',

  offlineMessage:
    'Seva haipatikani. Programu itaendelea kwa mode ya majaribio hadi backend iwashe.',

  thankYou: 'Asante kwa kutumia NITUME MIMI!',

  chooseService: 'CHAGUA HUDUMA:',

  chooseVehicle: 'CHAGUA USAFIRI:',

  services: {

    personalRide: 'Usafiri Binafsi',

    groupRide: 'Usafiri wa Kikundi',

    familyRide: 'Usafiri wa Familia',

    delivery: 'Kusafirisha Mzigo',

  },

  vehicles: {

    pikipiki: 'Piki piki',

    bajaji: 'Bajaji',

    gari: 'Gari (Tax)',

  },

  pickup: 'UNAPOTOKEA:',

  dropoff: 'UNAPOKWENDA:',

  pickupPlaceholder: 'Mahali ulipo sasa',

  dropoffPlaceholder: 'Unapokwenda',

  averageFare: 'Nauli ya wastani',

  metricDistance: 'Umbali',

  kilometers: 'km',

  sendRequest: 'Tuma Ombi',

  fareInfoTitle: 'Makadirio',

  fareEmptyHint: 'Jaza maeneo ili kuona umbali na nauli',

  locationRequired: 'Tafadhali jaza UNAPOTOKEA na UNAPOKWENDA.',

  timeConditions: {

    peak: 'Muda wa msongamano — nauli imeongezeka',

    night: 'Usiku — nauli imeongezeka kidogo',

    midday: 'Mchana — mahitaji ya juu kidogo',

    normal: 'Kawaida — hali ya wakati uliopo',

  },

  mapLabel: 'Ramani',

  osmAttribution: '© OpenStreetMap contributors',

  searchNoResults: 'Hakuna eneo lililopatikana — jaribu jina lingine',

  estimatedDuration: 'Muda makadirio',

  minutesShort: 'dak',

  mapRouteHint: 'Chagua maeneo kutoka orodha ili kuona njia sahihi',

  routeCalculated: 'Route imekokotwa',

  loading: 'Inapakia...',

  profile: 'Wasifu',

  emergency: 'Dharura',

  panicSent: 'Taarifa ya dharura imetumwa',

  cancel: 'Ghairi',

  confirm: 'Thibitisha',

  error: 'Kuna hitilafu. Jaribu tena.',

  login: 'Ingia',

  register: 'Jisajili',

  phone: 'Nambari ya simu',

  password: 'Nywila',

  name: 'Jina kamili',

  email: 'Barua pepe',

  forgotPassword: 'Umesahau nywila?',

  noAccount: 'Huna akaunti?',

  hasAccount: 'Tayari una akaunti?',

  tripTracking: 'Fuatilia Safari',

  driverOnWay: 'Dereva anakuja',

  arrived: 'Amefika',

  inProgress: 'Safari inaendelea',

  completed: 'Safari imekamilika',

  payment: 'Malipo',

  mpesa: 'M-Pesa',

  cash: 'Fedha taslimu',

  payNow: 'Lipa Sasa',

  payWithMpesa: 'Lipa na M-Pesa',

  paymentSecure: 'Malipo salama na yamelindwa',

  paymentSummary: 'Muhtasari wa Safari',

  stkPushTitle: 'Ombi la M-Pesa limetumwa',

  stkPushHint: 'Ingiza PIN kwenye simu yako...',

  stkPushWaiting: 'Tunasubiri uthibitisho kutoka M-Pesa',

  paymentSuccess: 'Malipo Yamefanikiwa!',

  paymentFailed: 'Malipo yameshindikana. Jaribu tena.',

  receiptTitle: 'Risiti ya Malipo',

  receiptReference: 'Nambari ya risiti',

  continueToRating: 'Endelea — Kadiria Huduma',

  totalFare: 'Jumla ya Nauli',

  rating: 'Kadiria Huduma',

  submitRating: 'Wasilisha Ukadiriaji',

  comment: 'Maoni (si lazima)',

  driver: {

    homeTitle: 'Dashibodi ya Dereva',

    registerTitle: 'Jisajili kama Dereva',

    kycPending: 'Maombi yanakaguliwa',

    kycChecking: 'Inathibitisha KYC...',

    kycNotVerified: 'Huwezi kutumia programu bila idhini ya msimamizi.',

    kycBlockedOnline: 'Thibitishwa na msimamizi kwanza ili uwe mtandaoni.',

    kycStepPersonal: 'Taarifa Binafsi',

    kycStepDocuments: 'Nyaraka za KYC',

    kycStepSummary: 'Muhtasari',

    kycSubmitSuccess: 'Maombi yamewasilishwa!',

    kycSubmitPendingMsg:
      'Maombi yako yanakaguliwa na timu yetu. Utapata SMS baada ya masaa 24-48.',

    kycLivenessOk: 'Uthibitishaji wa uso umefanikiwa',

    kycLivenessStart: 'Anza Liveness Check',

    kycLivenessRunning: 'Inakagua uso...',

    kycDocsProgress: 'Nyaraka zilizopakiwa',

    kycUploadFailed: 'Imeshindikana kupakia picha. Jaribu tena.',

    kycReplace: 'Badilisha',

    kycRemove: 'Ondoa',

    kycCamera: 'Kamera',

    kycGallery: 'Albamu',

    kycFillStep1: 'Jaza taarifa zote za hatua 1.',

    kycFillStep2: 'Pakia nyaraka zote na kamilisha liveness check.',

    kycFillAll: 'Jaza taarifa zote na nyaraka zote.',

    kycSubmitFail: 'Imeshindikana kuwasilisha maombi.',

    kycApprovedSms: 'Utapata SMS ukithibitishwa na msimamizi.',

    kycDemoLogin: 'Ingia kama Dereva wa Majaribio',

    kycSendOtp: 'Tuma OTP',

    kycVerifyOtp: 'Thibitisha OTP',

    kycOtpSent: 'OTP imetumwa kwenye simu yako',

    kycOtpVerified: 'Simu imethibitishwa ✓',

    kycOtpRequired: 'Thibitisha nambari ya simu kwa OTP kwanza',

    kycOtpInvalid: 'OTP si sahihi',

    kycOtpHint: 'Majiribio: OTP ni 123456',

    kycApprovedTitle: 'Hongera! Umethibitishwa',

    kycApprovedEnter: 'Ingia kama Dereva',

    kycRejectedTitle: 'Maombi Yamekataliwa',

    kycReapply: 'Omba Tena',

    kycResubmit: 'Wasilisha Tena',
    kycSubmitting: 'Inawasilisha maombi na nyaraka... Tafadhali subiri.',
    kycStepOf: 'Hatua {step} kati ya 3',
    kycGateChecking: 'Inaangalia hali ya usajili...',
    kycNetworkError: 'Hakuna muunganisho. Angalia mtandao na ujaribu tena.',
    kycLivenessRequired: 'Kamilisha liveness check kabla ya kuendelea.',
    kycDocsRequired: 'Pakia nyaraka zote 7 kabla ya kuendelea.',
    kycUploading: 'Inachagua picha...',
    kycTrustNote: 'Taarifa zako zinalindwa na zinakaguliwa kwa usalama.',

    available: 'Maombi Yanayopatikana',

    earnings: 'Mapato ya Leo',

    accept: 'Kubali Safari',

    reject: 'Kataa',

    activeTrip: 'Safari Hai',

    profile: 'Wasifu Wangu',

    online: 'Niko Mtandaoni',

    offline: 'Niko Nje ya Mtandao',

    tripsToday: 'Safari Leo',

    rating: 'Ukadiriaji',

    tabHome: 'Nyumbani',

    tabEarnings: 'Mapato',

    tabProfile: 'Wasifu',

    navigate: 'Elekea Mahali',

    callCustomer: 'Piga Simu',

    requestExpires: 'Inaisha baada ya sekunde 30',

    acceptRequest: 'Kubali Ombi',

    rejectRequest: 'Kataa',

    statusPickup: 'Inakwenda Kuchukua',

    statusInProgress: 'Safari Inaendelea',

    statusCompleted: 'Imekamilika',

    arrived: 'Nimefika',

    startTrip: 'Anza Safari',

    finishTrip: 'Maliza Safari',

    noRequests: 'Hakuna maombi kwa sasa',

    commission: 'Kamisheni (15%)',

    totalEarnings: 'Mapato Halisi',

    recentTrips: 'Safari za Hivi Karibuni',

    confirmAccept: 'Una uhakika unataka kukubali safari hii?',

    confirmReject: 'Una uhakika unataka kukataa ombi hili?',

    yes: 'Ndiyo',

    no: 'Hapana',

  },

  admin: {

    dashboard: 'Dashibodi ya Msimamizi',

    pendingKyc: 'KYC — Madereva Wanasubiri',

    drivers: 'Usimamizi wa Madereva',

    trips: 'Usimamizi wa Safari',

    rides: 'Usimamizi wa Safari',

    support: 'Maombi ya Msaada',

    reports: 'Ripoti na Takwimu',

    tripsToday: 'Safari Leo',

    activeDrivers: 'Madereva Hai',

    totalRevenue: 'Mapato Leo',

    pendingPayments: 'Malipo Yanayosubiri',

    recentTrips: 'Safari za Hivi Karibuni',

    quickActions: 'Vitendo vya Haraka',

    verifyDriver: 'Thibitisha Dereva',

    viewSupport: 'Tiketi za Msaada',

    generateReport: 'Tengeneza Ripoti',

    viewAllTrips: 'Angalia safari zote →',

    filterToday: 'Leo',

    filterWeek: 'Wiki Hii',

    filterAll: 'Zote',

    verified: 'Amethibitishwa',

    pendingVerify: 'Inasubiri',

    online: 'Mtandaoni',

    offline: 'Nje ya mtandao',

    resolveTicket: 'Tatua Tiketi',

    noTickets: 'Hakuna tiketi za msaada',

  },

} as const;


