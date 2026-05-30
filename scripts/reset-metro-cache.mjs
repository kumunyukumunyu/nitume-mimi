#!/usr/bin/env node
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = os.tmpdir();

function rmSafe(p) {
  try {
    fs.rmSync(p, { recursive: true, force: true });
    console.log(`removed ${p}`);
  } catch {
    // ignore
  }
}

for (const name of fs.readdirSync(tmp)) {
  if (/^metro-/i.test(name) || /^haste-map-/i.test(name) || /^react-native-packager-cache-/i.test(name)) {
    rmSafe(path.join(tmp, name));
  }
}

rmSafe(path.join(root, "node_modules", ".cache"));
rmSafe(path.join(root, ".metro"));
console.log("==> Metro cache cleared. Start with: npx react-native start --reset-cache");
