-- CreateEnum
CREATE TYPE "AdminMemberRole" AS ENUM ('super_admin', 'owner', 'manager', 'kitchen', 'waiter', 'cashier', 'analyst');

-- CreateTable
CREATE TABLE "AdminMember" (
    "id" TEXT NOT NULL,
    "venueId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "AdminMemberRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminMember_venueId_email_key" ON "AdminMember"("venueId", "email");

-- AddForeignKey
ALTER TABLE "AdminMember" ADD CONSTRAINT "AdminMember_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE SET NULL ON UPDATE CASCADE;
