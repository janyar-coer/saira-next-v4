import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ensureMagazineArticles,
  getRecommendedProductsForCategory,
} from '@/lib/magazine';
import SafeImage from '@/components/SafeImage';

const SITE_URL = 'https://sairashop.ir';
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const articles = await ensureMagazineArticles();
  const article = articles.find((a) => a.slug === decodeURIComponent(slug));

  if (!article) {
    return {
      title: 'مقاله یافت نشد | مجله سایرا شاپ',
    };
  }

  const canonicalUrl = `${SITE_URL}/magazine/${article.slug}`;

  return {
    title: article.seo_title || `${article.title} | مجله سایرا شاپ`,
    description: article.seo_description || article.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: article.seo_title || article.title,
      description: article.seo_description || article.excerpt,
      url: canonicalUrl,
      siteName: 'سایرا شاپ',
      type: 'article',
      publishedTime: article.published_at,
      images: [
        {
          url: article.cover_image.startsWith('http')
            ? article.cover_image
            : `${SITE_URL}${article.cover_image}`,
          alt: article.cover_alt || article.title,
        },
      ],
      locale: 'fa_IR',
    },
  };
}

export default async function MagazineArticlePage({ params }: Props) {
  const { slug } = await params;
  const articles = await ensureMagazineArticles();
  const article = articles.find((a) => a.slug === decodeURIComponent(slug));

  if (!article) {
    notFound();
  }

  const recommendedProducts = await getRecommendedProductsForCategory(
    article.related_product_category,
    4
  );

  const otherArticles = articles.filter((a) => a.slug !== article.slug).slice(0, 3);
  const canonicalUrl = `${SITE_URL}/magazine/${article.slug}`;

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.seo_description || article.excerpt,
    image: [
      article.cover_image.startsWith('http')
        ? article.cover_image
        : `${SITE_URL}${article.cover_image}`,
    ],
    datePublished: article.published_at,
    dateModified: article.published_at,
    inLanguage: 'fa-IR',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    author: {
      '@type': 'Organization',
      name: article.author_name || 'تحریریه سایرا شاپ',
    },
    publisher: {
      '@type': 'Organization',
      name: 'سایرا شاپ',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/uploads/pic/logo.webp`,
      },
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
      {
        '@type': 'ListItem',
        position: 3,
        name: article.category_title,
        item: `${SITE_URL}/magazine?category=${encodeURIComponent(article.category_slug)}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: article.title,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-[#242722]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Sticky Header */}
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

          <nav className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/" className="text-[#5b6158] hover:text-[#304b3d]">
              فروشگاه
            </Link>
            <Link href="/magazine" className="text-[#304b3d] font-bold">
              همه مقالات مجله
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
          <span>/</span>
          <Link
            href={`/magazine?category=${encodeURIComponent(article.category_slug)}`}
            className="hover:text-[#304b3d]"
          >
            {article.category_title}
          </Link>
          <span>/</span>
          <span className="text-[#304b3d] font-bold line-clamp-1">{article.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-7 items-start">
          {/* Main Article Body */}
          <article className="bg-white border border-[#e9eae5] rounded-[20px] p-5 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center gap-2.5 text-xs mb-3">
              <Link
                href={`/magazine?category=${encodeURIComponent(article.category_slug)}`}
                className="bg-[#eaf0eb] text-[#304b3d] px-3 py-1 rounded-full font-bold"
              >
                {article.category_title}
              </Link>
              <span className="text-[#898d85]">{article.author_name}</span>
              <span className="text-[#898d85]">·</span>
              <span className="text-[#898d85]">
                زمان مطالعه: {article.read_time.toLocaleString('fa-IR')} دقیقه
              </span>
              <span className="text-[#898d85]">·</span>
              <time dateTime={article.published_at} className="text-[#898d85]">
                {new Date(article.published_at).toLocaleDateString('fa-IR')}
              </time>
            </div>

            <h1 className="text-xl sm:text-3xl font-extrabold leading-snug mb-4">
              {article.title}
            </h1>

            <p className="text-sm text-[#5b6158] leading-loose bg-[#f7f8f5] border-r-4 border-[#304b3d] p-4 rounded-xl mb-6">
              {article.excerpt}
            </p>

            {/* Cover Image */}
            <figure className="mb-7">
              <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-[#eff0ec]">
                <SafeImage
                  src={article.cover_image}
                  alt={article.cover_alt || article.title}
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="text-[11px] text-[#898d85] mt-2 text-center">
                {article.cover_alt || article.title}
              </figcaption>
            </figure>

            {/* Table of Contents */}
            {article.sections.length > 1 && (
              <div className="border border-[#e9eae5] rounded-2xl p-4 mb-7 bg-[#fcfcfa]">
                <strong className="block text-xs font-extrabold text-[#304b3d] mb-2">
                  آنچه در این راهنما می‌خوانید:
                </strong>
                <ul className="space-y-1.5 text-xs text-[#5b6158] list-disc pr-5">
                  {article.sections.map((sec, i) => (
                    <li key={i}>
                      <a href={`#sec-${i + 1}`} className="hover:text-[#304b3d] hover:underline">
                        {sec.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Article Sections + Inline Product Suggestion */}
            <div className="space-y-7">
              {article.sections.map((sec, idx) => (
                <section key={idx} id={`sec-${idx + 1}`} className="scroll-mt-24">
                  <h2 className="text-lg sm:text-xl font-extrabold mb-2.5 text-[#242722]">
                    {sec.heading}
                  </h2>
                  <p className="text-sm text-[#464c44] leading-[2.1] text-justify">{sec.body}</p>

                  {sec.tip && (
                    <div className="mt-3.5 bg-[#eaf0eb] text-[#22382d] rounded-xl p-4 text-xs leading-relaxed">
                      <strong>نکته طلایی سایرا شاپ: </strong>
                      {sec.tip}
                    </div>
                  )}

                  {/* Inline Recommended Product Banner after First Section */}
                  {idx === 0 && recommendedProducts[0] && (
                    <div className="mt-6 border border-[#e9eae5] rounded-2xl p-4 bg-[#f7f8f5] flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <SafeImage
                          src={recommendedProducts[0].image_url}
                          alt={recommendedProducts[0].title}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#e9eae5]"
                        />
                        <div>
                          <span className="text-[10px] font-bold text-[#304b3d] block">
                            پیشنهاد مرتبط با این بخش
                          </span>
                          <strong className="text-xs sm:text-sm block my-0.5">
                            {recommendedProducts[0].title}
                          </strong>
                          <span className="text-xs font-extrabold text-[#304b3d]">
                            {Math.round(recommendedProducts[0].price).toLocaleString('fa-IR')} تومان
                          </span>
                        </div>
                      </div>
                      <Link
                        href={`/?category=${encodeURIComponent(recommendedProducts[0].category)}`}
                        className="h-10 px-4 rounded-xl bg-[#304b3d] text-white text-xs font-bold inline-flex items-center justify-center whitespace-nowrap"
                      >
                        مشاهده و خرید
                      </Link>
                    </div>
                  )}
                </section>
              ))}
            </div>
          </article>

          {/* Sticky Sidebar: Recommended Products While Reading */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="bg-white border border-[#e9eae5] rounded-[20px] p-5">
              <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                SHOP THE STORY
              </div>
              <h2 className="text-base font-extrabold mb-4">محصولات پیشنهادی این مقاله</h2>

              <div className="space-y-3">
                {recommendedProducts.map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/?category=${encodeURIComponent(prod.category)}`}
                    className="flex items-center gap-3 border border-[#e9eae5] rounded-xl p-2.5 hover:border-[#304b3d] transition group"
                  >
                    <SafeImage
                      src={prod.image_url}
                      alt={prod.title}
                      className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#eff0ec]"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] text-[#898d85] block">{prod.category}</span>
                      <strong className="text-xs font-bold block line-clamp-1 group-hover:text-[#304b3d]">
                        {prod.title}
                      </strong>
                      <span className="text-xs font-extrabold text-[#304b3d] mt-1 block">
                        {Math.round(prod.price).toLocaleString('fa-IR')} تومان
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                href="/"
                className="mt-4 w-full h-11 rounded-xl bg-[#eaf0eb] text-[#304b3d] text-xs font-bold flex items-center justify-center hover:bg-[#dde7df] transition"
              >
                ورود به فروشگاه سایرا شاپ
              </Link>
            </div>
          </aside>
        </div>

        {/* Related / Other Articles */}
        {otherArticles.length > 0 && (
          <section className="mt-12">
            <div className="flex items-end justify-between mb-5">
              <div>
                <div className="text-[10px] font-bold tracking-[1.6px] text-[#7d9281] uppercase mb-1">
                  MORE TO READ
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold">مقاله‌های دیگر مجله سایرا</h2>
              </div>
              <Link href="/magazine" className="text-xs font-bold text-[#304b3d] hover:underline">
                مشاهده همه مقالات ←
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {otherArticles.map((art) => (
                <article
                  key={art.id}
                  className="bg-white border border-[#e9eae5] rounded-2xl overflow-hidden flex flex-col hover:shadow-md transition"
                >
                  <Link href={`/magazine/${art.slug}`} className="block aspect-[16/10] bg-[#eff0ec] overflow-hidden">
                    <SafeImage
                      src={art.cover_image}
                      alt={art.cover_alt || art.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-4 flex flex-col flex-1">
                    <span className="text-[10px] font-bold text-[#304b3d] mb-1">
                      {art.category_title}
                    </span>
                    <h3 className="text-sm font-extrabold leading-snug mb-2">
                      <Link href={`/magazine/${art.slug}`} className="hover:text-[#304b3d]">
                        {art.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[#898d85] line-clamp-2 mb-3">{art.excerpt}</p>
                    <Link
                      href={`/magazine/${art.slug}`}
                      className="mt-auto text-xs font-bold text-[#304b3d] hover:underline"
                    >
                      ادامه مطلب ←
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}