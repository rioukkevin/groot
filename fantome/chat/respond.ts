/**
 * From what the model understood to what the chat does: a line (with
 * suggestions), or a tour for the cursor. Pure — the model decides the
 * intent; this only maps it, fills the names from the content, and keeps the
 * thread ("more", "and at…?").
 */
import { otherLocale, type Locale } from "@/shared/content/locale";
import { norm } from "@/shared/llm/slots";

import { suggestions } from "./suggestions";

import * as tours from "../ghost/tours";

import type { Last, Script, TourCtx } from "../ghost/tours";
import type { Understanding } from "@/shared/llm/understand";

export type Reply =
  | { kind: "line"; say: string; chips: string[]; last?: Last }
  | {
      kind: "tour";
      script: Script;
      last: Last;
      /** Set when the tour leaves for the other language: what that page should say on arrival. */
      to?: Locale;
    };

export interface RespondCtx extends TourCtx {
  question: string;
  last: Last;
}

type LineKey = "greeting" | "thanks" | "bye" | "how" | "compliment" | "deny" | "help" | "site" | "theme";

/** Intents answered with a line and no motion. */
const LINES: Record<string, LineKey> = {
  greeting: "greeting",
  thanks: "thanks",
  goodbye: "bye",
  how_are_you: "how",
  compliment: "compliment",
  deny: "deny",
  help: "help",
  about_site: "site",
  set_theme: "theme",
};

/** AI named in the question: a slot, read from words like a project name is (AI projects, the AI table). */
const AI_WORDS = /(^| )(ia|ai|llm|llms|mcp|intelligence artificielle|artificial intelligence)( |$)/;
/** Whether the question names AI. French "j'ai", "n'ai", "l'ai" are the verb, not AI. */
const namesAi = (q: string) => AI_WORDS.test(` ${norm(q)} `.replace(/ [jnmtsl] ai(?= )/g, " "));

/** The language a question asks for, if it names one. */
function askedLocale(q: string): Locale | undefined {
  const n = ` ${norm(q)} `;
  if (/ (english|anglais) /.test(n)) return "en";
  if (/ (french|francais) /.test(n)) return "fr";
  // A bare "en" or "fr" is a preposition as often as a code: only alone.
  if (n === " en ") return "en";
  if (n === " fr ") return "fr";
  return undefined;
}

const line = (ctx: RespondCtx, say: string, n?: number, last?: Last): Reply => ({
  kind: "line",
  say,
  chips: suggestions(ctx, n),
  ...(last !== undefined ? { last } : {}),
});

const tour = (script: Script, last: Last = null): Reply => ({ kind: "tour", script, last });

/** "Which project?" with the projects as suggestions. */
function which(ctx: RespondCtx, photos: boolean): Reply {
  const say = ctx.t.chat.say;
  return {
    kind: "line",
    say: say.which,
    chips: ctx.content.projects.slice(0, 6).map((p) => (photos ? ctx.t.chat.photosOf(p.name) : ctx.t.chat.projectOf(p.name))),
  };
}

export function respond(u: Understanding, ctx: RespondCtx): Reply {
  const { content, t, last } = ctx;
  const say = t.chat.say;
  // A project or role named outright is as sure as the model gets.
  const named = (u.project || u.role) && ["get_project", "get_photos", "get_role"].includes(u.intent);
  // "How does he use AI?", "his AI skills": the AI table, even when the model
  // hesitates between the method and the skills (both are about AI here), but
  // not when it hesitates with something else ("hello AI", "which AI runs this chat").
  const AI_PAIR = ["get_skills", "get_approach"];
  const aiAsked =
    AI_PAIR.includes(u.intent) && namesAi(ctx.question) && (!u.unsure || AI_PAIR.includes(u.second ?? ""));
  // Off-topic, or a guess: a line and a few suggestions, the cursor stays put.
  if (u.intent === "unknown") return line(ctx, say.unknown, 4);
  if (aiAsked) return tour(tours.aiSkills(ctx));
  if (u.unsure && !named) return line(ctx, say.unsure, 4);

  switch (u.intent) {
    case "get_profile":
      return tour(tours.profile(ctx));
    case "get_tour":
      return tour(tours.guided(ctx));
    case "get_availability":
      return tour(tours.availability(ctx));
    case "get_approach":
      return tour(tours.approach(ctx));
    case "get_contact":
      return tour(tours.contact(ctx));
    case "get_email":
      return tour(tours.email(ctx));
    case "get_resume":
      // "His CV in English": that one, whatever the page's language.
      return tour(tours.resume({ ...ctx, locale: askedLocale(ctx.question) ?? ctx.locale }));
    case "list_projects":
      if (namesAi(ctx.question)) {
        const list = tours.aiProjects(content);
        return tour(tours.aiChain(ctx), list.length ? { kind: "project", key: list[list.length - 1].key } : null);
      }
      return tour(tours.projects(ctx));
    case "get_project":
      return u.project ? tour(tours.project(ctx, u.project), { kind: "project", key: u.project }) : which(ctx, false);
    case "get_photos":
      return u.project ? tour(tours.photos(ctx, u.project), { kind: "photos", key: u.project }) : which(ctx, true);
    case "list_roles":
      return tour(tours.roles(ctx));
    case "get_role":
      return u.role ? tour(tours.role(ctx, u.role), { kind: "role", key: u.role }) : tour(tours.roles(ctx));
    case "get_education":
      return tour(tours.education(ctx));
    case "get_skills":
      return tour(tours.skills(ctx));
    case "get_soft_skills":
      return tour(tours.softSkills(ctx));
    case "get_rates":
      return tour(tours.rates(ctx));
    case "play_game":
      return tour(tours.play(ctx, u.game));
    case "language": {
      const wanted = askedLocale(ctx.question) ?? otherLocale(ctx.locale);
      if (wanted === ctx.locale) return line(ctx, say.already);
      return { kind: "tour", script: tours.language(), last: null, to: wanted };
    }
    case "more":
      return more(ctx);
    case "affirm":
      return last?.kind === "offer-tour" ? tour(tours.guided(ctx)) : line(ctx, say.affirm);
    case "how_are_you":
      return line(ctx, say.how, undefined, { kind: "offer-tour" });
  }
  const key = LINES[u.intent];
  return key ? line(ctx, say[key]) : line(ctx, say.unknown, 4);
}

/** "More": the next role or project after the last one shown. */
function more(ctx: RespondCtx): Reply {
  const { content, last } = ctx;
  if (last?.kind === "role") {
    const i = content.roles.findIndex((r) => r.key === last.key);
    const next = content.roles[i + 1];
    if (next) return tour(tours.role(ctx, next.key), { kind: "role", key: next.key });
  }
  if (last?.kind === "project" || last?.kind === "photos") {
    const i = content.projects.findIndex((p) => p.key === last.key);
    const next = content.projects[(i + 1) % content.projects.length];
    return last.kind === "photos"
      ? tour(tours.photos(ctx, next.key), { kind: "photos", key: next.key })
      : tour(tours.project(ctx, next.key), { kind: "project", key: next.key });
  }
  return line(ctx, ctx.t.chat.say.more, 4);
}
