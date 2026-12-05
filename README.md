# NFC Vault

De huidige NFC Vault-app, gebouwd als React + Capacitor Android-app. Deze repository vervangt de eerdere Expo-app volledig.

## Functies
- NFC-adapterstatus en NFC-hardwaredetectie
- NDEF-tags uitlezen en tekstrecords tonen
- Zelfgeschreven tekst naar eigen beschrijfbare NDEF-tags schrijven
- Lokale scanhistorie met zoeken, kopiëren en verwijderen
- Herkenning van Android-tagtechnologieën voor zover de NFC-plugin ze doorgeeft
- Donkere mobiele interface met lokale opslag

De app gebruikt geen account, backend of cloudopslag. De scanhistorie blijft lokaal op het apparaat.

## Android APK
Push naar `main` of `master`, of start **Build NFC Vault APK** via GitHub Actions. De workflow bouwt een installeerbare debug-APK en bewaart die 30 dagen als artifact.

Lokaal: `npm install`, `npm run build`, `npx cap add android`, `npx cap sync android`.

## NFC-beperkingen
NFC Vault is bedoeld voor eigen NDEF-tags. Een gelezen UID of ISO-DEP-herkenning is geen kopie van een beveiligde kaart. De app kloont of emuleert geen betaalpassen, OV-kaarten, schoolpassen of toegangsbadges. Een digitale pas moet door de officiële aanbieder worden ondersteund.

De NFC-plugin ondersteunt native NFC op Android en iOS; web-preview heeft geen NFC-hardwaretoegang. Zie de [plugin-documentatie](https://capgo.app/docs/plugins/nfc/) en [Capacitor Android-documentatie](https://capacitorjs.com/docs/v8/android).
