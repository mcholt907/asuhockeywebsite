// Keeps page and component CSS on the scales in src/styles/tokens.css.
// The rules are explained in docs/plans/2026-12-26-design-system.md.
const fs = require("fs");
const path = require("path");

const src = path.resolve(__dirname, "../..");
const exempt = new Set(["styles/tokens.css", "styles/fonts.css"]);

const files = fs
  .readdirSync(src, { recursive: true })
  .map((file) => String(file).split(path.sep).join("/"))
  .filter((file) => file.endsWith(".css") && !exempt.has(file));

// Every "property: value" pair outside comments, with its line number
function declarations(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );
  return [...text.matchAll(/(?<=[{;]\s*)([\w-]+)\s*:\s*([^;{}]+);/g)].map(
    ({ 1: property, 2: value, index }) => ({
      property,
      value: value.replace(/\s+/g, " ").trim(),
      line: text.slice(0, index).split("\n").length,
    }),
  );
}

const spacingToken =
  /var\(--(space-\d+|gutter|page-margin|card-padding|section-gap|tab-bar-height)\)|env\([\w-]+\)/g;
const only = (pattern) => (value) =>
  value.split(" ").every((part) => pattern.test(part));

const rules = [
  {
    name: "spacing uses the --space scale",
    property: /^(padding|margin|gap|row-gap|column-gap)(-|$)/,
    valid: (value, line) => {
      // Tokens may be combined in calc() or max(); no other length is allowed.
      const rest = value.replace(spacingToken, "");
      // 2px separates chart marks; 3.5rem mirrors the Schedule date column.
      if (/^2px$/.test(value)) return true;
      return !/\d(px|rem|em|%|vw|vh|ch)\b/.test(rest.replace("3.5rem", ""));
    },
  },
  {
    name: "text uses a --type style",
    property: /^font$/,
    valid: (value) => /^(var\(--type-[\w-]+\)|inherit)$/.test(value),
  },
  {
    name: "font size, line height and tracking come from the text style",
    property:
      /^(font-size|line-height|letter-spacing|text-transform|font-style|font-family)$/,
    valid: () => false,
  },
  {
    name: "weights use --weight tokens",
    property: /^font-weight$/,
    valid: (value) => /^var\(--weight-\w+\)$/.test(value),
  },
  {
    name: "corners use the --radius scale",
    property: /^border(-\w+)*-radius$/,
    valid: only(/^(var\(--radius-\w+\)|0)$/),
  },
  {
    name: "shadows use --shadow-float",
    property: /^box-shadow$/,
    valid: (value) => /^(var\(--shadow-float\)|none)$/.test(value),
  },
  {
    name: "colors use tokens",
    property: /./,
    valid: (value) => !/#[\da-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(/i.test(value),
  },
];

test("finds the site's stylesheets", () => {
  expect(files).toEqual(expect.arrayContaining(["App.css", "pages/Home.css"]));
});

describe.each(files)("%s", (file) => {
  const css = fs.readFileSync(path.join(src, file), "utf8");

  test.each(rules)("$name", ({ property, valid }) => {
    const problems = declarations(css)
      .filter((d) => property.test(d.property) && !valid(d.value))
      .map((d) => `${file}:${d.line} ${d.property}: ${d.value}`);
    expect(problems).toEqual([]);
  });

  test("layout changes only at 600, 840 and 1200px", () => {
    const widths = [...css.matchAll(/@media[^{]*\b(?:width|height)\b[^{]*/g)]
      .flatMap(([query]) => query.match(/[\d.]+\w+/g) || [])
      .filter((width) => !["600px", "840px", "1200px"].includes(width));
    expect(widths).toEqual([]);
  });

  test("every token it uses is defined", () => {
    const tokens = fs.readFileSync(path.join(src, "styles/tokens.css"), "utf8");
    const missing = [...css.matchAll(/var\((--[\w-]+)/g)]
      .map(([, name]) => name)
      .filter((name) => !tokens.includes(`${name}:`));
    expect(missing).toEqual([]);
  });
});
