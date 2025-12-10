CREATE TABLE `generatedReels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`scriptId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`videoUrl` text NOT NULL,
	`videoFileKey` varchar(512) NOT NULL,
	`thumbnailUrl` text,
	`duration` int NOT NULL,
	`fileSize` int,
	`voiceId` int,
	`subtitleStyle` json,
	`downloadCount` int NOT NULL DEFAULT 0,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `generatedReels_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `presetVoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`voiceId` varchar(255) NOT NULL,
	`provider` varchar(50) NOT NULL DEFAULT 'elevenlabs',
	`gender` enum('male','female','neutral') NOT NULL,
	`language` varchar(10) NOT NULL DEFAULT 'pt-BR',
	`description` text,
	`sampleAudioUrl` text,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `presetVoices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reelProjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`niche` varchar(255) NOT NULL,
	`solution` text,
	`solutionDescription` text,
	`status` enum('script','videos','voice','preview','complete') NOT NULL DEFAULT 'script',
	`totalReels` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reelProjects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reelScripts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`hookText` text,
	`hookDuration` int NOT NULL DEFAULT 3,
	`slide1Text` text,
	`slide1Duration` int NOT NULL DEFAULT 3,
	`slide2Text` text,
	`slide2Duration` int NOT NULL DEFAULT 3,
	`slide3Text` text,
	`slide3Duration` int NOT NULL DEFAULT 3,
	`ctaText` text,
	`ctaDuration` int NOT NULL DEFAULT 3,
	`totalDuration` int NOT NULL DEFAULT 15,
	`status` enum('draft','approved','rejected') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reelScripts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reelSlides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`scriptId` int NOT NULL,
	`slideNumber` int NOT NULL,
	`slideType` enum('hook','slide1','slide2','slide3','cta') NOT NULL,
	`text` text,
	`duration` int NOT NULL DEFAULT 3,
	`videoUrl` text,
	`videoFileKey` varchar(512),
	`videoSource` enum('upload','ai_generated') DEFAULT 'upload',
	`audioUrl` text,
	`audioFileKey` varchar(512),
	`subtitlesJson` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reelSlides_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userVoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`voiceId` varchar(255) NOT NULL,
	`provider` varchar(50) NOT NULL DEFAULT 'elevenlabs',
	`sampleAudioUrl` text,
	`isDefault` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userVoices_id` PRIMARY KEY(`id`)
);
