-- CreateTable
CREATE TABLE `Company` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `country` VARCHAR(2) NOT NULL,
    `city` VARCHAR(120) NULL,
    `website` VARCHAR(300) NULL,
    `domain` VARCHAR(190) NULL,
    `activity` VARCHAR(160) NULL,
    `email` VARCHAR(190) NULL,
    `emailKind` VARCHAR(10) NULL,
    `emailCheck` ENUM('UNCHECKED', 'VALID', 'INVALID', 'NO_MX', 'UNKNOWN') NOT NULL DEFAULT 'UNCHECKED',
    `emailCheckedAt` DATETIME(3) NULL,
    `contactName` VARCHAR(120) NULL,
    `contactRole` VARCHAR(120) NULL,
    `source` VARCHAR(60) NOT NULL,
    `sourceUrl` VARCHAR(500) NULL,
    `legalBasis` VARCHAR(40) NULL,
    `legalNote` VARCHAR(500) NULL,
    `status` ENUM('IDENTIFIED', 'VERIFIED', 'PREPARED', 'SENT', 'REPLIED', 'FOLLOW_UP', 'MEETING', 'PROPOSAL', 'SIGNED', 'NOT_INTERESTED') NOT NULL DEFAULT 'IDENTIFIED',
    `notes` TEXT NULL,
    `createdBy` VARCHAR(170) NOT NULL,
    `leadId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Company_domain_key`(`domain`),
    UNIQUE INDEX `Company_email_key`(`email`),
    UNIQUE INDEX `Company_leadId_key`(`leadId`),
    INDEX `Company_status_updatedAt_idx`(`status`, `updatedAt`),
    INDEX `Company_country_status_idx`(`country`, `status`),
    INDEX `Company_name_idx`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CompanyEvent` (
    `id` VARCHAR(191) NOT NULL,
    `companyId` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `body` TEXT NOT NULL,
    `authorName` VARCHAR(170) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CompanyEvent_companyId_createdAt_idx`(`companyId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CompanyTask` (
    `id` VARCHAR(191) NOT NULL,
    `companyId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `dueAt` DATETIME(3) NOT NULL,
    `doneAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CompanyTask_companyId_idx`(`companyId`),
    INDEX `CompanyTask_doneAt_dueAt_idx`(`doneAt`, `dueAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Unsubscribe` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(190) NOT NULL,
    `origin` VARCHAR(10) NOT NULL,
    `note` VARCHAR(300) NULL,
    `createdBy` VARCHAR(170) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Unsubscribe_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

