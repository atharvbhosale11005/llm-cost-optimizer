# RETRO.md

## 1. What was the hardest bug you hit, and how did you debug it?

The most challenging part of developing the LLM Cost Optimizer was ensuring that the backend, database, and cost calculation logic worked together correctly. The application depends on accurate pricing information and workload inputs to calculate monthly LLM expenses. Even a small issue in database integration or input validation could affect the final cost calculation.

The project uses Node.js and Express for the backend and Supabase PostgreSQL for database storage. I worked on connecting the database through the PostgreSQL connection pool and integrating it with the cost calculator. I also developed validation around workload inputs and pricing information.

My debugging approach involved testing individual parts instead of assuming that the entire application was working correctly. I checked the database connection, verified that pricing information could be accessed, and ran separate tests for the cost calculation logic. I also used automated tests to check scenarios such as zero requests, zero token usage, negative request counts, and invalid input prices.

This helped me understand the importance of testing individual components before integrating them. It also reinforced that financial calculations require careful validation because incorrect input data can produce misleading results.

**Personal detail to confirm:** Add the exact error or bug you encountered, the specific debugging steps you took, and the final fix. Do not submit this answer as a complete account until those details are verified.

## 2. What decision did you reverse during development, and what changed your mind?

During development, I had to think carefully about how to divide responsibilities between the AI component and the cost calculation engine.

The application accepts workload information in natural language, which makes AI useful for extracting structured information. However, cost calculations require predictable and verifiable results. Depending entirely on an LLM for pricing calculations would make the output difficult to validate and could introduce inconsistent results.

The architecture therefore separates AI-assisted workload intake from deterministic cost calculation. The AI component helps interpret the user's description and prepare structured workload information. The backend validation and cost-engine logic handle the actual calculations using pricing data.

This separation makes the application easier to test and maintain. It also means that the cost calculation functionality does not need to depend on an AI response being available.

The experience taught me that using AI does not mean every part of an application should be powered by an LLM. Different components should use the approach that best suits their requirements. AI is useful for interpreting unstructured information, while deterministic code is more appropriate for calculations that need consistency.

**Personal detail to confirm:** Describe the original decision you actually reversed. Explain what you initially planned, what problem you discovered, and what evidence made you change your approach.

## 3. How did your intake prompt evolve? What breaking input did you discover, and how did you fix it?

The LLM Cost Optimizer includes an AI-assisted workload intake feature. Its purpose is to help users describe their LLM usage in ordinary language instead of requiring them to understand every technical field in the workload form.

The intake process needs to extract structured information that the backend can validate and use. This includes workload details such as the model, request volume, input and output tokens, task type, quality requirement, and other relevant workload parameters.

During development, I worked on separating prompt instructions, workload schema definitions, and intake-service logic. This made the intake implementation easier to organize and maintain. The project also includes budget validation so that AI-assisted processing can be controlled.

An important design consideration is that the AI-generated information should not be trusted automatically. Structured output must be checked against the expected schema before it is used. Users should also be able to review and correct extracted information. If AI intake fails, the manual workload input flow should remain available.

This approach helped me understand that prompt engineering is not only about obtaining a good response. It also involves defining the expected output, handling invalid responses, and designing reliable fallback behaviour.

**Personal detail to confirm:** Include one actual input that broke your prompt or produced incorrect structured output. Explain what the model returned, which validation failed, and exactly how you changed the prompt or schema to resolve it.

## 4. How did you use AI coding tools? Give one example of a suggestion that was wrong and how you caught it.

AI tools were useful during the development process for understanding technical concepts, exploring implementation approaches, debugging errors, and improving project documentation. I used AI assistance as a development aid rather than treating every generated suggestion as correct.

For a project such as the LLM Cost Optimizer, this distinction is particularly important. The application performs cost calculations using model pricing information. An incorrect assumption about token prices, caching, batch processing, or optimization logic could produce inaccurate savings estimates.

Therefore, suggestions involving important application logic needed to be checked against the actual project requirements and implementation. Testing and reviewing the resulting code were important parts of the development process.

I also found that AI-generated code is most useful when the problem is explained clearly and the existing project structure is provided. This reduces the risk of introducing unrelated files, changing existing architecture unnecessarily, or adding functionality outside the assignment scope.

The main lesson was that AI can accelerate development, but responsibility for correctness remains with the developer. Understanding the generated code and verifying its behaviour are essential.

**Personal detail to confirm:** Name the AI coding tools you actually used. Give one specific incorrect suggestion, explain why it was wrong, and describe how you caught it through code review, testing, documentation, or another verification method.

## 5. Rate yourself on discipline, code quality, design, problem-solving, and product thinking.

**Discipline — [Enter rating]/10**

I worked on the project across multiple development days and maintained Git commits to record important development milestones. The commit history shows backend initialization, database integration, cost calculation, AI intake, optimization, and frontend development. One improvement area is maintaining more consistent commits across every development day and ensuring that documentation stays updated alongside implementation.

**Code quality — [Enter rating]/10**

I organized the application into separate frontend and backend areas and divided backend responsibilities across AI services, database configuration, routes, and cost-engine modules. I also created automated tests for important calculation and optimization components. Further improvements include increasing test coverage, reviewing edge cases, and ensuring consistent error handling.

**Design — [Enter rating]/10**

The project includes a frontend built with React and Vite. I worked on the application pages and navigation styling. The main design goal was to make workload entry and cost comparison understandable. Further improvements could include better visual consistency, accessibility checks, and performance optimization.

**Problem-solving — [Enter rating]/10**

I worked through database integration, workload validation, cost calculation, AI intake, and frontend integration. Breaking functionality into smaller components and testing them independently helped me identify issues more effectively.

**Product thinking — [Enter rating]/10**

I approached the application as a tool that should help users understand their current LLM spending and identify potential savings. The project combines workload intake, cost estimation, optimization recommendations, and a business-oriented use case for Meterline. I learned that a useful product must provide understandable results, explain trade-offs, and avoid presenting misleading savings estimates.

Overall, this project helped me gain practical experience in full-stack development, AI integration, database connectivity, testing, and product-oriented engineering. It also showed me the importance of balancing implementation speed with reliability and maintainability.

**Personal detail to confirm:** Enter honest ratings for all five categories and adjust the explanations to reflect your actual performance.