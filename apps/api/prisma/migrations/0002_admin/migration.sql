-- AlterTable
ALTER TABLE `Appointment` ADD COLUMN `location` VARCHAR(300) NULL;

-- AlterTable
ALTER TABLE `Lead` ADD COLUMN `campaign` JSON NULL;

-- CreateTable
CREATE TABLE `LeadEvent` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `body` TEXT NOT NULL,
    `authorName` VARCHAR(170) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LeadEvent_leadId_createdAt_idx`(`leadId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LeadTask` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `dueAt` DATETIME(3) NOT NULL,
    `doneAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LeadTask_leadId_idx`(`leadId`),
    INDEX `LeadTask_doneAt_dueAt_idx`(`doneAt`, `dueAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

