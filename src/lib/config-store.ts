import fs from "fs";
import path from "path";
import { OIDCConfig } from "./types";

const CONFIG_PATH = path.join(process.cwd(), ".oidc-debug-config.json");

export function readConfig(): OIDCConfig | null {
  try {
    const data = fs.readFileSync(CONFIG_PATH, "utf-8");
    return JSON.parse(data) as OIDCConfig;
  } catch {
    return null;
  }
}

export function writeConfig(config: OIDCConfig): void {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
}
