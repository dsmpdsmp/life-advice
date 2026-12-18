import { prisma } from "./db.js";
import { LOCALES, content, structure } from "./content/index.js";
import { CHECKED_AT, DEFAULT_RATES, PRICE_DEFAULTS, REGIONS } from "./content/prices.js";

// Adds the starter content. Runs on every start, and adds each item (a category, a guide,
// or one language of either) only once: it leaves a SeedMark behind. So it never
// overwrites texts edited in the admin panel, and never brings back what an admin deleted.
async function main() {
  const marked = new Set((await prisma.seedMark.findMany({ select: { key: true } })).map((m) => m.key));
  const newMarks: string[] = [];
  const once = async (key: string, add: () => Promise<unknown>) => {
    if (marked.has(key)) return;
    await add();
    newMarks.push(key);
  };
  let created = 0;

  for (const cat of structure) {
    await once(`category:${cat.slug}`, () =>
      prisma.category.upsert({ where: { slug: cat.slug }, update: {}, create: { slug: cat.slug } }),
    );
    const category = await prisma.category.findUnique({ where: { slug: cat.slug } });
    if (!category) continue; // deleted by an admin

    for (const locale of LOCALES) {
      await once(`category:${cat.slug}:${locale}`, () =>
        prisma.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: category.id, locale } },
          update: {},
          create: { categoryId: category.id, locale, name: content[locale].categories[cat.slug] },
        }),
      );
    }

    for (const g of cat.guides) {
      await once(`guide:${g.slug}`, () =>
        prisma.guide.upsert({
          where: { slug: g.slug },
          update: {},
          create: { slug: g.slug, difficulty: g.difficulty, minutes: g.minutes, categoryId: category.id },
        }),
      );
      const guide = await prisma.guide.findUnique({ where: { slug: g.slug } });
      if (!guide) continue;

      for (const locale of LOCALES) {
        await once(`guide:${g.slug}:${locale}`, async () => {
          const exists = await prisma.guideTranslation.findUnique({
            where: { guideId_locale: { guideId: guide.id, locale } },
            select: { guideId: true },
          });
          if (exists) return;
          await prisma.guideTranslation.create({
            data: { guideId: guide.id, locale, warning: null, ...content[locale].guides[g.slug] },
          });
          created++;
        });
      }
    }
  }

  // Material prices and exchange rates: added once, then edited (or cleared) by admins
  for (const code of REGIONS) {
    await once(`region:${code}`, () =>
      prisma.priceRegion.upsert({ where: { code }, update: {}, create: { code, perUsd: DEFAULT_RATES[code] } }),
    );
  }
  for (const item of PRICE_DEFAULTS) {
    for (const region of REGIONS) {
      const price = item[region];
      if (!price) continue;
      await once(`price:${item.key}:${region}`, () =>
        prisma.materialPrice.upsert({
          where: { key_region: { key: item.key, region } },
          update: {},
          create: { key: item.key, region, ...price, checkedAt: CHECKED_AT },
        }),
      );
    }
  }

  if (newMarks.length) {
    await prisma.seedMark.createMany({ data: newMarks.map((key) => ({ key })), skipDuplicates: true });
  }
  if (created) console.log(`seeded ${created} guide texts`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
