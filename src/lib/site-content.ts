import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteSettings, TeamMember } from "@/types/database";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  hero_badge: "AIPES 25/26 Brand of the Year",
  hero_title:
    "Learn with Marchinery: Making Learning Simpler, One Concept at a Time.",
  hero_subtitle:
    "We are an edubrand that helps students understand, apply, and excel through clear explanations, interactive tutorials, and exam-oriented learning experiences.",
  story_video_youtube_id: "",
  about_story:
    "Learn with Marchinery is a student learning brand committed to transforming the way students learn. Founded on the belief that every student can excel with the right guidance, we simplify complex engineering, mathematics, and science concepts into practical, engaging, and easy-to-understand lessons.",
  about_founded:
    "Learn with Marchinery was established to bridge the gap between classroom teaching and student understanding. We recognized that many students struggle not because they lack ability, but because they need concepts explained in a simpler, more practical way.",
  about_mission:
    "To empower students through simplified, practical, and innovative learning experiences that foster deep understanding, academic excellence, and lifelong confidence in engineering, mathematics, and science.",
  about_vision:
    "To become Africa's leading student-focused educational brand, recognized for transforming learning through excellence, innovation, and impactful academic support.",
  impact_stats: [
    { target: 15, suffix: "+", label: "Physical Tutorials Conducted" },
    { target: 76, suffix: "+", label: "Students Reached" },
    { target: 19, suffix: "+", label: "Online Tutorials Conducted" },
    { target: 15, suffix: "+", label: "Courses Handled" },
    { target: 7, suffix: "+", label: "Live Tutorial Sessions Organized" },
  ],
  contact_phone: "07012310010",
  contact_whatsapp: "https://wa.me/2347012310010",
  contact_email: "learnwithmarchinery@gmail.com",
  contact_location:
    "Federal University of Technology, Akure (FUTA) — Physical Classes",
  payment_details: "7012310010 - Abdulquadri Ademokun - Palmpay",
  social_links: {
    instagram: "https://instagram.com/learnwithmarchinery",
    tiktok: "https://tiktok.com/@learnwithmarchinery",
    facebook: "https://facebook.com/learnwithmarchinery",
    linkedin: "https://linkedin.com/company/learnwithmarchinery",
    telegram: "https://t.me/learnwithmarchinery",
    x: "https://x.com/learnmarchinery",
    youtube: "",
  },
  updated_at: new Date().toISOString(),
};

export const DEFAULT_TEAM_MEMBERS: TeamMember[] = [
  {
    id: "default-ademokun",
    name: "Ademokun K. Abdulquadri",
    role: "Founder — Learn with Marchinery",
    section: "founder",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Industrial and Production Engineering",
    level: "",
    bio: "Ademokun K. Abdulquadri is an educator, tutor, and learning specialist with extensive experience in classroom and online tutoring. Over the years, he has worked with students across different academic levels, helping them understand challenging concepts through simplified explanations, interactive sessions, and practical problem-solving.",
    achievements: [
      "2x Idea Day Award Winner",
      "Dean's List Awardee",
      "8x 12-Hour Marathon Tutorial Host",
      "500+ Brainstorm Sessions Hosted",
      "1,750+ Students Tutored Offline",
      "1,200+ Students Coached",
      "800+ Hours of Screen-Time Tutoring",
    ],
    image_url: "/images/team/ademokun.webp",
    image_position: "object-center",
    social_links: { phone: "07012310010" },
    sort_order: 1,
  },
  {
    id: "default-ayodele",
    name: "Ayodele Abdullateef Ayinde",
    role: "Co-Founder — Learn with Marchinery",
    section: "founder",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Mechatronics Engineering",
    level: "",
    bio: "Ayodele Abdullateef Ayinde is an engineer and tutor with a passion for imparting knowledge to bring about academic success. As a Mechatronics Engineering student, he brings technical expertise and a strong commitment to helping students excel in their studies.",
    achievements: [],
    image_url: "/images/team/ayodele.webp",
    image_position: "object-center",
    social_links: { facebook: "#", x: "#", phone: "08181562896" },
    sort_order: 2,
  },
  {
    id: "default-bichi",
    name: "Bichi Ayomide Temitope (CHARLIE)",
    role: "Brand Ambassador — Learn with Marchinery",
    section: "ambassador",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Civil and Environmental Engineering",
    level: "300L",
    bio: "Bichi Ayomide Temitope is a dedicated and passionate individual serving as the Brand Ambassador for Learn With Marchinery. As a 300-level student of Civil and Environmental Engineering at FUTA, she brings energy, creativity, and a strong commitment to academic excellence.",
    achievements: [],
    image_url: "/images/team/bichi.webp",
    image_position: "object-center",
    social_links: {
      instagram: "#",
      facebook: "#",
      tiktok: "#",
      x: "#",
      linkedin: "#",
      telegram: "#",
    },
    sort_order: 3,
  },
  {
    id: "default-muhammed",
    name: "Muhammed Lucky Abubakar",
    role: "Brand Ambassador — Learn with Marchinery",
    section: "ambassador",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Electrical and Electronics Engineering",
    level: "300L",
    bio: "Muhammed Lucky Abubakar is a passionate Electrical and Electronics Engineering student at FUTA. He is committed to student advocacy, leadership, and promoting quality education as a dedicated brand ambassador for Learn With Marchinery.",
    achievements: [],
    image_url: "/images/team/muhammed.webp",
    image_position: "object-center",
    social_links: { x: "#", phone: "09060578192" },
    sort_order: 4,
  },
  {
    id: "default-akinbode",
    name: "Akinbode Uthman",
    role: "Brand Ambassador — Learn with Marchinery",
    section: "ambassador",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Electrical and Electronics Engineering",
    level: "300L",
    bio: "Akinbode Uthman is a 300-level Electrical and Electronics Engineering student at FUTA. As a dedicated brand ambassador for Learn With Marchinery, he is committed to promoting academic excellence and helping students succeed.",
    achievements: [],
    image_url: "/images/team/akinbode.webp",
    image_position: "object-center",
    social_links: { linkedin: "#", phone: "08083124568" },
    sort_order: 5,
  },
  {
    id: "default-amodu",
    name: "Amodu Ahmed Bamidele",
    role: "Technical Team — Learn with Marchinery",
    section: "technical",
    institution: "Federal University of Technology Akure (FUTA)",
    department: "Logistics and Transport Technology",
    level: "",
    bio: "A Logistics and Transport Technology student, graphic designer, and platform builder supporting Learn With Marchinery's technical operations, digital presence, and student communications.",
    achievements: [],
    image_url: "/images/team/amodu.webp",
    image_position: "object-center",
    social_links: { instagram: "#", linkedin: "#", phone: "08125543289" },
    sort_order: 6,
  },
];

export async function fetchSiteContent(supabase: SupabaseClient): Promise<{
  settings: SiteSettings;
  team: TeamMember[];
}> {
  try {
    const [{ data: settingsData }, { data: teamData }] = await Promise.all([
      supabase
        .from("site_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("team_members")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    const settings: SiteSettings = settingsData
      ? {
          ...DEFAULT_SITE_SETTINGS,
          ...settingsData,
          impact_stats:
            Array.isArray(settingsData.impact_stats) &&
            settingsData.impact_stats.length > 0
              ? settingsData.impact_stats
              : DEFAULT_SITE_SETTINGS.impact_stats,
          social_links: {
            ...DEFAULT_SITE_SETTINGS.social_links,
            ...(settingsData.social_links ?? {}),
          },
        }
      : DEFAULT_SITE_SETTINGS;

    const team: TeamMember[] =
      teamData && teamData.length > 0
        ? (teamData as TeamMember[])
        : DEFAULT_TEAM_MEMBERS;

    return { settings, team };
  } catch {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      team: DEFAULT_TEAM_MEMBERS,
    };
  }
}
