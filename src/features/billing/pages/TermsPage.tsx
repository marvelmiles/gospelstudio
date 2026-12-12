import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BILLING_TERMS_SECTION,
  BILLING_TERMS_VERSION,
  EXTRA_TIME,
  PLANS,
  TRIAL_DAYS,
  TRIAL_PLAN,
  PLAN_END_REMINDER_DAYS,
  PRICE_NOTICE_DAYS,
  TRIAL_REMINDER_DAYS,
  YEARLY_DISCOUNT_PERCENT,
} from "@/contracts/billingContract";
import { pageClassName } from "@/components/shared/PageHeader";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import { APP_NAME } from "../../../lib/appInfo";
import { supportEmail } from "../../../lib/supportEmail";
import { cn } from "../../../lib/utils";
import routes from "../../../routes";
import { formatLongDate, formatSize } from "../lib/billingFormat";

const FREE = PLANS.free.limits;
const TRIAL_NAME = PLANS[TRIAL_PLAN].name;
const VALID_MONTHS = Math.round(EXTRA_TIME.validDays / 30.4);
const listOfDays = (days: readonly number[]): string =>
  days.join(", ").replace(/, (\d+)$/, " and $1");
const reminderDays = listOfDays(TRIAL_REMINDER_DAYS);
const planEndReminderDays = listOfDays(PLAN_END_REMINDER_DAYS);

interface Section {
  id: string;
  title: string;
  body: ReactNode;
}

const SECTIONS: Section[] = [
  {
    id: BILLING_TERMS_SECTION,
    title: "Billing and payments",
    body: (
      <>
        <p>
          Payments go through Paystack, our payment provider. We never see or
          store your full card number.
        </p>
        <p>
          <strong>All prices are in naira.</strong> Checkout shows the exact
          amount before you pay. Your plan renews at the price you paid when it
          started, unless we tell you about a change first: see{" "}
          <a href="#price-changes">Price changes</a>.
        </p>
        <p>
          Cards from outside Nigeria are charged in naira, and your bank
          converts the amount to your currency. Your bank may charge its own fee
          for that.
        </p>
        <p>
          Plans are paid by card. Extra streaming time can also be paid by bank
          transfer, USSD or bank account. Plans renew automatically every month
          or year until you cancel, and each renewal is charged to the card used
          for your last plan payment at the start of the new period.
        </p>
        <p>
          A period runs to the same date in the next month or year. A monthly
          plan that starts on February 24 renews on March 24, and a yearly plan
          that starts on January 1, 2026 renews on January 1, 2027. When the
          next month has no such date, the period ends on that month's last day:
          a plan started on January 31 renews on February 28, or February 29 in
          a leap year, and a yearly plan started on February 29 renews on
          February 28. A cancelled plan ends on the last day of its period.
        </p>
        <p>
          Before we charge you, a box shows what will happen and when you will
          be billed next. Nothing happens until you tick the box and confirm.
        </p>
        <p>
          Every payment shows on the Billing page as an invoice you can download
          as a PDF.
        </p>
      </>
    ),
  },
  {
    id: "price-changes",
    title: "Price changes",
    body: (
      <>
        <p>
          <strong>
            Our prices are fixed, but they may go up if the naira weakens
            against other currencies.
          </strong>
        </p>
        <ul>
          <li>
            If your plan&apos;s price goes up, we email you at least{" "}
            {PRICE_NOTICE_DAYS.month} days before a monthly renewal, or{" "}
            {PRICE_NOTICE_DAYS.year} days before a yearly one. The new price
            applies from that renewal. You can cancel before then and keep your
            plan until the end of the period you paid for.
          </li>
          <li>
            If a rise comes too close to your renewal for that notice, the
            renewal stays at your current price, and the new price applies from
            the one after.
          </li>
          <li>
            If prices come down, your next renewal is charged the lower price.
          </li>
          <li>
            New plans, upgrades and extra time are charged at the price shown on
            the day you pay.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "no-refunds",
    title: "No refunds or credit",
    body: (
      <>
        <p>
          <strong>All payments are final.</strong> We don&apos;t give refunds,
          and we don&apos;t give credit towards a later payment. This covers:
        </p>
        <ul>
          <li>the time left on your plan when you cancel;</li>
          <li>
            the time left on your plan when you upgrade to a bigger plan or from
            monthly to yearly;
          </li>
          <li>
            usage left on your plan when it ends or is replaced, which
            doesn&apos;t carry over;
          </li>
          <li>extra streaming time, whether you use it or not.</li>
        </ul>
        <p>
          If you pay twice for the same plan, we refund the extra payment in
          full, automatically. If you think another charge is a mistake, contact
          us. If a payment is refunded or reversed, for example after a card
          dispute, what it paid for ends at once.
        </p>
      </>
    ),
  },
  {
    id: "plans",
    title: "Plans and prices",
    body: (
      <>
        <p>
          Plans, prices and limits are on the{" "}
          <Link to={routes.pricing()}>pricing page</Link>, which always shows
          today&apos;s prices.
        </p>
        <p>
          Yearly billing costs about {YEARLY_DISCOUNT_PERCENT}% less than twelve
          monthly payments. Prices are rounded up to the whole naira.
        </p>
        <p>
          To move to another plan, see <a href="#switching">Switching plans</a>.
        </p>
      </>
    ),
  },
  {
    id: "switching",
    title: "Switching plans",
    body: (
      <>
        <p>
          <strong>You can only switch up.</strong> While a plan is active you
          can move to a bigger plan, from monthly to yearly, or both. You
          can&apos;t switch down to a smaller plan, from yearly to monthly, or
          from a bigger yearly plan to a smaller yearly plan.
        </p>
        <ul>
          <li>
            <strong>Upgrading</strong>: you pay the full price of the new plan,
            at today&apos;s price, when you confirm. The new plan and its limits
            start straight away, and its renewal date is counted from that day.
          </li>
          <li>
            <strong>Your old plan ends</strong> the moment the new one starts.
            It is not billed again.{" "}
            <strong>
              Time left on it isn&apos;t refunded or credited, and its unused
              usage doesn&apos;t carry over.
            </strong>
          </li>
          <li>
            <strong>To move down</strong>, cancel your current plan. It stays on
            until the end of the period you paid for, then the account moves to
            Free. After that, choose the plan you want from the pricing page.
          </li>
          <li>
            Before you pay, a box shows the price, when the new plan starts and
            what happens to your current one. Nothing changes until you confirm
            and the payment goes through.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "trial",
    title: "Free trial",
    body: (
      <>
        <p>
          New accounts get {TRIAL_DAYS} days of {TRIAL_NAME} free, with no card.
          One trial per account.
        </p>
        <p>
          We email you {reminderDays} days before it ends. Then the account
          moves to Free on its own. Nothing is charged. Choosing a paid plan
          during the trial starts billing that day and ends the trial.
        </p>
      </>
    ),
  },
  {
    id: "cancelling",
    title: "Cancelling",
    body: (
      <>
        <p>
          Cancel any time on the Billing page. Cancelling stops the next
          payment.{" "}
          <strong>
            There is no refund or credit for the period you have paid for.
          </strong>{" "}
          You keep your plan and its limits until the end of the period you paid
          for, and you are not charged again. We email you {planEndReminderDays}{" "}
          days before it ends, and again when the account moves to Free:
        </p>
        <ul>
          <li>
            {FREE.streaming.hoursPerMonth} streaming hours a month,{" "}
            {FREE.streaming.platformsAtOnce} platform at a time, up to 720p.
          </li>
          <li>
            {formatSize(FREE.storageBytes)} cloud storage. Synced files are
            kept, but new uploads stop until the library fits.
          </li>
          <li>
            {FREE.signedInDevices} signed-in devices. The least recently used
            are signed out.
          </li>
          <li>Extra time you bought stays until it expires.</li>
        </ul>
        <p>
          Once your plan has ended you can choose any plan again, bigger or
          smaller, from the pricing page.
        </p>
      </>
    ),
  },
  {
    id: "failed-payments",
    title: "Failed payments",
    body: (
      <p>
        If a renewal fails, we email you and try your card again one day later,
        then two days after that. You can also pay now with another card from
        the Billing page. Your plan stays on for up to 3 days. If it still
        isn&apos;t paid, the account moves to Free until a plan is paid again.
      </p>
    ),
  },
  {
    id: "extra-time",
    title: "Pay as you go",
    body: (
      <>
        <p>
          Extra streaming time is a one-off top-up on any plan, including Free.
          You choose the hours, picture quality, live outputs and platforms at
          once.
        </p>
        <p>
          Price = hours x live outputs x the price per output hour, which is
          lower up to 720p than up to 1080p. The pricing page shows today&apos;s
          prices and the smallest purchase. {EXTRA_TIME.minHours} to{" "}
          {EXTRA_TIME.maxHours} hours, up to {EXTRA_TIME.maxOutputs} outputs. It
          does not renew.
        </p>
        <ul>
          <li>
            It has its own meter. Your plan&apos;s hours are used until you
            switch to it on the Usage page.
          </li>
          <li>
            While a stream uses it, its own limits apply instead of the
            plan&apos;s.
          </li>
          <li>If it runs out during a stream, the stream ends.</li>
          <li>It lasts {VALID_MONTHS} months from purchase.</li>
          <li>
            It can&apos;t be refunded, turned into credit or moved to another
            account, and stays when the plan changes.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "streaming-time",
    title: "How streaming time is counted",
    body: (
      <ul>
        <li>
          Time counts while your picture reaches at least one platform, by the
          clock.
        </li>
        <li>
          Sending one stream to several platforms counts once. One hour to
          YouTube and Facebook together uses 1 hour.
        </li>
        <li>
          Monthly hours reset on the 1st (UTC). Unused hours don&apos;t carry
          over.
        </li>
        <li>
          We email you at 80%, at 95%, and when hours run out. Then live streams
          stop until next month, unless you switch to extra time.
        </li>
      </ul>
    ),
  },
  {
    id: "several-devices",
    title: "Streaming from several devices",
    body: (
      <>
        <p>
          Every device signed in to the account shares one monthly allowance.
          Each device&apos;s streaming time is added to the account total.
        </p>
        <ul>
          <li>
            Two devices streaming a 1-hour service at the same time use 2 hours.
          </li>
          <li>
            Some plans limit how many devices can stream at the same time. A
            device over that limit can&apos;t go live until another ends.
          </li>
          <li>The Usage page shows the time used by each device.</li>
        </ul>
      </>
    ),
  },
  {
    id: "platforms-outputs",
    title: "Platforms and live outputs",
    body: (
      <>
        <p>
          Each plan sets two limits, counted across all devices of the account
          at the same moment:
        </p>
        <ul>
          <li>
            <strong>Live outputs at once</strong>: every destination each device
            sends to, added up. One device sending to YouTube and Facebook is 2
            outputs. Two devices each sending to YouTube are also 2.
          </li>
          <li>
            <strong>Platforms at once</strong>: the different services in use,
            such as YouTube and Facebook. Two devices both on YouTube count as 1
            platform.
          </li>
        </ul>
        <p>
          A stream that would go over either limit isn&apos;t started. Picture
          quality is capped at what your plan or extra time allows. Free streams
          use spare relay capacity and may wait when it is busy; paid plans have
          reserved capacity.
        </p>
      </>
    ),
  },
  {
    id: "devices",
    title: "Devices and storage",
    body: (
      <>
        <p>
          Each plan allows a number of signed-in devices. Signing in beyond that
          signs out the least recently used.
        </p>
        <p>
          Each plan includes cloud storage and a largest file size. If your
          library is over the limit after a plan change, nothing is deleted, but
          new uploads stop until it fits.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        When these terms change, we update the date above and ask you to agree
        again at your next purchase.
      </p>
    ),
  },
];

/* The section nearest the top of the screen, so the side list can show where the reader is. */
const useActiveSection = (ids: string[]): string => {
  const [active, setActive] = useState(ids[0] ?? "");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          visible.set(entry.target.id, entry.isIntersecting);
        const first = ids.find((id) => visible.get(id));
        if (first) setActive(first);
      },
      /* A section counts once its top passes the upper third of the screen. */
      { rootMargin: "-80px 0px -65% 0px" },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);

  return active;
};

const SECTION_IDS = SECTIONS.map((section) => section.id);

const ContactLine = () => {
  const email = supportEmail();
  return (
    <p>
      Questions about a payment?{" "}
      {email ? (
        <>
          Write to <a href={`mailto:${email}`}>{email}</a>.
        </>
      ) : (
        "Contact the team that runs this site."
      )}
    </p>
  );
};

export const TermsPage = () => {
  useDocumentTitle("Terms and conditions");
  const { hash } = useLocation();
  const active = useActiveSection(SECTION_IDS);

  useEffect(() => {
    if (!hash) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <div className={pageClassName}>
      <div className="mx-auto grid max-w-250 gap-8 lg:grid-cols-[220px_1fr]">
        <nav
          aria-label="On this page"
          className="hidden lg:sticky lg:top-6 lg:block lg:self-start"
        >
          <div className="mb-2 section-label">On this page</div>
          <ol className="m-0 grid list-none gap-0.5 border-l border-border p-0">
            {SECTIONS.map((section) => {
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
        <article className="min-w-0 text-[14.5px] leading-[1.7] text-foreground/90 [&_a]:font-semibold [&_a]:text-primary [&_li]:mb-1.5 [&_p]:my-3 [&_ul]:my-3 [&_ul]:pl-5">
          <header className="mb-6 border-b border-border pb-5">
            <p className="m-0 section-label">Terms and conditions</p>
            <h1 className="mt-2 mb-2 text-[clamp(26px,4vw,34px)] leading-tight font-bold text-foreground">
              Billing and pricing terms
            </h1>
            <p className="m-0 text-[13.5px] text-muted-foreground">
              Last updated{" "}
              {formatLongDate(`${BILLING_TERMS_VERSION}T00:00:00Z`)}. Ticking
              the box at checkout means you agree to these terms for {APP_NAME}.
            </p>
          </header>
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-6 border-b border-border pb-3 last:border-b-0"
            >
              <h2 className="mt-6 mb-1 text-[19px] font-semibold text-foreground">
                {section.title}
              </h2>
              {section.body}
            </section>
          ))}
          <ContactLine />
        </article>
      </div>
    </div>
  );
};
