import { prisma } from "./db.js";
import { seedData } from "./seed-data.js";

// Fills an empty database with the starter advice. Safe to run on every start:
// categories are upserted, advice is only added to categories that have none.
async function main() {
  for (const cat of seedData) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { slug: cat.slug, name: cat.name },
    });

    const count = await prisma.advice.count({ where: { categoryId: category.id } });
    if (count === 0) {
      await prisma.advice.createMany({
        data: cat.advice.map((a) => ({ ...a, categoryId: category.id })),
      });
      console.log(`seeded ${cat.advice.length} advice in "${cat.name}"`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
