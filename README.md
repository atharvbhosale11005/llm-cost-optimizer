# LLM Cost Optimizer

**Analyze your LLM workload. Discover cheaper models. Reduce your API spending.**

LLM Cost Optimizer is a full-stack web application designed to help developers, startups, and engineering teams understand and optimize their Large Language Model (LLM) API expenses. It analyzes existing workloads, compares alternative models, evaluates pricing optimization strategies, and estimates potential monthly and annual savings.

The application combines AI-assisted workload intake with deterministic cost calculations to provide transparent, data-driven optimization recommendations.

---

## 1. Project Overview

Many teams continue using expensive frontier LLM models for every task, even when smaller and more affordable models could handle certain workloads.

LLM Cost Optimizer addresses this problem by allowing users to:

- Describe their LLM usage in plain English.
- Enter workload information manually.
- Calculate current monthly API expenditure.
- Compare alternative models across providers.
- Identify opportunities for prompt caching and batch processing.
- Evaluate intelligent model routing.
- Estimate additional savings through committed-use pricing.
- Generate and share optimization reports.

The application is designed to provide useful results without requiring users to create an account.

## 2. Technology Stack
1. Frontend: React.js for building the user interface.
2. Build Tool: Vite for fast development and optimized production builds.
3. Styling: Bootstrap 5 and custom CSS for responsive layouts and UI design.
4. Backend: Node.js for server-side application logic.
5. Backend Framework: Express.js for developing REST APIs and handling HTTP requests.
6. Database: Supabase PostgreSQL for storing application data, workload information, and pricing details.
7. AI Integration: Google Gemini API for processing natural-language workload descriptions and extracting structured data.
8. API Communication: Axios for making HTTP requests between the frontend and backend.
9. Testing: Node.js built-in Test Runner for executing backend unit and integration tests.
10. Version Control: Git for source-code management and GitHub for repository hosting and collaboration.

## 3. Key Features

### 3.1 Workload Management
- Add and manage multiple LLM workload configurations.
- Specify current provider and model.
- Configure monthly request volume.
- Define average input and output tokens.
- Select task types and quality requirements.
- Configure repeated-prefix and batch-eligible traffic percentages.

### 3.2 AI-Powered Workload Intake
- Convert plain-English workload descriptions into structured workload data.
- Use AI-generated structured output.
- Validate extracted information before calculations.
- Allow users to review and edit extracted information.
- Support manual workload entry when AI processing fails.

### 3.3 Cost Calculation Engine
- Calculate current monthly LLM expenditure.
- Evaluate alternative model costs.
- Calculate prompt caching savings.
- Estimate batch pricing savings.
- Evaluate intelligent model routing.
- Calculate committed-capacity discount scenarios.
- Avoid double-counting optimization savings.

### 3.4 Model Recommendations
- Compare available models from multiple providers.
- Evaluate cost and quality requirements.
- Recommend suitable lower-cost alternatives.
- Provide optimization explanations.

### 3.5 Optimization Reports
- Present current and optimized monthly expenditure.
- Calculate estimated annual savings.
- Display optimization opportunities.
- Compare recommended model alternatives.
- Generate reports for users.

### 3.6 Lead Capture and Report Sharing
- Capture user contact information.
- Store lead information in the database.
- Support report retrieval and sharing.
- Provide a pathway for interested users to connect with Meterline.

## 4. Supported Model Providers

The model catalogue is designed around the following providers:

- OpenAI
- Anthropic
- Google Gemini
- Mistral
- DeepSeek
- Hosted open-weight models

Model availability and pricing depend on the pricing catalogue maintained by the application.

## 5. Project Structure

The project uses separate frontend and backend applications.

llm-cost-optimizer/
│
├── backend/
│   ├── cost-engine/
│   │   ├── combinedOptimizer.js
│   │   ├── combinedOptimizer.test.js
│   │   ├── costCalculator.integration.test.js
│   │   ├── costCalculator.js
│   │   ├── costCalculator.test.js
│   │   ├── meterlineDiscount.js
│   │   ├── meterlineDiscount.test.js
│   │   ├── optimizationService.integration.test.js
│   │   ├── optimizationService.js
│   │   ├── pricingService.js
│   │   ├── recommendationService.integration.test.js
│   │   ├── recommendationService.js
│   │   ├── routingOptimizer.js
│   │   └── routingOptimizer.test.js
│   │
│   ├── middleware/
│   │   └── rateLimit.js
│   │
│   ├── routes/
│   │   ├── api.integration.test.js
│   │   ├── intakeRoutes.js
│   │   ├── intakeRoutes.test.js
│   │   ├── leadRoutes.js
│   │   ├── modelRoutes.js
│   │   ├── reportRoutes.js
│   │   └── workloadRoutes.js
│   │
│   ├── services/
│   │   ├── aiIntakeService.js
│   │   ├── aiIntakeService.test.js
│   │   ├── aiSpendBudget.js
│   │   └── emailService.js
│   │
│   ├── .env
│   ├── index.js
│   ├── package-lock.json
│   ├── package.json
│   ├── PROMPTS.md
│   ├── test-db.js
│   └── test-pricing.js
│
├── frontend/
│   ├── public/
│   │
│   ├── src/
│   │   ├── assets/
│   │   │
│   │   ├── component/
│   │   │   └── Navbar.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── LeadCapture.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Optimizer.jsx
│   │   │   ├── Report.jsx
│   │   │   └── Results.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── styles/
│   │   │   ├── Home.css
│   │   │   ├── LeadCapture.css
│   │   │   ├── Navbar.css
│   │   │   ├── NotFound.css
│   │   │   ├── Optimizer.css
│   │   │   ├── Report.css
│   │   │   └── Result.css
│   │   │
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
│
└── .gitignore

The backend and frontend folders contain additional implementation and testing files.

## 6. Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- Supabase account and PostgreSQL database

### Step 1: Clone the Repository

```bash
git clone https://github.com/atharvbhosale11005/llm-cost-optimizer.git
cd llm-cost-optimizer
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the backend directory.

Configure the database connection and AI API credentials using the exact variable names expected by the backend implementation.

Example:

```env
PORT=5000
DATABASE_URL=your_supabase_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

Do not commit `.env` or expose API credentials publicly.

### Step 4: Start the Backend

```bash
node index.js
```

The backend is configured to serve API requests on port 5000 in the local development setup.

### Step 5: Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### Step 6: Start the Frontend

```bash
npm run dev
```

Open the Vite development URL:

```text
http://localhost:5173
```

**Note:** Verify environment variable names and startup scripts against the final backend and frontend configuration before publishing this README.

## 7. Testing

The backend includes unit and integration tests for the cost engine, optimization logic, AI intake, routing, recommendations, and API functionality.

Run individual tests from the backend directory:

```bash
node --test cost-engine/costCalculator.test.js
```

Additional test files are located in the backend's `cost-engine/`, `routes/`, and `services/` directories.

See `TESTS.md` for the complete test inventory and execution instructions.

## 8. Architecture

The application follows a client-server architecture.

1. The React frontend collects workload information.
2. The Express backend processes incoming API requests.
3. AI intake converts natural-language descriptions into structured workload data.
4. Schema validation checks the extracted information.
5. The deterministic cost engine calculates expenditure and optimization opportunities.
6. PostgreSQL stores relevant application data.
7. Optimization results are presented through the frontend.

Refer to `ARCHITECTURE.md` for the detailed system diagram and data flow.

## 9. Screenshots

Add at least three screenshots of the working application before submission.



Replace these placeholders with actual screenshots.

## 10. Demo Video

**Project demonstration:** [Add demo video link]

The demonstration should cover workload input, AI-assisted intake, cost analysis, optimization recommendations, and report generation.

## 11. Live Deployment

**Live Application:** [Add deployed application URL]

**GitHub Repository:** [Add public GitHub repository URL]

## 12. Key Engineering Decisions

1. **React with Vite:** Selected for a component-based frontend and fast development experience.
2. **Node.js and Express:** Used to build a separate backend API and keep sensitive AI integrations on the server.
3. **Supabase PostgreSQL:** Selected for relational data storage and structured pricing information.
4. **Deterministic cost calculations:** Financial calculations and optimization recommendations are handled through application logic rather than relying on LLM-generated numerical answers.
5. **AI-assisted intake:** An LLM is used to simplify workload entry, while schema validation and user review help maintain reliable input data.

## 13. Future Improvements

Potential future enhancements include:

- Usage CSV imports from LLM provider dashboards.
- Automated pricing-change alerts.
- Live model comparison using real prompts.
- More advanced workload analytics.
- Additional provider integrations.
- Improved monitoring and reporting.

---

## 14. Project Disclaimer

Meterline is a fictional company created for the Web Development Intern Assignment. Its committed-capacity discount and associated business scenarios are assumptions defined by the assignment.

This project was developed as part of the Web Development Intern Assignment – Round 1.