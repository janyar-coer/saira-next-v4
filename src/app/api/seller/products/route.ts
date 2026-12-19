import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { canManageProducts, getCurrentPanelUser, logAudit } from '@/lib/panel-auth';

function parseJsonSafe(val: any, fallback: any) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function mapRowToSellerProduct(row: any) {
  const specs = parseJsonSafe(row.specs_json || row.specs, {});
  const images =
    Array.isArray(specs.images) && specs.images.length
      ? specs.images
      : row.image_url
      ? [row.image_url]
      : [];

  return {
    id: Number(row.id),
    name: row.title || row.name || '',
    category: row.category || 'پوشاک',
    brand: specs.brand || 'سایرا شاپ',
    sku: row.sku || `SAIRA-${row.id}`,
    status: row.is_active === 0 ? 'draft' : specs.status || 'active',
    shortDesc: specs.shortDesc || '',
    description: row.description || '',
    images,
    price: Number(row.price || 0),
    salePrice: Number(row.old_price || specs.salePrice || 0),
    stock: Number(row.stock || 0),
    lowStock: Number(specs.lowStock ?? 3),
    unlimited: Boolean(specs.unlimited),
    featured: Boolean(specs.featured),
    isNew: Boolean(specs.isNew),
    sizes: Array.isArray(specs.sizes) ? specs.sizes : [],
    colors: Array.isArray(specs.colors) ? specs.colors : [],
    material: specs.material || '',
    weight: specs.weight || '',
    dimensions: specs.dimensions || '',
    origin: specs.origin || '',
    care: specs.care || '',
    features: specs.features || '',
    seoTitle: specs.seoTitle || row.title || '',
    seoDescription: specs.seoDescription || specs.shortDesc || '',
    slug: specs.slug || String(row.id),
    keywords: specs.keywords || '',
    imageAlt: specs.imageAlt || row.title || '',
    tags: specs.tags || '',
    preparation: specs.preparation || '',
    allowComments: specs.allowComments !== false,
    showStock: specs.showStock !== false,
    created: row.created_at || '',
    updated: row.updated_at || '',
  };
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentPanelUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }

    const pool = getPool();
    const [rows]: any = await pool.query('SELECT * FROM `products` ORDER BY `id` DESC LIMIT 200');
    const items = (rows || []).map(mapRowToSellerProduct);
    return NextResponse.json({ ok: true, products: items });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در خواندن محصولات از دیتابیس' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentPanelUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!canManageProducts(user.role)) {
      return NextResponse.json(
        { ok: false, error: 'نقش اپراتور مجوز ثبت محصول ندارد' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const name = String(body.name || '').trim();
    const category = String(body.category || '').trim();
    const price = Number(body.price || 0);
    const salePrice = Number(body.salePrice || 0);
    const stock = Number(body.stock ?? 1);

    if (!name || !category || price <= 0) {
      return NextResponse.json(
        { ok: false, error: 'نام، دسته‌بندی و قیمت معتبر الزامی است' },
        { status: 400 }
      );
    }

    const images: string[] = Array.isArray(body.images) ? body.images : [];
    const mainImage = images[0] || '/uploads/pic/hero.webp';
    const isActive = body.status === 'draft' ? 0 : 1;
    const sku = String(body.sku || '').trim() || `SAIRA-${Date.now().toString().slice(-6)}`;

    const specsPayload = {
      brand: body.brand || 'سایرا شاپ',
      status: body.status || 'active',
      shortDesc: body.shortDesc || '',
      images,
      salePrice,
      lowStock: Number(body.lowStock ?? 3),
      unlimited: Boolean(body.unlimited),
      featured: Boolean(body.featured),
      isNew: Boolean(body.isNew),
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      colors: Array.isArray(body.colors) ? body.colors : [],
      material: body.material || '',
      weight: body.weight || '',
      dimensions: body.dimensions || '',
      origin: body.origin || '',
      care: body.care || '',
      features: body.features || '',
      seoTitle: body.seoTitle || name,
      seoDescription: body.seoDescription || body.shortDesc || '',
      slug: body.slug || String(Date.now()),
      keywords: body.keywords || '',
      imageAlt: body.imageAlt || name,
      tags: body.tags || '',
      preparation: body.preparation || '',
      allowComments: body.allowComments !== false,
      showStock: body.showStock !== false,
    };

    const pool = getPool();
    const [result]: any = await pool.query(
      `INSERT INTO \`products\`
        (\`title\`, \`category\`, \`sku\`, \`price\`, \`old_price\`, \`stock\`, \`image_url\`, \`description\`, \`specs_json\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        category,
        sku,
        price,
        salePrice > 0 ? salePrice : null,
        stock,
        mainImage,
        body.description || '',
        JSON.stringify(specsPayload),
        isActive,
      ]
    );

    await logAudit(user.id, user.username, 'product_created', `id=${result.insertId}, title=${name}`);

    return NextResponse.json({
      ok: true,
      id: result.insertId,
      product: { ...body, id: result.insertId, sku, images },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در ثبت محصول در دیتابیس' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getCurrentPanelUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!canManageProducts(user.role)) {
      return NextResponse.json(
        { ok: false, error: 'نقش اپراتور مجوز ویرایش محصول ندارد' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ ok: false, error: 'شناسه محصول نامعتبر است' }, { status: 400 });
    }

    const name = String(body.name || '').trim();
    const category = String(body.category || '').trim();
    const price = Number(body.price || 0);
    const salePrice = Number(body.salePrice || 0);
    const stock = Number(body.stock ?? 0);

    if (!name || !category || price <= 0) {
      return NextResponse.json(
        { ok: false, error: 'نام، دسته‌بندی و قیمت معتبر الزامی است' },
        { status: 400 }
      );
    }

    const images: string[] = Array.isArray(body.images) ? body.images : [];
    const mainImage = images[0] || '/uploads/pic/hero.webp';
    const isActive = body.status === 'draft' ? 0 : 1;

    const specsPayload = {
      brand: body.brand || 'سایرا شاپ',
      status: body.status || 'active',
      shortDesc: body.shortDesc || '',
      images,
      salePrice,
      lowStock: Number(body.lowStock ?? 3),
      unlimited: Boolean(body.unlimited),
      featured: Boolean(body.featured),
      isNew: Boolean(body.isNew),
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      colors: Array.isArray(body.colors) ? body.colors : [],
      material: body.material || '',
      weight: body.weight || '',
      dimensions: body.dimensions || '',
      origin: body.origin || '',
      care: body.care || '',
      features: body.features || '',
      seoTitle: body.seoTitle || name,
      seoDescription: body.seoDescription || body.shortDesc || '',
      slug: body.slug || String(id),
      keywords: body.keywords || '',
      imageAlt: body.imageAlt || name,
      tags: body.tags || '',
      preparation: body.preparation || '',
      allowComments: body.allowComments !== false,
      showStock: body.showStock !== false,
    };

    const pool = getPool();
    await pool.query(
      `UPDATE \`products\`
       SET \`title\` = ?, \`category\` = ?, \`sku\` = ?, \`price\` = ?, \`old_price\` = ?,
           \`stock\` = ?, \`image_url\` = ?, \`description\` = ?, \`specs_json\` = ?, \`is_active\` = ?
       WHERE \`id\` = ?`,
      [
        name,
        category,
        body.sku || `SAIRA-${id}`,
        price,
        salePrice > 0 ? salePrice : null,
        stock,
        mainImage,
        body.description || '',
        JSON.stringify(specsPayload),
        isActive,
        id,
      ]
    );

    await logAudit(user.id, user.username, 'product_updated', `id=${id}, title=${name}`);

    return NextResponse.json({ ok: true, id });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در ویرایش محصول' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentPanelUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: 'احراز هویت الزامی است' }, { status: 401 });
    }
    if (!canManageProducts(user.role)) {
      return NextResponse.json(
        { ok: false, error: 'نقش اپراتور مجوز حذف محصول ندارد' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ ok: false, error: 'شناسه محصول الزامی است' }, { status: 400 });
    }

    const pool = getPool();
    await pool.query('DELETE FROM `products` WHERE `id` = ?', [id]);
    await logAudit(user.id, user.username, 'product_deleted', `id=${id}`);

    return NextResponse.json({ ok: true, id });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message || 'خطا در حذف محصول' },
      { status: 500 }
    );
  }
}