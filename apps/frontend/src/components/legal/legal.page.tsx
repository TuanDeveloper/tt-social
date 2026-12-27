import { FC, ReactNode } from 'react';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';

export const CONTACT = 'https://tuanmentor.com/#lien-he';

export interface LegalSection {
  title: string;
  body: ReactNode;
}

export interface LegalText {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}

export const LegalLink: FC<{ href: string; children: ReactNode }> = ({
  href,
  children,
}) => (
  <a href={href} className="underline text-[#8FB4FF] hover:text-white">
    {children}
  </a>
);

const Text: FC<{ text: LegalText; lang: string }> = ({ text, lang }) => (
  <article id={lang} lang={lang} className="flex flex-col gap-[28px]">
    <header className="flex flex-col gap-[10px]">
      <h1 className="font-display text-[34px] max-sm:text-[28px] leading-[1.2] font-[700] text-white">
        {text.title}
      </h1>
      <p className="text-[14px] text-[#B0BBE6]">{text.updated}</p>
      <div>{text.intro}</div>
    </header>
    {text.sections.map((section) => (
      <section key={section.title} className="flex flex-col gap-[10px]">
        <h2 className="font-display text-[20px] leading-[1.3] font-[700] text-white">
          {section.title}
        </h2>
        <div className="flex flex-col gap-[10px] [&_ul]:list-disc [&_ul]:ps-[22px] [&_li]:mb-[6px]">
          {section.body}
        </div>
      </section>
    ))}
  </article>
);

// Vietnamese for the members, then English for the reviewers of the platforms
export const LegalPage: FC<{ vi: LegalText; en: LegalText }> = ({ vi, en }) => (
  <div className="min-h-screen bg-[#080B1E] text-[#D7DDF5] text-[16px] leading-[1.65]">
    <div className="mx-auto max-w-[760px] px-[20px] py-[36px] flex flex-col gap-[36px]">
      <nav className="flex flex-wrap items-center justify-between gap-[14px]">
        <a href="/" aria-label="TT Social" className="text-white">
          <LogoTextComponent />
        </a>
        <div className="flex flex-wrap gap-[18px] text-[14px]">
          <LegalLink href="#vi">Tiếng Việt</LegalLink>
          <LegalLink href="#en">English</LegalLink>
        </div>
      </nav>
      <Text text={vi} lang="vi" />
      <hr className="border-[#28336B]" />
      <Text text={en} lang="en" />
      <footer className="flex flex-wrap gap-[18px] border-t border-[#28336B] pt-[20px] text-[14px]">
        <LegalLink href="/privacy">Chính sách bảo mật</LegalLink>
        <LegalLink href="/terms">Điều khoản</LegalLink>
        <LegalLink href={CONTACT}>Liên hệ</LegalLink>
      </footer>
    </div>
  </div>
);
