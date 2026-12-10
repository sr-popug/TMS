-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female');

-- AlterTable
ALTER TABLE "Category" ADD COLUMN "gender" "Gender";

-- AlterTable
ALTER TABLE "Fighter" ADD COLUMN "gender" "Gender";
