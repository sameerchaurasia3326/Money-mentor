import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = "postgresql+asyncpg://postgres:1234@localhost:5432/finmentor"

async def migrate():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        await conn.execute(text("ALTER TABLE financial_profiles ADD COLUMN IF NOT EXISTS debt FLOAT DEFAULT 0.0;"))
        print("✅ Migration: added 'debt' column to 'financial_profiles'.")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(migrate())
