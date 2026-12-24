import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Lists every production dependency from package-lock.json, with its full
 * licence text. Run after changing dependencies: npm run licenses
 */
interface LockEntry { version?: string; license?: string; dev?: boolean; link?: boolean }
const lock = JSON.parse(readFileSync("package-lock.json", "utf8")) as { packages: Record<string, LockEntry> };

const list: { name: string; version: string; license: string }[] = [];
const texts: string[] = ["Vorbelo includes the following open-source software."];
const missing: string[] = [];
const seen = new Set<string>();

for (const [dir, entry] of Object.entries(lock.packages)) {
  if (!dir || entry.dev || entry.link) continue;
  const name = dir.slice(dir.lastIndexOf("node_modules/") + "node_modules/".length);
  const id = `${name}@${entry.version}`;
  if (seen.has(id)) continue;
  seen.add(id);
  if (!entry.license) missing.push(id);
  list.push({ name, version: entry.version ?? "", license: entry.license ?? "UNKNOWN" });
  const file = existsSync(dir) ? readdirSync(dir).find((f) => /^(licen[sc]e|copying|ofl)/i.test(f)) : undefined;
  texts.push(`${"=".repeat(72)}\n${id}\nLicence: ${entry.license ?? "UNKNOWN"}\n\n${file ? readFileSync(path.join(dir, file), "utf8").trim() : "(licence text not included in the package)"}`);
}

list.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/licenses.json", JSON.stringify(list, null, 1));
writeFileSync("public/licenses.txt", texts.join("\n\n"));

const counts = new Map<string, number>();
for (const p of list) counts.set(p.license, (counts.get(p.license) ?? 0) + 1);
console.log(`${list.length} packages`, Object.fromEntries(counts));
if (missing.length) console.warn("No licence declared:", missing.join(", "));
