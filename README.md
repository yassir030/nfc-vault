# NFC Vault

<p align="center">
  <strong>Een persoonlijke NFC-tool voor je eigen tags.</strong><br/>
  Lees, schrijf en beheer NDEF-tags via een native Android-app.
</p>

<p align="center">
  <a href="https://github.com/yassir030/nfc-vault/actions/workflows/android-apk.yml"><img alt="Android APK build" src="https://github.com/yassir030/nfc-vault/actions/workflows/android-apk.yml/badge.svg?branch=master" /></a>
  <img alt="Capacitor 8" src="https://img.shields.io/badge/Capacitor-8-119EFF" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB" />
  <img alt="License" src="https://img.shields.io/badge/license-not--specified-lightgrey" />
</p>

## Download

**Huidige release:** [NFC Vault v2.0.0-beta.1](https://github.com/yassir030/nfc-vault/releases/tag/v2.0.0-beta.1)

Download `NFC-Vault.apk` onder **Assets** op de releasepagina. Dit is een Android **debug-APK** die je rechtstreeks op een compatibele Android-telefoon kunt installeren. Het is geen Play Store- of productieondertekende release.

1. Open de releasepagina op je Android-telefoon.
2. Download `NFC-Vault.apk`.
3. Open het bestand en sta de installatie van deze app toe wanneer Android daarom vraagt.
4. Start NFC Vault en controleer of NFC op je telefoon is ingeschakeld.

De release bevat ook `NFC-Vault.apk.sha256), waarmee je de integriteit van het APK-bestand kunt controleren.

## Functies

- **NFC-status:** controleer of de telefoon NFC-hardware heeft en of NFC is ingeschakeld.
- **NDEF uitlezen:** lees NDEF-records van compatibele tags en toon herkende tekst- en URL-inhoud.
- **NDEF schrijven:** schrijf een eigen tekstrecord naar een beschrijfbare NFC-tag. Schrijven kan bestaande inhoud van die tag vervangen.
- **Taginformatie:** toon de UID en de tagtechnologieën, capaciteit en schrijfstatus die de NFC-plugin beschikbaar maakt.
- **Technologieherkenning:** herken onder andere NFC-A, NFC-B, NFC-F, NFC-V, ISO-DEP, NDEF, MIFARE Classic-technologie en MIFARE Ultralight/NTAG waar Android en de tag dit doorgeven.
- **Lokale geschiedenis:** bewaar recente scans op het apparaat, zoek ze terug, kopieer de inhoud en verwijder opgeslagen items.
- **Mobiele interface:** donkere navy-interface met turquoise accenten en navigatie onderaan.
- **Offline-first opslag:** geen account, backend, cloudsync of analytics. De scan- en taggeschiedenis blijft lokaal.

## Belangrijke NFC-beperkingen

NFC Vault is gemaakt voor het lezen en schrijven van **eigen, normale NDEF-tags**. De getoonde technologiegegevens hangen af van de telefoon, de tag en de informatie die Android aan de plugin doorgeeft.

- Een UID is alleen een identificatiegegeven; het is geen volledige kopie van een kaart.
- ISO-DEP-detectie bewijst op zichzelf niet dat een kaart een bepaald type is of dat deze kan worden geëmuleerd.
- De app is geen universele NFC-cloner en emuleert geen betaalpassen, OV-kaarten, schoolpassen, toegangspassen of andere beveiligde credentials.
- HCE/kaartemulatie is niet in deze release ingebouwd.
- Voor een officiële digitale school- of toegangspas is ondersteuning van de school, kaartuitgever of toegangsbeheerder nodig.
- Een webpreview heeft geen toegang tot de NFC-hardware. Gebruik de native Android-APK op een telefoon met NFC om NFC-functies te testen.

Gebruik schrijven alleen met tags die van jou zijn of waarvoor je toestemming hebt. Controleer de juiste tag voordat je schrijft; de bestaande NDEF-inhoud kan worden overschreven.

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

De workflow **Build NFC Vault APK** staat in `.github/workflows/android-apk.yml`.

De workflow:
1. haalt de repository op;
2. stelt Node.js, JDK en Android SDK in;
3. installeert de npm-afhankelijkheden;
4. voert TypeScript-controle en de Vite-build uit;
5. genereert het native Android-project en synchroniseert de NFC-plugin;
6. bouwt en controleert de debug-APK;
7. uploadt de APK als Actions-artifact;
8. maakt of actualiseert bij een push naar `master` de GitHub pre-release `v2.0.0-beta.1`, inclusief APK en SHA-256-bestand.

Je kunt ook handmatig een build starten via **Actions → Build NFC Vault APK → Run workflow**. Pull requests bouwen en controleren de app, maar publiceren geen release.

Artifacts van Actions-builds blijven 30 dagen beschikbaar. Het APK-bestand op de GitHub-releasepagina blijft bij de release beschikbaar.

## Teststatus van deze release

Voor `v2.0.0-beta.1` zijn de volgende buildstappen op GitHub Actions geslaagd:

- npm-afhankelijkheden installeren;
- TypeScript-controle;
- Vite-productiebundel bouwen;
- Capacitor Android-project genereren;
- NFC-plugin synchroniseren;
- Gradle debug-APK bouwen;
- APK-bestand controleren en als artifact uploaden.

De buildcontrole bewijst dat de APK is gebouwd. De NFC-hardwarewerking is nog niet op ieder Android-model of met fysieke tags gevalideerd. Test daarom op je eigen Android-telefoon en met eigen, niet-beveiligde NDEF-tags.

## Privacy

NFC Vault vereist geen gebruikersaccount en heeft geen eigen backend of cloudsync. De scan- en taggeschiedenis wordt lokaal opgeslagen in de app/browseropslag. Verwijder de opgeslagen geschiedenis in de app of verwijder appgegevens om die lokale informatie te wissen. Verwijderen van de app kan ook de lokale gegevens verwijderen.

## Documentatie en links

- [GitHub repository](https://github.com/yassir030/nfc-vault)
- [GitHub Actions](https://github.com/yassir030/nfc-vault/actions)
- [Releases](https://github.com/yassir030/nfc-vault/releases)
- [Capacitor Android-documentatie](https://capacitorjs.com/docs/android)
- [Capgo NFC-plugin](https://capgo.app/docs/plugins/nfc/)

---

**NFC Vault v2.0.0-beta.1** · Gebouwd voor je eigen NFC-tags.
