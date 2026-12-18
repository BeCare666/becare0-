-- AlterTable
ALTER TABLE `Company` ADD COLUMN `category` VARCHAR(40) NULL,
    ADD COLUMN `lastSentAt` DATETIME(3) NULL,
    ADD COLUMN `locale` VARCHAR(5) NOT NULL DEFAULT 'fr',
    ADD COLUMN `sentCount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `service` VARCHAR(40) NULL,
    ADD COLUMN `unsubToken` VARCHAR(64) NULL;

-- CreateTable
CREATE TABLE `EmailTemplate` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `kind` ENUM('FIRST', 'FOLLOW_UP') NOT NULL,
    `category` VARCHAR(40) NULL,
    `service` VARCHAR(40) NULL,
    `subjectFr` VARCHAR(200) NOT NULL,
    `bodyFr` TEXT NOT NULL,
    `subjectEn` VARCHAR(200) NOT NULL,
    `bodyEn` TEXT NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EmailTemplate_kind_active_idx`(`kind`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CompanyEmail` (
    `id` VARCHAR(191) NOT NULL,
    `companyId` VARCHAR(191) NOT NULL,
    `templateId` VARCHAR(191) NULL,
    `kind` ENUM('FIRST', 'FOLLOW_UP') NOT NULL,
    `locale` VARCHAR(5) NOT NULL,
    `to` VARCHAR(190) NOT NULL,
    `subject` VARCHAR(250) NOT NULL,
    `body` TEXT NOT NULL,
    `status` ENUM('PREPARED', 'SENT', 'CANCELLED') NOT NULL DEFAULT 'PREPARED',
    `preparedBy` VARCHAR(170) NOT NULL,
    `sentBy` VARCHAR(170) NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CompanyEmail_companyId_createdAt_idx`(`companyId`, `createdAt`),
    INDEX `CompanyEmail_status_sentAt_idx`(`status`, `sentAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Company_unsubToken_key` ON `Company`(`unsubToken`);

