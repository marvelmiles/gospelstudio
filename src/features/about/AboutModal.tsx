import { Heart, Mail } from "lucide-react";
import { useStore } from "../../store/useStore";
import { Modal } from "@/components/shared/Modal";
import { APP_NAME, APP_VERSION_LABEL } from "../../lib/appInfo";
import { supportEmail } from "../../lib/supportEmail";
import { SectionTitle } from "@/components/shared/Field";
import { FAQ_GROUPS } from "./faqs";
import { FaqList } from "./FaqList";

const bodyClassName = "mt-0 text-[13.5px] leading-[1.7] text-muted-foreground";

export const AboutModal = () => {
  const overlay = useStore((s) => s.overlay);
  const close = useStore((s) => s.closeOverlay);

  return (
    <Modal
      open={overlay === "about"}
      onClose={close}
      title={
        <span>
          About & Help{" "}
          <span className="text-xs text-subtle-foreground">
            {APP_VERSION_LABEL}
          </span>
        </span>
      }
      width={640}
    >
      <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.6px] text-primary uppercase">
        <Heart size={14} /> Why {APP_NAME}
      </div>
      <p className="mt-2.5 text-sm leading-[1.7] text-foreground">
        {APP_NAME} began in a church media room. Every Sunday the laptops there
        ran several programs at once, one for lyrics, another for scripture,
        others for the cameras and the broadcast, and over time the machines
        slowed down under the load. Slides lagged, the picture stuttered, and
        both the congregation and the people watching online saw every hiccup.
        Keeping it all going also took an operator who really understood the
        technology.
      </p>
      <p className="mt-2.5 text-sm leading-[1.7] text-muted-foreground">
        {APP_NAME} was built to replace that stack with one light tool. Songs,
        Bible verses, media, cameras, recording and live streaming all sit in
        one place that opens in a browser, with nothing to install and no pile
        of programs to juggle. It keeps working offline, runs smoothly on modest
        laptops and even phones, and is simple enough for any volunteer to pick
        up on a Sunday morning.
      </p>

      <SectionTitle>Frequently Asked Questions</SectionTitle>
      <FaqList groups={FAQ_GROUPS} />

      <SectionTitle>Bible Text &amp; Licensing</SectionTitle>
      <p className={bodyClassName}>
        {APP_NAME} comes with two Bible translations: the{" "}
        <strong className="text-foreground">King James Version (KJV)</strong>{" "}
        and the{" "}
        <strong className="text-foreground">
          American Standard Version (ASV, 1901)
        </strong>
        . Both are in the{" "}
        <strong className="text-foreground">public domain</strong>. That means
        they belong to everyone, and you are free to read, show, copy and share
        them. Your church does not need any permission or licence to use them.
        The one exception is the KJV in the United Kingdom, where the Crown
        still holds the printing rights.
      </p>
      <p className={bodyClassName}>
        The Bible text comes from{" "}
        <a
          href="https://www.npmjs.com/package/holy-bible"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-primary"
        >
          holy-bible
        </a>
        , a free, open-source library shared under the MIT License. Newer
        translations such as the NIV, ESV, NLT and NKJV are protected by
        copyright and cannot be shared freely, so {APP_NAME} does not include
        them.
      </p>

      <ContactUs />
    </Modal>
  );
};

const ContactUs = () => {
  const email = supportEmail();
  if (!email) return null;

  return (
    <>
      <SectionTitle>Contact us</SectionTitle>
      <p className="mt-0 mb-4 text-[13.5px] leading-[1.6] text-muted-foreground">
        Found a bug, have an idea, or want to tell us how your church uses{" "}
        {APP_NAME}? We would love to hear from you.
      </p>
      <a
        href={`mailto:${email}`}
        className="inline-flex max-w-full items-center gap-2.25 rounded-[11px] bg-primary px-4 py-2.75 text-sm font-semibold text-white no-underline"
      >
        <Mail size={16} className="shrink-0" />
        <span className="min-w-0 break-all">{email}</span>
      </a>
    </>
  );
};
