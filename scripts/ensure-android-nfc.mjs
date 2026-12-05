import fs from "node:fs";
const file="android/app/src/main/AndroidManifest.xml";
if(!fs.existsSync(file))throw new Error("AndroidManifest.xml ontbreekt na Capacitor prebuild.");
let xml=fs.readFileSync(file,"utf8");
const permission='<uses-permission android:name="android.permission.NFC" />';
const feature='<uses-feature android:name="android.hardware.nfc" android:required="false" />';
const match=xml.match(/<manifest\\b[^>]*>/);
if(!match)throw new Error("Manifest-root niet gevonden.");
if(!xml.includes("android.permission.NFC"))xml=xml.replace(match[0],match[0]+"\\n    "+permission);
if(!xml.includes("android.hardware.nfc")){const m=xml.match(/<manifest\\b[^>]*>/);xml=xml.replace(m[0],m[0]+"\\n    "+feature);}
fs.writeFileSync(file,xml);
console.log("NFC-permission aanwezig; NFC-hardware blijft optioneel voor installatie.");