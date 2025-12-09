CREATE TABLE `imageLibrary` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('hook','slide1','slide2','msgSub','cta') NOT NULL,
	`prompt` text NOT NULL,
	`url` text NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`referenceImageUrl` text,
	`tags` text,
	`usageCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `imageLibrary_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referenceImages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`url` text NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referenceImages_id` PRIMARY KEY(`id`)
);
