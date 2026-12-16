import Image from "next/image";

import { Director } from "./Director";
import { heroStrings } from "./strings";

import { aboutParagraphs, nowLines } from "../../lib/profile";

import type { Strings } from "../../i18n";
import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";
import type { CSSProperties } from "react";

import "./hero.css";

/** A slot's entrance delay once the photo has landed (ms). */
const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * The hero (#profile): the first screen arrives as a wireframe (dashed slots
 * on a dot grid) and the real AI cursor builds it in front of the visitor,
 * placing each piece by hand (see build.ts). Director.tsx plays it; the
 * markup below is already the final layout, so nothing moves in the layout
 * (only paint) and a chat answer can land at any moment.
 *
 * Cursor contract (fantome/README.md): #profile, availability, now,
 * `.about .t`, `.portrait img`. The long about text sits under the first
 * screen, still in #profile.
 */
export function Hero({ locale, content, t }: { locale: Locale; content: SiteContent; t: Strings }) {
  const P = content.profile;
  const s = heroStrings(locale);
  const now = nowLines(content);

  return (
    <section id="profile" data-target="profile" className="hero-build" data-build="draft">
      <div className="hb-stage">
        <Director locale={locale} />
        <div className="wrap hb-grid">
          <div className="hb-copy">
            <i className="hb-guide" aria-hidden="true" />
            <div className="hb-slot" data-slot="avail" data-label={s.slot.avail}>
              <p className="avail" data-target="availability">
                <i aria-hidden="true" />
                <span className="t">{P.availability}</span>
              </p>
            </div>
            <div className="hb-slot" data-slot="name" data-label={s.slot.name}>
              <h1 className="hb-name">
                <span className="hb-ink">{P.name}</span>
              </h1>
              <span className="hb-caret" aria-hidden="true" />
            </div>
            <div className="hb-slot" data-slot="tag" data-label={s.slot.tag}>
              <p className="hb-tag">{P.tagline}</p>
            </div>
            {now.length > 0 && (
              <div className="hb-slot" data-slot="now" data-label={s.slot.now}>
                <ul className="now" aria-label={t.now} data-target="now">
                  {now.map((line) => (
                    <li key={line}>
                      <span className="t">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="hb-slot" data-slot="cta" data-label={s.slot.cta}>
              <div className="hb-cta">
                <p className="hb-ask">
                  <b>{t.howto.lead}</b>
                  <span className="hb-down" aria-hidden="true">
                    ↓
                  </span>
                </p>
              </div>
            </div>
          </div>
          <figure className="portrait hb-photo">
            <div className="hb-slot" data-slot="photo" data-label={s.slot.photo}>
              <div className="hb-card">
                <Image
                  src={content.portrait}
                  alt={t.portraitAlt}
                  width={1050}
                  height={1400}
                  sizes="(max-width: 860px) 96px, 420px"
                  fetchPriority="high"
                  loading="eager"
                />
                <span className="sk-horns" aria-hidden="true" />
              </div>
            </div>
            <figcaption className="meta hb-slot hb-quiet" data-slot="loc" style={delay(120)}>
              <span>{P.location}</span>
            </figcaption>
          </figure>
        </div>
        <a className="hb-cue" href="#profile-about" aria-label={s.about}>
          <span aria-hidden="true">{s.scroll}</span>
          <i aria-hidden="true" />
        </a>
      </div>

      <div className="wrap hb-more" id="profile-about">
        <p className="meta hb-more-label" data-reveal="">
          {s.about}
        </p>
        <div className="about" data-reveal="">
          {aboutParagraphs(content).map((p) => (
            <p key={p}>
              <span className="t">{p}</span>
            </p>
          ))}
          <p className="hb-howto">
            <b>{t.howto.lead}</b>
            {t.howto.rest}
          </p>
        </div>
      </div>
    </section>
  );
}
