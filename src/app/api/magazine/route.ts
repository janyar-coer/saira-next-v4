import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getCurrentPanelUser, isOwner, logAudit } from '@/lib/panel-auth';
import { ensureMagazineArticles, MAGAZINE_CATEGORIES } from '@/lib/magazine';

function sanitizeSlug(input: string, fallbackTitle: string) {
  const base = (input || fallbackTitle || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `article-${Date.now()}`;
}

export async function GET(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json(
        { ok: false, error: 'فقط مدیر اصلی به مدیریت مجله دسترسی دارد' },
        { status: 403 }
      );
    }

    await ensureMagazineArticles();
    const pool = getPool();
    const [rows]: any = await pool.query('SELECT * FROM `magazine_articles` ORDER BY `id` DESC');

    const articles = (rows || []).map((r: any) => {
      let sections = [];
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
        seo_title: r.seo_title || '',
        seo_description: r.seo_description || '',
        related_product_category: r.related_product_category || 'همه محصولات',
        is_published: r.is_published === 0 ? 0 : 1,
        sections: Array.isArray(sections) && sections.length ? sections : [{ heading: '', body: '', tip: '' }],
      };
    });

    return NextResponse.json({ ok: true, articles });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در دریافت مقالات' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json(
        { ok: false, error: 'فقط مدیر اصلی مجوز افزودن مقاله دارد' },
        { status: 403 }
      );
    }

    await ensureMagazineArticles();
    const body = await req.json();

    const title = String(body.title || '').trim();
    const excerpt = String(body.excerpt || '').trim();
    if (!title || !excerpt) {
      return NextResponse.json(
        { ok: false, error: 'عنوان مقاله و چکیده الزامی است' },
        { status: 400 }
      );
    }

    const catObj =
      MAGAZINE_CATEGORIES.find((c) => c.slug === body.category_slug) ||
      MAGAZINE_CATEGORIES[1];

    const slug = sanitizeSlug(String(body.slug || ''), title);
    const coverImage = String(body.cover_image || '/uploads/pic/hero.webp').trim();
    const coverAlt = String(body.cover_alt || title).trim();
    const authorName = String(body.author_name || 'تحریریه سایرا شاپ').trim();
    const readTime = Math.max(1, Number(body.read_time || 5));
    const publishedAt = String(body.published_at || new Date().toISOString().slice(0, 10)).trim();
    const seoTitle = String(body.seo_title || `${title} | مجله سایرا شاپ`).trim();
    const seoDescription = String(body.seo_description || excerpt).trim();
    const relatedProductCategory = String(
      body.related_product_category || catObj.productCategory || 'همه محصولات'
    ).trim();
    const isPublished = body.is_published === 0 || body.is_published === false ? 0 : 1;

    const rawSections = Array.isArray(body.sections) ? body.sections : [];
    const sections = rawSections
      .map((s: any) => ({
        heading: String(s?.heading || '').trim(),
        body: String(s?.body || '').trim(),
        tip: String(s?.tip || '').trim(),
      }))
      .filter((s: any) => s.heading || s.body);

    const finalSections = sections.length
      ? sections
      : [{ heading: 'مقدمه و بررسی', body: excerpt, tip: '' }];

    const pool = getPool();
    const [existing]: any = await pool.query(
      'SELECT `id` FROM `magazine_articles` WHERE `slug` = ? LIMIT 1',
      [slug]
    );
    const uniqueSlug = existing?.length ? `${slug}-${Date.now().toString().slice(-4)}` : slug;

    const [result]: any = await pool.query(
      `INSERT INTO \`magazine_articles\`
        (\`slug\`, \`title\`, \`category_slug\`, \`category_title\`, \`excerpt\`, \`cover_image\`, \`cover_alt\`,
         \`author_name\`, \`read_time\`, \`published_at\`, \`seo_title\`, \`seo_description\`,
         \`related_product_category\`, \`sections_json\`, \`is_published\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uniqueSlug,
        title,
        catObj.slug,
        catObj.title,
        excerpt,
        coverImage,
        coverAlt,
        authorName,
        readTime,
        publishedAt,
        seoTitle,
        seoDescription,
        relatedProductCategory,
        JSON.stringify(finalSections),
        isPublished,
      ]
    );

    await logAudit(
      currentUser.id,
      currentUser.username,
      'magazine_article_created',
      `id=${result.insertId}, slug=${uniqueSlug}`
    );

    return NextResponse.json({ ok: true, id: result.insertId, slug: uniqueSlug });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در ثبت مقاله' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json(
        { ok: false, error: 'فقط مدیر اصلی مجوز ویرایش مقاله دارد' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ ok: false, error: 'شناسه مقاله نامعتبر است' }, { status: 400 });
    }

    const title = String(body.title || '').trim();
    const excerpt = String(body.excerpt || '').trim();
    if (!title || !excerpt) {
      return NextResponse.json(
        { ok: false, error: 'عنوان مقاله و چکیده الزامی است' },
        { status: 400 }
      );
    }

    const catObj =
      MAGAZINE_CATEGORIES.find((c) => c.slug === body.category_slug) ||
      MAGAZINE_CATEGORIES[1];

    const slug = sanitizeSlug(String(body.slug || ''), title);
    const coverImage = String(body.cover_image || '/uploads/pic/hero.webp').trim();
    const coverAlt = String(body.cover_alt || title).trim();
    const authorName = String(body.author_name || 'تحریریه سایرا شاپ').trim();
    const readTime = Math.max(1, Number(body.read_time || 5));
    const publishedAt = String(body.published_at || new Date().toISOString().slice(0, 10)).trim();
    const seoTitle = String(body.seo_title || `${title} | مجله سایرا شاپ`).trim();
    const seoDescription = String(body.seo_description || excerpt).trim();
    const relatedProductCategory = String(
      body.related_product_category || catObj.productCategory || 'همه محصولات'
    ).trim();
    const isPublished = body.is_published === 0 || body.is_published === false ? 0 : 1;

    const rawSections = Array.isArray(body.sections) ? body.sections : [];
    const sections = rawSections
      .map((s: any) => ({
        heading: String(s?.heading || '').trim(),
        body: String(s?.body || '').trim(),
        tip: String(s?.tip || '').trim(),
      }))
      .filter((s: any) => s.heading || s.body);

    const finalSections = sections.length
      ? sections
      : [{ heading: 'مقدمه و بررسی', body: excerpt, tip: '' }];

    const pool = getPool();
    await pool.query(
      `UPDATE \`magazine_articles\`
       SET \`slug\` = ?, \`title\` = ?, \`category_slug\` = ?, \`category_title\` = ?,
           \`excerpt\` = ?, \`cover_image\` = ?, \`cover_alt\` = ?, \`author_name\` = ?,
           \`read_time\` = ?, \`published_at\` = ?, \`seo_title\` = ?, \`seo_description\` = ?,
           \`related_product_category\` = ?, \`sections_json\` = ?, \`is_published\` = ?
       WHERE \`id\` = ?`,
      [
        slug,
        title,
        catObj.slug,
        catObj.title,
        excerpt,
        coverImage,
        coverAlt,
        authorName,
        readTime,
        publishedAt,
        seoTitle,
        seoDescription,
        relatedProductCategory,
        JSON.stringify(finalSections),
        isPublished,
        id,
      ]
    );

    await logAudit(
      currentUser.id,
      currentUser.username,
      'magazine_article_updated',
      `id=${id}, slug=${slug}`
    );

    return NextResponse.json({ ok: true, id, slug });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در ویرایش مقاله' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const currentUser = await getCurrentPanelUser(req);
    if (!currentUser) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!isOwner(currentUser.role)) {
      return NextResponse.json(
        { ok: false, error: 'فقط مدیر اصلی مجوز حذف مقاله دارد' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ ok: false, error: 'شناسه مقاله الزامی است' }, { status: 400 });
    }

    const pool = getPool();
    await pool.query('DELETE FROM `magazine_articles` WHERE `id` = ?', [id]);
    await logAudit(currentUser.id, currentUser.username, 'magazine_article_deleted', `id=${id}`);

    return NextResponse.json({ ok: true, id });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در حذف مقاله' },
      { status: 500 }
    );
  }
}