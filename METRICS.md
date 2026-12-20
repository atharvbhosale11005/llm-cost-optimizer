# Product Metrics

## 1. North Star Metric

**North Star Metric: Weekly Qualified Workload Reports Generated**

A qualified workload report is a completed analysis in which a visitor provides workload information, receives a cost breakdown, and views optimization recommendations.

This metric is more meaningful than website visits or daily active users because the main purpose of the LLM Cost Optimizer is to help engineering teams understand their LLM spending and identify possible savings.

The goal is not to maximize repeated visits. It is to help more relevant users complete a useful cost analysis and potentially become qualified Meterline leads.

## 2. Three Input Metrics

### 1. Workload Completion Rate

Percentage of visitors who start entering workload information and successfully generate a report.

This indicates whether the input form and plain-English intake experience are understandable and easy to use.

### 2. Report Sharing or Lead Capture Rate

Percentage of generated reports that are saved through lead capture or shared using their public report URL.

This helps measure whether users find the report valuable enough to preserve, share, or continue discussing.

### 3. Qualified Lead Rate

Percentage of generated reports that result in a lead matching Meterline's target customer profile, particularly teams with meaningful production LLM usage and a potential need for cost optimization.

This connects the free tool to Meterline's commercial objective.

## 3. What I Would Instrument First

I would begin with the following events:

- `landing_page_view`
- `workload_started`
- `intake_completed`
- `intake_failed`
- `report_generated`
- `report_shared`
- `lead_submitted`
- `qualified_lead_created`

Each event should include a timestamp and a report identifier where appropriate. Analytics should avoid collecting unnecessary personal information or exposing private workload details.

I would also record whether the workload was entered manually or through AI intake, allowing me to identify problems in the intake experience.

## 4. Direction-Change Threshold

My initial target is for at least **30% of visitors who start a workload analysis to generate a report**.

If this remains below 15% after collecting feedback from at least 100 workload starters, I would investigate the form experience, unclear input requirements, AI extraction failures, and errors during calculation before investing more effort in distribution.

If report generation is healthy but qualified leads remain below 2% of completed reports after approximately 200 reports, I would reconsider the target audience, the value proposition, and the qualification criteria.

These thresholds are initial hypotheses, not measured product performance. I would adjust them using real user behaviour and feedback.

## 5. Measurement Principle

The product should be evaluated by the usefulness of completed reports and the quality of resulting leads, not by how frequently people return. A successful report should provide honest, explainable cost estimates even when it identifies little or no potential saving.