-- Programmes BeCare (dates, places, candidatures) et part prise en charge par BeCare sur un devis.
-- AlterTable
ALTER TABLE `Quote` ADD COLUMN `support` INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `Program` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `titleFr` VARCHAR(191) NOT NULL,
    `titleEn` VARCHAR(191) NOT NULL,
    `excerptFr` TEXT NOT NULL,
    `excerptEn` TEXT NOT NULL,
    `bodyFr` LONGTEXT NOT NULL,
    `bodyEn` LONGTEXT NOT NULL,
    `includedFr` TEXT NOT NULL,
    `includedEn` TEXT NOT NULL,
    `commitmentsFr` TEXT NOT NULL,
    `commitmentsEn` TEXT NOT NULL,
    `price` INTEGER NULL,
    `months` INTEGER NULL,
    `startsOn` VARCHAR(10) NULL,
    `endsOn` VARCHAR(10) NULL,
    `places` INTEGER NULL,
    `closed` BOOLEAN NOT NULL DEFAULT false,
    `coverUrl` VARCHAR(500) NULL,
    `image2Url` VARCHAR(500) NULL,
    `image3Url` VARCHAR(500) NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Program_slug_key`(`slug`),
    INDEX `Program_published_order_idx`(`published`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProgramApplication` (
    `id` VARCHAR(191) NOT NULL,
    `programId` VARCHAR(191) NULL,
    `programTitle` VARCHAR(180) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `status` ENUM('PENDING', 'ACCEPTED', 'REFUSED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProgramApplication_programId_status_idx`(`programId`, `status`),
    INDEX `ProgramApplication_leadId_idx`(`leadId`),
    INDEX `ProgramApplication_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

