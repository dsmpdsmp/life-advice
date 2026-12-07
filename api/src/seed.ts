import { prisma } from "./db.js";
import { seedData } from "./seed-data.js";

// Fills an empty database with the starter guides. Safe to run on every start:
// categories are upserted, guides are only added to categories that have none.
async function main() {
  for (const cat of seedData) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { slug: cat.slug, name: cat.name },
    });

    const count = await prisma.guide.count({ where: { categoryId: category.id } });
    if (count === 0) {
      await prisma.guide.createMany({
        data: cat.guides.map((g) => ({ ...g, categoryId: category.id })),
      });
      console.log(`seeded ${cat.guides.length} guides in "${cat.name}"`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
