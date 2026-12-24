import { afterEach, expect, it, vi } from "vitest";
import { env } from "@/server/env";

afterEach(() => vi.unstubAllEnvs());

function links(coffee: string, paypal: string) {
  vi.stubEnv("DONATION_URL", coffee);
  vi.stubEnv("PAYPAL_URL", paypal);
  return env.donations.map((d) => d.href);
}

it("shows one link for each service that is set", () => {
  expect(links("", "")).toEqual([]);
  expect(links("", "https://paypal.me/someone")).toEqual(["https://paypal.me/someone"]);
  expect(links("https://buymeacoffee.com/someone", "https://www.paypal.com/paypalme/someone")).toHaveLength(2);
  expect(links("", "https://www.paypal.com/donate/?hosted_button_id=ABC")).toHaveLength(1);
});

it("refuses links to anywhere else", () => {
  for (const bad of ["paypal.me/someone", "http://paypal.me/someone", "https://paypal.me/", "https://paypal.me.example.com/someone", "https://www.paypal.com/signin", "https://example.com/paypal.me/someone", "javascript:alert(1)"])
    expect(links(bad, bad), bad).toEqual([]);
});