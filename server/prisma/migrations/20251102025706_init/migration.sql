-- CreateTable
CREATE TABLE "Test" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "questions" TEXT NOT NULL,
    "answers" TEXT NOT NULL,
    "summary" TEXT
);

-- CreateTable
CREATE TABLE "TestSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "settings" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "endpoint" TEXT NOT NULL,
    "topic" TEXT DEFAULT 'default',
    "data" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "TestSetting_type_key" ON "TestSetting"("type");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");
