import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MAGAZINE_CATEGORIES,
  ensureMagazineArticles,
  getRecommendedProductsForCategory,
} from '@/lib/magazine';
import SafeImage from '@/components/SafeImage';

const SITE_URL = 'https://sairashop.ir';
export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<{ category?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const activeSlug = sp?.category || 'all';
  const cat =
    MAGAZINE_CATEGORIES.find((c) => c.slug === activeSlug) || MAGAZINE_CATEGORIES[0];

  const canonicalUrl =
    cat.slug === 'all'
      ? `${SITE_URL}/magazine`
      : `${SITE_URL}/magazine?category=${encodeURIComponent(cat.slug)}`;

  return {
    title: cat.seoTitle,
    description: cat.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: cat.seoTitle,
      description: cat.description,
      url: canonicalUrl,
      siteName: 'سایرا شاپ',
      type: 'website',
      locale: 'fa_IR',
    },
  };
}

export default async function MagazineCategoryPage({ searchParams }: Props) {
  const sp = await searchParams;
  const activeSlug = sp?.category || 'all';
  const activeCategory =
    MAGAZINE_CATEGORIES.find((c) => c.slug === activeSlug) || MAGAZINE_CATEGORIES[0];

  const allArticles = await ensureMagazineArticles();
  const filteredArticles =
    activeCategory.slug === 'all'
      ? allArticles
      : allArticles.filter((a) => a.category_slug === activeCategory.slug);

  const featuredProducts = await getRecommendedProductsForCategory(
    activeCategory.productCategory,
    4
  );

  const canonicalUrl =
    activeCategory.slug === 'all'
      ? `${SITE_URL}/magazine`
      : `${SITE_URL}/magazine?category=${encodeURIComponent(activeCategory.slug)}`;

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: activeCategory.seoTitle,
    description: activeCategory.description,
    url: canonicalUrl,
    inLanguage: 'fa-IR',
    isPartOf: {
      '@type': 'WebSite',
      name: 'سایرا شاپ',
      url: SITE_URL,
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: filteredArticles.map((art, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}/magazine/${art.slug}`,
        name: art.title,
      })),
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'خانه',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'مجله سایرا',
        item: `${SITE_URL}/magazine`,
      },
      ...(activeCategory.slug !== 'all'
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: activeCategory.title,
              item: canonicalUrl,
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-[#242722]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#e9eae5]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <SafeImage
              src="/uploads/pic/logo.webp"
              alt="لوگوی سایرا شاپ"
              fallback="/uploads/pic/logo.webp"
              eager
              className="w-9 h-9 rounded-xl object-contain border border-[#e9eae5] bg-white p-0.5"
            />
            <div>
              <span className="block text-base lg:text-lg font-extrabold text-[#242722]">
                سایرا شاپ
              </span>
              <span className="block text-[9px] font-bold tracking-[1.6px] text-[#7d9281] uppercase">
                SAIRA MAGAZINE
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5 text-xs font-semibold">
            <Link href="/" className="text-[#5b6158] hover:text-[#304b3d]">
              فروشگاه اصلی
            </Link>
            <Link href="/magazine" className="text-[#304b3d] font-bold">
              مجله سایرا
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#898d85] mb-5">
          <Link href="/" className="hover:text-[#304b3d]">
            خانه
          </Link>
          <span>/</span>
          <Link href="/magazine" className="hover:text-[#304b3d]">
            مجله سایرا
          </Link>
          {activeCategory.slug !== 'all' && (
            <>
              <span>/</span>
              <span className="text-[#304b3d] font-bold">{activeCategory.title}</span>
            </>
          )}
        </nav>

        {/* Hero Header */}
        <section className="bg-[#304b3d] text-white rounded-[20px] p-6 sm:p-10 mb-7">
          <div className="text-[10px] font-bold tracking-[1.8px] text-[#d1dfd3] uppercase mb-2">
            SAIRA STYLE &amp; BUYING GUIDE
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mb-2.5">
            {activeCategory.slug === 'all'
              ? 'مجله سایرا؛ راهنمای خرید، استایل و اخبار مد'
              : activeCategory.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#e4ebe5] max-w-2xl leading-relaxed">
            {activeCategory.description}
          </p>
        </section>

        {/* Category Filter Pills */}
        <div className="flex gap-2.5 overflow-x-auto pb-2 mb-7 no-scrollbar">
          {MAGAZINE_CATEGORIES.map((cat) => {
            const isActive = cat.slug === activeCategory.slug;
            const href = cat.slug === 'all' ? '/magazine' : `/magazine?category=${cat.slug}`;
            return (
              <Link
                key={cat.slug}
                href={href}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                  isActive
                    ? 'bg-[#304b3d] border-[#304b3d] text-white'
                    : 'bg-white border-[#e9eae5] text-[#5b6158] hover:border-[#304b3d]'
                }`}
              >
                {cat.title}
              </Link>
            );
          })}
        </div>

        {/* Articles Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
          {filteredArticles.map((article, idx) => (
            <article
              key={article.id}
              className="bg-white border border-[#e9eae5] rounded-2xl overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-lg transition group"
            >
              <Link href={`/magazine/${article.slug}`} className="block relative aspect-[16/10] bg-[#eff0ec] overflow-hidden">
                <SafeImage
                  src={article.cover_image}
                  alt={article.cover_alt || article.title}
                  eager={idx < 2}
                  className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 right-3 bg-white/95 text-[#304b3d] px-3 py-1 rounded-full text-[11px] font-bold">
                  {article.category_title}
                </span>
              </Link>

              <div className="p-5 flex flex-col flex-1">
                <div className="flex items-center gap-2 text-[11px] text-[#898d85] mb-2">
                  <span>{article.author_name}</span>
                  <span>·</span>
                  <span>زمان مطالعه: {article.read_time.toLocaleString('fa-IR')} دقیقه</span>
                </div>

                <h2 className="text-base font-extrabold leading-snug mb-2.5 group-hover:text-[#304b3d] transition">
                  <Link href={`/magazine/${article.slug}`}>{article.title}</Link>
                </h2>

                <p className="text-xs text-[#676c64] leading-relaxed line-clamp-3 mb-4">
                  {article.excerpt}
                </p>

                <div className="mt-auto pt-3 border-t border-[#e9eae5] flex items-center justify-between">
                  <Link
                    href={`/magazine/${article.slug}`}
                    className="text-xs font-bold text-[#304b3d] hover:underline"
                  >
                    مطالعه مقاله ←
                  </Link>
                  <span className="text-[11px] text-[#898d85]">
                    {new Date(article.published_at).toLocaleDateString('fa-IR')}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Featured Category Products */}
        <section className="bg-white border border-[#e9eae5] rounded-[20px] p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                SELECTED COLLECTION
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold">
                محصولات منتخب مرتبط با این دسته‌بندی
              </h2>
            </div>
            <Link href="/" className="text-xs font-bold text-[#304b3d] hover:underline">
              مشاهده همه محصولات فروشگاه ←
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {featuredProducts.map((prod) => (
              <Link
                key={prod.id}
                href={`/?category=${encodeURIComponent(prod.category)}`}
                className="border border-[#e9eae5] rounded-2xl overflow-hidden bg-[#fcfcfa] hover:border-[#304b3d] transition group"
              >
                <div className="aspect-[4/4.2] bg-[#eff0ec] overflow-hidden">
                  <SafeImage
                    src={prod.image_url}
                    alt={prod.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-3.5">
                  <div className="text-[10px] text-[#898d85] mb-1">{prod.category}</div>
                  <h3 className="text-xs sm:text-[13px] font-bold line-clamp-1 mb-2">
                    {prod.title}
                  </h3>
                  <div className="text-xs font-extrabold text-[#304b3d]">
                    {Math.round(prod.price).toLocaleString('fa-IR')} تومان
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}