"use client";

import { useEffect, useRef } from "react";
import { formatNzDateTime } from "@/lib/nz";
import { ArrowRightIcon, CheckIcon, ShieldIcon } from "./icons";

export type RegistrationReceipt = {
  reference: string;
  submittedAt: string;
};

export function SuccessPanel({
  receipt,
  onReset,
}: {
  receipt: RegistrationReceipt;
  onReset: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const submittedAt = formatNzDateTime(receipt.submittedAt);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="animate-rise relative overflow-hidden rounded-[24px] border border-white bg-white shadow-card ring-1 ring-navy/[0.04]">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent" />
      <div className="grid min-h-[440px] lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col justify-center px-6 py-8 sm:px-9 lg:px-11">
          <div className="mb-5 flex size-12 items-center justify-center rounded-full bg-success/[0.09] text-success ring-1 ring-success/15">
            <CheckIcon size={22} strokeWidth={2.4} />
          </div>

          <p className="mb-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-deep">
            Registration received
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="max-w-md text-[26px] font-extrabold leading-[1.12] tracking-[-0.035em] text-navy outline-none sm:text-[31px]"
          >
            Thank you — your registration is in.
          </h2>
          <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-muted">
            Thank you! Your business information has been submitted
            successfully. We will review your details and get back to you
            shortly.
          </p>

          <div className="mt-6 grid gap-3 rounded-xl border border-line bg-mist/55 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/65">
                Reference
              </p>
              <p className="mt-1 font-mono text-[13px] font-bold tracking-wide text-navy">
                {receipt.reference}
              </p>
            </div>
            <div>
              <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/65">
                Submitted · NZ time
              </p>
              <p className="mt-1 text-[11.5px] font-semibold leading-5 text-ink">
                {submittedAt}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-[12px] font-bold text-navy transition hover:border-cyan/40 hover:bg-cyan-soft/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-cyan/25 sm:w-auto"
          >
            Submit another registration
            <ArrowRightIcon size={15} />
          </button>

          <p className="mt-4 flex items-start gap-1.5 text-[9px] leading-4 text-muted/65">
            <ShieldIcon size={12} className="mt-px shrink-0 text-cyan-deep" />
            Keep your reference handy if you need to follow up. Your files stay
            private and are only accessible to our team.
          </p>
        </div>

        <aside className="relative hidden flex-col justify-center overflow-hidden bg-navy px-8 py-10 text-white lg:flex">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 size-64 rounded-full bg-cyan/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -left-16 size-56 rounded-full bg-cyan/10 blur-2xl"
          />
          <p className="relative text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300">
            What happens next
          </p>
          <ol className="relative mt-5 space-y-5">
            {[
              {
                title: "We review your business",
                body: "Our team reads your details, services and documents.",
              },
              {
                title: "We check your domain",
                body: "We confirm availability of the domain name you prefer.",
              },
              {
                title: "We get in touch",
                body: "We contact you on the number or email you gave us.",
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-cyan/30 bg-cyan/10 text-[9px] font-bold text-cyan-200">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[11.5px] font-bold leading-4 text-white">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-4 text-white/55">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="relative mt-8 border-t border-white/10 pt-5">
            <p className="text-[9.5px] leading-4 text-white/45">
              No domain has been purchased or registered. Nothing is charged at
              this stage.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
