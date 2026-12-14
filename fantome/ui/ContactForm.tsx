"use client";

import { useState } from "react";

import { strings } from "../i18n";

import type { Locale } from "@/shared/content/locale";

type State = { s: "idle" } | { s: "sending" } | { s: "sent" } | { s: "error"; detail: string };

/** Posts to /api/contact ({ name, email, message, locale, website }) and says honestly what happened. */
export function ContactForm({ locale, email }: { locale: Locale; email: string }) {
  const t = strings(locale);
  const [state, setState] = useState<State>({ s: "idle" });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (k: string) => String(data.get(k) ?? "");
    setState({ s: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: field("name"),
          email: field("email"),
          message: field("message"),
          locale,
          website: field("website"),
        }),
      });
      if (res.ok) {
        form.reset();
        setState({ s: "sent" });
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setState({ s: "error", detail: body?.error ?? `HTTP ${res.status}` });
    } catch (err) {
      setState({ s: "error", detail: err instanceof Error ? err.message : String(err) });
    }
  };

  return (
    <form className="msg" data-target="contact-form" onSubmit={onSubmit}>
      <h3>{t.h.write}</h3>
      <label>
        <span>{t.form.name}</span>
        <input name="name" autoComplete="name" required maxLength={200} />
      </label>
      <label>
        <span>{t.form.email}</span>
        <input name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      <label>
        <span>{t.form.message}</span>
        <textarea name="message" required maxLength={4000} />
      </label>
      {/* Honeypot: invisible to people, filled by bots. */}
      <label className="vh" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div>
        <button className="btn solid" type="submit" disabled={state.s === "sending"}>
          {state.s === "sending" ? t.form.sending : t.form.send}
        </button>
      </div>
      <div aria-live="polite">
        {state.s === "sent" && <p className="sent">{t.form.sent}</p>}
        {state.s === "error" && (
          <p className="sent err" role="alert">
            {t.form.error} <a href={`mailto:${email}`}>{email}</a>.<span className="meta"> ({state.detail})</span>
          </p>
        )}
      </div>
    </form>
  );
}
