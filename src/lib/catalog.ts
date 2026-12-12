/**
 * Public catalog used by the marketing pages and by the seed script.
 * Slugs here must match the slugs stored in MongoDB (see scripts/seed.ts).
 */
export interface CatalogCourse {
  slug: string;
  title: string;
  category: string;
  instructor: string;
  lessons: number;
  price: number;
  rating: number;
  students: number;
  level: "beginner" | "intermediate" | "advanced";
  duration: string;
  thumbnail: string;
  description: string;
}

export interface CatalogPackage {
  slug: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  courses: string[]; // course slugs
  affiliateEligible: boolean;
}

export const CATEGORIES = [
  { name: "AI & Automation", slug: "ai-automation", color: "#2563EB" },
  { name: "Web Development", slug: "web-development", color: "#6366F1" },
  { name: "Video Editing", slug: "video-editing", color: "#10B981" },
  { name: "Digital Marketing", slug: "digital-marketing", color: "#F59E0B" },
  { name: "Graphic Design", slug: "graphic-design", color: "#EC4899" },
  { name: "Freelancing", slug: "freelancing", color: "#8B5CF6" },
  { name: "YouTube", slug: "youtube", color: "#EF4444" },
];

const img = (id: string) => `https://images.unsplash.com/${id}?w=800`;

export const COURSES: CatalogCourse[] = [
  { slug: "capcut-video-editing-masterclass", title: "CapCut Video Editing", category: "Video Editing", instructor: "Sarah Ahmed", lessons: 24, price: 1999, rating: 4.8, students: 1250, level: "beginner", duration: "6 weeks", thumbnail: img("photo-1633332755192-727a05c4013d"), description: "Edit professional videos with CapCut, from cuts and transitions to effects and exports." },
  { slug: "youtube-automation", title: "YouTube Automation", category: "YouTube", instructor: "Ali Khan", lessons: 18, price: 2499, rating: 4.9, students: 890, level: "beginner", duration: "5 weeks", thumbnail: img("photo-1611162617474-5b21e879e113"), description: "Plan, produce and grow a YouTube channel using repeatable systems and AI tools." },
  { slug: "canva-graphic-design", title: "Canva Graphic Design", category: "Graphic Design", instructor: "Fatima Noor", lessons: 20, price: 1499, rating: 4.7, students: 2100, level: "beginner", duration: "4 weeks", thumbnail: img("photo-1498050108023-c5249f4df085"), description: "Design social posts, logos and presentations in Canva, no prior experience needed." },
  { slug: "affiliate-marketing", title: "Affiliate Marketing", category: "Digital Marketing", instructor: "Usman Tariq", lessons: 16, price: 2999, rating: 4.6, students: 650, level: "intermediate", duration: "4 weeks", thumbnail: img("photo-1460925895917-afdab827c52f"), description: "Build income streams by promoting products the right way." },
  { slug: "website-development", title: "Website Development", category: "Web Development", instructor: "Ayesha Malik", lessons: 32, price: 3999, rating: 4.9, students: 430, level: "intermediate", duration: "8 weeks", thumbnail: img("photo-1498050108023-c5249f4df085"), description: "HTML, CSS, JavaScript and modern tooling to ship real websites." },
  { slug: "freelancing-essentials", title: "Freelancing Essentials", category: "Freelancing", instructor: "Bilal Hassan", lessons: 14, price: 1799, rating: 4.5, students: 980, level: "beginner", duration: "3 weeks", thumbnail: img("photo-1522071820081-009f0129c71c"), description: "Find clients, price your work and deliver projects on international platforms." },
];

export const PACKAGES: CatalogPackage[] = [
  { slug: "standard", name: "Standard", price: 2499, description: "Starter bundle for beginners.", courses: COURSES.slice(0, 3).map((c) => c.slug), features: ["Lifetime Access", "Certificate", "Community Access"], affiliateEligible: false },
  { slug: "pro", name: "Pro", price: 4999, description: "Comprehensive bundle for serious learners.", courses: COURSES.slice(0, 4).map((c) => c.slug), features: ["Lifetime Access", "Certificate", "Priority Support", "Affiliate Eligible"], affiliateEligible: true },
  { slug: "prime", name: "Prime", price: 9999, description: "Advanced package with multiple skill tracks.", courses: COURSES.slice(0, 5).map((c) => c.slug), features: ["Lifetime Access", "Certificate", "Priority Support", "Affiliate Eligible", "Career Guidance"], affiliateEligible: true },
  { slug: "premium", name: "Premium", price: 14999, description: "Ultimate learning experience.", courses: COURSES.map((c) => c.slug), features: ["Lifetime Access", "Certificate", "24/7 Support", "Affiliate Eligible", "Career Guidance", "Mentor Access"], affiliateEligible: true },
];

export const getCourse = (slug: string) => COURSES.find((c) => c.slug === slug);
export const getPackage = (slug: string) => PACKAGES.find((p) => p.slug === slug);
