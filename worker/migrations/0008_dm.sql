-- 친구끼리 DM (글자만). 친구 사이일 때만 보내고 읽음. 계정을 지우면 같이 지움
CREATE TABLE IF NOT EXISTS dms (
 id INTEGER PRIMARY KEY,
 sender TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 recipient TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 1000),
 created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0, CHECK(sender<>recipient)
);
CREATE INDEX IF NOT EXISTS dms_pair ON dms(min(sender,recipient), max(sender,recipient), id);
CREATE INDEX IF NOT EXISTS dms_unread ON dms(recipient, seen);
