# TESTS.md

# Testing Documentation

## 1. Overview

The LLM Cost Optimizer uses automated tests to verify important backend functionality, including workload cost calculation, optimization logic, AI intake validation, database integration, and API behaviour.

The tests are organized alongside the backend modules they validate. This helps identify problems at the component level and during integration.

The main testing goals are:

- Verify that workload cost calculations produce consistent results.
- Validate input handling and reject invalid values.
- Test optimization logic and recommendation behaviour.
- Validate AI-assisted workload intake.
- Check integration between backend services, routes, and the database.
- Reduce the risk of incorrect cost and savings estimates.

## 2. Test Files and Coverage

The following test files are present in the backend project structure.

### Cost Engine Tests

| Test file                                       | Testing area                                                    |
|-------------------------------------------------|-----------------------------------------------------------------|
| `backend/cost-engine/costCalculator.test.js`    | Unit tests for workload cost calculations and input validation. |
| `backend/cost-engine/combinedOptimizer.test.js` | Tests for combined optimization logic.                          |
| `backend/cost-engine/meterlineDiscount.test.js` | Tests for Meterline discount calculations.                      |
| `backend/cost-engine/routingOptimizer.test.js`  | Tests for model routing optimization.                           |

### Cost Engine Integration Tests

| Test file                                                       | Testing area                                             |
|-----------------------------------------------------------------|--------------------------------------------------------- |
| `backend/cost-engine/costCalculator.integration.test.js`        | Integration testing for cost calculation functionality.  |
| `backend/cost-engine/optimizationService.integration.test.js`   | Integration testing for the optimization service.        |
| `backend/cost-engine/recommendationService.integration.test.js` | Integration testing for recommendation functionality.    |

### AI Intake Tests

| Test file                                  | Testing area                                             |
|--------------------------------------------|----------------------------------------------------------|
| `backend/services/aiIntakeService.test.js` | Tests for AI-assisted workload intake service behaviour. |
| `backend/routes/intakeRoutes.test.js`      | Tests for workload intake route behaviour.               |

### API Integration Tests

| Test file                                | Testing area                                       |
|------------------------------------------|----------------------------------------------------|
| `backend/routes/api.integration.test.js` | Integration testing for backend API functionality. |

## 3. Important Test Scenarios

The following scenarios are important for validating the application's behaviour. Confirm each against the actual test implementation before treating it as covered.

### Cost Calculation

- Calculate monthly workload cost using request volume and token usage.
- Return zero cost when the number of requests is zero.
- Return zero cost when token usage is zero.
- Reject negative request counts.
- Reject invalid input pricing values.
- Verify that input-token and output-token costs are calculated correctly.

### Optimization

- Validate combined optimization calculations.
- Verify Meterline discount calculations.
- Check routing optimization behaviour.
- Ensure that multiple optimization strategies do not double-count savings.
- Validate recommendation calculations against the selected workload and pricing data.

### AI Workload Intake

- Validate structured workload information returned by the AI intake process.
- Reject or handle invalid structured output.
- Check that workload information follows the expected schema.
- Handle AI intake failures without making the manual workload process unusable.

### API and Integration

- Verify backend route behaviour.
- Check communication between relevant services.
- Validate integration between database-backed pricing information and cost calculation.
- Check appropriate handling of invalid requests and service failures.

## 4. Required Validation: No Double-Counting

A particularly important requirement for this application is preventing the same cost saving from being counted more than once.

The optimization engine combines multiple potential savings strategies, such as:

- Model downgrade.
- Prompt caching.
- Batch processing.
- Model routing.
- Meterline committed-capacity discount.

The final optimized cost must reflect the combined effect of the applicable strategies without subtracting the same saving repeatedly.

A dedicated automated test should verify that combined optimization does not double-count savings.

**Test file to verify:** `backend/cost-engine/combinedOptimizer.test.js`

**Status:** Confirm that an explicit no-double-counting assertion exists in the test before claiming this requirement is covered.

## 5. Running Tests

The backend test files use Node.js test files.

From the project root, run an individual test file using:

```bash
node --test backend/cost-engine/costCalculator.test.js
```

To run all Node.js test files under the backend directory:

```bash
node --test backend/**/*.test.js
```

If the shell does not expand the recursive pattern correctly, use:

```bash
node --test
```

Run the commands from the appropriate project directory and confirm the actual test discovery behaviour in your environment.

## 6. Test Results

Record the latest verified test results before submission.

| Metric | Result |
|---|---|
| Total test files | 10 listed above |
| Total automated test cases | [Enter verified count] |
| Passed tests | [Enter verified count] |
| Failed tests | [Enter verified count] |
| Skipped tests | [Enter verified count] |
| Last test execution date | [YYYY-MM-DD] |

Do not report historical test counts as current results. Update this section after running the complete test suite.

## 7. Testing Limitations and Future Improvements

Potential areas for additional testing include:

- More edge cases for missing or incomplete workload inputs.
- Pricing data changes and unavailable model prices.
- Caching and batch-processing combinations.
- AI provider timeout and invalid response scenarios.
- Rate-limiting behaviour.
- API error handling.
- End-to-end testing of the complete user journey.
- Frontend accessibility and responsive behaviour.

The test suite should be expanded as new functionality is added. Particular attention should be given to cost calculation accuracy because incorrect estimates can lead to misleading recommendations and savings reports.

## 8. Conclusion

Automated testing is an important part of the LLM Cost Optimizer because the application combines financial calculations, external AI-assisted intake, database-backed pricing, and optimization recommendations.

The testing strategy focuses on validating individual backend modules as well as their integration. The objective is to provide reliable cost estimates, handle invalid inputs safely, and ensure that optimization recommendations are calculated consistently.