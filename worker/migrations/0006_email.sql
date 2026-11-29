-- 4단계: 이메일 (초대 가입 확인, 비밀번호 찾기). email_ok = 확인 링크를 눌렀음, pending = 초대 가입 후 아직 확인 전(로그인 막음)
ALTER TABLE accounts ADD COLUMN email TEXT;
ALTER TABLE accounts ADD COLUMN email_ok INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN pending INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS accounts_email ON accounts (email);
-- 메일 링크(확인 24시간·비밀번호 찾기 30분). 토큰은 SHA-256만, 한 번 쓰면 지움
CREATE TABLE IF NOT EXISTS mail_tokens (
 hash TEXT PRIMARY KEY, person TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, email TEXT NOT NULL, expires INTEGER NOT NULL
);
-- 횟수 제한 (IP별·이메일별·계정별)
CREATE TABLE IF NOT EXISTS mail_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
