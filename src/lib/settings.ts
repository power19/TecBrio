import fs from "fs";
import path from "path";

const SETTINGS_FILE = path.resolve(process.cwd(), ".tecbrio-settings.json");

interface Settings {
  inventorySheetUrl?: string;
}

function readSettings(): Settings {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf-8"));
    }
  } catch { /* ignore */ }
  return {};
}

function writeSettings(settings: Settings): void {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
}

export function getSetting<K extends keyof Settings>(key: K): Settings[K] {
  return readSettings()[key];
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  const settings = readSettings();
  settings[key] = value;
  writeSettings(settings);
}
