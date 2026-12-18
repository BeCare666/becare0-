-- CreateTable
CREATE TABLE `KeyFigure` (
    `id` VARCHAR(191) NOT NULL,
    `value` VARCHAR(20) NOT NULL,
    `labelFr` VARCHAR(80) NOT NULL,
    `labelEn` VARCHAR(80) NOT NULL,
    `published` BOOLEAN NOT NULL DEFAULT false,
    `order` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
