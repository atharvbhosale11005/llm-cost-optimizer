# Architecture – LLM Cost Optimizer

## 1. Overview

LLM Cost Optimizer follows a client-server architecture that separates the user interface, backend processing, AI-assisted workload intake, deterministic cost calculations, and database operations.

The application is designed to help developers and organizations identify opportunities to reduce Large Language Model (LLM) API expenses through model selection, prompt caching, batch processing, intelligent routing, and committed-capacity pricing.

The architecture follows one important principle:

**AI is used to understand workload descriptions, while deterministic application logic is responsible for cost calculations and optimization recommendations.**

This separation improves calculation consistency, transparency, and reliability.

## 2. Technology Stack

Frontend: React.js is used to build the user interface and manage application navigation.
Build Tool: Vite provides a fast development environment and handles production builds.
Styling: Bootstrap 5 and custom CSS are used to create a responsive and consistent application design.
Backend: Node.js provides the server-side JavaScript runtime.
API Framework: Express.js handles REST API development, routing, and incoming requests.
Database: Supabase PostgreSQL is used for structured data storage and database management.
AI Integration: Google Gemini API processes natural-language workload descriptions and extracts structured workload information.
API Client: Axios enables communication between the React frontend and Express backend.
Testing: Node.js Test Runner is used to execute automated backend tests and validate application functionality.
Version Control: Git and GitHub are used to track code changes, maintain commit history, and manage the project repository.

## 3. System Architecture

The application is organized into the following logical layers:

- Presentation layer: React frontend.
- API layer: Express routes and middleware.
- AI processing layer: Workload extraction and schema validation.
- Business logic layer: Cost calculations, pricing, routing, and recommendations.
- Data layer: Supabase PostgreSQL.

### Architecture Diagram


The diagram represents the logical processing flow. Individual modules are implemented in the backend according to their responsibilities.

## 4. Project Structure and Responsibilities

### Backend

The backend is organized into functional modules.

**ai/**

Responsible for AI-related workload processing.

- `intakeService.js`: AI intake processing.
- `prompts.js`: Prompt definitions.
- `workloadSchema.js`: Workload output validation.

**config/**

- `db.js`: PostgreSQL connection configuration.

**cost-engine/**

Contains the deterministic calculation and optimization logic.

- `costCalculator.js`: Calculates workload costs.
- `pricingService.js`: Provides pricing information to optimization logic.
- `optimizationService.js`: Coordinates optimization calculations.
- `combinedOptimizer.js`: Combines optimization strategies.
- `routingOptimizer.js`: Evaluates model routing opportunities.
- `meterlineDiscount.js`: Calculates committed-capacity discount scenarios.
- `recommendationService.js`: Generates model recommendations.

The directory also contains unit and integration tests.

**middleware/**

- `rateLimit.js`: Provides request-rate protection.

**routes/**

Contains API route modules for:

- AI intake.
- Lead management.
- Model information.
- Report operations.
- Workload operations.

**services/**

Contains supporting services, including AI intake, budget controls, and email-related functionality.

### Frontend

The frontend is organized into:

- `component/`: Reusable interface components.
- `pages/`: Application pages, including Home, LeadCapture, Optimizer, Report, Results, and NotFound.
- `services/`: Centralized API communication.
- `styles/`: Page-specific CSS.
- `App.jsx`: Main application component.
- `main.jsx`: Frontend entry point.

This separation keeps interface components, page-level logic, API communication, and styling organized.

## 5. Data Flow

### Step 1: Workload Input

The user visits the application and describes their LLM workload.

The application supports workload information such as:

- Current provider and model.
- Monthly request volume.
- Average input tokens.
- Average output tokens.
- Task type.
- Quality requirement.
- Repeated input-prefix percentage.
- Batch-eligible request percentage.

### Step 2: AI-Assisted Intake

Users can describe their workload in plain English rather than manually estimating every field.

The backend sends the description to the configured Gemini integration.

The AI processing layer extracts structured workload information.

### Step 3: Schema Validation

The extracted workload data is validated against the application's workload schema.

Invalid or incomplete responses are handled through the intake fallback mechanism.

The user can review and edit extracted information before proceeding.

### Step 4: Cost Calculation

After workload information is validated, the backend processes it using deterministic business logic.

The calculation engine evaluates:

1. Current model expenditure.
2. Alternative model pricing.
3. Prompt caching opportunities.
4. Batch pricing opportunities.
5. Model routing opportunities.
6. Committed-capacity discount scenarios.

### Step 5: Optimization

The optimization services evaluate potential cost reductions while accounting for interactions between optimization strategies.

The application must avoid double-counting savings.

For example, caching savings should not be calculated on the original model if the workload has already been moved to a different recommended model.

### Step 6: Report Generation

The calculated results are returned to the frontend.

The results interface presents current spending, optimized spending, potential savings, and optimization recommendations.

### Step 7: Lead Capture and Storage

Users can provide contact information to save or receive their reports.

Relevant application data is stored using the PostgreSQL database.

The application also supports report-sharing functionality.

## 6. Why This Technology Stack?

### React.js and Vite

React was selected because its component-based architecture supports reusable UI components and organized page-level development.

Vite provides a fast development environment and production build process.

### Node.js and Express.js

Node.js allows JavaScript to be used across the frontend and backend.

Express provides a straightforward way to build REST APIs and separate application functionality into routes, middleware, and services.

### Supabase PostgreSQL

PostgreSQL was selected because the application handles structured information such as:

- AI model catalogues.
- Provider details.
- Model pricing.
- Workload records.
- Leads.
- Reports.

A relational database makes it easier to maintain relationships and query pricing information consistently.

Supabase provides a managed PostgreSQL environment.

### Google Gemini API

An LLM is useful for interpreting natural-language descriptions and converting them into structured workload inputs.

Gemini is used for this intake task rather than for financial calculations.

### Axios

Axios provides centralized HTTP communication between the React frontend and Express backend.

## 7. Why Plain JavaScript Instead of TypeScript?

TypeScript was strongly recommended in the assignment, but this project uses plain JavaScript.

The decision was based on the following considerations:

1. **Development timeline:** The assignment had a six-day implementation window. JavaScript allowed development to proceed without introducing a separate TypeScript migration and compilation workflow.

2. **Full-stack consistency:** React and Node.js both support JavaScript, allowing the same language to be used across the frontend and backend.

3. **Existing implementation:** The project was developed using JavaScript from the beginning. Maintaining a consistent language avoided unnecessary migration work during the assignment.

4. **Runtime validation:** Since JavaScript does not provide compile-time type checking, structured workload validation and schema-based checks are used to validate AI-generated input before processing.

5. **Automated testing:** Unit and integration tests help verify calculation logic, input validation, and important application workflows.

**Trade-off:** Plain JavaScript reduces the additional tooling required during rapid development, but it does not provide TypeScript's compile-time type safety. As the application grows, migrating critical modules to TypeScript would improve maintainability, especially around API contracts, pricing structures, and workload data.

## 8. Keeping LLM Cost and Latency Bounded

The application uses an LLM only where natural-language understanding is useful.

Cost and latency controls include:

- Sending workload descriptions rather than entire application datasets.
- Using structured output for predictable extraction.
- Validating responses before processing.
- Enforcing maximum input lengths.
- Applying request-rate limits.
- Using deterministic code for all cost calculations.
- Providing manual input as a fallback when AI processing fails.
- Enforcing a hard daily API spending limit.

The assignment specifies a maximum potential spend of $5 per day on the LLM API key. The application should enforce this limit through backend-side budget controls rather than relying on frontend restrictions.

## 9. Cost Optimization Strategy

The cost engine evaluates several optimization opportunities.

### Model Downgrade

Identifies less expensive models that satisfy the user's task-specific quality requirement.

### Prompt Caching

Evaluates savings when repeated prompt prefixes can be cached using provider-specific cache pricing.

### Batch Processing

Evaluates lower pricing for requests that can tolerate processing delays of up to 24 hours.

### Intelligent Routing

Evaluates sending suitable simple requests to smaller models while retaining the existing model for other requests.

### Committed Capacity

Calculates the additional savings from the assignment's assumed flat 20% discount on list prices.

### Avoiding Double-Counting

Optimization strategies interact. The engine must calculate savings against the appropriate intermediate cost rather than adding independently calculated savings percentages.

The implementation should document the actual optimization order and assumptions.

## 10. Scalability: Supporting 10,000 Reports Per Day

If the application grows to support 10,000 reports per day, the following improvements would be considered:

### Backend Scaling

- Deploy multiple stateless backend instances.
- Use a load balancer to distribute requests.
- Separate report generation from synchronous API requests.
- Introduce background job processing for expensive operations.

### Database Optimization

- Add indexes to frequently queried columns.
- Optimize database queries.
- Use connection pooling.
- Introduce caching for frequently accessed model pricing information.

### AI Processing

- Apply strict input and output limits.
- Track daily AI usage.
- Cache reusable intake results where appropriate.
- Use asynchronous processing for requests that do not require immediate responses.

### Monitoring

- Track API response times.
- Monitor database performance.
- Measure report-generation failures.
- Track AI API usage and spending.
- Introduce structured logging and error monitoring.

These are proposed scalability improvements, not claims that all of them are currently implemented.

## 11. Security Considerations

Security measures and implementation priorities include:

- Keeping API keys on the backend.
- Excluding `.env` files from version control.
- Validating incoming workload data.
- Applying request-rate limits.
- Limiting AI input size.
- Protecting lead-capture endpoints from abuse.
- Enforcing daily AI spending limits.
- Removing email and company information from publicly shared reports.

## 12. Conclusion

The LLM Cost Optimizer architecture separates AI-assisted workload understanding from deterministic financial calculations.

React provides the user interface, Express handles backend operations, Supabase stores structured application data, and specialized optimization services evaluate cost-reduction opportunities.

This design supports a maintainable initial application while providing a foundation for future scaling, monitoring, and additional LLM provider integrations.