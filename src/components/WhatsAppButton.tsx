import { getSettings } from "@/lib/content";
import { whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "./WhatsAppIcon";

/** Floating WhatsApp button on every page. Hidden until a WhatsApp link or number is set in the CMS. */
export function WhatsAppButton() {
  const href = whatsappLink(getSettings());
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with 5Points on WhatsApp"
      className="group fixed right-4 bottom-4 z-40 flex h-14 items-center gap-2 rounded-full bg-[#25D366] pr-4 pl-3.5 text-white shadow-xl shadow-ink/30 transition-transform duration-300 hover:scale-105 sm:right-5 sm:bottom-5"
    >
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#25D366]/40 [animation-duration:2.4s] motion-reduce:hidden" aria-hidden="true" />
      <WhatsAppIcon size={28} />
      <span className="text-[0.8rem] font-medium">Chat with us</span>
    </a>
  );
}
