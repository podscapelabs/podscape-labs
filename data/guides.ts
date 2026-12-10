export type GuideStatus = "draft" | "published";

export type GuideSection = {
  id: string;
  heading: string;
  body: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageProductUrl?: string;
  imagePermission?: boolean;
};

export type GuideRecord = {
  id: string;
  slug: string;
  category: string;
  title: string;
  summary: string;
  status: GuideStatus;
  sections: GuideSection[];
  caution: string;
  relatedSpeciesSlugs: string[];
  archivedAt?: string | null;
  coverImage?: string;
  coverAlt?: string;
  coverCredit?: string;
  coverPermission?: boolean;
  authorName?: string;
  publishedAt?: string;
  updatedAt: string;
};

export const guideCategories = [
  "Getting Started",
  "Housing",
  "Substrate",
  "Moisture",
  "Ventilation",
  "Feeding",
  "Colony Management",
  "Species",
  "Mold & Fungi",
  "Pests & Parasites",
  "Bioactive Ecosystems",
  "Health & Troubleshooting",
  "Breeding & Reproduction",
  "Biology & Behaviour",
  "Genetics & Morphs",
  "Collecting & Identification",
  "Shipping & Transport",
] as const;

export function isGuideActive(guide: GuideRecord) {
  return !guide.archivedAt;
}
