import { LegalLink } from './LegalView';

interface FooterProps {
  onNavigateAbout: () => void;
  onNavigateProfile: () => void;
}

/** Simple, calm editorial footer. */
export function Footer({ onNavigateAbout, onNavigateProfile }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border)] mt-auto">
      <div className="max-w-[1040px] mx-auto px-5 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13.5px] text-[var(--muted)]">
        <p className="m-0">
          Learn — calm, interactive lessons built from first principles.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:shrink-0">
          <button
            type="button"
            onClick={onNavigateAbout}
            className="learn-focus hover:text-[var(--fg)] cursor-pointer transition-colors"
          >
            About
          </button>
          <button
            type="button"
            onClick={onNavigateProfile}
            className="learn-focus hover:text-[var(--fg)] cursor-pointer transition-colors"
          >
            Profile
          </button>
          <LegalLink
            kind="privacy"
            className="learn-focus hover:text-[var(--fg)] transition-colors"
          />
          <LegalLink
            kind="terms"
            className="learn-focus hover:text-[var(--fg)] transition-colors"
          />
          <a
            href="mailto:support@senkrov.com"
            className="learn-focus hover:text-[var(--fg)] transition-colors"
          >
            support@senkrov.com
          </a>
        </nav>
      </div>
    </footer>
  );
}
