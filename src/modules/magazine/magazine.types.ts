// src/modules/magazine/magazine.types.ts
export interface MagazineSection {
  heading: string;
  body: string;
  tip?: string;
}

export interface MagazineArticleDTO {
  id: number;
  slug: string;
  title: string;
  category_slug: string;
  category_title: string;
  excerpt: string;
  cover_image: string;
  cover_alt: string;
  author_name: string;
  read_time: number;
  published_at: string;
  seo_title: string;
  seo_description: string;
  related_product_category: string;
  sections: MagazineSection[];
  is_published: boolean;
}

export interface CreateMagazineInput {
  slug: string;
  title: string;
  category_slug: string;
  category_title: string;
  excerpt: string;
  cover_image: string;
  cover_alt: string;
  author_name: string;
  read_time: number;
  published_at: string;
  seo_title: string;
  seo_description: string;
  related_product_category: string;
  sections: MagazineSection[];
  is_published: boolean;
}