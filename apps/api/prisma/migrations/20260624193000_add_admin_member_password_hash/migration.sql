-- AlterTable
ALTER TABLE "AdminMember" ADD COLUMN "passwordHash" TEXT;

-- Backfill demo admin access so existing production data can authenticate immediately.
UPDATE "AdminMember"
SET "passwordHash" = 'menus-admin-salt-1:ab4830b1e05781f3639f90bcc4c59f964da3beb68e2c5cf4c3d8c441dd468e537de19c7cc0cd9f135e53cef6952b29230b0f97ea52ccf95fd40a8171b833330c'
WHERE lower("email") = 'admin@botana.local';

UPDATE "AdminMember"
SET "passwordHash" = 'menus-admin-salt-2:7ba6bd20e12d8c16a7e4456e3a0e19f50cc0d157f9cd49fc94c8ceef4258a3bb35bdefb20db9ef69e5b6b0f1fbc0409a1345fcee498528a0be871c47d9ddd37d'
WHERE lower("email") = 'owner@botana.local';
