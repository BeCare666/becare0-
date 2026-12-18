-- CreateTable
CREATE TABLE `Quote` (
    `id` VARCHAR(191) NOT NULL,
    `number` VARCHAR(20) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `lines` JSON NOT NULL,
    `deduction` INTEGER NOT NULL DEFAULT 0,
    `deepDiagnosticId` VARCHAR(191) NULL,
    `total` INTEGER NOT NULL,
    `notes` TEXT NULL,
    `validUntil` DATETIME(3) NULL,
    `locale` VARCHAR(5) NOT NULL DEFAULT 'fr',
    `status` ENUM('DRAFT', 'SENT', 'ACCEPTED', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `sentAt` DATETIME(3) NULL,
    `acceptedAt` DATETIME(3) NULL,
    `acceptedIp` VARCHAR(60) NULL,
    `acceptedAgent` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Quote_number_key`(`number`),
    UNIQUE INDEX `Quote_token_key`(`token`),
    UNIQUE INDEX `Quote_deepDiagnosticId_key`(`deepDiagnosticId`),
    INDEX `Quote_leadId_idx`(`leadId`),
    INDEX `Quote_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Installment` (
    `id` VARCHAR(191) NOT NULL,
    `quoteId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `amount` INTEGER NOT NULL,
    `dueAt` DATETIME(3) NULL,
    `order` INTEGER NOT NULL,
    `paidAt` DATETIME(3) NULL,

    INDEX `Installment_quoteId_order_idx`(`quoteId`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DeepDiagnostic` (
    `id` VARCHAR(191) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `message` TEXT NULL,
    `amount` INTEGER NOT NULL,
    `deductible` INTEGER NOT NULL DEFAULT 0,
    `locale` VARCHAR(5) NOT NULL DEFAULT 'fr',
    `status` ENUM('PENDING_PAYMENT', 'PAID', 'DONE', 'CANCELLED') NOT NULL DEFAULT 'PENDING_PAYMENT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `DeepDiagnostic_token_key`(`token`),
    INDEX `DeepDiagnostic_leadId_idx`(`leadId`),
    INDEX `DeepDiagnostic_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `receiptNo` VARCHAR(20) NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `quoteId` VARCHAR(191) NULL,
    `installmentId` VARCHAR(191) NULL,
    `deepDiagnosticId` VARCHAR(191) NULL,
    `label` VARCHAR(250) NOT NULL,
    `amount` INTEGER NOT NULL,
    `method` ENUM('FEEXPAY', 'TRANSFER', 'CASH') NOT NULL,
    `status` ENUM('PENDING', 'SUCCEEDED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `providerRef` VARCHAR(64) NULL,
    `note` TEXT NULL,
    `recordedBy` VARCHAR(170) NULL,
    `paidAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Payment_token_key`(`token`),
    UNIQUE INDEX `Payment_receiptNo_key`(`receiptNo`),
    INDEX `Payment_leadId_idx`(`leadId`),
    INDEX `Payment_quoteId_idx`(`quoteId`),
    INDEX `Payment_installmentId_idx`(`installmentId`),
    INDEX `Payment_deepDiagnosticId_idx`(`deepDiagnosticId`),
    INDEX `Payment_providerRef_idx`(`providerRef`),
    INDEX `Payment_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Counter` (
    `key` VARCHAR(40) NOT NULL,
    `value` INTEGER NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

