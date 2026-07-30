import fs from "fs";
import path from "path";

const SCHEMA_DIR = path.join(process.cwd(), "src", "schema");

export function loadTypeDefs(): string {
  return fs
    .readdirSync(SCHEMA_DIR)
    .filter((fileName) => fileName.endsWith(".graphql"))
    .sort()
    .map((fileName) =>
      fs.readFileSync(path.join(SCHEMA_DIR, fileName), { encoding: "utf-8" }),
    )
    .join("\n");
}

