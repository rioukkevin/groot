"use client";

import { useEffect, useRef, useState } from "react";

import { ChoiceGroup } from "./contact/ChoiceGroup";
import { ScrollFill } from "./ScrollFill";
import { contactStrings, problemText } from "./contact/strings";
import "./contact.css";

import type { Budget, Field, Kind, Problem, Project, Timing, WorkMode } from "@/lib/contact";
import type { Locale } from "@/shared/content/locale";

import { DEV_ANCHOR } from "@/fantome/devnote/code";
import { useDevCode } from "@/fantome/devnote/useDevCode";
import { BUDGETS, KINDS, PROJECTS, TIMINGS, VISIBLE_KINDS, WORK_MODES, applies, check } from "@/lib/contact";

type Status =
  | { s: "idle" }
  | { s: "sending" }
  | { s: "sent"; email: string }
  | { s: "error"; detail: string; tooMany: boolean };

interface Choices {
  kind: Kind | null;
  project: Project[];
  workMode: WorkMode | null;
  budget: Budget | null;
  timing: Timing | null;
}

const NONE: Choices = { kind: null, project: [], workMode: null, budget: null, timing: null };

/** A copy of `o` without `k`. */
const without = <T extends object>(o: T, k: PropertyKey): T => {
  const next = { ...o };
  delete next[k as keyof T];
  return next;
};

const optionsOf = <K extends string>(keys: readonly K[], labels: Record<K, string>) =>
  keys.map((value) => ({ value, label: labels[value] }));

/**
 * The contact form, full width: a subject first (CDI offer, freelance mission,
 * question, other), then only the choices that subject calls for, then who and
 * what. Validates with the same `check()` as the server, posts to
 * /api/contact, and says honestly what happened.
 * Opened from the console's link (`?dev=<code>`, fantome/devnote), it also
 * offers a dotted "I'm a developer" subject, chosen until another is, and
 * starts the message with the code.
 */
export function ContactForm({ locale, email }: { locale: Locale; email: string }) {
  const t = contactStrings(locale);
  const formRef = useRef<HTMLFormElement>(null);
  const [c, setC] = useState<Choices>(NONE);
  const [problems, setProblems] = useState<Partial<Record<Field, Problem>>>({});
  const [status, setStatus] = useState<Status>({ s: "idle" });
  const code = useDevCode();
  const kind = c.kind ?? (code ? "dev" : null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const formShown = status.s !== "sent";

  // The console's code opens the message, the caret after it.
  useEffect(() => {
    const box = messageRef.current;
    if (!code || !box || box.value) return;
    box.value = t.devCode(code);
    box.setSelectionRange(box.value.length, box.value.length);
    // Arrived from the console: the address already brought the form into view.
    if (window.location.hash === `#${DEV_ANCHOR}`) box.focus({ preventScroll: true });
  }, [code, formShown, t]);

  const set = <K extends keyof Choices>(k: K) => (v: unknown) => {
    setC((prev) => ({ ...prev, [k]: v }));
    setProblems((p) => without(p, k));
  };
  const err = (f: Field) => (problems[f] ? problemText(t, f, problems[f]) : undefined);
  const has = (choice: "project" | "workMode" | "budget" | "timing") => applies(choice, kind);
  const branch = kind === "cdi" || kind === "freelance" ? kind : null;
  // The branch on screen: it outlives `branch` while its choices fold away.
  const [shown, setShown] = useState(branch);
  if (branch && branch !== shown) setShown(branch);
  const open = shown ?? branch;

  const recap = [
    kind && t.kind[kind],
    ...(has("project") ? c.project.map((p) => t.project[p]) : []),
    has("workMode") && c.workMode && t.workMode[c.workMode],
    has("budget") && c.budget && t.budget[c.budget],
    has("timing") && c.timing && t.timing[c.timing],
  ].filter(Boolean) as string[];

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (k: string) => String(data.get(k) ?? "");
    const body = {
      kind: kind ?? "",
      name: field("name"),
      email: field("email"),
      company: field("company"),
      message: field("message"),
      locale,
      ...(has("project") && { project: c.project }),
      ...(has("workMode") && { workMode: c.workMode }),
      ...(has("budget") && { budget: c.budget }),
      ...(has("timing") && { timing: c.timing }),
      website: field("website"),
    };

    const verdict = check(body);
    if ("problems" in verdict) {
      setProblems(verdict.problems);
      setStatus({ s: "idle" });
      const first = (["kind", "name", "email", "message"] as const).find((f) => verdict.problems[f]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setProblems({});
    setStatus({ s: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        form.reset();
        setC(NONE);
        setStatus({ s: "sent", email: body.email });
        return;
      }
      const reply = (await res.json().catch(() => null)) as { error?: string } | null;
      setStatus({ s: "error", detail: reply?.error ?? `HTTP ${res.status}`, tooMany: res.status === 429 });
    } catch (error) {
      setStatus({ s: "error", detail: error instanceof Error ? error.message : String(error), tooMany: false });
    }
  };

  const again = () => {
    setStatus({ s: "idle" });
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[name="kind"]')?.focus());
  };

  // A text field clears its own error as soon as it is edited.
  const onEdit = (e: React.FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name as Field;
    if (problems[name]) setProblems((p) => without(p, name));
  };

  const sending = status.s === "sending";
  const textField = (name: "name" | "email" | "company", type = "text", auto = name) => (
    <label className={problems[name as Field] ? "cfield bad" : "cfield"}>
      <span>
        {t[name]}
        {name === "company" && <em> · {t.optional}</em>}
      </span>
      <input
        name={name}
        type={type}
        autoComplete={auto === "company" ? "organization" : auto}
        maxLength={200}
        aria-invalid={problems[name as Field] ? true : undefined}
        aria-describedby={problems[name as Field] ? `cf-${name}-err` : undefined}
      />
      {err(name as Field) && (
        <small className="cerr" id={`cf-${name}-err`}>
          {err(name as Field)}
        </small>
      )}
    </label>
  );

  return (
    <form
      ref={formRef}
      id={DEV_ANCHOR}
      className="cform"
      data-target="contact-form"
      noValidate
      aria-busy={sending}
      onSubmit={onSubmit}
      onInput={onEdit}
    >
      <header className="chead">
        <ScrollFill as="h3">{t.title}</ScrollFill>
        <p className="meta">{t.lead}</p>
      </header>

      {status.s === "sent" ? (
        <div className="csent" role="status">
          <p className="csent-title">
            <span aria-hidden="true">✓</span> {t.sentTitle}
          </p>
          <p>{t.sentBody(status.email)}</p>
          <button type="button" className="btn" onClick={again}>
            {t.again}
          </button>
        </div>
      ) : (
        <>
          <ChoiceGroup
            name="kind"
            legend={t.groups.kind}
            options={optionsOf(code ? KINDS : VISIBLE_KINDS, t.kind)}
            value={kind}
            onChange={set("kind")}
            target="contact-kind"
            error={err("kind")}
            hint={kind ? t.kindHint[kind] : undefined}
          />

          {open && (
            <div
              className={branch ? "creveal" : "creveal out"}
              key={open}
              inert={!branch}
              onAnimationEnd={(e) => {
                if (!branch && e.target === e.currentTarget) setShown(null);
              }}
            >
              <div>
              <ChoiceGroup
                name="project"
                legend={t.groups.project[open]}
                note={t.several}
                options={optionsOf(PROJECTS, t.project)}
                multiple
                value={c.project}
                onChange={set("project")}
                target="contact-project"
              />
              {applies("workMode", open) && (
                <ChoiceGroup
                  name="workMode"
                  legend={t.groups.workMode}
                  options={optionsOf(WORK_MODES, t.workMode)}
                  value={c.workMode}
                  onChange={set("workMode")}
                  target="contact-workmode"
                />
              )}
              {applies("budget", open) && (
                <ChoiceGroup
                  name="budget"
                  legend={t.groups.budget}
                  options={optionsOf(BUDGETS, t.budget)}
                  value={c.budget}
                  onChange={set("budget")}
                  target="contact-budget"
                />
              )}
              <ChoiceGroup
                name="timing"
                legend={t.groups.timing[open]}
                options={optionsOf(TIMINGS, t.timing)}
                value={c.timing}
                onChange={set("timing")}
                target="contact-timing"
              />
              </div>
            </div>
          )}

          <div className="crow" role="group" aria-labelledby="cf-you" data-target="contact-you">
            <p className="clabel" id="cf-you">
              {t.groups.you}
            </p>
            <div className="cbody cfields">
              {textField("name", "text", "name")}
              {textField("email", "email", "email")}
              {textField("company")}
            </div>
          </div>

          <div className="crow">
            <label className="clabel" htmlFor="cf-message">
              {t.groups.message}
            </label>
            <div className={problems.message ? "cbody cfield bad" : "cbody cfield"}>
              <textarea
                ref={messageRef}
                id="cf-message"
                name="message"
                maxLength={4000}
                placeholder={t.placeholder[kind ?? "other"]}
                aria-invalid={problems.message ? true : undefined}
                aria-describedby={problems.message ? "cf-message-err" : undefined}
              />
              {err("message") && (
                <small className="cerr" id="cf-message-err">
                  {err("message")}
                </small>
              )}
            </div>
          </div>

          {/* Honeypot: invisible to people, filled by bots. */}
          <label className="vh" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>

          <div className="crow cact">
            <span className="clabel" aria-hidden="true" />
            <div className="cbody">
              {recap.length > 0 && (
                <p className="crecap meta">
                  <span>{t.recap}</span>
                  {recap.map((r) => (
                    <span key={r} className="cpill">
                      {r}
                    </span>
                  ))}
                </p>
              )}
              <div className="csend">
                <button className={sending ? "btn solid busy" : "btn solid"} type="submit" disabled={sending}>
                  {sending ? t.sending : t.send}
                </button>
                <div aria-live="polite" className="cstatus">
                  {Object.keys(problems).length > 0 && <p className="cerr">{t.invalid}</p>}
                  {status.s === "error" && (
                    <p className="cerr" role="alert">
                      {status.tooMany ? (
                        t.tooMany
                      ) : (
                        <>
                          {t.error} <a href={`mailto:${email}`}>{email}</a>.
                          <span className="meta"> ({status.detail})</span>
                        </>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </form>
  );
}
