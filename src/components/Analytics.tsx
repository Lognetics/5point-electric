"use client";

import Script from "next/script";
import { useEffect } from "react";
import { ADS_ID, GA4_ID, rememberAdClick, trackConversion } from "@/lib/analytics";

const WHATSAPP = /(^https?:\/\/)?(wa\.link|wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i;

/**
 * Loads the Google tag once IDs are configured, and turns every WhatsApp link and phone
 * number on the site into a tracked conversion without touching each button.
 */
export function Analytics() {
  const primary = ADS_ID || GA4_ID;

  useEffect(() => {
    rememberAdClick();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      if (WHATSAPP.test(href)) trackConversion("whatsapp", { link_text: link.textContent?.trim().slice(0, 60) ?? "" });
      else if (href.startsWith("tel:")) trackConversion("call");
    };
    // Capture phase, so it still counts when a link opens WhatsApp in a new tab.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!primary) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${primary}`} strategy="afterInteractive" />
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());${
          ADS_ID ? `gtag('config','${ADS_ID}',{allow_enhanced_conversions:true});` : ""
        }${GA4_ID ? `gtag('config','${GA4_ID}');` : ""}`}
      </Script>
    </>
  );
}
