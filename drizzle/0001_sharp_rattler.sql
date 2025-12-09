CREATE TABLE `carousels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`painId` int NOT NULL,
	`number` varchar(20) NOT NULL,
	`hookText` text,
	`slide1Text` text,
	`slide2Text` text,
	`msgSubText` text,
	`ctaText` text,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`hookImageUrl` text,
	`slide1ImageUrl` text,
	`slide2ImageUrl` text,
	`msgSubImageUrl` text,
	`ctaImageUrl` text,
	`textStyle` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `carousels_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`type` enum('hook','slide1','slide2','msgSub','cta') NOT NULL,
	`filename` varchar(255) NOT NULL,
	`url` text NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`mimeType` varchar(100) NOT NULL,
	`width` int,
	`height` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `pains` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`recommendedCount` int NOT NULL DEFAULT 20,
	`selectedCount` int NOT NULL DEFAULT 0,
	`isSelected` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `pains_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`niche` varchar(255) NOT NULL,
	`status` enum('discovery','texts','images','assembly','complete') NOT NULL DEFAULT 'discovery',
	`totalCarousels` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
