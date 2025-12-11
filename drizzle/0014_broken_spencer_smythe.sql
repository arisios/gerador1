CREATE TABLE `templatePrompts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`templateType` varchar(100) NOT NULL,
	`slideType` varchar(50) NOT NULL,
	`prompt` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `templatePrompts_id` PRIMARY KEY(`id`)
);
