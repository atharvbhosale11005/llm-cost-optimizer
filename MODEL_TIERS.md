# MODEL_TIERS.md

# Model Quality Tiers

## 1. Purpose

This document explains how models are grouped into quality tiers for different workload types in the LLM Cost Optimizer.

The purpose of these tiers is to make model recommendations more meaningful than simply selecting the cheapest available model.

A model that performs well for classification may not be the best choice for complex reasoning or code generation. Therefore, model quality is evaluated in the context of the task being performed.

The recommendations should consider:

- Task-specific quality requirements.
- Published benchmark results and provider documentation.
- Model input and output pricing.
- Workload characteristics.
- User-selected quality preferences.
- Cost and performance trade-offs.

Model recommendations are generated using deterministic application logic. AI is used for workload intake, not for deciding model quality or calculating costs.

## 2. Quality Tier Definitions

The application uses three conceptual quality tiers.

Frontier Tier

Models in this tier are selected for their strong output quality, advanced reasoning capabilities, and ability to handle complex tasks. They are suitable when accuracy, reliability, and sophisticated problem-solving are essential, even if the API cost is higher.

Recommended usage: Complex reasoning, demanding code generation, advanced problem-solving, and high-quality agentic workflows.

Mid-tier

Models in this tier provide a balance between output quality, performance, and operating cost. They are suitable for everyday workloads where strong results are required without necessarily using the most expensive models.

Recommended usage: General-purpose chat, summarization, information extraction, and routine code generation.

Small / Economy Tier

Models in this tier are designed for cost-efficient processing of simpler and well-defined tasks. They are useful when workloads have predictable requirements and do not require advanced reasoning capabilities.

Recommended usage: Text classification, straightforward information extraction, simple repetitive requests, and other low-complexity tasks.

These tiers are task-dependent. They are not universal rankings of model intelligence.

## 3. Task-Specific Model Evaluation

### 3.1 Chat

Chat workloads require models that can understand user instructions, maintain conversational context, and generate relevant responses.

Evaluation considerations:
- Instruction following.
- Response relevance.
- Reasoning capability.
- Context handling.
- Output consistency.

Tier selection:
- Frontier: Complex conversations requiring strong reasoning and instruction following.
- Mid-tier: General customer support and everyday conversational tasks.
- Small / Economy: Simple FAQs and repetitive support interactions.

### 3.2 Classification and Extraction

Classification and extraction workloads often involve structured outputs, predefined categories, and predictable instructions.

Evaluation considerations:
- Classification accuracy.
- Extraction accuracy.
- Structured output reliability.
- Consistency.
- Cost per processed request.

Tier selection:
- Frontier: Ambiguous inputs or complex extraction requirements.
- Mid-tier: Moderate extraction and multi-category classification.
- Small / Economy: Simple classification and predictable extraction tasks.

### 3.3 Summarization

Summarization requires models to identify important information while preserving the meaning of the original content.

Evaluation considerations:
- Information retention.
- Factual consistency.
- Conciseness.
- Long-context handling.
- Summary relevance.

Tier selection:
- Frontier: Complex documents and summaries requiring detailed reasoning.
- Mid-tier: Business documents, reports, and regular content summarization.
- Small / Economy: Short and straightforward summaries.

### 3.4 Code Generation

Code-generation workloads require models to understand programming instructions and produce usable code.

Evaluation considerations:
- Code correctness.
- Problem-solving capability.
- Instruction following.
- Debugging ability.
- Repository and context understanding.

Tier selection:
- Frontier: Complex algorithms, architecture decisions, and difficult debugging.
- Mid-tier: Standard application development and common programming tasks.
- Small / Economy: Boilerplate generation and simple code transformations.

### 3.5 RAG / Question Answering

Retrieval-augmented generation workloads require models to answer questions using retrieved information.

Evaluation considerations:
- Grounded answer generation.
- Context understanding.
- Factual accuracy.
- Ability to avoid unsupported claims.
- Handling of long retrieved context.

Tier selection:
- Frontier: Complex questions requiring synthesis across multiple sources.
- Mid-tier: Standard knowledge-base question answering.
- Small / Economy: Simple fact extraction from short retrieved passages.

### 3.6 Agentic / Multi-step Workflows

Agentic workloads involve multiple reasoning steps, tool interactions, and decisions.

Evaluation considerations:
- Multi-step reasoning.
- Tool-use reliability.
- Planning.
- Instruction following.
- Error recovery.

Tier selection:
- Frontier: Complex workflows with multiple dependent decisions.
- Mid-tier: Standard workflows with limited tool interactions.
- Small / Economy: Simple, predictable, and narrowly scoped steps.

## 4. Model Placement Evidence

Model placement must be supported by public evidence. The following resources can be used when evaluating models.
The following official provider resources and public benchmarking platforms are used as references when evaluating LLM capabilities and assigning models to quality tiers.

OpenAI: OpenAI GPT-4o announcement provides provider-reported information about model capabilities, performance, and supported use cases.

Anthropic: Anthropic News provides model announcements, capability updates, and information about the Claude model family.

Google Gemini: Google DeepMind – Gemini Models provides information about Gemini models, their capabilities, and intended applications.

Mistral: Mistral AI News provides official announcements and technical information about Mistral models.

DeepSeek: DeepSeek Official Website provides information about DeepSeek models and their capabilities.

LMSYS Chatbot Arena: LMSYS Chatbot Arena provides public comparative evaluations based on user preferences and model responses. It can help assess relative model performance.

Hugging Face Open LLM Leaderboard: Open LLM Leaderboard provides benchmark comparisons for supported open models.
Evaluation Approach
These resources serve as supporting references for model classification:
- Provider documentation is used to understand model capabilities, intended use cases, and technical specifications.
- Public leaderboards provide comparative performance information where relevant benchmark results are available.
- Task-specific evaluation considers whether a model is suitable for chat, classification and extraction, summarization, code generation, RAG/Q&A, or agentic workflows.
- Cost considerations help distinguish models that offer different quality and pricing trade-offs.

## 5. Model Placement Register

Record the actual models from the application's Supabase model catalogue in this section.
The model-tier classification documents how each supported LLM model is evaluated and assigned to a quality tier for a particular task. A model's classification may differ depending on the task because its capabilities and performance can vary across chat, code generation, summarization, classification, and retrieval-augmented generation (RAG).

For each provider, the classification should include the following information:

OpenAI: Identify the actual models available in the application's model catalogue. Evaluate their suitability for chat and code generation, assign an appropriate quality tier, and support each placement with official documentation or relevant benchmark results.

Anthropic: Identify the models available in the catalogue and evaluate their suitability for summarization and other supported tasks. Explain the assigned tier using documented capabilities and benchmark evidence.

Google Gemini: Evaluate the available Gemini models for RAG and question-answering tasks. Consider their reasoning, context-handling, and response-quality capabilities when assigning tiers.

Mistral: Evaluate the available models for classification and information extraction. Consider task suitability, response consistency, and cost when determining their quality tiers.

DeepSeek: Evaluate the available models for code generation and other supported tasks. Use relevant benchmark results and official model documentation to justify each classification.

Hosted open-weight provider: Identify the actual provider and model supported by the application. Document its suitability for the selected task and justify its assigned tier using available benchmark or technical documentation.
Classification Requirements
Each model assignment must include:
1. Provider: The company or platform providing the model.
2. Model: The exact model identifier used in the application.
3. Task type: The workload category for which the model is being evaluated.
4. Assigned tier: Frontier, Mid-tier, or Small.
5. Supporting evidence: An official provider document, benchmark, or leaderboard URL.
6. Reason for placement: A short explanation connecting the evidence to the assigned tier.
Important: I have not filled in model names or tier assignments because I cannot currently inspect your actual database model catalogue. Inventing those assignments could make your MODEL_TIERS.md inconsistent with your application.

Share the model records from your Supabase models table (model name and provider). I can then prepare the complete classification using actual models and supporting evidence. 

Add further rows for the actual models and task types supported by the application.

## 6. Recommendation Methodology

The recommendation process follows these principles:

1. Identify the workload task type.
2. Read the user's quality requirement.
3. Identify models available for that task.
4. Filter out models that do not satisfy the selected quality requirement.
5. Compare eligible models using the recorded pricing catalogue.
6. Calculate estimated costs using deterministic backend logic.
7. Present the recommended model with its quality tier, estimated price, and trade-off.

The user's quality requirement is interpreted as follows:

Must stay frontier: The recommendation engine considers only models classified in the Frontier tier for the relevant task type. This prioritizes higher model capabilities and quality over cost savings.

Good enough is fine: The recommendation engine considers both Mid-tier and Frontier models, allowing users to balance model quality, performance, and API cost.

Cheapest that works: The recommendation engine prioritizes the lowest-cost eligible model that meets the minimum quality requirements for the selected task. This helps reduce API spending without compromising essential task requirements.

The recommendation process should not select a model based on price alone when doing so would violate the user's quality requirement.

## 7. Limitations

Model quality is not a fixed property that can be represented by a single universal ranking.

Benchmark results may vary depending on:
- Benchmark methodology.
- Prompt design.
- Model version.
- Evaluation dataset.
- Context length.
- Tool availability.
- Language and task complexity.

Provider-reported capabilities and independent benchmark results should be interpreted carefully.

The application should communicate that its recommendations are estimates based on documented model classifications, available pricing, and workload assumptions. They are not guarantees of identical output quality across models.

## 8. Maintenance

Model classifications should be reviewed when:

- A provider releases a new model.
- An existing model receives a significant update.
- New benchmark results become available.
- Pricing changes materially.
- A model is removed or becomes unavailable.

Each change should include the model name, task type, previous tier, updated tier, supporting source, and date of review.

## 9. Conclusion

The model-tier framework helps the LLM Cost Optimizer recommend models based on both cost and task-specific quality requirements.

By combining documented model classifications with deterministic cost calculations, the application aims to provide recommendations that are transparent, explainable, and useful for real-world workload planning.