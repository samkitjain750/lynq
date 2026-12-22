import { LegalDocumentPage } from "./LegalDocumentPage";

const UPDATED = "June 2026";

export default function AcceptableUsePage() {
  return (
    <LegalDocumentPage
      title="Acceptable Use Policy"
      description="Rules for using LYNQ responsibly and lawfully."
      updated={UPDATED}
      sections={[
        {
          title: "Purpose",
          body: (
            <p>This Acceptable Use Policy outlines activities that are prohibited on LYNQ.</p>
          ),
        },
        {
          title: "Prohibited Activities",
          body: (
            <>
              <p>Users may not use LYNQ for:</p>
              <p className="mt-4 font-medium text-foreground">Illegal Activities</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Fraud</li>
                <li>Money laundering</li>
                <li>Identity theft</li>
                <li>Distribution of illegal content</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Security Violations</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Hacking</li>
                <li>Unauthorized access</li>
                <li>Malware distribution</li>
                <li>Network abuse</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Harmful Content</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Harassment</li>
                <li>Hate speech</li>
                <li>Threats</li>
                <li>Violent content</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Intellectual Property Violations</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Copyright infringement</li>
                <li>Trademark infringement</li>
                <li>Unauthorized use of content</li>
              </ul>
              <p className="mt-4 font-medium text-foreground">Spam & Abuse</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Mass unsolicited messaging</li>
                <li>Deceptive promotions</li>
                <li>Fake profiles</li>
                <li>Manipulative traffic generation</li>
              </ul>
            </>
          ),
        },
        {
          title: "Enforcement",
          body: (
            <>
              <p>We may:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>Remove content</li>
                <li>Suspend accounts</li>
                <li>Terminate access</li>
                <li>Report illegal activity to authorities</li>
              </ul>
              <p>without prior notice when necessary.</p>
            </>
          ),
        },
      ]}
    />
  );
}
