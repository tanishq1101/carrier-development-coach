import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { auditResume } from "@/server/engines/ats";
import { parseResume } from "@/server/engines/resume-parser";
import { extractResume } from "@/server/services/extract";

const read = async (name: string) => {
  const { text, layout } = await extractResume({ name, bytes: new Uint8Array(readFileSync(`tests/fixtures/${name}`)) });
  return { text, layout, resume: parseResume(text, layout, new Date("2026-06-01")) };
};

describe.each(["one-column.pdf", "two-column.pdf", "resume.docx"])("%s", (name) => {
  it("keeps contact details, jobs, bullets and skills apart", async () => {
    const { resume } = await read(name);
    expect(resume.contact).toMatchObject({ name: "Asha Verma", email: "asha.verma@example.com" });
    expect(resume.contact.phone).toMatch(/98765/);
    expect(resume.experience[0]).toMatchObject({ title: "Frontend Developer", org: "Lumen Labs" });
    expect(resume.experience[0].bullets).toHaveLength(2);
    expect(resume.experience[0].bullets[0]).toMatch(/^Rebuilt the checkout in React and TypeScript.*monthly users$/);
    if (name.endsWith("pdf")) expect(resume.experience[1]).toMatchObject({ title: "Web Intern", org: "Orbit Media", bullets: { length: 2 } });
    expect(resume.education[0].school).toMatch(/Delhi Technological University/);
    expect(resume.skills.map((s) => s.name)).toEqual(expect.arrayContaining(["React", "TypeScript", "Git"]));
  });
});

describe("layout", () => {
  it("notices columns and takes points for them", async () => {
    const one = await read("one-column.pdf");
    const two = await read("two-column.pdf");
    expect(one.layout.columns).toBe(1);
    expect(two.layout.columns).toBe(2);
    const format = (r: typeof one) => auditResume(r.resume, r.text, "Frontend Developer").checks.find((c) => c.id === "format")!.points;
    expect(format(two)).toBeLessThan(format(one));
  });
  it("scores a scan at zero and says why", async () => {
    const scan = await read("scanned.pdf");
    expect(auditResume(scan.resume, scan.text, null)).toMatchObject({ score: 0, verdict: "Reject", issues: [{ severity: "critical" }] });
  });
  it("refuses a renamed file and an unknown type", async () => {
    const bytes = new TextEncoder().encode("not really a pdf");
    await expect(extractResume({ name: "x.pdf", bytes })).rejects.toThrow();
    await expect(extractResume({ name: "x.exe", bytes })).rejects.toThrow(/PDF/);
  });
  it("refuses a small Word file that unpacks to something enormous", async () => {
    const packed = deflateRawSync(Buffer.alloc(80 * 1024 * 1024));
    const name = Buffer.from("word/document.xml");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(10, 24); // claims to be ten bytes
    central.writeUInt16LE(name.length, 28);
    const bytes = new Uint8Array(Buffer.concat([local, name, packed, central, name]));
    expect(bytes.length).toBeLessThan(200_000);
    await expect(extractResume({ name: "cv.docx", bytes })).rejects.toThrow(/too large once opened/);
  });
});
