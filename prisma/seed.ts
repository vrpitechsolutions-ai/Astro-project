
import { prisma } from "../src/config/prisma";

async function main() {
    console.log("AstroConnect database seeding started!");

    console.log("Role names are available through the RoleName enum.");

    console.log("Database seeding completed!");
}

main()
    .catch((error) => {
        console.error("Seeding failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
