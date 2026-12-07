import { prisma } from "./db.js";
import { LOCALES, content, structure } from "./content/index.js";

// Adds the starter content. Safe to run on every start: it only creates what is
// missing (a category, a guide, or one language of it) and never overwrites
// texts that were edited in the database.
async function main() {
  let created = 0;

  for (const cat of structure) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { slug: cat.slug },
    });

    for (const locale of LOCALES) {
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: category.id, locale } },
        update: {},
        create: { categoryId: category.id, locale, name: content[locale].categories[cat.slug] },
      });
    }

    for (const g of cat.guides) {
      const guide = await prisma.guide.upsert({
        where: { slug: g.slug },
        update: {},
        create: { slug: g.slug, difficulty: g.difficulty, minutes: g.minutes, categoryId: category.id },
      });

      for (const locale of LOCALES) {
        const text = content[locale].guides[g.slug];
        const exists = await prisma.guideTranslation.findUnique({
          where: { guideId_locale: { guideId: guide.id, locale } },
          select: { guideId: true },
        });
        if (exists) continue;
        await prisma.guideTranslation.create({
          data: { guideId: guide.id, locale, warning: null, ...text },
        });
        created++;
      }
    }
  }

  if (created) console.log(`seeded ${created} guide texts`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
