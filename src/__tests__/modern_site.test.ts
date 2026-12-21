import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
const read=(p:string)=>readFileSync(p,"utf8");
describe("modern site pass",()=>{
 it("request pilot is split-screen, honest, no 60-second claim",()=>{
  const s=read("src/pages/Onboard.tsx");
  expect(s).toContain("Request pilot access for your clinic");
  expect(s).toContain("No live-patient pilot is running yet");
  expect(s).toContain("lg:grid-cols");
  expect(s).not.toContain("60 seconds");
 });
 it("contact uses lucide icons, no emoji icons",()=>{
  const s=read("src/pages/Contact.tsx");
  expect(s).toContain("Handshake");
  expect(s).not.toContain("🤝");
 });
 it("shared modern shell utilities exist and are used",()=>{
  expect(read("src/index.css")).toContain(".page-hero");
  expect(read("src/components/Navbar.tsx")).toContain("rounded-full");
  expect(read("src/pages/NotFound.tsx")).toContain("modern-card");
 });
 it("hero is a clean flat product card, no 3D chips/orbs/grid",()=>{
  const css=read("src/index.css"), idx=read("src/pages/Index.tsx");
  expect(css).toContain(".hero-product-card");
  expect(idx).toContain("hero-product-card");
  expect(idx).toContain("Synthetic preview");
  for (const banned of ["hero-3d","Red flag flagged","hero-float","translateZ","perspective"]) {
    expect(css).not.toContain(banned);
    expect(idx).not.toContain(banned);
  }
  expect(idx).not.toMatch(/from ["\']three["\']|webgl|<canvas/i);
 });
});

