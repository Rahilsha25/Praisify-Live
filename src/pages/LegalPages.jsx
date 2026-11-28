import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const LEGAL_LINKS = [
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
  { to: "/refunds", label: "Refunds & cancellation" },
  { to: "/contact", label: "Contact" },
];

const CONTACT_EMAIL = "rahilsha2000@gmail.com";
const LAST_UPDATED = "November 28, 2026";

const PAGES = {
  privacy: {
    title: "Privacy Notice",
    intro: "This notice explains what Praisify currently collects, how it is used, and the choices available to you.",
    sections: [
      {
        title: "Information we handle",
        paragraphs: [
          "Account information includes your email address, a password hash (not your plain-text password), email-verification and password-reset records, and session information. If you sign in with Google, we receive the email address returned for that sign-in.",
          "Feedback submissions can include a reviewer's name, optional role, rating, written testimonial, answers to extra questions, the collection link used, submission time, and separate optional permissions for widget display and social-media image sharing. Account owners can view and export submissions.",
          "If you subscribe to Pro, Praisify stores subscription identifiers, plan, status, and billing-period dates. Razorpay processes checkout and payment details; Praisify does not store full card or bank credentials.",
          "The site uses an essential session cookie for sign-in and local browser storage to remember that a feedback form was submitted. PostHog analytics and session-recording code are loaded, with data sent to ap.emergent.sh; session recordings may capture page content and interactions. The current app does not provide an analytics opt-out control.",
        ],
      },
      {
        title: "How information is used",
        paragraphs: [
          "We use information to provide account access, send verification and password-reset messages when email delivery is configured, collect and manage feedback, generate owner-requested reports, administer subscriptions, protect the service, and understand product usage.",
          "A feedback submission is shared with the business owner who created the collection form. A testimonial appears in a public Praisify widget only when its reviewer has opted in to public display and the business owner has approved it. Extra-question answers are not included in public widgets.",
          "Social-media image sharing requires a separate optional reviewer permission and owner approval. If the owner chooses to share a downloaded image, the social platform may receive and process the testimonial, name, optional role, and rating under its own terms. Praisify does not post images for business owners.",
        ],
      },
      {
        title: "Service providers",
        paragraphs: [
          "Praisify uses providers to operate the service, including Vercel for the frontend, Render and Neon for the API and database, Google for optional sign-in, PostHog for analytics and session recording, Postmark for account emails when configured, and Razorpay for subscription checkout and payment processing. These providers process information as needed to provide their services.",
          "Providers may process information in locations outside your own. Their handling of data is also subject to their own terms and privacy notices.",
        ],
      },
      {
        title: "Retention and your choices",
        paragraphs: [
          "Account information is kept while the account is in use. Business owners can delete individual testimonials from their dashboard. Praisify does not currently offer a self-service account-deletion control; contact us to request account closure, correction, or removal of information. Some records may need to be retained for security, payment, or other applicable requirements.",
          "Public-display permission is optional. If you do not opt in, your testimonial will not appear in a Praisify public widget. To ask us to review or remove a submission, contact us using the details below.",
          "Permission for a business to share a testimonial image on its social channels is separate and optional. For a post already shared by a business, contact that business and the relevant platform about removal.",
        ],
      },
      {
        title: "Contact",
        paragraphs: [
          `Praisify is operated by Rahilsha Diwan in Anand, Gujarat, India. For privacy questions or requests, email ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "These terms describe the basic rules for using Praisify to collect, manage, export, and display customer feedback.",
    sections: [
      {
        title: "Using Praisify",
        paragraphs: [
          "Provide accurate account information and keep your sign-in credentials private. You are responsible for activity performed through your account and for using the service lawfully.",
          "Do not use Praisify to submit or publish false, misleading, unlawful, or harmful content, or to interfere with the service or another person's rights.",
        ],
      },
      {
        title: "Feedback and public display",
        paragraphs: [
          "Reviewers keep ownership of the material they submit. Submissions are shared with the business owner for review. A reviewer can optionally permit public display; a business owner must also approve the testimonial before it appears in a Praisify widget. Extra-question answers are not displayed in public widgets.",
          "Creating a social-media image requires separate reviewer permission and owner approval. Business owners are responsible for using feedback appropriately, respecting reviewer choices, and checking that content is suitable for the channel where they choose to share it.",
        ],
      },
      {
        title: "Plans, payments, and cancellation",
        paragraphs: [
          "Praisify has a free plan and an optional Pro subscription. Current displayed Pro pricing is ₹249 for the first monthly cycle and ₹499 per month thereafter, or ₹4,999 per year. The price and renewal terms shown during checkout apply to that purchase.",
          "Payments are processed by Razorpay. You can request cancellation from the dashboard. Cancellation stops future renewal at the end of the current billing period; Pro access remains until that period ends.",
          "Refund requests are reviewed individually. This policy does not remove any rights that cannot be limited under applicable law. See the Refunds & Cancellation page for how to contact us.",
        ],
      },
      {
        title: "Service changes and contact",
        paragraphs: [
          "Features and plan details may change as Praisify develops. We will make reasonable efforts to keep important service and billing information clear. Contact us if you have a question about these terms.",
          `Praisify is operated by Rahilsha Diwan in Anand, Gujarat, India. Contact: ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
  refunds: {
    title: "Refunds & Cancellation",
    intro: "Here is how Praisify Pro cancellation and refund requests are currently handled.",
    sections: [
      {
        title: "Cancel a subscription",
        paragraphs: [
          "You can request cancellation in the Praisify dashboard. Cancellation is scheduled for the end of your current billing period, so the subscription will not renew after that period. Pro access remains available until the period ends.",
        ],
      },
      {
        title: "Request a refund",
        paragraphs: [
          "Refunds are not automatic. We review refund requests individually, taking the circumstances and applicable requirements into account. To request a review, email us with the account email, payment date, and Razorpay payment or subscription reference. Do not send full card or bank details.",
          "Nothing in this page is intended to limit any refund or consumer rights that apply and cannot legally be excluded.",
        ],
      },
      {
        title: "Current Pro pricing",
        paragraphs: [
          "The current displayed prices are ₹249 for the first monthly cycle followed by ₹499 per month, or ₹4,999 per year. Confirm the price and billing period shown in Razorpay Checkout before completing payment.",
        ],
      },
      {
        title: "Contact",
        paragraphs: [`For cancellation or refund questions, email ${CONTACT_EMAIL}.`],
      },
    ],
  },
  contact: {
    title: "Contact Praisify",
    intro: "We welcome questions about accounts, feedback, privacy, subscriptions, and refunds.",
    sections: [
      {
        title: "Get in touch",
        paragraphs: [
          `Email: ${CONTACT_EMAIL}`,
          "Operator: Rahilsha Diwan, Anand, Gujarat, India.",
          "For a payment or refund request, include the account email and relevant Razorpay payment or subscription reference. Never email full payment-card or bank credentials.",
        ],
      },
    ],
  },
};

export default function LegalPage({ page }) {
  const content = PAGES[page];

  return (
    <div className="min-h-screen bg-[#fbfaf7] px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="font-display text-xl font-extrabold tracking-tight text-slate-950">
            Praisify<span className="text-amber-500">.</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700">
            <ArrowLeft className="h-4 w-4" /> Back to Praisify
          </Link>
        </header>

        <main className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:mt-12 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Praisify policies</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{content.title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{content.intro}</p>
          <p className="mt-2 text-xs text-slate-400">Last updated {LAST_UPDATED}</p>

          <div className="mt-8 space-y-7">
            {content.sections.map((section) => (
              <section key={section.title}>
                <h2 className="font-display text-lg font-bold text-slate-900">{section.title}</h2>
                <div className="mt-2 space-y-3">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="text-sm leading-7 text-slate-600">{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {page === "contact" && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="mt-7 inline-flex rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              Email Praisify
            </a>
          )}
        </main>

        <nav aria-label="Legal pages" className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-500">
          {LEGAL_LINKS.map((item) => (
            <Link key={item.to} to={item.to} className="hover:text-indigo-700">{item.label}</Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
