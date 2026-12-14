/**
 * The suggestions under the chat: the guided tour first, then what follows
 * from the last answer ("And at Alpha8?", "Photos of Pandora", "More"), then the
 * standing questions. Pure.
 */
import { roleName, type Last, type TourCtx } from "../ghost/tours";

export function suggestions({ content, t, last }: TourCtx & { last: Last }, limit?: number): string[] {
  const ctx: string[] = [];
  if (last?.kind === "role") {
    const i = content.roles.findIndex((r) => r.key === last.key);
    const next = content.roles[i + 1];
    if (next?.company) ctx.push(t.chat.roleAt(roleName(next)));
  }
  if (last?.kind === "project") {
    const p = content.projects.find((x) => x.key === last.key);
    if (p) ctx.push(t.chat.photosOf(p.name));
  }
  if (last && last.kind !== "offer-tour") ctx.push(t.chat.again);
  const all = [...new Set([...ctx, ...t.chat.base])];
  return limit ? all.slice(0, limit) : all;
}
