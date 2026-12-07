-- PostgreSQL 관계형 대응 스키마. Firebase Realtime Database에는 database.rules.json을 배포합니다.
-- 신뢰하는 백엔드만 인증 토큰을 검증한 후 트랜잭션 안에서 app.firebase_uid를 설정합니다.
-- 클라이언트에 DB 접속 권한을 주지 않습니다. 새 데이터베이스의 관리자로 1회 실행합니다.
BEGIN;
CREATE ROLE nuelbom_member NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE SCHEMA nuelbom;
CREATE TABLE nuelbom.profiles (
  uid text PRIMARY KEY, nickname varchar(24)
);
CREATE TABLE nuelbom.activity_logs (
  uid text REFERENCES nuelbom.profiles(uid) ON DELETE CASCADE,
  event_id text NOT NULL, activity_day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('mood','exercise','game','calm','memory')),
  game text, seconds bigint NOT NULL CHECK (seconds >= 0),
  occurred_at bigint NOT NULL CHECK (occurred_at >= 0),
  CHECK ((kind='game' AND game IS NOT NULL AND game IN ('pairs','odd','order','recall','market','vintage','flowers')) OR (kind<>'game' AND game IS NULL)),
  PRIMARY KEY(uid,event_id)
);
CREATE TABLE nuelbom.favorites (
  uid text REFERENCES nuelbom.profiles(uid) ON DELETE CASCADE,
  content_id text NOT NULL CHECK (content_id IN ('stream','breath','depression','company','melody','rain','gratitude','chair','chair-film','hands','stretch','walk','sleep','routine','alley','noodles','kitchen','holiday','radio')),
  PRIMARY KEY(uid,content_id)
);
CREATE TABLE nuelbom.user_preferences (
  uid text PRIMARY KEY REFERENCES nuelbom.profiles(uid) ON DELETE CASCADE,
  font_size smallint NOT NULL CHECK (font_size BETWEEN 0 AND 2)
);
GRANT USAGE ON SCHEMA nuelbom TO nuelbom_member;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA nuelbom TO nuelbom_member;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','activity_logs','favorites','user_preferences'] LOOP
    EXECUTE format('ALTER TABLE nuelbom.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE nuelbom.%I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('CREATE POLICY own_rows ON nuelbom.%I TO nuelbom_member USING (uid = current_setting(''app.firebase_uid'',true)) WITH CHECK (uid = current_setting(''app.firebase_uid'',true))',t);
  END LOOP;
END $$;
COMMIT;
