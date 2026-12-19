-- Une référence FeexPay ne peut régler qu'un seul paiement.
ALTER TABLE `Payment` ADD COLUMN `settledRef` VARCHAR(64) NULL;
CREATE UNIQUE INDEX `Payment_settledRef_key` ON `Payment`(`settledRef`);
