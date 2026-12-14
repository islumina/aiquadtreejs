import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const packageRoot = new URL("../", import.meta.url);
const manifest: { files: string[]; homepage: string } = JSON.parse(
  readFileSync(new URL("package.json", packageRoot), "utf8"),
);
const repository = new URL(manifest.homepage);
repository.hash = "";

it.each(["README.md", "README_ZHTW.md", "llms.txt"])(
  "%s links to project documents available to package readers",
  (index) => {
    const contents = readFileSync(new URL(index, packageRoot), "utf8");
    const targets = contents.split("\n").flatMap((line) => {
      const markdownLink = line.match(/\]\(([^)]+)\)/)?.[1];
      if (markdownLink) return [markdownLink];
      const plainLink = index === "llms.txt" && line.match(/^- .+?: (\S+)$/)?.[1];
      return plainLink ? [plainLink] : [];
    });

    const unresolved = ["STABILITY.md", "REVIEW.md", "CHANGELOG.md"].filter((file) => {
      if (!existsSync(new URL(file, packageRoot))) return true;
      const inPackage = manifest.files.includes(file) && targets.includes(file);
      const inRepository = targets.includes(`${repository.href}/blob/main/${file}`);
      return !inPackage && !inRepository;
    });
    expect(unresolved).toEqual([]);
  },
);
