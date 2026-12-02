// Injects theme-aware contrast for the Allure timeline slider labels.

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const root = process.argv[2];
if (!root) {
  console.error(
    "Usage: node utils/scripts/inject-allure-timeline-theme.mjs <report-directory>",
  );
  process.exit(1);
}

const CSS = `/* Allure Timeline duration selection text: theme-aware contrast. */
:root[data-theme="dark"] .timeline__slider_text,
:root[data-theme="dark"] .timeline__slider text {
  fill: #ffffff;
}

:root:not([data-theme="dark"]) .timeline__slider_text,
:root:not([data-theme="dark"]) .timeline__slider text {
  fill: #111827;
}
`;

async function findDirectories(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    if (
      entry.isDirectory() &&
      entry.name !== ".git" &&
      entry.name !== "node_modules"
    ) {
      const child = join(dir, entry.name);
      found.push(child);
      found.push(...(await findDirectories(child)));
    }
  }
  return found;
}

async function inject(indexPath) {
  let html = await readFile(indexPath, "utf8");
  if (html.includes("allure-timeline-theme.css")) return false;

  // Allure's own asset folder is where the generated index.html already looks
  // for stylesheets, but its name is Allure's call, not ours, so the folder is
  // created rather than assumed.
  const dir = dirname(indexPath);
  await mkdir(join(dir, "assets"), { recursive: true });
  await writeFile(join(dir, "assets", "allure-timeline-theme.css"), CSS);
  const link =
    '    <link rel="stylesheet" href="assets/allure-timeline-theme.css">\n';

  if (html.includes("<!-- allure-core-head:start -->")) {
    html = html.replace(
      "<!-- allure-core-head:start -->",
      `<!-- allure-core-head:start -->\n${link}`,
    );
  } else if (html.includes("<title>Allure Report</title>")) {
    html = html.replace(
      "<title>Allure Report</title>",
      `<title>Allure Report</title>\n${link}`,
    );
  } else {
    html = html.replace("</head>", `${link}</head>`);
  }

  await writeFile(indexPath, html);
  return true;
}

const dirs = [root, ...(await findDirectories(root))];
let changed = 0;
for (const dir of dirs) {
  try {
    if (await inject(join(dir, "index.html"))) changed++;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
console.log(
  `Injected theme-aware Allure timeline contrast into ${changed} report index files.`,
);
