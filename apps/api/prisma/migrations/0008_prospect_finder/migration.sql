-- AlterTable
ALTER TABLE `Company` ADD COLUMN `emailSource` VARCHAR(20) NULL,
    ADD COLUMN `enrichTries` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `naf` VARCHAR(10) NULL,
    ADD COLUMN `nextEnrichAt` DATETIME(3) NULL,
    ADD COLUMN `searchId` VARCHAR(191) NULL,
    ADD COLUMN `siren` VARCHAR(9) NULL,
    ADD COLUMN `toComplete` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `ProspectSearch` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `country` VARCHAR(2) NOT NULL DEFAULT 'FR',
    `naf` VARCHAR(400) NOT NULL,
    `departments` VARCHAR(400) NOT NULL DEFAULT '',
    `sizes` VARCHAR(200) NOT NULL DEFAULT '',
    `category` VARCHAR(40) NULL,
    `service` VARCHAR(40) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `nextPage` INTEGER NOT NULL DEFAULT 1,
    `exhausted` BOOLEAN NOT NULL DEFAULT false,
    `totalFound` INTEGER NULL,
    `lastRunAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProspectRun` (
    `id` VARCHAR(191) NOT NULL,
    `trigger` VARCHAR(10) NOT NULL,
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `finishedAt` DATETIME(3) NULL,
    `examined` INTEGER NOT NULL DEFAULT 0,
    `created` INTEGER NOT NULL DEFAULT 0,
    `excluded` INTEGER NOT NULL DEFAULT 0,
    `duplicates` INTEGER NOT NULL DEFAULT 0,
    `enriched` INTEGER NOT NULL DEFAULT 0,
    `emailsFound` INTEGER NOT NULL DEFAULT 0,
    `log` TEXT NULL,

    INDEX `ProspectRun_startedAt_idx`(`startedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Company_siren_key` ON `Company`(`siren`);

-- CreateIndex
CREATE INDEX `Company_toComplete_nextEnrichAt_idx` ON `Company`(`toComplete`, `nextEnrichAt`);

