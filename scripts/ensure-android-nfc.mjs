import fs from "node:fs";

const file = "android/app/src/main/AndroidManifest.xml";
if (!fs.existsSync(file)) {
  throw new Error("AndroidManifest.xml ontbreekt na Capacitor prebuild.");
}

let xml = fs.readFileSync(file, "utf8");
const manifestStart = xml.indexOf("<manifest");
const manifestEnd = xml.indexOf(">", manifestStart);
if (manifestStart < 0 || manifestEnd < 0) {
  throw new Error("Manifest-root niet gevonden.");
}

const additions = [];
if (!xml.includes("android.permission.NFC")) {
  additions.push('<uses-permission android:name="android.permission.NFC" />');
}
if (!xml.includes("android.hardware.nfc")) {
  additions.push('<uses-feature android:name="android.hardware.nfc" android:required="false" />');
}
if (additions.length) {
  xml = xml.slice(0, manifestEnd + 1) + "\n    " + additions.join("\n    ") + xml.slice(manifestEnd + 1);
}
fs.writeFileSync(file, xml);
console.log("NFC-permission aanwezig; NFC-hardware blijft optioneel voor installatie.");
