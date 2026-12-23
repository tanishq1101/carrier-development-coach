import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Until a page's script has loaded, the browser submits a form by itself, and without a method it puts
// every field in the address, passwords included. Forms with a function as their action are held by React.
it("no form can put what was typed into the web address", () => {
  const forms = globSync("src/**/*.tsx").flatMap((file) => readFileSync(file, "utf8").split("<form").slice(1).map((f) => ({ file, head: f.slice(0, 400) })));
  expect(forms.length).toBeGreaterThan(10);
  expect(forms.filter((f) => !/^\s+(ref=\{\w+\}\s+)?(method="post"|action=\{\()/.test(f.head)).map((f) => f.file)).toEqual([]);
});
