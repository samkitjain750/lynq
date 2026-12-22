import { LegalDocumentPage } from "./LegalDocumentPage";

const UPDATED = "June 2026";

export default function CookiesPage() {
  return (
    <LegalDocumentPage
      title="Cookie Policy"
      description="How LYNQ uses cookies and similar technologies."
      updated={UPDATED}
      sections={[
        {
          title: "What Are Cookies?",
          body: (
            <>
              <p>Cookies are small text files stored on your device when you visit a website.</p>
              <p>They help websites remember information and improve user experience.</p>
            </>
          ),
        },
        {
          title: "How LYNQ Uses Cookies",
          body: (
            <>
              <p>We use cookies for:</p>
              <p className="mt-4 font-medium text-foreground">Essential Cookies</p>
              <p className="mt-1">Required for:</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Login sessions</li>
                <li>Security features</li>
                <li>Account functionality</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Analytics Cookies</p>
              <p className="mt-1">Used to understand:</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Profile views</li>
                <li>Link clicks</li>
                <li>Platform usage</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Performance Cookies</p>
              <p className="mt-1">Help improve:</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Loading speed</li>
                <li>Reliability</li>
                <li>User experience</li>
              </ul>
            </>
          ),
        },
        {
          title: "Managing Cookies",
          body: (
            <>
              <p>Most browsers allow you to:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>View cookies</li>
                <li>Delete cookies</li>
                <li>Block cookies</li>
              </ul>
              <p>Disabling cookies may affect some features of LYNQ.</p>
            </>
          ),
        },
        {
          title: "Changes",
          body: (
            <>
              <p>We may update this Cookie Policy periodically.</p>
              <p>Continued use of the platform indicates acceptance of updates.</p>
            </>
          ),
        },
      ]}
    />
  );
}
