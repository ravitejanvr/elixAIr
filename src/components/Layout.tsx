import { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import TrustBar from "./TrustBar";
import CookieConsentBanner from "./CookieConsentBanner";

const Layout = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen flex flex-col">
    <Navbar />
    <div className="pt-[68px]">
      <TrustBar />
    </div>
    <main className="flex-1">{children}</main>
    <Footer />
    <CookieConsentBanner />
  </div>
);

export default Layout;
