import requests

def test_analyze():
    url = "http://localhost:8000/api/analyze"
    data = {
        "age": 30,
        "income": 10000,
        "expenses": 4000,
        "savings": 20000,
        "debt": 0,
        "financial_goals": ["FIRE"],
        "currency": "EUR"
    }
    response = requests.post(url, json=data)
    print("Analyze Status:", response.status_code)
    print("Response:", response.json())

if __name__ == "__main__":
    test_analyze()
