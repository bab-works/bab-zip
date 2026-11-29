-- 일기 (주인만). 날짜마다 한 편: 기분(이모지 5단계 또는 빈칸) + 글
CREATE TABLE IF NOT EXISTS diary (
 date TEXT PRIMARY KEY, mood TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL
);
