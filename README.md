# GruPago

Group trips, dinners, and shared expenses create the same problem: someone floats the cost, everyone agrees to pay them back, and then nothing happens. Splitwise tells you who owes what. GruPago tracks the split and moves the money.

---

## What it does

- Create a group and add participants
- Log shared expenses and define how costs split (equal, percentage, or custom)
- Calculate net balances across the group — who owes whom and how much
- Initiate transfers directly from the app to settle balances
- Track payment status in real time

---

## Why it exists

Most group payment tools stop at the calculation. The transfer still requires someone to open a separate app, remember the right amount, and hope everyone follows through. GruPago does both.

---

## Stack

- **Backend:** Python
- **Payments:** [Stripe / Plaid / SPEI — update with your actual integration]
- **Database:** [PostgreSQL / SQLite — update]
- **Frontend:** [React / CLI — update]

---

## Getting started

```bash
git clone https://github.com/emiliomt/GruPago.git
cd GruPago
pip install -r requirements.txt
cp .env.example .env  # Add your API keys
python main.py
```

---

## Configuration

Copy `.env.example` to `.env` and fill in:

```
PAYMENT_API_KEY=your_key_here
DATABASE_URL=your_db_url
```

---

## Example

```python
# Create a group expense
group = Group("Oaxaca Trip", members=["Ana", "Luis", "Emilio"])
group.add_expense(paid_by="Ana", amount=1800, description="Airbnb")
group.settle()

# Output:
# Luis owes Ana $600 — transfer initiated
# Emilio owes Ana $600 — transfer initiated
```

---

## Roadmap

- [ ] WhatsApp / SMS notifications on transfer completion
- [ ] Recurring group expenses
- [ ] Multi-currency support for cross-border groups
- [ ] SPEI integration for Mexico-based transfers

---

## Built by

Emilio Montemayor — [github.com/emiliomt](https://github.com/emiliomt)  
Chicago Booth MBA '26 | Building AI-native tools for operations and payments in Latin America
