ALTER TABLE `scan_records` ADD `rule_version` varchar(20);--> statement-breakpoint
ALTER TABLE `scan_records` ADD `triggered_rules` json;--> statement-breakpoint
ALTER TABLE `scan_records` ADD `class_scores` json;