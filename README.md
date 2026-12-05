# NFC Vault

<p align="center">
  <strong>Een persoonlijke NFC-tool voor je eigen tags.</strong><br/>
  Lees, schrijf en beheer NDEF-tags via native Android- en iOS-apps.
</p>

<p align="center">
  <a href="https://github.com/yassir030/nfc-vault/actions/workflows/android-apk.yml"><img alt="Android APK build" src="https://github.com/yassir030/nfc-vault/actions/workflows/android-apk.yml/badge.svg?branch=master" /></a>
  <img alt="Capacitor 8" src="https://img.shields.io/badge/Capacitor-8-119EFF" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB" />
  <img alt="License" src="https://img.shields.io/badge/license-not--specified-lightgrey" />
</p>

## Download

**Huidige Android-release:** [NFC Vault v2.1.0-beta.1](https://github.com/yassir030/nfc-vault/releases/tag/v2.1.0-beta.1)  
**Huidige iOS-build:** [NFC Vault iOS v2.1.0-beta.1](https://github.com/yassir030/nfc-vault/releases/tag/ios-v2.1.0-beta.1)

Download `NFC-Vault.apk` onder **Assets** op de releasepagina. Dit is een Android **debug-APK** die je rechtstreeks op een compatibele Android-telefoon kunt installeren. Het is geen Play Store- of productieondertekende release.

1. Open de releasepagina op je Android-telefoon.
2. Download `NFC-Vault.apk`.
3. Open het bestand en sta de installatie van deze app toe wanneer Android daarom vraagt.
4. Start NFC Vault en controleer of NFC op je telefoon is ingeschakeld.

De release bevat ook `NFC-Vault.apk.sha256`, waarmee je de integriteit van het APK-bestand kunt controleren.

## Functies

- **NFC-status:** controleer of de telefoon NFC-hardware heeft en of NFC is ingeschakeld.
- **NDEF uitlezen:** lees NDEF-records van compatibele tags en toon herkende tekst- en URL-inhoud.
- **NDEF schrijven:** schrijf een eigen tekstrecord naar een beschrijfbare NFC-tag. Schrijven kan bestaande inhoud van die tag vervangen.
- **Android HCE-testkaart:** presenteer een zelfgemaakt tekstbericht als een standaard, alleen-lezen NFC Forum Type 4 NDEF-testkaart. De telefoon moet HCE ondersteunen en NFC Vault moet geopend zijn.
- **Taginformatie:** toon de UID en de tagtechnologieën, capaciteit en schrijfstatus die de NFC-plugin beschikbaar maakt.
- **Technologieherkenning:** herken onder andere NFC-A, NFC-B, NFC-F, NFC-V, ISO-DEP, NDEF, MIFARE Classic-technologie en MIFARE Ultralight/NTAG waar Android en de tag dit doorgeven.
- **Lokale geschiedenis:** bewaar recente scans op het apparaat, zoek ze terug, kopieer de inhoud en verwijder opgeslagen items.
- **Mobiele interface:** donkere navy-interface met turquoise accenten en navigatie onderaan.
- **Offline-first opslag:** geen account, backend, cloudsync of analytics. De scan- en taggeschiedenis blijft lokaal.

## Belangrijke NFC-beperkingen

NFC Vault is gemaakt voor het lezen en schrijven van eigen NDEF-tags. De Android-versie heeft daarnaast beperkte HCE-kaartemulatie voor een **zelfgemaakt, openbaar testbericht**.

- **Android-emulatie:** de telefoon presenteert de door jou ingevoerde tekst als een NFC Forum Type 4 NDEF-testkaart. De emulatie is alleen-lezen en werkt zolang NFC Vault op de voorgrond staat op een Android-apparaat met NFC HCE-ondersteuning.
- **Geen kaartklonen:** de app leest of kopieert geen beveiligde credentials en emuleert geen betaalpassen, OV-kaarten, schoolpassen, hotelpassen of toegangspassen.
- **iOS:** deze build kan op iOS NDEF-tags lezen en schrijven, maar bevat geen kaartemulatie. Apple vereist voor HCE in de EER een afzonderlijke, door Apple toegekende entitlement voor geschikte apps. Daarvoor moet de aanvrager onder meer als organisatie zijn ingeschreven bij het Apple Developer Program en aan toepasselijke beveiligings- en privacyvoorwaarden voldoen. Een zelfondertekende IPA krijgt die entitlement niet automatisch.
- Een UID is alleen een identificatiegegeven; het is geen volledige kopie van een kaart.
- ISO-DEP-detectie bewijst op zichzelf niet dat een kaart een bepaald type is of dat deze kan worden geëmuleerd.
- De Type 4-emulatie gebruikt een eigen NFC Vault-testbericht en is geen algemene emulator voor willekeurige NFC-protocollen.
- Een webpreview heeft geen toegang tot NFC-hardware of Android HCE. Gebruik de native Android-APK op een telefoon met NFC om functies te testen.

Gebruik schrijven en emuleren alleen met eigen testgegevens en apparaten waarvoor je toestemming hebt.

## Technologie

| Onderdeel | Technologie |
|---|---|
| UI | React 19 + TypeScript |
| Webbundel | Vite 7 |
| Native wrapper | Capacitor 8 |
| NFC | `@capgo/capacitor-nfc` 8.3.11 |
| Iconen | Lucide React |
| Android build | Gradle + Android SDK |
| Dataopslag | Lokale browser-/app-opslag |

## Repositorystructuur

```text
.
├── .github/
│   └── workflows/
│       └── android-apk.yml
├── scripts/
│   └── ensure-android-nfc.mjs
├── src/
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Textarea.tsx
│   ├── App.tsx
│   ├── App.module.css
│   ├── main.tsx
│   └── styles.css
├── capacitor.config.json
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Het Android-project wordt door Capacitor tijdens de workflow gegenereerd. De gegenereerde `android/`-map wordt niet als tweede, verouderde native projectbasis bijgehouden.

## Zelf bouwen

### Benodigdheden

- Node.js 22
- JDK 21
- Android SDK met platform API 36 en Build Tools 36.0.0
- Een Android-telefoon met NFC voor echte NFC-hardwaretests

### Webbundel en Android-project

```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

Open daarna de gegenereerde `android/`-map in Android Studio of bouw via Gradle:

```bash
cd android
./gradlew :app:assembleDebug
```

De APK staat dan op:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## GitHub Actions en releases

De Android-workflow **Build NFC Vault APK** staat in `.github/workflows/android-apk.yml`. De iOS-workflow **Build NFC Vault iOS IPA** staat in `.github/workflows/ios-ipa.yml`.

De workflow:
1. haalt de repository op;
2. stelt Node.js, JDK en Android SDK in;
3. installeert de npm-afhankelijkheden;
4. voert TypeScript-controle en de Vite-build uit;
5. genereert het native Android-project, synchroniseert de NFC-plugin en registreert de read-only HCE-testservice;
6. bouwt en controleert de debug-APK;
7. uploadt de APK als Actions-artifact;
8. maakt of actualiseert bij een push naar `master` de GitHub pre-release `v2.1.0-beta.1`, inclusief APK en SHA-256-bestand.

Je kunt ook handmatig een build starten via **Actions → Build NFC Vault APK → Run workflow**. Pull requests bouwen en controleren de app, maar publiceren geen release.

Artifacts van Actions-builds blijven 30 dagen beschikbaar. Het APK-bestand op de GitHub-releasepagina blijft bij de release beschikbaar.

## Teststatus van deze release

Voor `v2.1.0-beta.1` zijn de volgende Android-buildstappen op GitHub Actions geslaagd:

- npm-afhankelijkheden installeren;
- TypeScript-controle;
- Vite-productiebundel bouwen;
- Capacitor Android-project genereren;
- NFC-plugin synchroniseren;
- Gradle debug-APK bouwen;
- APK-bestand controleren en als artifact uploaden.

De buildcontrole bewijst dat de APK en Android HCE-service compileerden. De HCE-emulatie is nog niet met een externe fysieke NFC-lezer gevalideerd op een echt toestel. Test daarom op je eigen Android-telefoon en met eigen, niet-beveiligde NDEF-tags.

## Privacy

NFC Vault vereist geen gebruikersaccount en heeft geen eigen backend of cloudsync. De scan- en taggeschiedenis wordt lokaal opgeslagen in de app/browseropslag. Verwijder de opgeslagen geschiedenis in de app of verwijder appgegevens om die lokale informatie te wissen. Verwijderen van de app kan ook de lokale gegevens verwijderen.

## Documentatie en links

- [GitHub repository](https://github.com/yassir030/nfc-vault)
- [GitHub Actions](https://github.com/yassir030/nfc-vault/actions)
- [Releases](https://github.com/yassir030/nfc-vault/releases)
- [Capacitor Android-documentatie](https://capacitorjs.com/docs/android)
- [Capgo NFC-plugin](https://capgo.app/docs/plugins/nfc/)

---

**NFC Vault v2.1.0-beta.1** · Android HCE-demo voor eigen testberichten; geen iOS-kaartemulatie.

## iOS-build, IPA en kaartemulatie

De iOS-app kan NFC-tags lezen en schrijven via Core NFC. Kaartemulatie is in deze versie niet actief: Apple vereist hiervoor een afzonderlijke HCE-entitlement en organisatie-inschrijving; zelfondertekenen verleent deze rechten niet. Zie [Apple's HCE-voorwaarden voor de EER](https://developer.apple.com/support/hce-transactions-in-apps/).

NFC Vault gebruikt Capacitor 8 en de NFC-plugin voor native NFC op Android en iOS. De iOS-projectmap wordt tijdens de GitHub Actions-workflow op een macOS-runner met Xcode gegenereerd.

### Unsigned IPA downloaden

De iOS GitHub Actions-build is geslaagd en de workflow heeft zonder Apple Developer-account een **unsigned IPA** gemaakt en aan de iOS-pre-release toegevoegd:

[NFC Vault iOS v2.1.0-beta.1 — Releases](https://github.com/yassir030/nfc-vault/releases/tag/ios-v2.1.0-beta.1)

Download onder **Assets**:
- `NFC-Vault-iOS-Unsigned.ipa` — de niet-ondertekende iPhone-build.
- `NFC-Vault-iOS-Unsigned.ipa.sha256` — SHA-256-controlebestand.

**Belangrijk:** een unsigned IPA is alleen een verpakte iOS-app. iOS accepteert deze niet voor installatie zolang hij niet met een geldig certificaat en provisioningprofiel is ondertekend. Je moet hem dus zelf opnieuw ondertekenen met een geschikte signing-/sideloadtool, bijvoorbeeld iLoader als die tool jouw iOS-versie en apparaat ondersteunt. De tool heeft nog steeds geldige signing-mogelijkheden nodig; het bestand schakelt Apple's beveiliging niet uit. Gebruik alleen tools uit een betrouwbare bron en deel nooit je Apple-certificaat of wachtwoord.

Na ondertekening kan de installatie nog steeds afhankelijk zijn van je Apple-account, provisioningprofiel, apparaatregistratie, iOS-versie en de vereiste NFC-entitlements. Een unsigned IPA garandeert dus niet dat NFC Tag Reading na sideloading beschikbaar is.

### iOS-buildvalidatie

De iOS GitHub Actions-run voor v2.1.0-beta.1 is geslaagd: de webapp is gebouwd, het iOS-project is gegenereerd en de unsigned iPhone-IPA is gemaakt. Omdat de Apple-signing secrets niet waren ingesteld, zijn de ondertekende archive- en exportstappen overgeslagen. De simulator-build is alleen een aanvullende compileercontrole en is geen iPhone-app. De workflow heeft de unsigned IPA en SHA-256 aan de iOS-pre-release toegevoegd.

Bij iedere push naar `master`, pull request of handmatige workflowstart wordt de webapp gebouwd en het native iOS-project gegenereerd. GitHub Actions bouwt de unsigned iPhone-app op een macOS-runner met Xcode. Als Apple-ondertekeningsgegevens ontbreken, wordt daarnaast een iOS Simulator-build gemaakt voor validatie; die simulator-app is geen iPhone-IPA.

### Optionele ondertekende IPA

Als je later toegang hebt tot een Apple Developer-team, kun je een ondertekende App Store Connect-IPA laten bouwen. Voeg dan deze vier waarden toe aan **GitHub → Settings → Secrets and variables → Actions → Secrets**:

| Secret | Inhoud |
|---|---|
| `IOS_CERTIFICATE_BASE64` | Base64-inhoud van het geëxporteerde Apple Distribution-certificaat (.p12) |
| `IOS_CERTIFICATE_PASSWORD` | Wachtwoord van het .p12-bestand |
| `IOS_PROVISION_PROFILE_BASE64` | Base64-inhoud van het provisioning profile (.mobileprovision) |
| `IOS_TEAM_ID` | Apple Developer Team ID dat bij het profiel hoort |

De workflow gebruikt de App Store Connect-exportmethode voor die optionele ondertekende build. Deze is bedoeld voor App Store Connect/TestFlight; een Ad Hoc-installatie vereist een ander exportprofiel en geregistreerde testapparaten.

