import { RegistrationForm } from "@/components/registration-form";
import {
  ClockIcon,
  DropletIcon,
  ShieldIcon,
  UploadIcon,
} from "@/components/icons";

export default function HomePage() {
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

      <header className="relative z-10 mx-auto flex w-full max-w-[960px] items-center justify-between px-4 py-4 sm:px-6 lg:py-5">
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
              Plumber registration
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <span className="hidden items-center gap-1.5 text-[9.5px] font-semibold text-muted sm:flex">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            Registrations open
          </span>
          <span className="hidden h-3.5 w-px bg-line md:block" />
          <span className="hidden text-[9.5px] font-medium text-muted md:block">
            NZ-wide · All regions
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-2.5 py-1.5 text-[9px] font-bold text-navy/70 shadow-sm backdrop-blur-sm">
            <ShieldIcon size={11} className="text-cyan-deep" />
            Secure form
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[960px] flex-1 px-4 pb-8 sm:px-6">
        <div className="px-0.5 pb-5 pt-2">
          <div className="mb-2 flex items-center gap-2.5 text-[8.5px] font-bold uppercase tracking-[0.2em] text-cyan-deep">
            <span className="h-px w-6 bg-cyan" />
            New Zealand · Plumber business registration
          </div>
          <h1 className="max-w-2xl text-[28px] font-extrabold leading-[1.06] tracking-[-0.038em] text-navy sm:text-[33px]">
            Register your plumbing business.
          </h1>
          <p className="mt-2 max-w-[600px] text-[12.5px] leading-5 text-muted">
            Share your business details, the services you offer and any supporting
            documents. Our team will review everything and contact you to discuss
            next steps.
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[9.5px] font-semibold text-muted/85">
            <span className="flex items-center gap-1.5">
              <ClockIcon size={12} className="text-cyan-deep" />
              Takes about 5 minutes
            </span>
            <span className="flex items-center gap-1.5">
              <UploadIcon size={12} className="text-cyan-deep" />
              Attach multiple documents
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldIcon size={12} className="text-cyan-deep" />
              Kept private &amp; confidential
            </span>
          </div>
        </div>

        <RegistrationForm />
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[960px] flex-col items-center justify-between gap-1.5 px-4 pb-5 pt-1 text-center text-[8.5px] text-muted/65 sm:flex-row sm:px-6 sm:text-left">
        <p>
          © {year} NZ Plumber. Plumber registrations are handled in confidence by
          our team.
        </p>
        <p>Dates &amp; times are shown in New Zealand time (NZST/NZDT).</p>
      </footer>
    </div>
  );
}
