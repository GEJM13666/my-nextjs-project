"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('--- 🌱 Starting the seeding process ---');
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminUsername || !adminPassword) {
        console.error('--- ❌ ADMIN_USERNAME and ADMIN_PASSWORD must be set in your .env file ---');
        process.exit(1);
    }
    const adminEmail = `${adminUsername}@admin.local`;
    try {
        console.log(`--- 🔍 Checking for existing admin user: ${adminEmail} ---`);
        // For debugging, let's forcefully delete the admin if it exists to ensure a clean seed
        const deletedUser = await prisma.user.delete({
            where: { email: adminEmail },
        }).catch(() => {
            // This will fail if the user doesn't exist, which is fine. We can ignore the error.
            console.log('--- ℹ️ No existing admin user to delete. Proceeding to create. ---');
            return null;
        });
        if (deletedUser) {
            console.log(`--- 🗑️ Successfully deleted previous admin user: ${deletedUser.email} ---`);
        }
        console.log('--- 🔐 Hashing password... ---');
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        console.log('--- ✨ Creating new admin user... ---');
        const adminUser = await prisma.user.create({
            data: {
                nationalId: '0000000000000',
                email: adminEmail,
                password: hashedPassword,
                role: 'ADMIN',
                prefix: 'Mr.',
                firstName: 'Admin',
                lastName: 'User',
                birthDate: new Date(),
                schoolProvince: 'N/A',
                schoolName: 'N/A',
                gpaOverall: 0,
                gpaMath: 0,
                gpaScience: 0,
            },
        });
        console.log(`--- ✅ SUCCESS! Admin user created successfully: ${adminUser.email} ---`);
    }
    catch (e) {
        console.error('--- ❌ An error occurred during the seeding process: ---');
        console.error(e);
        process.exit(1);
    }
    finally {
        console.log('--- 🌱 Seeding process finished. Disconnecting... ---');
        await prisma.$disconnect();
    }
}
main();
