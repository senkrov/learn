export type LegalKind = 'privacy' | 'terms';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  after?: string[];
}

export interface LegalDocument {
  title: string;
  note: string;
  sections: LegalSection[];
}

export const LEGAL_EFFECTIVE_DATE = 'December 31, 2026';

export const LEGAL_DOCUMENTS: Record<LegalKind, LegalDocument> = {
  privacy: {
    title: 'Privacy Policy',
    note: 'This page is a plain-language summary of how Learn handles your information.',
    sections: [
      {
        heading: 'Learning as a guest',
        paragraphs: [
          'You can use Learn without creating an account. Your browser saves your learning progress, answers, experience points (XP), and preferences on your device. Guest progress is not uploaded to our database unless you create an account or sign in.',
          'When you sign up or sign in, the progress saved in your browser can be combined with your account so you can continue where you left off.',
        ],
      },
      {
        heading: 'Optional learner accounts',
        paragraphs: [
          'If you create an account, we store the following in a Cloudflare D1 database so you can sign in and keep your progress across devices:',
        ],
        bullets: [
          'Your email address, display name, whether your email has been verified, and dates when your account was created or updated.',
          'If you use a password, a salted hash of it. This is a scrambled version of the password, and we never store the password itself.',
          'Your sign-in sessions, including when they expire. Each session lasts up to 30 days.',
          'Your learning progress: lessons and steps completed, answers to questions, review items, XP, streaks, and preferences such as focus mode and explanation style.',
        ],
      },
      {
        heading: 'Optional sign-in with Google',
        paragraphs: [
          'When Google sign-in is available and you choose it, Google shares your name, email address, email verification status, and a unique account identifier with us. We store these to create or connect your Learn account.',
          'We do not receive your Google password, and we do not request access to your Gmail, files, or contacts. The access token Google gives us is used only to read your basic profile and is not saved. Google handles its part of the process under its own privacy policy.',
        ],
      },
      {
        heading: 'Cookies and browser storage',
        paragraphs: [
          'We use a session cookie to keep you signed in. If you start signing in with Google, a temporary cookie lasting up to 10 minutes helps protect that sign-in process. Both cookies are HttpOnly, which means scripts on the page cannot read them.',
          'Your browser also stores a copy of your progress and your theme choice locally, including after you sign in.',
          'Learn shows no ads and includes no third-party tracking or analytics tools.',
        ],
      },
      {
        heading: 'Email',
        paragraphs: [
          'If account emails are enabled, we send email through Cloudflare only to verify your email address, to help you reset your password, and to let you know when your password changes. These messages contain links that expire. We do not send marketing email.',
        ],
      },
      {
        heading: 'Hosting and security',
        paragraphs: [
          'Learn is hosted on Cloudflare, which delivers the site and stores account data for us. Like any web host, Cloudflare processes request information needed to deliver and protect the site.',
          'We keep technical logs to find and fix problems. To limit repeated sign-in attempts and abuse, we also record counters tied to an IP address, an email address, or an account. Some of these counters, along with expired security records, may remain stored beyond the limits they enforce.',
        ],
      },
      {
        heading: 'Sharing',
        paragraphs: [
          'We do not sell your personal information, and we do not share it for advertising. We use Cloudflare to run the site and Google only if you choose to sign in with it. We may also disclose information if the law requires us to.',
        ],
      },
      {
        heading: 'Your choices and deleting your data',
        bullets: [
          'You can delete your account at any time from your Profile page, under Account settings, by choosing Delete account. This removes your account, linked sign-in methods, sessions, email link records, and synced progress from our active database.',
          'Signing out or deleting your account does not automatically erase the copy of your progress in your browser. You can reset that progress or export a backup under Learners & data on your Profile page, or clear this site’s data in your browser settings. On a shared computer, clear the site’s data when you are done.',
          'If you connected Google, you can also remove Learn’s access from your Google Account settings.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: [
          'Learn is intended for adults and bright young learners. Children under 13 should use the site only with a parent or guardian. We do not knowingly collect personal information from children under 13 without consent from a parent or guardian. If you believe a child has given us personal information without that consent, please email support@senkrov.com and we will delete it.',
        ],
      },
      {
        heading: 'Changes to this policy',
        paragraphs: [
          'If the way we handle information changes, we will update this page and its effective date.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    note: 'This page is a plain-language summary of the rules for using Learn.',
    sections: [
      {
        heading: 'Using Learn',
        paragraphs: [
          'By using learn.senkrov.com, you agree to these terms. If you do not agree, please stop using the site. Our Privacy Policy explains how we handle information.',
        ],
      },
      {
        heading: 'Educational content only',
        paragraphs: [
          'Lessons, simulations, and examples are for general education. They are simplified models and may sometimes contain errors. Some lessons are previews and are not yet complete.',
          'Learn does not provide professional advice, including medical, legal, financial, or engineering advice. Talk to a qualified professional before making decisions in those areas, and take care with any real-world experiment.',
        ],
      },
      {
        heading: 'Acceptable use',
        paragraphs: ['Please use Learn responsibly. You must not:'],
        bullets: [
          'Break the law, or harm or harass other people through the site.',
          'Access another person’s account or data without permission.',
          'Disrupt the site, overload it with automated requests, introduce harmful software, or get around its security or usage limits.',
          'Copy or redistribute a substantial part of the site without permission, except as the law or a license allows.',
        ],
      },
      {
        heading: 'Accounts',
        paragraphs: [
          'An account is optional. If you create one, use information that is accurate and keep your sign-in details private. Tell us if you think someone else has used your account.',
          'Children under 13 should use Learn with a parent or guardian, who should agree to these terms on their behalf before any account is created.',
          'You can delete your account at any time under Account settings on your Profile page. We may limit or suspend access to accounts that break these terms or put the site or other learners at risk. XP, levels, and badges are just part of learning here and have no monetary value.',
        ],
      },
      {
        heading: 'Content ownership',
        paragraphs: [
          'The lessons, writing, illustrations, simulations, and design of Learn belong to Learn or the people who license them to us. Third-party software used by the site remains under its own licenses. You may use the content for your own learning and share links to the site.',
        ],
      },
      {
        heading: 'Availability and changes to the site',
        paragraphs: [
          'We may add, change, or remove lessons and features, and the site may occasionally be unavailable. If you want to keep a separate copy of your progress, you can export a backup from your Profile page.',
        ],
      },
      {
        heading: 'Disclaimers and limitation of liability',
        paragraphs: [
          'Learn is provided “as is” and “as available.” To the extent permitted by law, we disclaim warranties of accuracy, merchantability, fitness for a particular purpose, and uninterrupted or secure operation.',
          'To the extent permitted by law, Learn and its operator are not liable for indirect or consequential losses, or for loss of data or progress, arising from your use of the site. Nothing in these terms limits rights or liability that cannot be limited under applicable law.',
        ],
      },
      {
        heading: 'Changes to these terms',
        paragraphs: [
          'We may update these terms as the site develops. Updated terms will appear on this page with a new effective date. Continuing to use Learn after a change means you accept the updated terms.',
        ],
      },
      {
        heading: 'Governing law',
        paragraphs: [
          'These terms are governed by the laws applicable to the operator of Learn, without removing any protections that the laws of the place where you live give you.',
        ],
      },
    ],
  },
};
