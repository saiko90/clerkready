// State guides: federal ADA Title II dates plus each state's own agenda-posting rule.
// Counts: U.S. Census Bureau, 2022 Census of Governments (special district governments, all local governments).
export type StateGuide = {
  slug: string; state: string; districts: number; localGovs: number;
  law: string; rule: string; lawSource: { label: string; href: string };
  examples: string;
};

export const STATES: StateGuide[] = [
  { slug: "illinois", state: "Illinois", districts: 3218, localGovs: 6930,
    law: "the Illinois Open Meetings Act (5 ILCS 120/2.02)",
    rule: "the agenda of each regular meeting must be posted at least 48 hours in advance, and a public body whose staff maintains a website must also post the agenda there",
    lawSource: { label: "Illinois General Assembly, 5 ILCS 120/2.02", href: "https://ilga.gov/legislation/ilcs/documents/000501200K2.02.htm" },
    examples: "park, fire protection, library, sanitary, drainage, cemetery and mosquito abatement districts" },
  { slug: "texas", state: "Texas", districts: 2984, localGovs: 5533,
    law: "the Texas Open Meetings Act (Government Code § 551.043)",
    rule: "since September 1, 2025, the notice of a meeting must be posted at least three business days before the meeting (it used to be 72 hours), and many districts must also post it on their website",
    lawSource: { label: "Texas Legislature, H.B. 1522 (2025)", href: "https://capitol.texas.gov/tlodocs/89R/billtext/html/HB01522F.htm" },
    examples: "municipal utility districts (MUDs), water control and improvement districts, emergency services districts, hospital districts and groundwater conservation districts" },
  { slug: "california", state: "California", districts: 2949, localGovs: 4494,
    law: "the Ralph M. Brown Act (Government Code § 54954.2)",
    rule: "the agenda of a regular meeting must be posted at least 72 hours in advance, including on the agency's website, reachable from a prominent link on its home page",
    lawSource: { label: "California Government Code § 54954.2", href: "https://california.public.law/codes/ca_gov't_code_section_54954.2" },
    examples: "community services, water, irrigation, fire protection, recreation and park, cemetery and resource conservation districts" },
  { slug: "pennsylvania", state: "Pennsylvania", districts: 1712, localGovs: 4851,
    law: "the Sunshine Act as amended by Act 65 of 2021",
    rule: "the agenda must be available at least 24 hours before a public meeting, posted at the meeting place, at the agency's principal office and on its website if it has one",
    lawSource: { label: "Pennsylvania Municipal League summary of Act 65", href: "https://www.pml.org/wp-content/uploads/2021/07/New-Public-Meeting-Requirements-Under-the-Sunshine-Law.pdf" },
    examples: "municipal authorities for water, sewer and parking, and joint authorities set up by several municipalities" },
];
