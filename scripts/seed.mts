/**
 * Seed script — creates clearly labeled DEMONSTRATION data for the
 * BRUH-ENAT hackathon demo, plus reference data (categories, services,
 * locations) and VERIFIED Ethiopian emergency contact numbers with sources.
 *
 * Every demo organization is explicitly marked "(Demo)" and its description
 * begins with "[Demonstration data]" — nothing here represents a real
 * organization. Run: npm run db:seed   (skips when data already exists)
 */
import bcrypt from "bcryptjs";
import { loadEnvFile, LOCAL_DEV_DATABASE_URL } from "@shared/env";
import { getDb } from "@shared/db/client";
import {
  categories,
  services,
  locations,
  organizations,
  organizationUsers,
  organizationLicenses,
  organizationServices,
  operatingHours,
  posts,
  announcements,
  events,
  eventMedia,
  awarenessArticles,
  reviews,
  reviewResponses,
  administrators,
  emergencyContacts,
} from "@shared/db/schema";
import { sql } from "drizzle-orm";
import { isNeonUrl, isPostgresUrl } from "./db-url.mts";

loadEnvFile();
if (!isPostgresUrl(process.env.DATABASE_URL)) {
  console.log("[seed] No PostgreSQL DATABASE_URL — using embedded local dev database");
  process.env.DATABASE_URL = LOCAL_DEV_DATABASE_URL;
}

const DEMO_PASSWORD = "Demo2024!";
const NOW = new Date();
const day = (n: number) => new Date(NOW.getTime() + n * 24 * 3600 * 1000);
const dateStr = (d: Date) => d.toISOString().slice(0, 10);

const DEMO_NOTE =
  "[Demonstration data for the BRUH-ENAT hackathon — this is a fictional organization created to showcase the platform.]";

async function main(): Promise<void> {
  const db = getDb();
  const [{ n: existing }] = await db.select({ n: sql<number>`count(*)::int` }).from(organizations);
  if (Number(existing) > 0) {
    console.log("[seed] Database already contains data — skipping. Use FORCE_SEED=1 to seed anyway.");
    if (process.env.FORCE_SEED !== "1") return;
    console.log("[seed] FORCE_SEED=1 — clearing existing demo data first…");
    await db.execute(sql`TRUNCATE organizations, administrators, emergency_contacts CASCADE`);
  }

  console.log("[seed] seeding categories, services, locations…");
  const cats = await db
    .insert(categories)
    .values([
      { slug: "legal", name: "Legal Assistance", nameAm: "የሕግ ድጋፍ", description: "Legal aid, representation and rights education.", icon: "legal", sortOrder: 1 },
      { slug: "healthcare", name: "Healthcare", nameAm: "የጤና እንክብካቤ", description: "Medical care, maternal health and health outreach.", icon: "healthcare", sortOrder: 2 },
      { slug: "counseling", name: "Counseling & Mental Health", nameAm: "ምክርና የአእምሮ ጤና", description: "Psychological support, trauma counseling and wellness.", icon: "counseling", sortOrder: 3 },
      { slug: "protection", name: "Protection & Shelter", nameAm: "መከላከያና መጠለያ", description: "Safe shelter, protection services and crisis support.", icon: "protection", sortOrder: 4 },
      { slug: "education", name: "Education & Awareness", nameAm: "ትምህርትና ግንዛቤ", description: "Awareness programs, schooling support and life skills.", icon: "awareness", sortOrder: 5 },
      { slug: "economic", name: "Economic Empowerment", nameAm: "የኢኮኖሚ ማስቻል", description: "Vocational training, savings groups and livelihoods.", icon: "economic", sortOrder: 6 },
      { slug: "emergency", name: "Emergency Support", nameAm: "አስቸኳይ ድጋፍ", description: "Crisis response and urgent material support.", icon: "emergency", sortOrder: 7 },
      { slug: "family", name: "Family & Child Support", nameAm: "የቤተሰብና ልጅ ድጋፍ", description: "Family strengthening and child protection services.", icon: "family", sortOrder: 8 },
    ])
    .returning();

  const svcRows = await db
    .insert(services)
    .values([
      { slug: "legal-aid", name: "Free legal aid", categorySlug: "legal", icon: "legal" },
      { slug: "court-representation", name: "Court representation", categorySlug: "legal", icon: "legal" },
      { slug: "rights-education", name: "Rights education", categorySlug: "legal", icon: "awareness" },
      { slug: "gbv-legal-support", name: "GBV legal support", categorySlug: "legal", icon: "protection" },
      { slug: "medical-care", name: "Basic medical care", categorySlug: "healthcare", icon: "healthcare" },
      { slug: "maternal-health", name: "Maternal health", categorySlug: "healthcare", icon: "healthcare" },
      { slug: "health-outreach", name: "Community health outreach", categorySlug: "healthcare", icon: "healthcare" },
      { slug: "psychological-counseling", name: "Psychological counseling", categorySlug: "counseling", icon: "counseling" },
      { slug: "trauma-support", name: "Trauma support", categorySlug: "counseling", icon: "counseling" },
      { slug: "peer-support-groups", name: "Peer support groups", categorySlug: "counseling", icon: "counseling" },
      { slug: "safe-shelter", name: "Safe shelter", categorySlug: "protection", icon: "protection" },
      { slug: "crisis-support", name: "Crisis support", categorySlug: "protection", icon: "emergency" },
      { slug: "awareness-campaigns", name: "Awareness campaigns", categorySlug: "education", icon: "awareness" },
      { slug: "school-support", name: "School support", categorySlug: "education", icon: "awareness" },
      { slug: "life-skills-training", name: "Life skills training", categorySlug: "education", icon: "awareness" },
      { slug: "vocational-training", name: "Vocational training", categorySlug: "economic", icon: "economic" },
      { slug: "savings-groups", name: "Savings & credit groups", categorySlug: "economic", icon: "economic" },
      { slug: "crisis-financial-aid", name: "Emergency financial aid", categorySlug: "emergency", icon: "emergency" },
      { slug: "family-reunification", name: "Family reunification", categorySlug: "family", icon: "family" },
      { slug: "child-protection", name: "Child protection", categorySlug: "family", icon: "protection" },
    ])
    .returning();
  const svcId = (slug: string) => svcRows.find((s) => s.slug === slug)!.id;

  const regionNames = [
    "Addis Ababa", "Dire Dawa", "Tigray", "Afar", "Amhara", "Oromia", "Somali",
    "Benishangul-Gumuz", "South Ethiopia", "Central Ethiopia", "Sidama", "Gambela", "Harari", "South West Ethiopia Peoples",
  ];
  const cityNames = ["Addis Ababa", "Adama", "Bahir Dar", "Hawassa", "Mekelle", "Dire Dawa", "Jimma", "Gondar", "Dessie", "Jijiga", "Harar", "Semera", "Assosa", "Gambela"];
  await db.insert(locations).values([
    ...regionNames.map((r, i) => ({ type: "region", name: r, sortOrder: i })),
    ...cityNames.map((c, i) => ({ type: "city", name: c, sortOrder: i })),
  ]);

  console.log("[seed] seeding demonstration organizations…");

  interface OrgSpec {
    slug: string; name: string; type: string; category: string; city: string; region: string;
    status: "verified" | "under_review" | "pending" | "rejected";
    email: string; phone: string; website?: string;
    description: string; mission: string; services: string[];
    hoursOpen?: boolean;
  }
  const specs: OrgSpec[] = [
    {
      slug: "selam-womens-legal-aid-center-demo", name: "Selam Women's Legal Aid Center (Demo)", type: "ngo",
      category: "legal", city: "Addis Ababa", region: "Addis Ababa", status: "verified",
      email: "selam.legal@safepath-demo.et", phone: "+251 11 552 0001",
      description:
        "Demonstration organization. Selam Women's Legal Aid Center (Demo) provides free legal advice, court representation and rights education for women and girls in Addis Ababa, with weekly community legal literacy sessions.",
      mission: "Equal access to justice for every woman and girl.",
      services: ["legal-aid", "court-representation", "rights-education", "gbv-legal-support"],
    },
    {
      slug: "rahel-health-outreach-network-demo", name: "Rahel Health Outreach Network (Demo)", type: "charity",
      category: "healthcare", city: "Addis Ababa", region: "Addis Ababa", status: "verified",
      email: "rahel.health@safepath-demo.et", phone: "+251 11 552 0002",
      description:
        "Demonstration organization. Rahel Health Outreach Network (Demo) runs maternal health clinics, community health outreach and referral support for women in under-served neighborhoods.",
      mission: "No woman should walk to a clinic alone.",
      services: ["medical-care", "maternal-health", "health-outreach"],
    },
    {
      slug: "tsehai-counseling-wellness-demo", name: "Tsehai Counseling & Wellness Center (Demo)", type: "private_company",
      category: "counseling", city: "Addis Ababa", region: "Addis Ababa", status: "verified",
      email: "tsehai.care@safepath-demo.et", phone: "+251 11 552 0003",
      description:
        "Demonstration organization. Tsehai Counseling & Wellness Center (Demo) offers psychological counseling, trauma support groups and wellness education in Amharic and English, in person and online.",
      mission: "Healing that speaks your language.",
      services: ["psychological-counseling", "trauma-support", "peer-support-groups"],
    },
    {
      slug: "ebirr-protection-shelter-demo", name: "Ebirr Protection & Shelter Initiative (Demo)", type: "ngo",
      category: "protection", city: "Adama", region: "Oromia", status: "verified",
      email: "ebirr.shelter@safepath-demo.et", phone: "+251 22 112 0004",
      description:
        "Demonstration organization. Ebirr Protection & Shelter Initiative (Demo) operates a 24/7 safe shelter, crisis support and referral services for women and girls escaping violence in Oromia.",
      mission: "Safety today, strength tomorrow.",
      services: ["safe-shelter", "crisis-support", "gbv-legal-support", "trauma-support"],
    },
    {
      slug: "selamta-girls-education-demo", name: "Selamta Girls Education Collective (Demo)", type: "cbo",
      category: "education", city: "Bahir Dar", region: "Amhara", status: "verified",
      email: "selamta.edu@safepath-demo.et", phone: "+251 58 226 0005",
      description:
        "Demonstration organization. Selamta Girls Education Collective (Demo) supports girls to stay in school through tutoring, school kits, life-skills training and community awareness campaigns in Amhara.",
      mission: "Every girl in class, every day.",
      services: ["school-support", "life-skills-training", "awareness-campaigns"],
    },
    {
      slug: "haset-empowerment-foundation-demo", name: "Haset Empowerment Foundation (Demo)", type: "international_org",
      category: "economic", city: "Hawassa", region: "Sidama", status: "under_review",
      email: "haset.empower@safepath-demo.et", phone: "+251 46 220 0006",
      description:
        "Demonstration organization. Haset Empowerment Foundation (Demo) organizes vocational training and savings groups for women in Sidama. This application is currently under review by SafePath administrators.",
      mission: "Income that changes decisions.",
      services: ["vocational-training", "savings-groups"],
    },
    {
      slug: "fikir-family-support-demo", name: "Fikir Family Support Association (Demo)", type: "cbo",
      category: "family", city: "Mekelle", region: "Tigray", status: "pending",
      email: "fikir.family@safepath-demo.et", phone: "+251 34 441 0007",
      description:
        "Demonstration organization. Fikir Family Support Association (Demo) works on family reunification, child protection and parenting support in Tigray. This registration is awaiting administrator verification.",
      mission: "Strong families, protected children.",
      services: ["family-reunification", "child-protection"],
    },
    {
      slug: "yene-strength-network-demo", name: "Yene Strength Network (Demo)", type: "other",
      category: "emergency", city: "Dire Dawa", region: "Dire Dawa", status: "rejected",
      email: "yene.strength@safepath-demo.et", phone: "+251 25 111 0008",
      description:
        "Demonstration organization showing a rejected application. The submitted license could not be confirmed during review, so this organization is not publicly visible in the directory.",
      mission: "(Rejected demo application)",
      services: ["crisis-financial-aid"],
    },
  ];

  const orgIds = new Map<string, string>();
  const slugToSpec = new Map<string, OrgSpec>();
  let licenseCounter = 1;

  for (const spec of specs) {
    const [org] = await db
      .insert(organizations)
      .values({
        slug: spec.slug,
        name: spec.name,
        orgType: spec.type,
        categorySlug: spec.category,
        description: `${DEMO_NOTE}\n\n${spec.description}`,
        region: spec.region,
        city: spec.city,
        address: `Bole Sub-city, Woreda 03, Addis Ababa (demo address)`.replace("Addis Ababa (demo address)", spec.city + " (demo address)"),
        email: spec.email,
        phone: spec.phone,
        website: spec.website ?? null,
        history: `${DEMO_NOTE} Founded in 2015 (demo), the organization has grown from a volunteer group into a structured service provider.`,
        mission: spec.mission,
        vision: "An Ethiopia where every woman and girl finds help without knowing where to look. (demo)",
        objectives: "1) Expand access to services. 2) Build community awareness. 3) Strengthen referral pathways. (demo)",
        activities: "Community outreach, service delivery, education campaigns and partnerships with local authorities. (demo)",
        targetCommunities: "Women and girls, survivors of violence, low-income households. (demo)",
        areasOfOperation: `${spec.city} and surrounding districts, ${spec.region}. (demo)`,
        leadership: "Directed by a board of five members; day-to-day lead: Demo Director. (demo)",
        socialLinks: [
          { platform: "facebook", url: "https://www.facebook.com/" },
          { platform: "telegram", url: "https://telegram.org/" },
        ],
        status: spec.status,
        verifiedAt: spec.status === "verified" ? new Date(NOW.getTime() - 20 * 24 * 3600 * 1000) : null,
        rejectionReason: spec.status === "rejected" ? "The submitted license document could not be confirmed with the issuing authority. (demo)" : null,
        internalNote: spec.status === "verified" ? "License verified against registry. (demo)" : null,
      })
      .returning();
    orgIds.set(spec.slug, org.id);
    slugToSpec.set(spec.slug, spec);

    for (const svcSlug of spec.services) {
      await db.insert(organizationServices).values({ orgId: org.id, serviceId: svcId(svcSlug) });
    }

    for (let d = 0; d < 7; d++) {
      const closed = d === 0 || (spec.hoursOpen === false && d === 6);
      await db.insert(operatingHours).values({
        orgId: org.id,
        dayOfWeek: d,
        opensAt: closed ? null : "08:30",
        closesAt: closed ? null : d === 6 ? "12:30" : "17:30",
        isClosed: closed,
      });
    }

    await db.insert(organizationLicenses).values({
      orgId: org.id,
      fileName: "demo-license.pdf",
      referenceCode: `LIC-2026-${String(licenseCounter++).padStart(4, "0")}`,
      status: spec.status === "verified" ? "approved" : spec.status === "rejected" ? "rejected" : "submitted",
      isPubliclyDisplayable: spec.status === "verified",
      reviewedAt: spec.status === "verified" || spec.status === "rejected" ? new Date(NOW.getTime() - 20 * 24 * 3600 * 1000) : null,
      adminNote: spec.status === "verified" ? "Confirmed against the registry (demo)." : null,
    });

    await db.insert(organizationUsers).values({
      orgId: org.id,
      email: spec.email,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      fullName: "Demo Representative",
      position: "Program Director",
      phone: spec.phone,
      role: "owner",
      emailVerified: true,
    });
  }

  console.log("[seed] seeding posts, announcements, events, articles…");

  async function addPost(slug: string, title: string, category: string, daysAgo: number, content: string) {
    await db.insert(posts).values({
      orgId: orgIds.get(slug)!,
      slug: `${slug}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`,
      title: `${title} (Demo)`,
      summary: content.slice(0, 160),
      content: `${content}\n\nThis post is demonstration data.`,
      category,
      status: "published",
      publishedAt: new Date(NOW.getTime() - daysAgo * 24 * 3600 * 1000),
    });
  }

  await addPost("selam-womens-legal-aid-center-demo", "Legal literacy sessions reach 400 women", "Community project", 6,
    "Over the past month our legal literacy sessions in four sub-cities reached more than 400 women, covering family law, inheritance rights and how to report violence. (Demo content.)");
  await addPost("selam-womens-legal-aid-center-demo", "New partnership with local courts", "Service update", 20,
    "We signed a referral agreement with the local first-instance court so that women arriving without a lawyer can be connected to our free legal aid desk within one working day. (Demo content.)");
  await addPost("rahel-health-outreach-network-demo", "Mobile clinic calendar for this month", "Service update", 3,
    "Our mobile clinic will visit Kirkos, Lideta and Nifas Silk this month. Antenatal checkups, family planning counseling and basic screenings are free of charge. (Demo content.)");
  await addPost("rahel-health-outreach-network-demo", "Maternal health talks with new mothers", "Awareness campaign", 12,
    "Twenty community health promoters led small-group talks on safe pregnancy, danger signs during pregnancy and where to deliver safely. (Demo content.)");
  await addPost("tsehai-counseling-wellness-demo", "Why talking helps: community mental health basics", "Educational", 9,
    "Stress, grief and fear are common after difficult experiences. In this article our counselors explain how talking in a safe space helps recovery, and when to seek professional support. (Demo content.)");
  await addPost("ebirr-protection-shelter-demo", "Safe shelter expansion completed", "Achievement", 15,
    "With support from community donors we expanded the shelter to 14 additional beds and built a child-friendly corner. Intake is available 24/7 through the crisis line. (Demo content.)");
  await addPost("selamta-girls-education-demo", "School kits distributed to 250 girls", "Community project", 5,
    "Before the new semester our volunteers packed and distributed 250 school kits — exercise books, pens, backpacks and hygiene supplies — to girls in three kebeles. (Demo content.)");

  async function addAnnouncement(slug: string, title: string, description: string, priority: "normal" | "high" | "critical", daysAgo: number, expiresInDays?: number) {
    await db.insert(announcements).values({
      orgId: orgIds.get(slug)!,
      title: `${title} (Demo)`,
      description: `${description}\n\nThis announcement is demonstration data.`,
      priority,
      status: "published",
      publishedAt: new Date(NOW.getTime() - daysAgo * 24 * 3600 * 1000),
      expiresAt: expiresInDays ? day(expiresInDays) : null,
    });
  }

  await addAnnouncement("selam-womens-legal-aid-center-demo", "Free legal aid desk opens Saturdays", "Starting this month, a free walk-in legal aid desk is open every Saturday from 09:00 to 12:30 at our Addis Ababa office. No appointment needed. (Demo)", "normal", 2, 60);
  await addAnnouncement("rahel-health-outreach-network-demo", "Antenatal care week", "Free antenatal checkups and counseling all week at our clinic and at the mobile clinic stops. Bring any previous records if you have them. (Demo)", "high", 1, 14);
  await addAnnouncement("tsehai-counseling-wellness-demo", "New online counseling slots", "Evening online counseling sessions (5pm–8pm) are now available in Amharic. Confidential and free for first-time visitors. (Demo)", "normal", 4);
  await addAnnouncement("ebirr-protection-shelter-demo", "24/7 crisis line stays open during holidays", "Our crisis line and shelter intake operate 24/7, including public holidays. If you or someone you know is in danger, reach out. (Demo)", "critical", 1);

  async function addEvent(slug: string, title: string, desc: string, inDays: number, mode: "online" | "physical", venue: string, city: string, withRecording = false) {
    const [ev] = await db
      .insert(events)
      .values({
        orgId: orgIds.get(slug)!,
        slug: `${slug}-event-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}`,
        title: `${title} (Demo)`,
        description: `${desc}\n\nThis event is demonstration data.`,
        eventDate: dateStr(day(inDays)),
        startTime: "09:00",
        endTime: inDays > 0 ? "16:00" : "12:00",
        venue,
        region: slugToSpec.get(slug)!.region,
        city,
        mode,
        registrationUrl: "https://example.org/register-demo",
        status: "upcoming",
      })
      .returning();
    if (withRecording) {
      await db.insert(eventMedia).values({
        eventId: ev.id,
        kind: "link",
        url: "https://commons.wikimedia.org/wiki/File:OpenStreetMap_Video_Tutorial.webm",
        title: "Session recording (Demo link)",
        description: "Demonstration recording link to show how event recordings appear on the public event page.",
      });
    }
    return ev;
  }

  await addEvent("selam-womens-legal-aid-center-demo", "Know Your Rights workshop", "A full-day workshop on constitutional rights, family law and reporting pathways, with role-play and Q&A. (Demo)", 9, "physical", "Selam Center hall, Bole", "Addis Ababa");
  await addEvent("rahel-health-outreach-network-demo", "Safe motherhood community day", "Free checkups, health talks and referrals for expectant mothers and families. (Demo)", 16, "physical", "Rahel clinic compound", "Addis Ababa");
  await addEvent("tsehai-counseling-wellness-demo", "Online stress & coping session", "A 90-minute online group session with practical grounding techniques. Join from any phone. (Demo)", 5, "online", "Online (link sent after registration)", "Addis Ababa", true);
  await addEvent("selamta-girls-education-demo", "Parent-teacher dialogue day", "Parents, teachers and girls discuss keeping girls in school, early marriage risks and support options. (Demo)", -12, "physical", "Selamta community hall", "Bahir Dar");
  await addEvent("ebirr-protection-shelter-demo", "Community safety walk", "Awareness walk against gender-based violence with local leaders and youth groups. (Demo)", -20, "physical", "Central Adama route", "Adama");

  async function addArticle(slug: string, title: string, category: string, lang: "en" | "am", content: string, refs: { label: string; url: string }[] = []) {
    await db.insert(awarenessArticles).values({
      orgId: orgIds.get(slug)!,
      slug: `${slug}-article-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}`,
      title: `${title} (Demo)`,
      content: `${content}\n\nThis article is demonstration data and is not professional medical or legal advice.`,
      category,
      language: lang,
      relatedServices: [],
      references: refs,
      status: "published",
      publishedAt: new Date(NOW.getTime() - Math.floor(Math.random() * 30) * 24 * 3600 * 1000),
    });
  }

  await addArticle("selam-womens-legal-aid-center-demo", "Understanding your legal rights: a starting point", "Legal awareness", "en",
    "Many women never contact a lawyer because they are unsure what their rights are. This article walks through the basics: equality in marriage, property rights, protection orders, and what to bring when you visit a legal aid office. It explains each step in plain language so you know what to expect before you go. (Demo content.)",
    [{ label: "Constitution of the FDRE (demo reference)", url: "https://www.ilo.org/dyn/natlex/docs/ELECTRONIC/89597/102331/F-1689478493/ETH89597.pdf" }]);
  await addArticle("rahel-health-outreach-network-demo", "Danger signs during pregnancy", "Health awareness", "en",
    "Some symptoms during pregnancy need immediate attention: heavy bleeding, severe headache with blurred vision, swelling of face and hands, fever, and reduced fetal movement. This article explains each danger sign, what to do, and where to find the nearest health facility. (Demo content.)");
  await addArticle("tsehai-counseling-wellness-demo", "አደጋ ከደረሰ በኋላ ራስን እንዴት እንንቀሳቀሳለን", "Mental health", "am",
    "የአደጋ ልምድ ካለበት በኋላ ልቅሶ፣ ፍርሃት እና የእንቂይ ስሜት መሆን ይቻላል። ይህ ጽሑፍ በአጭሩ የራስን እንክብካቤ መንገዶችን — እረፍት፣ ከታማኝ ሰዎች ጋር መነጋገር፣ እና መድን የሚጠይቅበትን ጊዜ — ያብራራል። (የማሳያ ይዘት።)");
  await addArticle("ebirr-protection-shelter-demo", "What happens when you enter a safe shelter", "Personal safety", "en",
    "Entering a shelter can feel frightening because it is unknown. This article describes a typical intake: a private conversation, immediate needs (safety, food, medical care), and how long most stays last. It also covers what happens for children. (Demo content.)");
  await addArticle("selamta-girls-education-demo", "Why girls drop out — and what keeps them in school", "Prevention & community education", "en",
    "School fees, distance, early marriage and household duties push girls out of class. This article summarizes what community evidence shows keeps girls enrolled: safe routes, school kits, mentoring and parents who see the value. (Demo content.)");
  await addArticle("selam-womens-legal-aid-center-demo", "How to report violence and what happens next", "How to seek assistance", "en",
    "Reporting violence is a decision, not an obligation. This article explains the options: calling the police, visiting a health facility for treatment, contacting a GBV hotline, or talking to a legal aid office first — and what documents or information help in each case. (Demo content.)");

  console.log("[seed] seeding reviews and organization responses…");

  async function addReview(slug: string, name: string | null, anonymous: boolean, rating: number, content: string, daysAgo: number, status: "pending" | "published" = "published", response?: string) {
    const [review] = await db
      .insert(reviews)
      .values({
        orgId: orgIds.get(slug)!,
        displayName: name,
        isAnonymous: anonymous,
        rating,
        content: `${content} (Demo review.)`,
        status,
        ipHash: `seed-${slug}-${Math.random().toString(36).slice(2, 10)}`,
        createdAt: new Date(NOW.getTime() - daysAgo * 24 * 3600 * 1000),
      })
      .returning();
    if (response) {
      await db.insert(reviewResponses).values({
        reviewId: review.id,
        orgId: orgIds.get(slug)!,
        responseText: `${response} (Demo response.)`,
      });
    }
  }

  await addReview("selam-womens-legal-aid-center-demo", "Marta T.", false, 5, "The Saturday legal desk explained my case clearly and helped me prepare documents. I finally understood my rights.", 4, "published",
    "Thank you Marta. The Saturday desk continues weekly — bring any papers you have and we will help. — Selam Legal Aid (Demo)");
  await addReview("selam-womens-legal-aid-center-demo", null, true, 4, "I visited twice. The first visit was a bit crowded but the advice itself was very helpful.", 11, "published");
  await addReview("rahel-health-outreach-network-demo", "Hanna G.", false, 5, "The mobile clinic came to our kebele and I got an antenatal checkup without traveling far.", 6, "published",
    "Thank you for the feedback. Next month's mobile clinic calendar will be posted as an announcement. — Rahel Health (Demo)");
  await addReview("tsehai-counseling-wellness-demo", null, true, 5, "The counselor respected my privacy completely. Sessions in Amharic made it easy to express myself.", 8, "published");
  await addReview("ebirr-protection-shelter-demo", "Anonymous survivor", true, 5, "They answered the crisis line at 2am and arranged a safe place the same night. I am grateful.", 10, "published",
    "Thank you for trusting us. The line is open 24/7 for you and for anyone who needs it. — Ebirr Shelter (Demo)");
  await addReview("selamta-girls-education-demo", "Abebe K.", false, 4, "My daughter received a school kit and joined the tutoring group. Attendance improved a lot.", 7, "published");
  await addReview("selam-womens-legal-aid-center-demo", "Guest", false, 3, "Helpful service overall, though the waiting room needs better organization.", 2, "pending");
  await addReview("rahel-health-outreach-network-demo", "Zewdu A.", false, 4, "Good referral to the hospital for a delivery complication. Follow-up call came the next week.", 13, "published");

  console.log("[seed] seeding administrators and verified emergency contacts…");

  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe!2026";
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@safepath.et").toLowerCase();
  await db.insert(administrators).values({
    email: adminEmail,
    passwordHash: await bcrypt.hash(adminPassword, 10),
    fullName: "SafePath Administrator",
    role: "super_admin",
  });

  await db.insert(emergencyContacts).values([
    {
      serviceName: "National emergency number (mobile)",
      number: "911",
      areaServed: "Ethiopia-wide",
      availability: "24/7",
      sourceUrl: "https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers",
      isVerified: true,
      sortOrder: 1,
    },
    {
      serviceName: "Police (emergency line)",
      number: "991",
      areaServed: "Ethiopia-wide; in Addis Ababa press 1 for Federal Police, 2 for City Police",
      availability: "24/7",
      sourceUrl: "https://et.diplomatie.gouv.fr/en/en/node/7",
      isVerified: true,
      sortOrder: 2,
    },
    {
      serviceName: "Ambulance",
      number: "907",
      areaServed: "Ethiopia-wide",
      availability: "Verify locally — coverage varies by city",
      sourceUrl: "https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers",
      isVerified: true,
      sortOrder: 3,
    },
    {
      serviceName: "Fire and rescue",
      number: "939",
      areaServed: "Ethiopia-wide",
      availability: "Verify locally — coverage varies by city",
      sourceUrl: "https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers",
      isVerified: true,
      sortOrder: 4,
    },
    {
      serviceName: "Traffic police",
      number: "945",
      areaServed: "Ethiopia-wide",
      availability: "24/7",
      sourceUrl: "https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers",
      isVerified: true,
      sortOrder: 5,
    },
    {
      serviceName: "Sexual & gender-based violence hotline (EWLA)",
      number: "7711",
      areaServed: "Ethiopia-wide, toll-free",
      availability: "Hotline operated with Ethio Telecom",
      sourceUrl: "https://ethiopia.unfpa.org/en/news/unfpa-supported-hotline-sexual-and-gender-based-violence-launched",
      isVerified: true,
      sortOrder: 6,
    },
    {
      serviceName: "GBV support hotline (UN Women supported)",
      number: "6388",
      areaServed: "Ethiopia-wide, toll-free",
      availability: "Check availability in your area",
      sourceUrl: "https://www.facebook.com/unwomenethiopia/posts/ethiopia-if-you-or-someone-you-know-experience-any-form-of-violence-call-toll-fr/245549496937129",
      isVerified: true,
      sortOrder: 7,
    },
    {
      serviceName: "GBV support hotline (UN Women supported)",
      number: "8044",
      areaServed: "Ethiopia-wide, toll-free",
      availability: "Check availability in your area",
      sourceUrl: "https://www.facebook.com/unwomenethiopia/posts/ethiopia-if-you-or-someone-you-know-experience-any-form-of-violence-call-toll-fr/245549496937129",
      isVerified: true,
      sortOrder: 8,
    },
    {
      serviceName: "Child helpline (ECFA)",
      number: "116",
      areaServed: "Ethiopia-wide, toll-free counseling and referral for children",
      availability: "Daily 07:00–22:00",
      sourceUrl: "https://childhelplineinternational.org/tag/africa/page/5/",
      isVerified: true,
      sortOrder: 9,
    },
  ]);

  console.log("[seed] done.");
  console.log("────────────────────────────────────────────────────────");
  console.log("Demonstration accounts (all demo data):");
  console.log(`  Admin:      ${adminEmail} / ${adminPassword}`);
  console.log(`  Org demo 1: selam.legal@safepath-demo.et / ${DEMO_PASSWORD}`);
  console.log(`  Org demo 2: rahel.health@safepath-demo.et / ${DEMO_PASSWORD}`);
  console.log(`  Org demo 3: tsehai.care@safepath-demo.et / ${DEMO_PASSWORD}`);
  console.log(`  Org demo 4: ebirr.shelter@safepath-demo.et / ${DEMO_PASSWORD}`);
  console.log(`  Org demo 5: selamta.edu@safepath-demo.et / ${DEMO_PASSWORD}`);
  console.log("────────────────────────────────────────────────────────");
}

export async function seedIfEmpty(): Promise<void> {
  const db = getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(organizations);
  if (Number(n) > 0) return;
  await main();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[seed] failed:", err);
      process.exit(1);
    });
}
