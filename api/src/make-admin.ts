import { prisma } from "./db.js";
import { parseIdentifier } from "./auth/identifier.js";

/*
 * Appoints admins from the command line, so admin rights can't be obtained through the site.
 *
 *   npm run make-admin -- name@mail.kz          make this account an admin
 *   npm run make-admin -- +77011234567 --remove take the rights away
 *   npm run make-admin -- --list                show all admins
 *
 * In Docker: docker compose exec api npm run make-admin -- name@mail.kz
 * The account must already exist: sign up on the site first.
 */

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const login = args.find((a) => !a.startsWith("--"));

function describe(u: { id: number; email: string | null; phone: string | null; name: string | null }) {
  return [`#${u.id}`, u.email, u.phone, u.name && `(${u.name})`].filter(Boolean).join(" ");
}

async function main() {
  if (args.includes("--list")) {
    const admins = await prisma.user.findMany({ where: { role: "admin" }, orderBy: { id: "asc" } });
    console.log(admins.length ? admins.map(describe).join("\n") : "No admins yet.");
    return;
  }

  const id = parseIdentifier(login);
  if (!id) {
    console.error("Usage: npm run make-admin -- <email or phone> [--remove] | --list");
    process.exitCode = 1;
    return;
  }
  const user =
    id.kind === "email"
      ? await prisma.user.findUnique({ where: { email: id.value } })
      : await prisma.user.findUnique({ where: { phone: id.value } });
  if (!user) {
    console.error(`No account with ${id.value}. Sign up on the site first, then run this again.`);
    process.exitCode = 1;
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { role: remove ? "user" : "admin", ...(remove ? {} : { blockedAt: null }) },
  });
  console.log(`${describe(user)} is ${remove ? "no longer an admin" : "now an admin"}.`);
  if (!remove && !user.emailVerifiedAt && !user.phoneVerifiedAt) {
    console.warn("Note: this account hasn't confirmed its email or phone yet, so it can't reset its password.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
