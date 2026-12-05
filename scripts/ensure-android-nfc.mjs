import fs from "node:fs";
import path from "node:path";

const manifestPath = "android/app/src/main/AndroidManifest.xml";
if (!fs.existsSync(manifestPath)) {
  throw new Error("AndroidManifest.xml ontbreekt na Capacitor prebuild.");
}

let xml = fs.readFileSync(manifestPath, "utf8");
const manifestStart = xml.indexOf("<manifest");
const manifestEnd = xml.indexOf(">", manifestStart);
if (manifestStart < 0 || manifestEnd < 0) {
  throw new Error("Manifest-root niet gevonden.");
}

const additions = [];
if (!xml.includes("android.permission.NFC")) {
  additions.push('<uses-permission android:name="android.permission.NFC" />');
}
if (!xml.includes('android:name="android.hardware.nfc"')) {
  additions.push('<uses-feature android:name="android.hardware.nfc" android:required="false" />');
}
if (!xml.includes("android.hardware.nfc.hce")) {
  additions.push('<uses-feature android:name="android.hardware.nfc.hce" android:required="false" />');
}
if (additions.length) {
  xml = xml.slice(0, manifestEnd + 1) + "\n    " + additions.join("\n    ") + xml.slice(manifestEnd + 1);
}

const serviceName = 'android:name=".NfcVaultHostApduService"';
if (!xml.includes(serviceName)) {
  const applicationEnd = xml.lastIndexOf("</application>");
  if (applicationEnd < 0) throw new Error("Application-element ontbreekt in AndroidManifest.xml.");
  const service = `
        <service
            android:name=".NfcVaultHostApduService"
            android:exported="true"
            android:permission="android.permission.BIND_NFC_SERVICE">
            <intent-filter>
                <action android:name="android.nfc.cardemulation.action.HOST_APDU_SERVICE" />
            </intent-filter>
            <meta-data
                android:name="android.nfc.cardemulation.host_apdu_service"
                android:resource="@xml/nfcvault_host_apdu_service" />
        </service>
`;
  xml = xml.slice(0, applicationEnd) + service + xml.slice(applicationEnd);
}
fs.writeFileSync(manifestPath, xml);

const packageDir = "android/app/src/main/java/com/yassir/nfcvault";
const resourceDir = "android/app/src/main/res/xml";
fs.mkdirSync(packageDir, { recursive: true });
fs.mkdirSync(resourceDir, { recursive: true });

const mainActivity = `package com.yassir.nfcvault;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NfcEmulationPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
fs.writeFileSync(path.join(packageDir, "MainActivity.java"), mainActivity);

const plugin = `package com.yassir.nfcvault;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.nfc.NfcAdapter;
import android.nfc.cardemulation.CardEmulation;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "NfcEmulation")
public class NfcEmulationPlugin extends Plugin {
    private static final String PREFS = "nfc_vault_emulation";

    @PluginMethod
    public void start(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) {
            call.reject("Vul eerst een tekst in voor de eigen testkaart.");
            return;
        }
        if (text.getBytes(StandardCharsets.UTF_8).length > 240) {
            call.reject("Het testbericht mag maximaal 240 bytes bevatten.");
            return;
        }
        if (!getContext().getPackageManager().hasSystemFeature(
                PackageManager.FEATURE_NFC_HOST_CARD_EMULATION)) {
            call.reject("Dit Android-apparaat ondersteunt geen NFC Host Card Emulation.");
            return;
        }

        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null) {
            call.reject("Dit apparaat heeft geen NFC-adapter.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("Schakel NFC in via de Android-instellingen.");
            return;
        }

        Activity activity = getActivity();
        if (activity == null || activity.isFinishing()) {
            call.reject("NFC Vault moet geopend zijn om de testkaart te activeren.");
            return;
        }

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putString("text", text).putBoolean("active", true).apply();

        ComponentName service = new ComponentName(getContext(), NfcVaultHostApduService.class);
        boolean preferred = CardEmulation.getInstance(adapter).setPreferredService(activity, service);
        if (!preferred) {
            prefs.edit().putBoolean("active", false).apply();
            call.reject("Android kon NFC Vault niet als voorkeursservice activeren. Controleer of een andere app de HCE-service gebruikt.");
            return;
        }

        call.resolve(status());
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean("active", false).apply();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        Activity activity = getActivity();
        if (adapter != null && activity != null) {
            CardEmulation.getInstance(adapter).unsetPreferredService(activity);
        }
        call.resolve(status());
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status());
    }

    private JSObject status() {
        boolean supported = getContext().getPackageManager().hasSystemFeature(
                PackageManager.FEATURE_NFC_HOST_CARD_EMULATION);
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        boolean enabled = adapter != null && adapter.isEnabled();
        boolean active = getContext()
                .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getBoolean("active", false);
        JSObject result = new JSObject();
        result.put("supported", supported);
        result.put("enabled", enabled);
        result.put("active", active);
        return result;
    }
}
`;
fs.writeFileSync(path.join(packageDir, "NfcEmulationPlugin.java"), plugin);

const service = `package com.yassir.nfcvault;

import android.nfc.cardemulation.HostApduService;
import android.os.Bundle;
import android.content.SharedPreferences;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public class NfcVaultHostApduService extends HostApduService {
    private static final int SW_OK = 0x9000;
    private static final int SW_WRONG_LENGTH = 0x6700;
    private static final int SW_FILE_NOT_FOUND = 0x6A82;
    private static final int SW_WRONG_OFFSET = 0x6B00;
    private static final int SW_INS_NOT_SUPPORTED = 0x6D00;
    private static final int FILE_CC = 1;
    private static final int FILE_NDEF = 2;
    private static final byte[] NDEF_AID = hex("D2760000850101");
    private static final byte[] CAPABILITY_CONTAINER = new byte[] {
        0x00, 0x0F, 0x20, 0x00, 0x3B, 0x00, 0x34,
        0x04, 0x06, (byte) 0xE1, 0x04, (byte) 0xFF, (byte) 0xFE, 0x00, (byte) 0xFF
    };

    private boolean applicationSelected = false;
    private int selectedFile = 0;

    @Override
    public byte[] processCommandApdu(byte[] commandApdu, Bundle extras) {
        if (!isActive()) return response(new byte[0], SW_FILE_NOT_FOUND);
        if (commandApdu == null || commandApdu.length < 4) {
            return response(new byte[0], SW_WRONG_LENGTH);
        }
        if ((commandApdu[0] & 0xFF) != 0x00) {
            return response(new byte[0], 0x6E00);
        }

        int instruction = commandApdu[1] & 0xFF;
        if (instruction == 0xA4) return select(commandApdu);
        if (instruction == 0xB0) return readBinary(commandApdu);
        return response(new byte[0], SW_INS_NOT_SUPPORTED);
    }

    private byte[] select(byte[] command) {
        if (command.length < 5) return response(new byte[0], SW_WRONG_LENGTH);
        int p1 = command[2] & 0xFF;
        int lc = command[4] & 0xFF;
        if (5 + lc > command.length) return response(new byte[0], SW_WRONG_LENGTH);
        byte[] data = Arrays.copyOfRange(command, 5, 5 + lc);

        if (p1 == 0x04) {
            applicationSelected = Arrays.equals(data, NDEF_AID);
            selectedFile = 0;
            return response(new byte[0], applicationSelected ? SW_OK : SW_FILE_NOT_FOUND);
        }

        if (p1 == 0x00 && applicationSelected && data.length == 2) {
            int fileId = ((data[0] & 0xFF) << 8) | (data[1] & 0xFF);
            if (fileId == 0xE103) {
                selectedFile = FILE_CC;
                return response(new byte[0], SW_OK);
            }
            if (fileId == 0xE104) {
                selectedFile = FILE_NDEF;
                return response(new byte[0], SW_OK);
            }
        }
        return response(new byte[0], SW_FILE_NOT_FOUND);
    }

    private byte[] readBinary(byte[] command) {
        if (!applicationSelected || selectedFile == 0) {
            return response(new byte[0], SW_FILE_NOT_FOUND);
        }
        if (command.length < 5) return response(new byte[0], SW_WRONG_LENGTH);
        int offset = ((command[2] & 0xFF) << 8) | (command[3] & 0xFF);
        int expectedLength = command[4] & 0xFF;
        if (expectedLength == 0) expectedLength = 256;

        byte[] file = selectedFile == FILE_CC ? CAPABILITY_CONTAINER : buildNdefFile();
        if (offset >= file.length) return response(new byte[0], SW_WRONG_OFFSET);
        int count = Math.min(expectedLength, file.length - offset);
        return response(Arrays.copyOfRange(file, offset, offset + count), SW_OK);
    }

    private byte[] buildNdefFile() {
        SharedPreferences prefs = getSharedPreferences("nfc_vault_emulation", MODE_PRIVATE);
        String text = prefs.getString("text", "NFC Vault testkaart");
        byte[] textBytes = text.getBytes(StandardCharsets.UTF_8);
        if (textBytes.length > 240) {
            textBytes = Arrays.copyOf(textBytes, 240);
        }

        byte[] payload = new byte[3 + textBytes.length];
        payload[0] = 0x02;
        payload[1] = 0x6E;
        payload[2] = 0x6C;
        System.arraycopy(textBytes, 0, payload, 3, textBytes.length);

        byte[] message = new byte[4 + payload.length];
        message[0] = (byte) 0xD1;
        message[1] = 0x01;
        message[2] = (byte) payload.length;
        message[3] = 0x54;
        System.arraycopy(payload, 0, message, 4, payload.length);

        byte[] file = new byte[2 + message.length];
        file[0] = (byte) ((message.length >> 8) & 0xFF);
        file[1] = (byte) (message.length & 0xFF);
        System.arraycopy(message, 0, file, 2, message.length);
        return file;
    }

    private boolean isActive() {
        return getSharedPreferences("nfc_vault_emulation", MODE_PRIVATE)
                .getBoolean("active", false);
    }

    private static byte[] response(byte[] data, int statusWord) {
        byte[] result = Arrays.copyOf(data, data.length + 2);
        result[result.length - 2] = (byte) ((statusWord >> 8) & 0xFF);
        result[result.length - 1] = (byte) (statusWord & 0xFF);
        return result;
    }

    private static byte[] hex(String value) {
        byte[] bytes = new byte[value.length() / 2];
        for (int i = 0; i < bytes.length; i++) {
            bytes[i] = (byte) Integer.parseInt(value.substring(i * 2, i * 2 + 2), 16);
        }
        return bytes;
    }

    @Override
    public void onDeactivated(int reason) {
        applicationSelected = false;
        selectedFile = 0;
    }
}
`;
fs.writeFileSync(path.join(packageDir, "NfcVaultHostApduService.java"), service);

const serviceXml = `<?xml version="1.0" encoding="utf-8"?>
<host-apdu-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/app_name"
    android:requireDeviceUnlock="true">
    <aid-group android:category="other" android:description="@string/app_name">
        <aid-filter android:name="D2760000850101" />
    </aid-group>
</host-apdu-service>
`;
fs.writeFileSync(path.join(resourceDir, "nfcvault_host_apdu_service.xml"), serviceXml);

console.log("NFC-lezen/schrijven en Android HCE-demo zijn geconfigureerd.");
console.log("HCE presenteert alleen een zelfgemaakt, read-only NDEF-testbericht.");
