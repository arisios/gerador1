ALTER TABLE `projects` MODIFY COLUMN `status` enum('quiz','discovery','selection','generation','texts','images','assembly','complete') NOT NULL DEFAULT 'quiz';--> statement-breakpoint
ALTER TABLE `carousels` ADD `templateType` varchar(50) DEFAULT 'educational';--> statement-breakpoint
ALTER TABLE `pains` ADD `category` enum('common','secondary','unexplored') DEFAULT 'common' NOT NULL;--> statement-breakpoint
ALTER TABLE `pains` ADD `intensity` int DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE `pains` ADD `selectedCarousels` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `pains` ADD `selectedReels` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `nicheDescription` text;--> statement-breakpoint
ALTER TABLE `projects` ADD `quizCompleted` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `totalReels` int DEFAULT 0 NOT NULL;