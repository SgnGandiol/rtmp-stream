CREATE TABLE `stream_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`streamId` int NOT NULL,
	`viewers` int NOT NULL DEFAULT 0,
	`bitrate` int NOT NULL DEFAULT 0,
	`resolution` varchar(20),
	`frameRate` int,
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stream_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `streams` ADD `isLive` tinyint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `streams` ADD `currentViewers` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `streams` ADD `bitrate` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `streams` ADD `resolution` varchar(20);--> statement-breakpoint
ALTER TABLE `streams` ADD `frameRate` int;--> statement-breakpoint
ALTER TABLE `streams` ADD `lastPublishAt` timestamp;