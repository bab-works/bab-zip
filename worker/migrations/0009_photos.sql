-- 프로필 사진: 사람마다 한 장. key는 매번 새로 만드는 긴 무작위 값 → 친구에게만 알려 주는 그림 주소(/p/key)
CREATE TABLE IF NOT EXISTS photos (person TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, key TEXT NOT NULL UNIQUE, type TEXT NOT NULL, data BLOB NOT NULL, updated INTEGER NOT NULL);
