CREATE TYPE "Priority" AS ENUM ('Low', 'Medium', 'High');
CREATE TYPE "TicketStatus" AS ENUM ('Open', 'InProgress', 'Resolved');
CREATE TYPE "Category" AS ENUM ('Billing', 'Technical', 'Account', 'FeatureRequest', 'Other');
CREATE TABLE "User" ("id" TEXT NOT NULL, "username" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE TABLE "Ticket" ("id" TEXT NOT NULL, "customerName" TEXT NOT NULL, "customerEmail" TEXT NOT NULL, "category" "Category" NOT NULL, "priority" "Priority" NOT NULL, "status" "TicketStatus" NOT NULL DEFAULT 'Open', "description" TEXT NOT NULL, "dueDate" DATE NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id"));
CREATE TABLE "TicketActivity" ("id" TEXT NOT NULL, "ticketId" TEXT NOT NULL, "actorId" TEXT NOT NULL, "oldStatus" "TicketStatus" NOT NULL, "newStatus" "TicketStatus" NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "TicketActivity_pkey" PRIMARY KEY ("id"));
ALTER TABLE "TicketActivity" ADD CONSTRAINT "TicketActivity_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TicketActivity" ADD CONSTRAINT "TicketActivity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
