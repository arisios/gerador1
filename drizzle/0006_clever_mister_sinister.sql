CREATE TABLE `approvedTexts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`carouselId` int,
	`niche` varchar(255) NOT NULL,
	`painName` varchar(255),
	`solutionType` varchar(100),
	`title` text,
	`description` text,
	`hookText` text,
	`slide1Text` text,
	`slide2Text` text,
	`msgSubText` text,
	`ctaText` text,
	`usageCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `approvedTexts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `solutionInsights` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`solutionType` varchar(100) NOT NULL,
	`solutionName` varchar(255) NOT NULL,
	`solutionDescription` text,
	`benefits` json,
	`targetAudience` text,
	`toneOfVoice` text,
	`keywords` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `solutionInsights_id` PRIMARY KEY(`id`)
);
