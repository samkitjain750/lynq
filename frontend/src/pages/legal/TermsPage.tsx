import { LegalDocumentPage } from "./LegalDocumentPage";

const UPDATED = "June 2026";

export default function TermsPage() {
  return (
    <LegalDocumentPage
      title="Terms of Service"
      description="These terms govern your use of LYNQ and our related services."
      updated={UPDATED}
      sections={[
        {
          title: "1. Introduction",
          body: (
            <>
              <p>Welcome to LYNQ (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;).</p>
              <p>
                LYNQ provides digital profile pages, link management tools, QR code tools, analytics, and related
                services through our platform.
              </p>
              <p>By accessing or using LYNQ, you agree to these Terms of Service.</p>
              <p>If you do not agree, please do not use our services.</p>
            </>
          ),
        },
        {
          title: "2. Eligibility",
          body: (
            <>
              <p>You must be at least 13 years old to use LYNQ.</p>
              <p>
                If you are using LYNQ on behalf of a company or organization, you represent that you have authority to
                bind that entity to these terms.
              </p>
            </>
          ),
        },
        {
          title: "3. User Accounts",
          body: (
            <>
              <p>You are responsible for:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Maintaining account security</li>
                <li>Protecting your password</li>
                <li>All activity under your account</li>
              </ul>
              <p>You must provide accurate information when creating an account.</p>
            </>
          ),
        },
        {
          title: "4. Acceptable Use",
          body: (
            <>
              <p>You may not use LYNQ to:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Violate any law or regulation</li>
                <li>Distribute malware or harmful software</li>
                <li>Engage in phishing or scams</li>
                <li>Promote illegal activities</li>
                <li>Infringe intellectual property rights</li>
                <li>Upload harmful, offensive, or abusive content</li>
              </ul>
              <p>We reserve the right to suspend accounts violating these rules.</p>
            </>
          ),
        },
        {
          title: "5. Content Ownership",
          body: (
            <>
              <p>You retain ownership of content you upload to LYNQ.</p>
              <p>
                By using the platform, you grant us a limited license to store, display, and process your content for
                the purpose of operating the service.
              </p>
            </>
          ),
        },
        {
          title: "6. Service Availability",
          body: (
            <>
              <p>We strive to keep LYNQ available at all times.</p>
              <p>However, we do not guarantee uninterrupted or error-free service.</p>
              <p>Features may change, be modified, or discontinued at any time.</p>
            </>
          ),
        },
        {
          title: "7. Subscription & Billing",
          body: (
            <>
              <p>Certain features may require a paid subscription.</p>
              <p>Subscriptions are billed according to the selected plan.</p>
              <p>Failure to pay may result in restricted access to premium features.</p>
            </>
          ),
        },
        {
          title: "8. Termination",
          body: (
            <>
              <p>We may suspend or terminate accounts that violate these Terms.</p>
              <p>You may stop using the service at any time.</p>
            </>
          ),
        },
        {
          title: "9. Limitation of Liability",
          body: (
            <>
              <p>LYNQ is provided &quot;as is&quot; without warranties of any kind.</p>
              <p>
                To the maximum extent permitted by law, LYNQ shall not be liable for indirect, incidental, or
                consequential damages.
              </p>
            </>
          ),
        },
        {
          title: "10. Changes to Terms",
          body: (
            <>
              <p>We may update these Terms from time to time.</p>
              <p>Continued use of the platform constitutes acceptance of revised Terms.</p>
            </>
          ),
        },
      ]}
    />
  );
}
