-- Compteur anonyme des actions du site (clic WhatsApp, diagnostic, rendez-vous, audit), un nombre par jour.
CREATE TABLE `Conversion` (
    `day` VARCHAR(10) NOT NULL,
    `event` VARCHAR(30) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`day`, `event`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
