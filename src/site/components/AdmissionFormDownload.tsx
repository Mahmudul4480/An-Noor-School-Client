import { Download, FileText, Mail, Phone } from 'lucide-react';
import { admission, phoneDisplay, site } from '../content';

/** The admission form is a printable PDF. There is no online form on this site. */
export function AdmissionFormDownload({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy to-navy-deep text-sun shadow-[0_8px_18px_rgba(20,21,63,0.22)]">
          <FileText size={26} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-lg font-semibold text-navy-deep">Admission Form 2027</p>
          <p className="text-sm font-semibold text-navy/70">{admission.formMeta}</p>
        </div>
      </div>
      <p className="text-base leading-relaxed text-navy-deep/85">{admission.formText}</p>
      <a
        href={site.admissionFormPdf}
        download="An-Noor-Admission-Form-2027.pdf"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange to-sun px-6 py-3 text-center text-base font-bold text-navy-deep shadow-[0_10px_22px_rgba(247,147,30,0.32)] transition-transform hover:-translate-y-0.5 sm:w-fit"
      >
        <Download size={20} aria-hidden="true" />
        {admission.formCta}
      </a>
      {!compact && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-navy-deep/75">
          <span className="font-semibold text-navy-deep">Questions?</span>
          <a href={`tel:${site.phoneTel}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-navy">
            <Phone size={15} aria-hidden="true" />
            {phoneDisplay()}
          </a>
          <a href={`mailto:${site.email}`} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 break-all font-semibold text-navy">
            <Mail size={15} aria-hidden="true" />
            {site.email}
          </a>
        </p>
      )}
    </div>
  );
}
