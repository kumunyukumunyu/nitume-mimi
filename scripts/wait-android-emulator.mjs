#!/usr/bin/env node
/**
 * Start Android emulator if needed and wait until adb reports a booted device.
 * React Native CLI only waits 30s — Pixel_9 on Windows often needs 60–120s+.
 */
import { execSync, spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const defaultSdk =
  process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk")
    : path.join(process.env.HOME || "", "Library", "Android", "sdk");

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || defaultSdk;
const adb = path.join(sdk, "platform-tools", process.platform === "win32" ? "adb.exe" : "adb");
const emulator = path.join(sdk, "emulator", process.platform === "win32" ? "emulator.exe" : "emulator");

const avd = process.env.ANDROID_AVD || "Pixel_9";
const maxWaitSec = Number(process.env.ANDROID_EMULATOR_WAIT_SEC || "180");

function adbOut(args) {
  return execSync(`"${adb}" ${args}`, { encoding: "utf8", shell: true }).trim();
}

function listAvds() {
  try {
    return execSync(`"${emulator}" -list-avds`, { encoding: "utf8", shell: true })
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function deviceReady() {
  try {
    const out = adbOut("devices");
    return out.split(/\r?\n/).some((l) => /\tdevice\s*$/.test(l));
  } catch {
    return false;
  }
}

function bootCompleted() {
  try {
    return adbOut("shell getprop sys.boot_completed").trim() === "1";
  } catch {
    return false;
  }
}

const avds = listAvds();
if (!avds.length) {
  console.error("BLOCKER: No AVDs found. Create one in Android Studio → Device Manager.");
  process.exit(1);
}
const chosen = avds.includes(avd) ? avd : avds[0];
if (chosen !== avd) {
  console.warn(`WARN: AVD "${avd}" not found — using "${chosen}"`);
}

if (!deviceReady()) {
  console.log(`==> Starting emulator @${chosen} (cold boot may take 1–3 minutes)...`);
  spawn(emulator, ["-avd", chosen, "-no-snapshot-load"], {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  }).unref();
} else {
  console.log("==> Emulator already connected.");
}

console.log(`==> Waiting up to ${maxWaitSec}s for emulator (adb + boot_completed)...`);
for (let i = 0; i < maxWaitSec; i++) {
  if (deviceReady() && bootCompleted()) {
    console.log(adbOut("devices -l"));
    console.log("==> Emulator ready.");
    process.exit(0);
  }
  if (i > 0 && i % 15 === 0) {
    console.log(`==> Still waiting (${i}s)...`);
  }
  await new Promise((r) => setTimeout(r, 1000));
}

console.error(
  `BLOCKER: Emulator not ready after ${maxWaitSec}s. Start manually: emulator @${chosen}`
);
process.exit(1);
