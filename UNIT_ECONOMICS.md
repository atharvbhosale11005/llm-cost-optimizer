# Unit Economics

## 1. Revenue Model and Customer Value

Meterline sells committed-use API capacity at discounted rates and provides an LLM routing gateway that directs requests to cost-effective models.

For this estimate, I assume a converted customer is a Series A–C SaaS company spending approximately **$20,000 per month on LLM APIs**.

Assumptions:

- Average monthly API spend routed through Meterline: $20,000.
- Meterline's assumed net revenue: 8% of routed API spend.
- Monthly revenue per customer: $20,000 × 8% = $1,600.
- Annual recurring revenue (ARR) per customer: $1,600 × 12 = **$19,200**.
- Assumed gross margin on Meterline revenue: 40%.
- Annual gross profit per customer: $19,200 × 40% = **$7,680**.

These figures are planning assumptions. Actual revenue and margin would depend on provider agreements, infrastructure costs, support requirements, and the commercial pricing model.

## 2. Customer Acquisition Cost (CAC)

The initial acquisition strategy is organic and uses the channels described in GTM.md. I assign an estimated value to founder time even when no advertising money is spent.
1. Total Acquisition Budget: $1,800 estimated for customer acquisition.
2. Target Customers: 25 customers across five marketing channels.
3. Average Customer Acquisition Cost (CAC): $72 per customer.
4. Most Cost-Effective Channel: Referrals and shared reports, with an estimated CAC of $40.
5. Highest Acquisition Cost: Direct founder outreach, with an estimated CAC of $100.
6. Community Marketing: Hacker News, Reddit, and MLOps communities help reach targeted AI and engineering professionals.
7. Content Marketing: X (Twitter) and technical content help build brand awareness and attract potential users.
8. Growth Strategy: Combining community engagement, direct outreach, content marketing, and referrals diversifies customer acquisition.
Overall: The strategy aims to acquire 25 target customers with a total estimated budget of $1,800 and an average CAC of $72.

These are estimated channel budgets, including the value of time spent creating content, engaging with communities, and contacting prospects. They are not measured acquisition results.

## 3. Conversion Funnel

The optimizer should attract users with a real cost problem and identify companies that could benefit from Meterline's commercial offering.

An illustrative funnel for every 1,000 completed reports:

- 8% book a call: 80 calls.
- 25% of booked calls become paying customers: 20 customers.
- Overall report-to-customer conversion: 2%.

At an estimated $72 CAC, acquiring 20 customers would require approximately $1,440 in acquisition effort. The business should monitor actual conversion rates and acquisition costs before increasing outreach.

## 4. Path to $1 Million ARR in 18 Months

Under the assumptions above:

- Annual revenue per customer = $19,200.
- Required customers = $1,000,000 ÷ $19,200.
- Required customers = approximately **53**.
- ARR from 53 customers = 53 × $19,200 = **$1,017,600**.

At a 2% report-to-customer conversion rate, acquiring 53 customers would require approximately **2,650 completed reports**.

A possible growth target is:

| Period       | Cumulative paying customers |
|--------------|-----------------------------|
| Months 1–3   | 3                           |
| Months 4–6   | 10                          |
| Months 7–9   | 20                          |
| Months 10–12 | 32                          |
| Months 13–15 | 43                          |
| Months 16–18 | 53                          |

This is an ambitious target, not a forecast. It assumes customers maintain the required routed API spend and that Meterline can deliver the assumed net revenue and gross margin.

## 5. Profitability and Key Risks

At 53 customers, estimated annual gross profit would be 53 × $7,680 = **$407,040**, before sales, marketing, research, administration, and other operating expenses.

The main risks are lower-than-expected API usage, customers routing only a small share of their traffic through Meterline, provider pricing changes, and longer enterprise sales cycles.

I would validate willingness to pay, actual routed spend, retention, and gross margin through early customer conversations and pilot deployments. If the 8% revenue assumption or 40% gross margin is not achievable, the customer target and acquisition strategy must be recalculated.