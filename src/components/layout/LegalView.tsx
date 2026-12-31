import { useEffect } from 'react';
import type { MouseEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LEGAL_DOCUMENTS, LEGAL_EFFECTIVE_DATE } from '../../data/legal';
import type { LegalKind } from '../../data/legal';

/** Keep normal clicks inside the app; modified clicks still open a new tab. */
export function followHash(event: MouseEvent<HTMLAnchorElement>, hash: string) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  event.preventDefault();
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function LegalLink({
  kind,
  className,
}: {
  kind: LegalKind;
  className?: string;
}) {
  return (
    <a
      href={`/${kind}`}
      onClick={(event) => followHash(event, `#/${kind}`)}
      className={className}
    >
      {kind === 'privacy' ? 'Privacy' : 'Terms'}
    </a>
  );
}

export function LegalView({ kind, prerender = false }: { kind: LegalKind; prerender?: boolean }) {
  if (prerender) return <LegalContent kind={kind} />;
  return <LiveLegalView kind={kind} />;
}

function LiveLegalView({ kind }: { kind: LegalKind }) {
  useEffect(() => {
    document.title = `${LEGAL_DOCUMENTS[kind].title} — Learn`;
    return () => {
      document.title = 'Learn';
    };
  }, [kind]);
  return <LegalContent kind={kind} />;
}

function LegalContent({ kind }: { kind: LegalKind }) {
  const doc = LEGAL_DOCUMENTS[kind];
  const other: LegalKind = kind === 'privacy' ? 'terms' : 'privacy';

  return (
    <main className="w-full max-w-[820px] mx-auto px-5 sm:px-6 pt-14 sm:pt-24 pb-28">
      <header className="pb-12 sm:pb-16">
        <h1 className="font-serif-editorial text-[2.9rem] sm:text-[4.25rem] font-medium tracking-[-0.032em] leading-[1.02] text-[var(--fg)]">
          {doc.title}
        </h1>
        <p className="mt-6 text-[18px] sm:text-[20px] leading-[1.6] text-[var(--muted)] max-w-[46ch]">
          {doc.note}
        </p>
        <p className="mt-3 text-[14.5px] text-[var(--muted)]">
          Effective date: <time dateTime="2026-12-31">{LEGAL_EFFECTIVE_DATE}</time>
        </p>
      </header>

      <div className="text-[16px] leading-[1.74] text-[var(--fg)]/90">
        {doc.sections.map((section) => (
          <section key={section.heading} className="border-t border-[var(--border)] py-8 sm:py-10">
            <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-4">
              {section.heading}
            </h2>
            <div className="flex flex-col gap-4">
              {section.paragraphs?.map((text) => <p key={text} className="m-0">{text}</p>)}
              {section.bullets && (
                <ul className="m-0 pl-6 list-disc flex flex-col gap-3">
                  {section.bullets.map((text) => <li key={text}>{text}</li>)}
                </ul>
              )}
              {section.after?.map((text) => <p key={text} className="m-0">{text}</p>)}
            </div>
          </section>
        ))}

        <section className="border-t border-[var(--border)] pt-10 sm:pt-12">
          <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-4">
            Questions
          </h2>
          <p className="mb-6">
            {kind === 'privacy'
              ? 'For questions about your information or a privacy request, email us at '
              : 'For questions about these terms, email us at '}
            <a href="mailto:support@senkrov.com" className="learn-focus underline underline-offset-2 hover:text-[var(--fg)]">
              support@senkrov.com
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/#/about"
              onClick={(event) => followHash(event, '#/about')}
              className="learn-focus learn-btn-secondary"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              About Learn
            </a>
            <a
              href={`/${other}`}
              onClick={(event) => followHash(event, `#/${other}`)}
              className="learn-focus learn-btn-secondary"
            >
              {LEGAL_DOCUMENTS[other].title}
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
