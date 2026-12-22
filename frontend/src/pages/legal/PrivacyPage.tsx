import { LegalDocumentPage } from "./LegalDocumentPage";

const UPDATED = "June 2026";

export default function PrivacyPage() {
  return (
    <LegalDocumentPage
      title="Privacy Policy"
      description="How LYNQ collects, uses, and protects your information."
      updated={UPDATED}
      sections={[
        {
          title: "Introduction",
          body: (
            <>
              <p>LYNQ respects your privacy.</p>
              <p>This Privacy Policy explains how we collect, use, and protect your information.</p>
            </>
          ),
        },
        {
          title: "Information We Collect",
          body: (
            <>
              <p className="font-medium text-foreground">Information You Provide</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Name</li>
                <li>Email address</li>
                <li>Username</li>
                <li>Profile information</li>
                <li>Links and content you add</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Automatically Collected Information</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Device information</li>
                <li>Browser information</li>
                <li>IP address</li>
                <li>Usage analytics</li>
                <li>QR scans and link clicks</li>
              </ul>
            </>
          ),
        },
        {
          title: "How We Use Information",
          body: (
            <>
              <p>We use information to:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Operate the platform</li>
                <li>Provide customer support</li>
                <li>Improve our services</li>
                <li>Analyze usage trends</li>
                <li>Prevent abuse and fraud</li>
                <li>Communicate service updates</li>
              </ul>
            </>
          ),
        },
        {
          title: "Data Sharing",
          body: (
            <>
              <p>We do not sell personal information.</p>
              <p>We may share information with:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Hosting providers</li>
                <li>Analytics providers</li>
                <li>Payment processors</li>
                <li>Legal authorities when required by law</li>
              </ul>
            </>
          ),
        },
        {
          title: "Data Security",
          body: (
            <>
              <p>We implement reasonable security measures to protect user information.</p>
              <p>However, no system can be guaranteed 100% secure.</p>
            </>
          ),
        },
        {
          title: "Data Retention",
          body: (
            <p>
              We retain information as long as necessary to provide services and comply with legal obligations.
            </p>
          ),
        },
        {
          title: "User Rights",
          body: (
            <>
              <p>You may:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Access your data</li>
                <li>Correct inaccurate information</li>
                <li>Request account deletion</li>
                <li>Request export of your data</li>
              </ul>
            </>
          ),
        },
      ]}
    />
  );
}
