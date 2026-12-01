// IDs are permanent. Update TOS_VERSION when published policy wording changes.
export interface TermsRule {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly enforceable: boolean
}

export const TOS_VERSION = '1.0'

export const GENERAL_TOS: readonly TermsRule[] = [
  {
    id: "TOS-01",
    title: "No Spam",
    description: "Do not submit repetitive, irrelevant, or unsolicited posts or messages.",
    enforceable: true,
  },
  {
    id: "TOS-02",
    title: "No Misleading Posts",
    description: "Provide accurate information when submitting lost or found items.",
    enforceable: true,
  },
  {
    id: "TOS-03",
    title: "No Impersonation",
    description: "Do not impersonate another user, organization, administrator, or moderator.",
    enforceable: true,
  },
  {
    id: "TOS-04",
    title: "No Harassment",
    description: "Treat other users respectfully. Threats, harassment, discrimination, and abusive behavior are prohibited.",
    enforceable: true,
  },
  {
    id: "TOS-05",
    title: "No False Ownership Claims",
    description: "Do not claim items that do not belong to you or provide false proof of ownership.",
    enforceable: true,
  },
  {
    id: "TOS-06",
    title: "Respect User Privacy",
    description: "Do not publicly disclose another person's sensitive or private information without permission.",
    enforceable: true,
  },
  {
    id: "TOS-07",
    title: "No Prohibited Items",
    description: "Do not use the platform to distribute illegal, dangerous, stolen, or prohibited items.",
    enforceable: true,
  },
  {
    id: "TOS-08",
    title: "No Fraud or Scams",
    description: "Do not deceive users for financial gain, personal information, or possession of property.",
    enforceable: true,
  },
  {
    id: "TOS-09",
    title: "Respect Organization Policies",
    description: "Follow your organization's lost-and-found procedures, including designated drop-off locations and item recovery requirements.",
    enforceable: true,
  },
  {
    id: "TOS-10",
    title: "No System Abuse",
    description: "Do not attempt to bypass suspensions, manipulate system functionality, or gain unauthorized access.",
    enforceable: true,
  },
]

export const MARKETPLACE_TOS: readonly TermsRule[] = [
  {
    id: "MKT-01",
    title: "Charitable Contributions",
    description: "Users are strongly encouraged to direct sale proceeds toward an approved charity listed by their organization.",
    enforceable: false,
  },
  {
    id: "MKT-02",
    title: "Accurate Item Descriptions",
    description: "Listings must accurately describe an item's condition, functionality, and known defects.",
    enforceable: true,
  },
  {
    id: "MKT-03",
    title: "Eligible Items Only",
    description: "Only eligible, unclaimed items that users are authorized to transfer may be listed.",
    enforceable: true,
  },
  {
    id: "MKT-04",
    title: "No Marketplace Scams",
    description: "Fraudulent listings, deceptive payment requests, and dishonest transactions are prohibited.",
    enforceable: true,
  },
  {
    id: "MKT-05",
    title: "Honest Charity Representation",
    description: "Do not falsely claim that proceeds have been donated to a charity.",
    enforceable: true,
  },
  {
    id: "MKT-06",
    title: "Safe Item Exchanges",
    description: "Follow organization-approved procedures when arranging item pickups or exchanges.",
    enforceable: true,
  },
  {
    id: "MKT-07",
    title: "Prohibited Listings",
    description: "Illegal, stolen, dangerous, restricted, or sensitive personal items may not be listed.",
    enforceable: true,
  },
  {
    id: "MKT-08",
    title: "Honor Transaction Agreements",
    description: "Users must honor agreed transaction terms and must not knowingly misrepresent item availability.",
    enforceable: true,
  },
]

export const GENERAL_TOS_ENFORCEMENT =
  "Violations of these Terms of Service may result in post removal, temporary suspension, or account restrictions within the applicable organization."

export const MARKETPLACE_TOS_ENFORCEMENT =
  "Violations of the Marketplace Terms of Service may result in listing removal, marketplace restrictions, or suspension from the applicable organization."

export function getTermsRuleById(id: string): TermsRule | undefined {
  return GENERAL_TOS.find((rule) => rule.id === id)
    ?? MARKETPLACE_TOS.find((rule) => rule.id === id)
}
