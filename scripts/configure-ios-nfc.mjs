import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const infoPath = new URL("ios/App/App/Info.plist", root);
const projectPath = new URL("ios/App/App.xcodeproj/project.pbxproj", root);
const entitlementsPath = new URL("ios/App/App/App.entitlements", root);

if (!existsSync(infoPath) || !existsSync(projectPath)) {
  throw new Error("iOS-project ontbreekt. Voer eerst npx cap add ios en npx cap sync ios uit.");
}

let info = await readFile(infoPath, "utf8");
if (!info.includes("<key>NFCReaderUsageDescription</key>")) {
  const usage = [
    "  <key>NFCReaderUsageDescription</key>",
    "  <string>NFC Vault gebruikt NFC om je eigen NDEF-tags te lezen en te beschrijven.</string>"
  ].join("\n");
  const rootDictEnd = info.lastIndexOf("</dict>");
  if (rootDictEnd < 0) throw new Error("Info.plist heeft geen afsluitende dict.");
  info = info.slice(0, rootDictEnd) + usage + "\n" + info.slice(rootDictEnd);
  await writeFile(infoPath, info);
}

const entitlements = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
  '<plist version="1.0">',
  "<dict>",
  "  <key>com.apple.developer.nfc.readersession.formats</key>",
  "  <array>",
  "    <string>NDEF</string>",
  "  </array>",
  "</dict>",
  "</plist>"
].join("\n") + "\n";
await writeFile(entitlementsPath, entitlements);

let project = await readFile(projectPath, "utf8");
if (!project.includes("CODE_SIGN_ENTITLEMENTS = App/App.entitlements;")) {
  const matches = project.match(/CODE_SIGN_STYLE\s*=\s*Automatic;/g) || [];
  if (matches.length === 0) {
    throw new Error("CODE_SIGN_STYLE instelling niet gevonden in het Xcode-project.");
  }
  project = project.replace(/CODE_SIGN_STYLE\s*=\s*Automatic;/g, match => match + "\n\t\t\t\tCODE_SIGN_ENTITLEMENTS = App/App.entitlements;");
  await writeFile(projectPath, project);
}
console.log("iOS NFC usage description en NDEF-entitlements zijn ingesteld.");
