-- AlterTable
ALTER TABLE `Sector` ADD COLUMN `shortEn` VARCHAR(160) NOT NULL DEFAULT '',
    ADD COLUMN `shortFr` VARCHAR(160) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `Solution` ADD COLUMN `price` INTEGER NULL,
    ADD COLUMN `priceVisible` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `shortEn` VARCHAR(160) NOT NULL DEFAULT '',
    ADD COLUMN `shortFr` VARCHAR(160) NOT NULL DEFAULT '',
    ADD COLUMN `tagsEn` VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN `tagsFr` VARCHAR(200) NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE `Training` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `titleFr` VARCHAR(191) NOT NULL,
    `titleEn` VARCHAR(191) NOT NULL,
    `excerptFr` TEXT NOT NULL,
    `excerptEn` TEXT NOT NULL,
    `bodyFr` LONGTEXT NOT NULL,
    `bodyEn` LONGTEXT NOT NULL,
    `durationFr` VARCHAR(80) NOT NULL DEFAULT '',
    `durationEn` VARCHAR(80) NOT NULL DEFAULT '',
    `price` INTEGER NULL,
    `priceVisible` BOOLEAN NOT NULL DEFAULT false,
    `coverUrl` VARCHAR(500) NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Training_slug_key`(`slug`),
    INDEX `Training_published_order_idx`(`published`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Landing` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `titleFr` VARCHAR(191) NOT NULL,
    `titleEn` VARCHAR(191) NOT NULL,
    `excerptFr` TEXT NOT NULL,
    `excerptEn` TEXT NOT NULL,
    `bodyFr` LONGTEXT NOT NULL,
    `bodyEn` LONGTEXT NOT NULL,
    `action` VARCHAR(20) NOT NULL DEFAULT 'diagnostic',
    `coverUrl` VARCHAR(500) NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Landing_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Revision` (
    `id` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NOT NULL,
    `data` JSON NOT NULL,
    `authorName` VARCHAR(170) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Revision_entityId_createdAt_idx`(`entityId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

