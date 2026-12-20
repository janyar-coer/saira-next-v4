import { getPool } from '@/lib/db';

export interface MagazineCategory {
  slug: string;
  title: string;
  description: string;
  seoTitle: string;
  productCategory: string;
}

export interface MagazineSection {
  heading: string;
  body: string;
  tip?: string;
}

export interface MagazineArticle {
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
}

export interface RecommendedProduct {
  id: number;
  title: string;
  category: string;
  price: number;
  old_price: number;
  image_url: string;
}

export const MAGAZINE_CATEGORIES: MagazineCategory[] = [
  {
    slug: 'all',
    title: 'همه مطالب مجله',
    description: 'جدیدترین راهنماهای خرید، اصول ست کردن لباس و اخبار دنیای مد و فشن در مجله سایرا شاپ.',
    seoTitle: 'مجله سایرا | راهنمای خرید، استایل و اخبار مد و فشن',
    productCategory: 'همه محصولات',
  },
  {
    slug: 'buying-guide',
    title: 'راهنمای خرید و سایز',
    description: 'نکات کاربردی انتخاب سایز دقیق، تشخیص کیفیت پارچه و خرید هوشمندانه پوشاک و کفش.',
    seoTitle: 'راهنمای خرید پوشاک و انتخاب سایز دقیق | مجله سایرا',
    productCategory: 'مردانه',
  },
  {
    slug: 'style-guide',
    title: 'استایل و ست کردن',
    description: 'ایده‌های حرفه‌ای ترکیب رنگ، ست کردن پوشاک روزمره و رسمی و انتخاب اکسسوری هماهنگ.',
    seoTitle: 'آموزش استایل و ست کردن لباس | مجله سایرا شاپ',
    productCategory: 'زنانه',
  },
  {
    slug: 'fashion-news',
    title: 'اخبار مد و فشن',
    description: 'بررسی ترندهای فصل، رنگ‌های سال و تحولات دنیای طراحی لباس و سبک زندگی مینیمال.',
    seoTitle: 'اخبار مد و فشن و ترندهای سال | مجله سایرا',
    productCategory: 'کیف و کفش',
  },
];

const SEED_ARTICLES: Omit<MagazineArticle, 'id'>[] = [
  {
    slug: 'how-to-choose-right-jacket-size-online',
    title: 'راهنمای جامع انتخاب سایز دقیق کاپشن و کت در خرید آنلاین',
    category_slug: 'buying-guide',
    category_title: 'راهنمای خرید و سایز',
    excerpt:
      'با اندازه‌گیری سه نقطه کلیدی بدن و شناخت برش‌های استاندارد، بدون دغدغه تعویض سایز، بهترین کت یا کاپشن را آنلاین سفارش دهید.',
    cover_image: '/uploads/pic/hero.webp',
    cover_alt: 'راهنمای انتخاب سایز دقیق کاپشن و کت در فروشگاه سایرا شاپ',
    author_name: 'تحریریه استایل سایرا شاپ',
    read_time: 5,
    published_at: '2026-12-01',
    seo_title: 'راهنمای انتخاب سایز دقیق کاپشن و کت در خرید اینترنتی | مجله سایرا',
    seo_description:
      'چطور سایز دقیق کت و کاپشن را بدون پرو پیدا کنیم؟ آموزش قدم‌به‌قدم اندازه‌گیری سرشانه، دور سینه و قد آستین در مجله سایرا شاپ.',
    related_product_category: 'مردانه',
    sections: [
      {
        heading: 'چرا سایز اسمال یا لارج در برندهای مختلف متفاوت است؟',
        body: 'برش لباس (Regular Fit، Slim Fit یا Oversize) تعیین‌کننده اصلی آزادی لباس روی بدن است. در خرید آنلاین به جای تکیه صرف به حروف S تا XL، همیشه جدول سانتی‌متری سرشانه و دور سینه را معیار قرار دهید.',
        tip: 'اگر قصد دارید زیر کاپشن از پلیور یا هودی ضخیم استفاده کنید، ۳ تا ۵ سانتی‌متر آزادی بیشتر برای دور سینه در نظر بگیرید.',
      },
      {
        heading: 'سه اندازه‌گیری طلایی قبل از ثبت سفارش',
        body: 'برای انتخاب دقیق، دور سینه را در پهن‌ترین قسمت، عرض سرشانه را از انتهای یک شانه تا شانه دیگر و قد آستین را از استخوان سرشانه تا مچ دست با متر خیاطی اندازه بگیرید و با مشخصات محصول مقایسه کنید.',
      },
      {
        heading: 'بررسی جنس آستر و عایق حرارتی',
        body: 'کاپشن‌های سبک با عایق الیاف فشرده و آستر تنفس‌پذیر، علاوه بر حفظ گرمای بدن در هوای سرد، فرم ایستایی مرتبی روی شانه ایجاد می‌کنند و برای استفاده روزمره شهری بهترین انتخاب هستند.',
      },
    ],
  },
  {
    slug: 'minimal-color-palette-outfit-pairing',
    title: 'اصول ست کردن رنگ‌های خنثی و سبز جنگلی برای استایل مینیمال',
    category_slug: 'style-guide',
    category_title: 'استایل و ست کردن',
    excerpt:
      'ترکیب رنگ‌های سبز زیتونی، کرم، سفید و مشکی یکی از ماندگارترین فرمول‌های خوش‌پوشی در تمام فصل‌هاست. با قانون سه رنگ آشنا شوید.',
    cover_image: '/uploads/pic/cat-women.webp',
    cover_alt: 'ست کردن لباس با رنگ‌های مینیمال و سبز جنگلی در مجله سایرا',
    author_name: 'سارا محمدی · مشاور استایل',
    read_time: 4,
    published_at: '2026-12-04',
    seo_title: 'آموزش ست کردن رنگ‌های خنثی و سبز در استایل مینیمال | مجله سایرا',
    seo_description:
      'با قانون ۳ رنگ در استایل مینیمال آشنا شوید و یاد بگیرید چطور پوشاک کرم، سبز جنگلی، سفید و مشکی را حرفه‌ای ست کنید.',
    related_product_category: 'زنانه',
    sections: [
      {
        heading: 'قانون ۶۰-۳۰-۱۰ در انتخاب رنگ لباس',
        body: 'در یک استایل متعادل، ۶۰ درصد پوشش را به یک رنگ پایه خنثی (مثل کرم، مشکی یا سفید) اختصاص دهید، ۳۰ درصد را با رنگ مکمل اصلی (مانند سبز جنگلی یا قهوه‌ای) بسازید و ۱۰ درصد باقی‌مانده را در کیف، کفش یا ساعت به کار ببرید.',
        tip: 'رنگ سبز تیره با کرم روشن و قهوه‌ای چرمی تضاد چشم‌نواز و بسیار لوکسی ایجاد می‌کند.',
      },
      {
        heading: 'هماهنگی بافت پارچه‌ها در استایل تک‌رنگ',
        body: 'وقتی لباس‌هایی با طیف رنگی نزدیک انتخاب می‌کنید، تفاوت بافت پارچه‌ها (مثلاً ترکیب کتان یا لینن با بافت نرم و چرم مات) باعث می‌شود استایل شما یکنواخت به نظر نرسد.',
      },
    ],
  },
  {
    slug: '2026-casual-footwear-and-bag-trends',
    title: 'ترندهای کیف و کفش روزمره در سال ۱۴۰۵؛ بازگشت طراحی‌های کلاسیک',
    category_slug: 'fashion-news',
    category_title: 'اخبار مد و فشن',
    excerpt:
      'کفش‌های رانینگ سبک با زیره طبی و کیف‌های دستی ساختاریافته با خطوط ساده، محبوب‌ترین انتخاب‌های طراحان مد در فصل جدید هستند.',
    cover_image: '/uploads/pic/cat-shoes.webp',
    cover_alt: 'ترندهای کیف و کفش روزمره ۱۴۰۵ در مجله سایرا شاپ',
    author_name: 'تحریریه مد سایرا شاپ',
    read_time: 6,
    published_at: '2026-12-08',
    seo_title: 'جدیدترین ترندهای کیف و کفش ۱۴۰۵ | اخبار مد مجله سایرا',
    seo_description:
      'بررسی جدیدترین ترندهای کفش روزمره، رانینگ و کیف دستی کلاسیک در سال ۱۴۰۵ و راهنمای هماهنگ‌سازی آن‌ها با استایل شهری.',
    related_product_category: 'کیف و کفش',
    sections: [
      {
        heading: 'راحتی در کنار فرم مینیمال',
        body: 'در کالکشن‌های جدید، کفش‌های روزمره و رانینگ با وزن سبک، کفی ارگونومیک و رنگ‌های سفید و مشکی بدون شلوغی اضافه، جایگزین مدل‌های پرزرق‌وبرق شده‌اند.',
      },
      {
        heading: 'کیف‌های دستی با تقسیم‌بندی کاربردی',
        body: 'کیف‌هایی با فرم مستطیلی نرم، یراق‌آلات مات و بند قابل تنظیم برای استفاده هم‌زمان در محیط کار و قرارهای روزمره بیشترین استقبال را دارند.',
        tip: 'هم‌رنگ بودن بند ساعت یا کمربند با کیف دستی، انسجام ظاهری استایل شما را دوچندان می‌کند.',
      },
    ],
  },
  {
    slug: 'how-to-care-for-linen-and-cotton-clothes',
    title: 'چطور عمر لباس‌های نخی، لینن و کتان را دو برابر کنیم؟',
    category_slug: 'buying-guide',
    category_title: 'راهنمای خرید و سایز',
    excerpt:
      'دمای آب شست‌وشو، نحوه خشک کردن و اتوکشی اصولی نقش تعیین‌کننده‌ای در حفظ رنگ و فرم اولیه پیراهن‌ها و شلوارهای الیاف طبیعی دارد.',
    cover_image: '/uploads/pic/cat-men.webp',
    cover_alt: 'نکات شست‌وشو و نگهداری لباس‌های لینن و نخی',
    author_name: 'تحریریه سایرا شاپ',
    read_time: 4,
    published_at: '2026-12-10',
    seo_title: 'راهنمای شست‌وشو و نگهداری لباس‌های لینن و نخی | مجله سایرا',
    seo_description:
      'اصول شست‌وشو، خشک کردن و اتوکشی لباس‌های نخی و لینن برای جلوگیری از آبرفت و تغییر رنگ در مجله سایرا شاپ.',
    related_product_category: 'مردانه',
    sections: [
      {
        heading: 'دمای مناسب شست‌وشو برای جلوگیری از آبرفت',
        body: 'الیاف طبیعی مانند پنبه و لینن در آب داغ دچار انقباض می‌شوند. همیشه لباس‌ها را پشت‌ورو کرده و با آب سرد یا حداکثر ۳۰ درجه سانتی‌گراد و دور خشک‌کن ملایم بشویید.',
      },
      {
        heading: 'خشک کردن در سایه و اتوکشی با بخار',
        body: 'نور مستقیم خورشید باعث کمرنگ شدن رنگ‌های تیره می‌شود. لباس را روی چوب‌لباسی پهن در سایه خشک کنید و زمانی که هنوز کمی نم دارد با بخار ملایم اتو بزنید.',
      },
    ],
  },
  {
    slug: 'capsule-wardrobe-10-essential-pieces',
    title: 'کمد لباس کپسولی چیست؟ ۱۰ آیتم ضروری برای همیشه خوش‌پوش بودن',
    category_slug: 'style-guide',
    category_title: 'استایل و ست کردن',
    excerpt:
      'با داشتن چند لباس پایه باکیفیت و قابل ترکیب، هر روز در کمتر از دو دقیقه استایلی مرتب و هماهنگ بسازید.',
    cover_image: '/uploads/pic/cat-off.webp',
    cover_alt: 'ساخت کمد لباس کپسولی با پوشاک منتخب سایرا شاپ',
    author_name: 'سارا محمدی · مشاور استایل',
    read_time: 5,
    published_at: '2026-12-12',
    seo_title: 'ساخت کمد لباس کپسولی با ۱۰ آیتم ضروری | مجله سایرا شاپ',
    seo_description:
      'آموزش ساخت کمد لباس کپسولی کاربردی برای استایل روزمره و رسمی با ترکیب لباس‌های پایه باکیفیت در مجله سایرا.',
    related_product_category: 'زنانه',
    sections: [
      {
        heading: 'انتخاب کیفیت به جای کمیت',
        body: 'ایده کمد کپسولی بر پایه انتخاب لباس‌هایی است که با یکدیگر هماهنگ هستند و دوخت و پارچه ماندگاری دارند؛ مانند یک کت خوش‌فرم، پیراهن سفید کلاسیک، کفش روزمره راحت و یک کیف دستی کاربردی.',
      },
      {
        heading: 'تنوع‌بخشی با اکسسوری‌های ظریف',
        body: 'عینک آفتابی کلاسیک، ساعت مچی مینیمال و تغییر کفش از کتانی روزمره به مدل رسمی‌تر می‌تواند همان ترکیب لباس پایه را برای موقعیت‌های کاملاً متفاوت آماده کند.',
      },
    ],
  },
  {
    slug: 'sportswear-fabric-technology-guide',
    title: 'شناخت پارچه‌های تنفس‌پذیر در پوشاک ورزشی و روزمره',
    category_slug: 'fashion-news',
    category_title: 'اخبار مد و فشن',
    excerpt:
      'نسل جدید پارچه‌های سبک و ضدتعریق چگونه هم در تمرینات ورزشی و هم در فعالیت‌های طولانی روزانه حس سبکی و خنکی ایجاد می‌کنند؟',
    cover_image: '/uploads/pic/cat-sport.webp',
    cover_alt: 'تکنولوژی پارچه‌های تنفس‌پذیر در پوشاک ورزشی سایرا شاپ',
    author_name: 'تحریریه مد سایرا شاپ',
    read_time: 4,
    published_at: '2026-12-14',
    seo_title: 'بررسی پارچه‌های تنفس‌پذیر در پوشاک ورزشی | مجله سایرا',
    seo_description:
      'آشنایی با ویژگی‌های پارچه‌های تنفس‌پذیر، سبک و ضدتعریق برای انتخاب بهترین لباس و کفش ورزشی در مجله سایرا شاپ.',
    related_product_category: 'ورزشی',
    sections: [
      {
        heading: 'تفاوت جذب رطوبت و انتقال رطوبت',
        body: 'پارچه‌های نخی معمولی رطوبت را در خود نگه می‌دارند و سنگین می‌شوند، اما بافت‌های مهندسی‌شده تنفس‌پذیر رطوبت را به سطح بیرونی هدایت کرده و سریع خشک می‌شوند.',
      },
      {
        heading: 'انعطاف‌پذیری چهارطرفه و آزادی حرکت',
        body: 'وجود الیاف کشسان استاندارد در کنار دوخت‌های تخت (Flatlock) از سایش پوست جلوگیری کرده و فرم لباس را پس از شست‌وشوهای مکرر حفظ می‌کند.',
      },
    ],
  },
];

const FALLBACK_RECOMMENDED_PRODUCTS: RecommendedProduct[] = [
  {
    id: 1,
    title: 'کاپشن زمستانی مدل Alpine سایرا شاپ',
    category: 'مردانه',
    price: 3250000,
    old_price: 3600000,
    image_url: '/uploads/pic/hero.webp',
  },
  {
    id: 2,
    title: 'کالکشن منتخب پوشاک زنانه',
    category: 'زنانه',
    price: 2450000,
    old_price: 2850000,
    image_url: '/uploads/pic/cat-women.webp',
  },
  {
    id: 3,
    title: 'کفش و کیف روزمره کلاسیک',
    category: 'کیف و کفش',
    price: 2890000,
    old_price: 0,
    image_url: '/uploads/pic/cat-shoes.webp',
  },
  {
    id: 4,
    title: 'ست ورزشی تنفس‌پذیر سایرا',
    category: 'ورزشی',
    price: 1850000,
    old_price: 2150000,
    image_url: '/uploads/pic/cat-sport.webp',
  },
];

export async function ensureMagazineArticles(): Promise<MagazineArticle[]> {
  try {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS \`magazine_articles\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`slug\` VARCHAR(180) NOT NULL UNIQUE,
        \`title\` VARCHAR(255) NOT NULL,
        \`category_slug\` VARCHAR(64) NOT NULL DEFAULT 'style-guide',
        \`category_title\` VARCHAR(100) NOT NULL DEFAULT 'استایل و ست کردن',
        \`excerpt\` TEXT NOT NULL,
        \`cover_image\` VARCHAR(255) NOT NULL DEFAULT '/uploads/pic/hero.webp',
        \`cover_alt\` VARCHAR(255) NOT NULL DEFAULT '',
        \`author_name\` VARCHAR(120) NOT NULL DEFAULT 'تحریریه سایرا شاپ',
        \`read_time\` INT NOT NULL DEFAULT 5,
        \`published_at\` VARCHAR(32) NOT NULL DEFAULT '2026-12-01',
        \`seo_title\` VARCHAR(255) NOT NULL DEFAULT '',
        \`seo_description\` TEXT NULL,
        \`related_product_category\` VARCHAR(100) NOT NULL DEFAULT 'همه محصولات',
        \`sections_json\` LONGTEXT NOT NULL,
        \`is_published\` TINYINT(1) NOT NULL DEFAULT 1,
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        KEY \`idx_mag_cat\` (\`category_slug\`),
        KEY \`idx_mag_pub\` (\`is_published\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [countRows]: any = await pool.query('SELECT COUNT(*) AS cnt FROM `magazine_articles`');
    if (Number(countRows?.[0]?.cnt || 0) === 0) {
      for (const art of SEED_ARTICLES) {
        await pool.query(
          `INSERT INTO \`magazine_articles\`
            (\`slug\`, \`title\`, \`category_slug\`, \`category_title\`, \`excerpt\`, \`cover_image\`, \`cover_alt\`,
             \`author_name\`, \`read_time\`, \`published_at\`, \`seo_title\`, \`seo_description\`,
             \`related_product_category\`, \`sections_json\`, \`is_published\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            art.slug,
            art.title,
            art.category_slug,
            art.category_title,
            art.excerpt,
            art.cover_image,
            art.cover_alt,
            art.author_name,
            art.read_time,
            art.published_at,
            art.seo_title,
            art.seo_description,
            art.related_product_category,
            JSON.stringify(art.sections),
          ]
        );
      }
    }

    const [rows]: any = await pool.query(
      'SELECT * FROM `magazine_articles` WHERE `is_published` = 1 ORDER BY `id` DESC'
    );

    if (Array.isArray(rows) && rows.length > 0) {
      return rows.map((r: any) => {
        let sections: MagazineSection[] = [];
        try {
          sections =
            typeof r.sections_json === 'string' ? JSON.parse(r.sections_json) : r.sections_json || [];
        } catch {
          sections = [];
        }
        return {
          id: Number(r.id),
          slug: r.slug,
          title: r.title,
          category_slug: r.category_slug,
          category_title: r.category_title,
          excerpt: r.excerpt,
          cover_image: r.cover_image || '/uploads/pic/hero.webp',
          cover_alt: r.cover_alt || r.title,
          author_name: r.author_name || 'تحریریه سایرا شاپ',
          read_time: Number(r.read_time || 5),
          published_at: r.published_at || '2026-12-01',
          seo_title: r.seo_title || `${r.title} | مجله سایرا شاپ`,
          seo_description: r.seo_description || r.excerpt,
          related_product_category: r.related_product_category || 'همه محصولات',
          sections,
        };
      });
    }
  } catch {}

  return SEED_ARTICLES.map((a, i) => ({ ...a, id: i + 1 }));
}

export async function getRecommendedProductsForCategory(
  categoryTitle: string,
  limit = 4
): Promise<RecommendedProduct[]> {
  try {
    const pool = getPool();
    let rows: any[] = [];

    if (categoryTitle && categoryTitle !== 'همه محصولات' && categoryTitle !== 'همه') {
      const [matched]: any = await pool.query(
        `SELECT
           id,
           title,
           COALESCE(category, 'پوشاک') AS category,
           price,
           old_price,
           COALESCE(image_url, JSON_UNQUOTE(JSON_EXTRACT(images_json, '$[0]'))) AS image_url
         FROM products
         WHERE is_active = 1 AND COALESCE(category, 'پوشاک') = ?
         ORDER BY id DESC
         LIMIT ?`,
        [categoryTitle, limit]
      );
      rows = matched || [];
    }

    if (rows.length < limit) {
      const existingIds = rows.map((r) => Number(r.id));
      const [extra]: any = await pool.query(
        `SELECT
           id,
           title,
           COALESCE(category, 'پوشاک') AS category,
           price,
           old_price,
           COALESCE(image_url, JSON_UNQUOTE(JSON_EXTRACT(images_json, '$[0]'))) AS image_url
         FROM products
         WHERE is_active = 1
         ORDER BY id DESC
         LIMIT ?`,
        [limit + existingIds.length]
      );
      for (const item of extra || []) {
        if (!existingIds.includes(Number(item.id)) && rows.length < limit) {
          rows.push(item);
        }
      }
    }

    if (rows.length > 0) {
      return rows.map((r) => ({
        id: Number(r.id),
        title: r.title || 'محصول سایرا شاپ',
        category: r.category || 'پوشاک',
        price: Number(r.price || 0),
        old_price: Number(r.old_price || 0),
        image_url: r.image_url || '/uploads/pic/hero.webp',
      }));
    }
  } catch {}

  return FALLBACK_RECOMMENDED_PRODUCTS.slice(0, limit);
}