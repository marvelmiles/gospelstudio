import { cn } from "../../lib/utils";

export interface PageSection {
  id: string;
  title: string;
}

interface OnThisPageProps {
  sections: PageSection[];
  active: string;
}

export const OnThisPage = ({ sections, active }: OnThisPageProps) => (
  <nav
    aria-label="On this page"
    className="hidden lg:sticky lg:top-6 lg:block lg:self-start"
  >
    <div className="mb-2 section-label">On this page</div>
    <ol className="m-0 grid list-none gap-0.5 border-l border-border p-0">
      {sections.map((section) => {
        const current = section.id === active;
        return (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={current ? "location" : undefined}
              className={cn(
                "-ml-px block border-l-2 py-1 pr-2 pl-3 text-[13px] no-underline transition-colors",
                current
                  ? "border-primary font-semibold text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {section.title}
            </a>
          </li>
        );
      })}
    </ol>
  </nav>
);
