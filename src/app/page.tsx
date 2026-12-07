import { EnquiryForm } from "@/components/enquiry-form";
import { ClockIcon, DropletIcon, ShieldIcon } from "@/components/icons";
import { getNzDateString } from "@/lib/nz";

// The minimum preferred date is computed per request in NZ local time.
export const dynamic = "force-dynamic";

export default function HomePage() {
  const minDate = getNzDateString();
  const year = new Date().getFullYear();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#f3f7fa]">
      {/* Background: subtle blueprint grid and soft light. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-blueprint absolute inset-0" />
        <div className="absolute -left-52 -top-64 size-[620px] rounded-full bg-cyan/[0.07] blur-3xl" />
        <div className="absolute -right-40 top-40 size-[460px] rounded-full bg-navy/[0.045] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/40 to-transparent" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[1360px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
        <div className="flex items-center gap-3">
          <span className="relative grid size-10 place-items-center rounded-[13px] bg-navy text-white shadow-[0_8px_18px_-10px_rgba(10,34,57,0.8)]">
            <DropletIcon size={22} />
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-[#f3f7fa] bg-cyan" />
          </span>
          <div>
            <p className="text-[15px] font-extrabold leading-none tracking-[-0.03em] text-navy">
              NZ Plumber
            </p>
            <p className="mt-1 text-[7.5px] font-bold uppercase leading-none tracking-[0.18em] text-muted/70">
              Licensed plumbing &amp; gas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <span className="hidden items-center gap-1.5 text-[9.5px] font-semibold text-muted sm:flex">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            Accepting new enquiries
          </span>
          <span className="hidden h-3.5 w-px bg-line md:block" />
          <span className="hidden text-[9.5px] font-medium text-muted md:block">
            NZ-wide · Mon–Sat, 7am–6pm
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-2.5 py-1.5 text-[9px] font-bold text-navy/70 shadow-sm backdrop-blur-sm">
            <ShieldIcon size={11} className="text-cyan-deep" />
            Secure form
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col px-4 pb-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-col justify-between gap-3 pt-1 lg:mb-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2.5 text-[8.5px] font-bold uppercase tracking-[0.2em] text-cyan-deep">
              <span className="h-px w-6 bg-cyan" />
              New Zealand · Customer request form
            </div>
            <h1 className="max-w-2xl text-[28px] font-extrabold leading-[1.06] tracking-[-0.038em] text-navy sm:text-[33px]">
              Tell us what needs fixing.
            </h1>
            <p className="mt-1.5 max-w-[560px] text-[12px] leading-5 text-muted">
              Share a few details and photos of the job. A licensed plumber will
              review your request and get back to you within one business day.
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-5 rounded-2xl border border-white/80 bg-white/55 px-4 py-2.5 shadow-[0_8px_30px_-20px_rgba(10,34,57,0.4)] backdrop-blur-sm lg:flex">
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-cyan-soft text-cyan-deep">
                <ClockIcon size={13} />
              </span>
              <div>
                <p className="text-[9.5px] font-bold leading-4 text-navy">
                  Reply within 1 business day
                </p>
                <p className="text-[8px] leading-3 text-muted/70">
                  Monday to Saturday
                </p>
              </div>
            </div>
            <span className="h-6 w-px bg-line" />
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-cyan-soft text-cyan-deep">
                <ShieldIcon size={13} />
              </span>
              <div>
                <p className="text-[9.5px] font-bold leading-4 text-navy">
                  Licensed &amp; insured
                </p>
                <p className="text-[8px] leading-3 text-muted/70">
                  New Zealand tradespeople
                </p>
              </div>
            </div>
          </div>
        </div>

        <EnquiryForm minDate={minDate} />
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-col items-center justify-between gap-1.5 px-4 pb-4 pt-1 text-center text-[8.5px] text-muted/65 sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p>
          © {year} NZ Plumber. Enquiries are handled in confidence by our
          licensed team.
        </p>
        <p>All dates &amp; times are shown in New Zealand time (NZST/NZDT).</p>
      </footer>
    </div>
  );
}
