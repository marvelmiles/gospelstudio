import { Link } from "react-router-dom";
import { Heart, Mail } from "lucide-react";
import { OnThisPage, type PageSection } from "@/components/shared/OnThisPage";
import { useActiveSection, useScrollToHash } from "@/hooks/usePageSections";
import { pageClassName } from "@/components/shared/PageHeader";
import { usePageMeta } from "../../hooks/usePageMeta";
import { APP_NAME, APP_VERSION_LABEL } from "../../lib/appInfo";
import { PAGE_META } from "../../lib/pageMeta";
import { supportEmail } from "../../lib/supportEmail";
import routes from "../../routes";
import { ABOUT_STORY, ABOUT_STORY_TITLE } from "./aboutStory";
import { FAQ_GROUPS, type FaqGroup } from "./faqs";

const STORY_SECTION: PageSection = { id: "why", title: ABOUT_STORY_TITLE };
const BIBLE_SECTION: PageSection = {
  id: "bible-text",
  title: "Bible text and licensing",
};
const CONTACT_SECTION: PageSection = { id: "contact", title: "Contact us" };

const groupId = (group: FaqGroup): string =>
  group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const FAQ_SECTIONS: PageSection[] = FAQ_GROUPS.map((group) => ({
  id: groupId(group),
  title: group.title,
}));

const sectionsFor = (hasContact: boolean): PageSection[] => [
  STORY_SECTION,
  ...FAQ_SECTIONS,
  BIBLE_SECTION,
  ...(hasContact ? [CONTACT_SECTION] : []),
];

const SECTIONS_WITH_CONTACT = sectionsFor(true);
const SECTIONS_WITHOUT_CONTACT = sectionsFor(false);
const SECTION_IDS_WITH_CONTACT = SECTIONS_WITH_CONTACT.map(({ id }) => id);
const SECTION_IDS_WITHOUT_CONTACT = SECTIONS_WITHOUT_CONTACT.map(
  ({ id }) => id,
);

const sectionClassName = "scroll-mt-6 pt-1 pb-3";
const sectionTitleClassName =
  "mt-4 mb-3 text-[19px] font-semibold text-foreground";

/* Every answer stays open on the page, so people and search engines can read them all. */
export const HelpPage = () => {
  usePageMeta("help");
  useScrollToHash();
  const email = supportEmail();
  const sections = email ? SECTIONS_WITH_CONTACT : SECTIONS_WITHOUT_CONTACT;
  const active = useActiveSection(
    email ? SECTION_IDS_WITH_CONTACT : SECTION_IDS_WITHOUT_CONTACT,
  );

  return (
    <div className={pageClassName}>
      <div className="mx-auto grid max-w-250 gap-8 lg:grid-cols-[220px_1fr]">
        <OnThisPage sections={sections} active={active} />
        <article className="min-w-0 text-[14.5px] leading-[1.7] text-foreground/90 [&_a]:font-semibold [&_a]:text-primary">
          <header className="mb-4 border-b border-border pb-5">
            <p className="m-0 section-label">
              About &amp; Help ·{" "}
              <span className="normal-case">{APP_VERSION_LABEL}</span>
            </p>
            <h1 className="mt-2 mb-2 text-[clamp(26px,4vw,34px)] leading-tight font-bold text-foreground">
              {PAGE_META.help.heading}
            </h1>
            <p className="m-0 text-[13.5px] text-muted-foreground">
              How {APP_NAME} works, answers to common questions, and how to
              reach us.
            </p>
            <TopicChips sections={sections} />
          </header>

          <section id={STORY_SECTION.id} className={sectionClassName}>
            <h2 className={sectionTitleClassName}>
              <span className="inline-flex items-center gap-2">
                <Heart size={18} className="text-primary" />
                {STORY_SECTION.title}
              </span>
            </h2>
            <p className="my-3 text-foreground">{ABOUT_STORY[0]}</p>
            {ABOUT_STORY.slice(1).map((paragraph) => (
              <p key={paragraph} className="my-3 text-muted-foreground">
                {paragraph}
              </p>
            ))}
          </section>

          {FAQ_GROUPS.map((group) => (
            <FaqSection key={group.title} group={group} />
          ))}

          <BibleTextSection />
          {email && <ContactSection email={email} />}

          <p className="mt-2 mb-0 text-[13.5px] text-muted-foreground">
            New to {APP_NAME}?{" "}
            <Link to={routes.manuscripts()}>Make your first slides</Link> or see
            the <Link to={routes.pricing()}>plans</Link>.
          </p>
        </article>
      </div>
    </div>
  );
};

/* The side list is hidden on small screens, so the topics show here instead. */
const TopicChips = ({ sections }: { sections: PageSection[] }) => (
  <nav aria-label="Topics" className="mt-4 flex flex-wrap gap-2 lg:hidden">
    {sections.map((section) => (
      <a
        key={section.id}
        href={`#${section.id}`}
        className="rounded-full border border-border px-3 py-1 text-[12.5px] font-medium! text-muted-foreground! no-underline hover:text-foreground!"
      >
        {section.title}
      </a>
    ))}
  </nav>
);

const FaqSection = ({ group }: { group: FaqGroup }) => (
  <section
    id={groupId(group)}
    aria-labelledby={`${groupId(group)}-title`}
    className={sectionClassName}
  >
    <h2 id={`${groupId(group)}-title`} className={sectionTitleClassName}>
      {group.title}
    </h2>
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-secondary/40">
      {group.faqs.map((faq) => (
        <div key={faq.question} className="px-4.5 py-4">
          <h3 className="m-0 text-[15px] leading-snug font-semibold text-foreground">
            {faq.question}
          </h3>
          <p className="mt-1.5 mb-0 text-[14px] leading-[1.7] text-muted-foreground">
            {faq.answer}
          </p>
        </div>
      ))}
    </div>
  </section>
);

const BibleTextSection = () => (
  <section id={BIBLE_SECTION.id} className={sectionClassName}>
    <h2 className={sectionTitleClassName}>{BIBLE_SECTION.title}</h2>
    <p className="my-3 text-muted-foreground">
      {APP_NAME} comes with two Bible translations: the{" "}
      <strong className="text-foreground">King James Version (KJV)</strong> and
      the{" "}
      <strong className="text-foreground">
        American Standard Version (ASV, 1901)
      </strong>
      . Both are in the{" "}
      <strong className="text-foreground">public domain</strong>. That means
      they belong to everyone, and you are free to read, show, copy and share
      them. Your church does not need any permission or licence to use them. The
      one exception is the KJV in the United Kingdom, where the Crown still
      holds the printing rights.
    </p>
    <p className="my-3 text-muted-foreground">
      The Bible text comes from{" "}
      <a
        href="https://www.npmjs.com/package/holy-bible"
        target="_blank"
        rel="noreferrer"
      >
        holy-bible
      </a>
      , a free, open-source library shared under the MIT License. Newer
      translations such as the NIV, ESV, NLT and NKJV are protected by copyright
      and cannot be shared freely, so {APP_NAME} does not include them.
    </p>
  </section>
);

const ContactSection = ({ email }: { email: string }) => (
  <section id={CONTACT_SECTION.id} className={sectionClassName}>
    <h2 className={sectionTitleClassName}>{CONTACT_SECTION.title}</h2>
    <p className="mt-0 mb-4 text-muted-foreground">
      Found a bug, have an idea, or want to tell us how your church uses{" "}
      {APP_NAME}? We would love to hear from you.
    </p>
    <a
      href={`mailto:${email}`}
      className="inline-flex max-w-full items-center gap-2.25 rounded-[11px] bg-primary px-4 py-2.75 text-sm font-semibold text-white! no-underline"
    >
      <Mail size={16} className="shrink-0" />
      <span className="min-w-0 break-all">{email}</span>
    </a>
  </section>
);
