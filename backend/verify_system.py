import httpx
import asyncio
import sys

BASE_URL = "http://localhost:8000"

async def test_flow():
    async with httpx.AsyncClient(timeout=120.0) as client:
        print("\n--- 🔐 PHASE 1: Authentication ---")
        # 1. Signup
        user_email = f"test_{int(asyncio.get_event_loop().time())}@mentor.ai"
        signup_payload = {"email": user_email, "password": "password123"}
        try:
            r = await client.post(f"{BASE_URL}/signup", json=signup_payload)
            print(f"Signup: {r.status_code} - {r.json()}")
        except Exception as e:
            print(f"❌ Signup Failed: {e}")
            return

        # 2. Login
        r = await client.post(f"{BASE_URL}/login", json=signup_payload)
        token = r.json().get("access_token")
        print(f"Login: {r.status_code} - Token Received: {token[:10]}...")
        headers = {"Authorization": f"Bearer {token}"}

        print("\n--- 📊 PHASE 2: Financial Analysis ---")
        # 3. Analyze
        finance_data = {
            "age": 30,
            "income": 10000,
            "expenses": 4000,
            "savings": 20000,
            "debt": 0,
            "currency": "USD"
        }
        r = await client.post(f"{BASE_URL}/api/analyze", json=finance_data, headers=headers)
        print(f"Analyze Triggered: {r.status_code} - {r.json()}")

        # 4. Polling Status
        print("Polling for results...")
        for _ in range(30):
            await asyncio.sleep(3)
            r = await client.get(f"{BASE_URL}/api/analyze/status", headers=headers)
            status_data = r.json()
            print(f"Status: {status_data['status']}")
            if status_data['status'] == 'COMPLETED':
                print("✅ Analysis Data Persisted!")
                break
        else:
            print("⏳ Analysis timed out (taking longer than 30s)")

        print("\n--- 🤖 PHASE 3: AI Chat Resiliency ---")
        # 5. Chat
        chat_payload = {"message": "Based on my data, if I save $1k more, how much faster can I retire?"}
        print(f"Sending Query: {chat_payload['message']}")
        r = await client.post(f"{BASE_URL}/api/chat", json=chat_payload, headers=headers)
        if r.status_code == 200:
            print(f"AI Response Ready: {r.json()['response'][:100]}...")
        else:
            print(f"❌ Chat Failed: {r.status_code} - {r.json()}")

if __name__ == "__main__":
    asyncio.run(test_flow())
