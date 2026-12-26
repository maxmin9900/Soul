BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TABLE IF NOT EXISTS "AiPolicy" (
 id INTEGER PRIMARY KEY, enabled BOOLEAN NOT NULL DEFAULT true, model TEXT NOT NULL DEFAULT '',
 "dailyCalls" INTEGER NOT NULL DEFAULT 100, "dailyTokens" INTEGER NOT NULL DEFAULT 150000,
 "inputRate" DOUBLE PRECISION, "outputRate" DOUBLE PRECISION
);
CREATE TABLE IF NOT EXISTS "AiRun" (
 id TEXT PRIMARY KEY, "actorId" TEXT, feature TEXT NOT NULL, model TEXT NOT NULL,
 status TEXT NOT NULL, "inputTokens" INTEGER, "outputTokens" INTEGER,
 "estimatedCost" DOUBLE PRECISION, reserved INTEGER NOT NULL DEFAULT 0,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AiRun_createdAt_idx" ON "AiRun"("createdAt");
SELECT id,enabled,model,"dailyCalls","dailyTokens","inputRate","outputRate" FROM "AiPolicy" LIMIT 0;
SELECT id,"actorId",feature,model,status,"inputTokens","outputTokens","estimatedCost",reserved,"createdAt" FROM "AiRun" LIMIT 0;
CREATE TABLE IF NOT EXISTS "AssistantChat" (
 id TEXT PRIMARY KEY, "ownerId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
 scope TEXT NOT NULL, title TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS "AssistantChat_ownerId_scope_updatedAt_idx" ON "AssistantChat"("ownerId",scope,"updatedAt");
CREATE TABLE IF NOT EXISTS "AssistantTurn" (
 id SERIAL PRIMARY KEY, "chatId" TEXT NOT NULL REFERENCES "AssistantChat"(id) ON DELETE CASCADE ON UPDATE CASCADE,
 question TEXT NOT NULL, answer TEXT NOT NULL, language TEXT NOT NULL, mode TEXT NOT NULL,
 sources JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AssistantTurn_chatId_id_idx" ON "AssistantTurn"("chatId",id);
COMMIT;
