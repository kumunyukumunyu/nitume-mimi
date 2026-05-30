#!/usr/bin/env node
import { spawnSync } from "child_process";
import path from "path";

const port = process.env.METRO_PORT || "8081";
const defaultSdk =
  process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk")
    : path.join(process.env.HOME || "", "Library", "Android", "sdk");
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || defaultSdk;
const adb = path.join(sdk, "platform-tools", process.platform === "win32" ? "adb.exe" : "adb");

for (const args of [[`reverse`, `tcp:${port}`, `tcp:${port}`]]) {
  spawnSync(adb, args, { stdio: "inherit", shell: false });
}
