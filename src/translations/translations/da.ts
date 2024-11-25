import { TypedTranslations } from "../types"

const da: TypedTranslations = {
  login: {
    signinText: "Log ind for at benytte din GoodWallet",
    etoro: "Log ind med eToro",
    google: "Fortsæt ved Google",
    facebook: "Fortsæt ved Facebook",
    pwdless: "Fortsæt via engangskode",
    legalText: {
      preText: "Ved at logge ind og fortsætte, accepterer du vores",
      terms: "Vilkår for brug",
      midText: "og",
      privacy: "Privatlivspolitik",
    },
    dialog: {
      title: "Velkommen til New GoodWallet",
      body: "Hvis du bruger en tidligere version af GoodWallet, skal du sørge for at logge ind med den samme godkendelsesudbyder, markeret med blå, og legitimationsoplysninger for at hente din eksisterende konto.",
      acceptBtnText: "OK",
    },
  },
  home: {
    send: "Send",
    receive: "Modtag",
    swap: "Exchange",
    claim: "Gør krav på",
    walletConnect: "WalletConnect",
    deposit: "Indbetal",
    crypto: "Krypto",
    news: "Nyheder",
    activity: "Aktivitet",
    allTokens: "Alle",
    noActivity: "Ingen aktivitet fundet...",
  },
  gooddollar: {
    title: "GoodDollar",
    claim: "Gør krav på",
    claimInitiated: (amount: string, chain: string) =>
      `Gør krav på ${amount} G$ på ${chain}`,
    claimSucceeded: (amount: string, chain: string) =>
      `Der blev gjort krav på ${amount} G$ på ${chain}`,
    claimFailed: (chain: string) =>
      `Der opstod en fejl ved gøre krav på på ${chain}`,
    whitelistRequired: "Whitelisting påkrævet",
    faceVerificationRequired:
      "Før du kan begynde at gøre krav på GoodDollars skal der opsættes godkendelse via ansigtsgenkendelse.",
    verify: "Godkend",
    privacyDisclaimer:
      "Vi tager dit privatliv alvorligt. Vi gemmer kun nogle udvalgte parametre i vores database, ikke selve billedet af dit ansigt.",
    learnMore: "Lær mere.",
    readyToClaim: "Klar til at gøre krav på",
    justALittleLonger: "Bare lidt længere...",
    moreG$Coming: "Flere G$ kommer snart",
    today: "I dag:",
    claimersReceived: "modtagere har gjort krav på",
    outOf: "ud af",
    available: "tilgængelig",
    G$Stats: "Flere G$ Statistikker",
    welcomeRewardDialog: {
      title: "Velkomst bonus indløst",
      bodyText: "Tillykke! Du har indløst din velkomst bonus.",
      acceptBtnText: "OK",
    },
    insufficientGas: {
      title: "Utilstrækkelig gas",
      bodyText:
        "Du har ikke nok gas til at gøre krav på dine GoodDollars. Venligst fyld din wallet op med gas og prøv igen.",
    },
  },
  options: {
    title: "Indstillinger",
    evmAddress: "EVM Adresser",
    activityHistory: "Aktivitetshistorik",
    support: "Support",
    logout: "Log ud",
    copyPublic: "Kopier offentlig adresse",
    copyPrivate: "Kopier privat adresse",
    copiedPublicKey: "Offentlig adresse kopieret",
    copiedPrivateKey: "Privat adresse kopieret",
    inviteFriends: "Inviter Venner",
    confirmation: "Bekræftelse",
    privateKeyExportDisclaimer:
      "Du er ved at eksportere din private nøgle, som giver fuld adgang til din wallet og alle dine aktiver. Du er ansvarlig for at holde den sikker.",
    legal: "Juridisk",
    welcomeReward: "Velkomstbelønning",
    gotoGW1: "Gammel GoodWallet",
  },
  receive: {
    title: "Modtag",
    scan: "Scan kode for at modtage midler",
  },
  send: {
    title: "Send",
    next: "Næste",
    from: "Fra",
    to: "Til",
    toPlaceholder: "Søg, offentlig adresse (0x), eller ENS",
    loading: "Indlæser...",
    invalidAddress: "Indtast venligst en gyldig adresse",
    recent: "Seneste",
    titleAmount: "Beløb der skal sendes",
    noTokens: "Ingen tokens tilgængelige...",
    insufficientResourcesForGas: (unit: string) =>
      `Du har ikke nok ${unit} til at dække gas omkostninger`,
    maxGasFee: "Maks gas omkostninger",
    maxFeePerGas: "Maks Omkostning Per Gas",
    titleConfirmSend: "Bekræft Afsendelse",
    confirm: "Bekræft",
    error: "Fejl",
    amount: "Beløb",
    sendDisclaimer:
      "At sende midler er en permanent handling. For din sikkerhed, sørg for at eje den anførte wallet adresse.",
    totalCost: "Udgifter i alt",
    sending: "Sender",
    sendSuccess: "Afsendelse succesfuld",
    sendFailure: "Afsendelse mislykkedes",
    availableFunds: "tilgængelig til at blive sendt",
    max: "MAKS",
  },
  support: {
    title: "Support",
    email: "Email",
    emailPlaceholder: "Indtast din email",
    feedback: "Feedback",
    feedbackPlaceholder: "Indtast din feedback her",
    feedbackSent: "Feedback indsendt!",
    submit: "Indsend",
  },
  invite: {
    title: "Inviter Venner",
    reward: (amount: string) =>
      `Få en belønning på ${amount} hver gang en ven tilmelder sig!`,
    inviteeReward: (amount: string) =>
      `(Den ven du inviterer vil også modtage en belønning på ${amount})`,
    how: "Hvordan det fungerer",
    invite: "Dit personlige invitationslink",
    inviteCode: "Benyt invitationskode",
    inviteCodePlaceholder: "Indsæt din invitationskode her",
    getReward: "Modtag Belønning",
    totalRewards: "Samlet belønning optjent",
    whoJoined: "Venner der har tilmeldt sig",
    friendReminder:
      "Mind inviterede venner om, at de skal gøre krav på deres G$ mindst én gang, for at I begge kan tjene jeres belønninger",
    shareLink: "Del dit personlige invitationslink med dine venner",
    ensureSignup:
      "Sørg for, at de tilmelder sig, og gør krav på G$ for første gang",
    rewardReceival:
      "Du modtager din belønning lige efter, at de gør krav på G$",
    sponsoredBy: "Puljen af belønninger er sponsoreret af",
    joined: "Tilmeldt",
    pending: "Afventer",
  },
  legal: {
    title: "Juridisk",
    terms: "Vilkår",
    privacy: "Privatliv",
  },
  welcomeReward: {
    header: "Velkommen til den nye GoodWallet!",
    eligibility: "Du er berettiget til",
    description: (amount: string) =>
      `${amount} G$ vil blive sendt til din wallet, efter du har "gjort krav på" for første gang i den nye GoodWallet!`,
    continueButton: "Fortsæt",
  },
  swap: {
    title: "Exchange",
    selectBoxFromHeader: "Fra",
    selectBoxFromPlaceholder: "Vælg en oprindelig token",
    selectBoxToHeader: "Til",
    selectBoxToPlaceholder: "Vælg en destinations token",
    drawerBalanceTag: "Balance",
    drawerPriceTag: "Pris",
    amountInputBoxHeader: "Du betaler",
    amountInputBoxPlaceholder: "Vælg venligst en oprindelig token",
    routesNoRoutesTag: "Ingen ruter tilgængelige",
    routesReviewBtn: "Gennemse",
    routesSearchingTag: "Søger efter ruter",
    routesSelectRouteTag: "Vælg en rute",
    swapDialog: {
      title: "Gennemse din transaktion",
      acceptBtnText: "Byt",
      rejectBtnText: "Annuller",
    },
    swapNotification: {
      swapInitiated: (formattedFromAmount: string, toSymbol: string) =>
        `Veksler ${formattedFromAmount} til ${toSymbol}`,
      swapSucceeded: (formattedFromAmount: string, toSymbol: string) =>
        `Vekslede ${formattedFromAmount} til ${toSymbol}`,
      swapFailed: (formattedFromAmount: string, toSymbol: string) =>
        `Fejlede at veksle ${formattedFromAmount} til ${toSymbol}`,
    },
    errors: {
      originEqualsTarget: "Til og fra tokens er de samme",
      invalidAmount: "Ugyldigt beløb",
      originChainNotSupported: "fra-chain ikke understøttet",
      targetChainNotSupported: "til-chain ikke understøttet",
      insufficientBalanceForGas: {
        title: "Utilstrækkelig balance til Gas",
        text: "Du har ikke nok gas til at gennemføre transaktionen. Du skal have mindst:",
        seperator: "på",
      },
    },
  },
  installApp: {
    automatic: {
      title: "Installér GoodWallet",
      bodyText:
        "For nem adgang til at indsamle dine daglige GoodDollars, tryk ok for at installere. ",
    },
    manual: {
      title: "Husk at installere eller bogmærke denne side",
      bodyText:
        "For nem adgang til at indsamle dine daglige GoodDollars, husk at bogmærke eller tilføje en genvej på din hjemmeskærm.",
    },
  },
  qrReader: {
    cameraAccessDeniedTitle: "Adgang til kamera nægtet!",
    cameraAccessDeniedBody:
      "Venligst tillad denne app at få adgang til dit kamera, så du kan scanne QR-koder. Derefter skal du genindlæse denne side.",
  },
  walletConnect: {
    scanQrCode: "Scan QR-kode",
    wcUriName: "WalletConnect URI",
    wcUriPlaceholder: "Indsæt WalletConnect URI her",
    connectBtnText: "Forbind",
    disconnectBtnText: "Frakobl",
    readyToConnectStatus: "Klar til at forbinde",
    connectedStatus: "Forbundet",
    errorTitle: "Fejl",
  },
  onboarding: {
    slides: [
      {
        title: "Velkommen til din nye og forbedrede GoodWallet!",
        description:
          "GoodWallet er din gateway til verden af kryptovalutaer. Du kan nemt tjekke tusindvis af dem og sende og modtage krypto med et par klik.",
      },
      {
        title: "Et-klik GoodDollar krav",
        description:
          "Krav knappen på startskærmen for at kræve fra alle kæder med et enkelt klik!",
      },
      {
        title: "Byt krypto over valutaer og netværk",
        description:
          'Brug "Byt" knappen på startskærmen for at bytte og bro valutaer inden for eller på tværs af netværk!',
      },
      {
        title: "Og hvis du er en eksisterende GoodWallet bruger...",
        description:
          "Hvis du har brugt en tidligere version af GoodWallet, skal du sørge for at logge ind med den samme godkendelsesudbyder og legitimationsoplysninger for at hente din eksisterende konto.",
      },
    ],
  },
}
export default da
