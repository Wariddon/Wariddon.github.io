-- Shared memory for the agents.
-- The Rust program creates the same keyspace and table on start.
-- This file adds the alternatives discussed in the lessons so you can compare them.

-- Counters are not supported in tablet keyspaces on ScyllaDB 2025.x,
-- so this keyspace uses vNodes.
CREATE KEYSPACE IF NOT EXISTS agent_memory
  WITH replication = {'class': 'NetworkTopologyStrategy', 'replication_factor': 1}
  AND tablets = {'enabled': false};

-- Design A (used by the program): one partition per (context, arm).
-- + every write and read touches exactly one small partition
-- + load spreads over many partitions, no hot spot per context
-- - reading all arms of a context takes one request per arm
CREATE TABLE IF NOT EXISTS agent_memory.arm_stats (
  context text,
  arm     text,
  pulls   counter,
  wins    counter,
  PRIMARY KEY ((context, arm))
);

-- Design B: one partition per context, arms are clustering rows.
-- + one request reads every arm of a context
-- - all agents working on a popular context hit the same partition (hot partition)
CREATE TABLE IF NOT EXISTS agent_memory.arm_stats_by_context (
  context text,
  arm     text,
  pulls   counter,
  wins    counter,
  PRIMARY KEY ((context), arm)
);

-- Design C: idempotent decision log next to the counters.
-- A retry writes the same decision_id again and overwrites the same row,
-- so nothing is double counted. A batch job (or the read path) can rebuild
-- exact totals from here. TTL keeps the table from growing forever.
-- Bucketing by hour keeps each partition bounded.
CREATE TABLE IF NOT EXISTS agent_memory.decision_log (
  context     text,
  hour_bucket timestamp,
  decision_id uuid,
  arm         text,
  won         boolean,
  PRIMARY KEY ((context, hour_bucket), decision_id)
) WITH default_time_to_live = 604800;

-- Try these in cqlsh:
-- UPDATE agent_memory.arm_stats SET pulls = pulls + 1, wins = wins + 1 WHERE context = 'morning' AND arm = 'push';
-- SELECT * FROM agent_memory.arm_stats WHERE context = 'morning' AND arm = 'push';
-- TRACING ON;   -- then repeat the SELECT to see which replica and shard served it
