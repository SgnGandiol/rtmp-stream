CREATE TABLE `stream_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`streamId` int NOT NULL,
	`streamName` varchar(255) NOT NULL,
	`eventType` enum('created','activated','deactivated','updated','deleted') NOT NULL,
	`metadata` text,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stream_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `streams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`streamKey` varchar(64) NOT NULL,
	`status` enum('active','inactive') NOT NULL DEFAULT 'active',
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `streams_id` PRIMARY KEY(`id`),
	CONSTRAINT `streams_streamKey_unique` UNIQUE(`streamKey`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','moderator','admin') NOT NULL DEFAULT 'user';