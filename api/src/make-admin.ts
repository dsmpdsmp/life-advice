import { prisma } from "./db.js";
import { parseIdentifier } from "./auth/identifier.js";

/*
 * Appoints admins from the command line, so admin rights can't be obtained through the site.
 *
 *   npm run make-admin -- 6                     make account ID 6 an admin (the ID is on the account page)
 *   npm run make-admin -- name@mail.kz          the same, by email
 *   npm run make-admin -- +77011234567 --remove take the rights away (by phone)
 *   npm run make-admin -- --list                show all admins
 *   npm run make-admin -- --users               show the latest accounts with their IDs
 *
 * In Docker: docker compose exec api npm run make-admin -- 6
 * The account must already exist: sign up on the site first.
 */

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const target = args.find((a) => !a.startsWith("--"))?.trim();

function describe(u: { id: number; email: string | null; phone: string | null; name: string | null; role?: string }) {
  return [`ID ${u.id}`, u.email, u.phone, u.name && `(${u.name})`, u.role === "admin" && "[admin]"]
    .filter(Boolean)
    .join("  ");
}

/** An account ID: "6", "#6" or "id:6". Up to 9 digits, so a phone number is never taken for one. */
function parseAccountId(raw: string | undefined) {
  const m = raw?.match(/^(?:#|id:?)?(\d{1,9})$/i);
  return m ? Number(m[1]) : null;
}

async function findUser(raw: string | undefined) {
  const accountId = parseAccountId(raw);
  if (accountId) return { label: `ID ${accountId}`, user: await prisma.user.findUnique({ where: { id: accountId } }) };
  const id = parseIdentifier(raw);
  if (!id) return null;
  const user =
    id.kind === "email"
      ? await prisma.user.findUnique({ where: { email: id.value } })
      : await prisma.user.findUnique({ where: { phone: id.value } });
  return { label: id.value, user };
}

async function main() {
  if (args.includes("--list")) {
    const admins = await prisma.user.findMany({ where: { role: "admin" }, orderBy: { id: "asc" } });
    console.log(admins.length ? admins.map(describe).join("\n") : "No admins yet.");
    return;
  }
  if (args.includes("--users")) {
    const users = await prisma.user.findMany({ orderBy: { id: "desc" }, take: 30 });
    console.log(users.length ? users.map(describe).join("\n") : "No accounts yet.");
    return;
  }

  const found = await findUser(target);
  if (!found) {
    console.error("Usage: npm run make-admin -- <account ID, email or phone> [--remove] | --list | --users");
    process.exitCode = 1;
    return;
  }
  const { label, user } = found;
  if (!user) {
    console.error(`No account with ${label}. Check the ID on the account page, or run with --users.`);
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
