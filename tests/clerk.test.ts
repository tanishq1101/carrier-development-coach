import { expect, it } from "vitest";
import { clerkHost } from "@/lib/clerk";

const key = (kind: string, host: string) => `pk_${kind}_${btoa(`${host}$`)}`;

it("finds Clerk's address in the key, which the security headers have to allow", () => {
  expect(clerkHost(key("test", "whole-marten-1.clerk.accounts.dev"))).toBe("whole-marten-1.clerk.accounts.dev");
  expect(clerkHost(key("live", "clerk.example.com"))).toBe("clerk.example.com");
});

it("refuses anything that isn't an address", () => {
  expect(clerkHost("")).toBeNull();
  expect(clerkHost("sk_live_abc")).toBeNull();
  expect(clerkHost(key("live", "evil.com; script-src *"))).toBeNull();
});
