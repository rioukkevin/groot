import Image from "next/image";

import { ScrollFill } from "./ScrollFill";

import { aboutParagraphs, nowLines } from "../lib/profile";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

export function Profile({ content, t }: { content: SiteContent; t: Strings }) {
  const P = content.profile;
  const now = nowLines(content);

  return (
    <section id="profile" data-target="profile">
      <div className="wrap hero">
        <div>
          <p className="avail" data-target="availability">
            <i aria-hidden="true" />
            <span className="t">{P.availability}</span>
          </p>
          <ScrollFill as="h1">{P.name}</ScrollFill>
          <p className="tag">{P.tagline}</p>
          <div className="about">
            {aboutParagraphs(content).map((p) => (
              <p key={p}>
                <span className="t">{p}</span>
              </p>
            ))}
          </div>
          {now.length > 0 && (
            <ul className="now" aria-label={t.now} data-target="now">
              {now.map((line) => (
                <li key={line}>
                  <span className="t">{line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <figure className="portrait">
          <Image
            src={content.portrait}
            alt={t.portraitAlt}
            width={1050}
            height={1400}
            sizes="(max-width: 860px) 112px, 400px"
            fetchPriority="high"
            loading="eager"
          />
          <figcaption className="meta">{P.location}</figcaption>
          <p className="howto">
            <b>{t.howto.lead}</b>
            {t.howto.rest}
          </p>
        </figure>
      </div>
    </section>
  );
}
