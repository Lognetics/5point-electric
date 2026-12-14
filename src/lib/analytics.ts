// Google Ads and GA4 conversion tracking. The Google tag always loads with the 5Points Ads
// account; each conversion only fires once its label is set as a Vercel environment variable.
//
//   NEXT_PUBLIC_GOOGLE_ADS_ID         optional override of the default AW-17136017888
//   NEXT_PUBLIC_GA4_ID                G-XXXXXXXXXX (optional, Google Analytics 4)
//   NEXT_PUBLIC_ADS_LABEL_WHATSAPP    conversion label for WhatsApp clicks
//   NEXT_PUBLIC_ADS_LABEL_LEAD_FORM   conversion label for the quote popup
//   NEXT_PUBLIC_ADS_LABEL_ENQUIRY     conversion label for the contact / quote / product forms
//   NEXT_PUBLIC_ADS_LABEL_CALL        conversion label for phone number taps

// IDs are written into an inline script, so keep only the characters Google IDs use.
const clean = (v?: string) => (v ?? "").replace(/[^A-Za-z0-9_-]/g, "");
// The 5Points Google Ads account. An env var can override it.
export const ADS_ID = clean(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID) || "AW-17136017888";
export const GA4_ID = clean(process.env.NEXT_PUBLIC_GA4_ID);

export type Conversion = "whatsapp" | "lead_form" | "enquiry" | "call";

const LABELS: Record<Conversion, string | undefined> = {
  whatsapp: clean(process.env.NEXT_PUBLIC_ADS_LABEL_WHATSAPP),
  lead_form: clean(process.env.NEXT_PUBLIC_ADS_LABEL_LEAD_FORM),
  enquiry: clean(process.env.NEXT_PUBLIC_ADS_LABEL_ENQUIRY),
  call: clean(process.env.NEXT_PUBLIC_ADS_LABEL_CALL),
};

// GA4 recommended event names, so they can also be imported into Google Ads as conversions.
const GA4_EVENTS: Record<Conversion, string> = {
  whatsapp: "contact_whatsapp",
  lead_form: "generate_lead",
  enquiry: "generate_lead",
  call: "contact_call",
};

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

/** Puts a phone number in the +234… form Google expects for enhanced conversions. */
function e164(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (phone.trim().startsWith("+")) return `+${digits}`;
  if (digits.startsWith("234")) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+234${digits.slice(1)}`;
  return "";
}

export type LeadContact = { phone?: string; email?: string };

/**
 * Reports a conversion to Google Ads (and GA4 if set up). Safe to call anywhere.
 * With contact details, Google hashes them for enhanced conversions, so leads match ad
 * clicks better (switch on in Google Ads > Goals > Settings > Enhanced conversions).
 */
export function trackConversion(kind: Conversion, details: Record<string, string> = {}, contact: LeadContact = {}) {
  if (typeof window === "undefined" || !window.gtag) return;
  const phone = e164(contact.phone ?? "");
  const email = (contact.email ?? "").trim().toLowerCase();
  if (phone || email) {
    window.gtag("set", "user_data", { ...(phone && { phone_number: phone }), ...(email && { email }) });
  }
  const label = LABELS[kind];
  if (ADS_ID && label) window.gtag("event", "conversion", { send_to: `${ADS_ID}/${label}`, ...details });
  if (GA4_ID) window.gtag("event", GA4_EVENTS[kind], { method: kind, ...details });
}

const CLICK_KEY = "5p-ad-click";

/** Remembers that the visit came from a Google ad (gclid / UTM tags) for the rest of the session. */
export function rememberAdClick() {
  try {
    const params = new URLSearchParams(window.location.search);
    const gclid = params.get("gclid") || params.get("gbraid") || params.get("wbraid");
    const campaign = params.get("utm_campaign");
    if (gclid || campaign) {
      sessionStorage.setItem(CLICK_KEY, JSON.stringify({ ad: Boolean(gclid), campaign: campaign ?? "" }));
    }
  } catch {}
}

/** A short line for enquiry messages, so the team can see which leads came from ads. */
export function adSourceNote() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CLICK_KEY) || "null") as { ad: boolean; campaign: string } | null;
    if (!saved) return "";
    return saved.campaign ? `Source: ${saved.ad ? "Google Ads" : "Campaign"} (${saved.campaign})` : "Source: Google Ads";
  } catch {
    return "";
  }
}
