"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import { SERVICES } from "@/lib/taxonomy";
import { adSourceNote, trackConversion } from "@/lib/analytics";
import { pauseScroll } from "./SmoothScroll";
import { WhatsAppIcon } from "./WhatsAppIcon";

const SEEN_KEY = "5p-lead";
const DELAY_MS = 5000;

type Values = { name: string; location: string; phone: string; service: string; info: string };
const EMPTY: Values = { name: "", location: "", phone: "", service: "", info: "" };

function validate(v: Values) {
  const errors: Partial<Record<keyof Values, string>> = {};
  if (!v.name.trim()) errors.name = "Please enter your name.";
  if (!v.location.trim()) errors.location = "Please enter your location.";
  if (v.phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a phone number we can reach you on.";
  if (!v.service) errors.service = "Please choose a service.";
  return errors;
}

/**
 * Enquiry popup that opens 5 seconds into a visit, once per visit.
 * Sending opens WhatsApp with the details already typed out, ready for the visitor to send.
 */
export function LeadPopup({ number, link }: { number: string; link: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [sent, setSent] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {}
    let timer = window.setTimeout(function tryOpen() {
      const el = dialog.current;
      if (!el || el.open) return;
      // Wait while the logo intro or another popup is on screen.
      if (document.documentElement.classList.contains("intro-on") || document.querySelector("dialog[open]")) {
        timer = window.setTimeout(tryOpen, 1000);
        return;
      }
      const active = document.activeElement;
      returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
      el.showModal();
      pauseScroll(true);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => dialog.current?.close();

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`lead-${first}`)?.focus();
      return;
    }
    const message = [
      "Hello 5Points, I would like to make an enquiry.",
      "",
      `Name: ${values.name.trim()}`,
      `Location: ${values.location.trim()}`,
      `Phone Number: ${values.phone.trim()}`,
      `Service of Interest: ${values.service}`,
      ...(values.info.trim() ? [`Additional Information: ${values.info.trim()}`] : []),
      ...(adSourceNote() ? ["", adSourceNote()] : []),
    ].join("\n");
    trackConversion("lead_form", { service: values.service }, { phone: values.phone });
    const url = `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
    // "noopener" would make window.open return null, so detach the new tab by hand instead.
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    else window.location.href = url;
    setSent(true);
  };

  const field = (key: keyof Values) => ({
    id: `lead-${key}`,
    name: key,
    value: values[key],
    onChange: set(key),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `lead-${key}-error` : undefined,
  });

  const error = (key: keyof Values) =>
    errors[key] && (
      <p id={`lead-${key}-error`} className="mt-1.5 text-[0.7rem] text-[#B42D24]">
        {errors[key]}
      </p>
    );

  return (
    <dialog
      ref={dialog}
      aria-labelledby="lead-title"
      data-lenis-prevent=""
      onClose={() => {
        pauseScroll(false);
        if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
        else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="promo-dialog m-auto max-h-[94svh] w-[min(94vw,38rem)] overflow-y-auto overscroll-contain rounded-[18px] bg-paper p-0 text-ink shadow-[0_40px_120px_-20px_rgba(0,0,0,0.7)]"
    >
      <div className="relative overflow-hidden bg-ink px-6 pt-7 pb-6 text-white sm:px-8 sm:pt-8">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-green/30 blur-[70px]" />
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X size={18} />
        </button>
        <p className="label relative text-leaf">Get a free quote</p>
        <h2 id="lead-title" className="relative mt-3 max-w-[20ch] text-[1.45rem] leading-[1.15] font-medium tracking-[-0.025em] sm:text-[1.7rem]">
          Tell us what you need, and we&apos;ll get back to you.
        </h2>
        <p className="relative mt-3 text-[0.775rem] text-white/65">
          Fill in your details and they&apos;ll open in WhatsApp, ready to send to our team.
        </p>
      </div>

      {sent ? (
        <div className="px-6 py-10 text-center sm:px-8">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white">
            <Check size={26} />
          </span>
          <h3 className="mt-5 text-[1.2rem] font-medium">WhatsApp is opening with your details</h3>
          <p className="mx-auto mt-2 max-w-sm text-[0.775rem] text-stone">
            Press send in WhatsApp and our team will reply. If it didn&apos;t open, use the button below.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="btn !justify-center gap-2.5 bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                <WhatsAppIcon size={18} /> Open WhatsApp
              </a>
            )}
            <button type="button" onClick={close} className="btn btn-outline !justify-center">Close</button>
          </div>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="px-6 pt-6 pb-7 sm:px-8 sm:pb-8">
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-name" className="field-label">Name</label>
              <input {...field("name")} type="text" autoComplete="name" className="field" />
              {error("name")}
            </div>
            <div>
              <label htmlFor="lead-phone" className="field-label">Phone Number</label>
              <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" className="field" />
              {error("phone")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lead-location" className="field-label">Location</label>
              <input {...field("location")} type="text" autoComplete="address-level2" placeholder="City or area, e.g. Abuja" className="field" />
              {error("location")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lead-service" className="field-label">Service of Interest</label>
              <select {...field("service")} className="field">
                <option value="" disabled>Choose a service</option>
                {SERVICES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {error("service")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="lead-info" className="field-label">
                Additional Information <span className="font-normal text-stone">(optional)</span>
              </label>
              <textarea {...field("info")} rows={3} className="field resize-none" />
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="submit" className="btn !justify-center gap-2.5 bg-[#25D366] text-white hover:bg-[#1ebe5b] sm:flex-1">
              <WhatsAppIcon size={19} /> Send on WhatsApp
            </button>
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-outline !justify-center gap-2.5 sm:flex-1">
                <WhatsAppIcon size={18} className="text-[#25D366]" /> Chat with us directly
              </a>
            )}
          </div>
          <button type="button" onClick={close} className="mx-auto mt-4 block text-[0.7rem] text-stone underline underline-offset-4 hover:text-ink">
            No thanks
          </button>
        </form>
      )}
    </dialog>
  );
}
