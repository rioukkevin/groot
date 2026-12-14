import { ContactForm } from "./ContactForm";
import { CopyEmail } from "./CopyEmail";
import { Rates } from "./Rates";
import { ScrollFill } from "./ScrollFill";

import { socialLinks } from "../lib/profile";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

import { email as emailOf, looseText, rates } from "@/shared/content/derive";

export function Contact({ locale, content, t }: { locale: Locale; content: SiteContent; t: Strings }) {
  const email = emailOf(content) ?? "riou.kkevin@gmail.com";
  const cvs = (["fr", "en"] as const).map((k) => ({ k, href: content.cv[k], label: t.cv[k] }));

  return (
    <section id="contact" data-target="contact">
      <div className="wrap">
        <ScrollFill as="h2">{t.h.contact}</ScrollFill>
        <CopyEmail locale={locale} email={email} />
        <div className="links">
          {socialLinks(content).map((l) => (
            <a key={l.label} className="btn" href={l.href} target="_blank" rel="noopener" data-target={`link-${l.label}`}>
              {l.label} · {l.value} ↗
            </a>
          ))}
        </div>
        <p className="meta">{looseText(content.profile.sections_md.contact)}</p>
        <div className="cgrid">
          <div>
            <ScrollFill as="h3">{t.h.cv}</ScrollFill>
            <div className="links cvlinks" data-target="cv">
              {cvs.map(({ k, href, label }) => (
                <a
                  key={k}
                  className={k === locale ? "btn solid" : "btn"}
                  href={href}
                  hrefLang={k}
                  target="_blank"
                  rel="noopener"
                  data-target={`cv-${k}`}
                >
                  <span className="t">{label}</span> · {t.cv.pdf} ↗
                </a>
              ))}
            </div>
          </div>
          <Rates title={t.h.rates} rates={rates(content)} />
        </div>
        <ContactForm locale={locale} email={email} />
      </div>
    </section>
  );
}
