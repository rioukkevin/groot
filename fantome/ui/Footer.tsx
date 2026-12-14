import type { SiteContent } from "@/content";

export function Footer({ content }: { content: SiteContent }) {
  return (
    <footer>
      <div className="wrap">
        {content.profile.name} · {content.profile.location}
      </div>
    </footer>
  );
}
