import prisma from '../prisma/index';

async function main() {
  await prisma.$executeRawUnsafe(
    'ALTER TABLE studio_settings ADD COLUMN IF NOT EXISTS "homepageCommunityGallery" JSONB'
  );
  await prisma.$executeRawUnsafe(
    'ALTER TABLE studio_settings ADD COLUMN IF NOT EXISTS "instagramUrl" TEXT'
  );
  const row = await prisma.studioSettings.findUnique({ where: { singleton: true } });
  console.log('SUCCESS - studio_settings readable:', Boolean(row), 'companyName:', row?.companyName);
  process.exit(0);
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
