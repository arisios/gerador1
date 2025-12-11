CREATE TABLE `carouselTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`slug` varchar(100) NOT NULL,
	`description` text,
	`slideCount` int NOT NULL,
	`slidesConfig` json NOT NULL,
	`imageTypes` json NOT NULL,
	`isSystem` int NOT NULL DEFAULT 1,
	`userId` int,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `carouselTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `carouselTemplates_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `projectImageTypes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`category` varchar(100) NOT NULL,
	`description` text,
	`prompt` text,
	`minQuantity` int NOT NULL DEFAULT 5,
	`forSlideTypes` json,
	`isAiGenerated` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `projectImageTypes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reelTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`slug` varchar(100) NOT NULL,
	`description` text,
	`slideCount` int NOT NULL,
	`duration` int NOT NULL DEFAULT 15,
	`slidesConfig` json NOT NULL,
	`videoTypes` json NOT NULL,
	`isSystem` int NOT NULL DEFAULT 1,
	`userId` int,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reelTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `reelTemplates_slug_unique` UNIQUE(`slug`)
);
