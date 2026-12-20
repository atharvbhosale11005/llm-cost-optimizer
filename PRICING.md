# PRICING_SOURCES.md

# LLM Pricing Sources

## 1. Purpose

This document records the sources used for model pricing in the LLM Cost Optimizer.

The cost engine uses model pricing information to estimate monthly LLM expenditure and calculate potential savings through optimization strategies.

Pricing information can change over time. Therefore, each price used by the application should be traceable to an official provider source, together with the date on which it was checked.

Only official provider documentation or pricing pages should be used as primary pricing references.

## 2. Pricing Methodology

The application considers the following pricing dimensions where supported by the provider:

- Input token price per one million tokens.
- Output token price per one million tokens.
- Cache-read price per one million tokens.
- Cache-write price per one million tokens.
- Batch processing price or discount.
- Currency.
- Pricing tier.
- Effective date.
- Additional pricing notes.

Prices must be associated with the correct model and pricing conditions.

A missing price must not be treated as zero. If a required price is unavailable, the application should handle that condition explicitly rather than generating an inaccurate estimate.

## 3. Official Provider Pricing Sources

The following official provider pages are starting references for verifying the model pricing catalogue.

| Provider                    | Official pricing source                              | Source type              |
| OpenAI                      | https://openai.com/api/pricing/                      | API pricing              |
| Anthropic                   | https://www.anthropic.com/pricing                    | API pricing              |
| Google Gemini               | https://ai.google.dev/gemini-api/docs/pricing        | Developer API pricing    |
| Mistral                     | https://mistral.ai/pricing                           | API pricing              |
| DeepSeek                    | https://api-docs.deepseek.com/quick_start/pricing    | API pricing              |
| Hosted open-weight provider | [Enter the actual provider's official pricing URL]   | Hosted inference pricing |

**Important:** The links above identify official pricing references. They do not independently verify the exact prices stored in the project's database.

## 4. Model Pricing Catalogue

Record each model separately using the actual values stored in the Supabase pricing catalogue.

OpenAI
- Model: Actual model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the provider.
- Source: Official OpenAI pricing documentation.
- Date checked: Date the pricing was last verified.
Anthropic
- Model: Actual Claude model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the provider.
- Source: Official Anthropic pricing documentation.
- Date checked: Date the pricing was last verified.
Google Gemini
- Model: Actual Gemini model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the provider.
- Source: Official Gemini API pricing documentation.
- Date checked: Date the pricing was last verified.
Mistral
- Model: Actual Mistral model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the provider.
- Source: Official Mistral pricing documentation.
- Date checked: Date the pricing was last verified.
DeepSeek
- Model: Actual DeepSeek model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the provider.
- Source: Official DeepSeek pricing documentation.
- Date checked: Date the pricing was last verified.
Hosted Open-Weight Provider
- Provider: Actual hosting provider configured in the application.
- Model: Actual hosted model identifier from the database.
- Input price: Published input-token price per million tokens.
- Output price: Published output-token price per million tokens.
- Currency: Currency specified by the hosting provider.
- Source: Official hosting provider pricing documentation.
- Date checked: Date the pricing was last verified.
Pricing Verification Requirements
- Use the exact model names stored in the database.
- Record prices per one million input and output tokens.
- Use the provider's published currency without silently converting prices.
- Include a direct official pricing URL for every model.
- Record the actual date on which each price was checked.
- Document separate cache-read, cache-write, and batch prices wherever applicable.
- Recheck pricing when providers change their published rates.

Add a separate row for every model and pricing configuration included in the actual catalogue.

## 5. Caching Pricing

Caching prices must be recorded separately from standard input and output token prices.

| Provider | Model | Cache-read price / 1M | Cache-write price / 1M | Write duration | Official source | Date checked |
| [Provider] | [Model] | [Value] | [Value] | [Duration] | [URL] | [Date] |

If a provider does not support a particular caching feature, record it as unsupported or unavailable rather than assuming a price.

## 6. Batch Processing Pricing

Batch processing pricing should be documented separately because eligibility, processing time, and discounts may vary by provider and model.

| Provider | Model | Batch pricing or discount | Conditions | Official source | Date checked |
| [Provider] | [Model] | [Value] | [Conditions] | [URL] | [Date] |

The application should only apply batch pricing when the selected model and workload are eligible for the relevant batch-processing conditions.

## 7. Pricing Tiers and Effective Dates

Where the database stores multiple pricing tiers or historical prices, document the applicable configuration.

The pricing catalogue includes additional metadata fields to maintain accurate pricing information, support different pricing configurations, and account for provider-specific caching conditions.

pricing_tier: Identifies the pricing configuration or category applicable to a model, helping distinguish different pricing arrangements.

currency: Specifies the currency in which the model's pricing is recorded, such as USD.

effective_from: Stores the date from which a particular pricing record becomes applicable. This helps maintain pricing history and identify the relevant price for a given period.

pricing_notes: Stores additional information about pricing conditions, limitations, or provider-specific billing rules that are important when calculating costs.

cache_write_price_per_million: Stores the cache-write price per million tokens when the provider supports a separate charge for writing tokens into the cache.

cache_write_duration_minutes: Specifies the applicable cache-write duration in minutes, where the provider defines a duration-based caching arrangement.

These fields help the pricing service interpret model-specific pricing configurations and support more accurate cost calculations for caching and other pricing conditions.

The cost engine should use the appropriate pricing record for the selected model and calculation.

## 8. Pricing Verification Process

The following process should be followed when updating pricing information:

1. Open the official provider pricing documentation.
2. Identify the exact model and pricing configuration.
3. Verify input and output token prices.
4. Verify caching prices and conditions, if available.
5. Verify batch-processing pricing and eligibility, if available.
6. Record the source URL and date checked.
7. Update the corresponding pricing information in the database.
8. Run relevant cost-engine tests to verify the calculations.

Pricing changes should be reviewed before being used in optimization recommendations.

## 9. Accuracy and Limitations

Provider pricing may change and can depend on factors such as model version, usage volume, context length, caching configuration, batch eligibility, and regional availability.

The prices displayed by the application should therefore be treated as estimates based on the recorded pricing catalogue.

The application should not claim that a model has a caching or batch discount unless the relevant pricing information and eligibility conditions have been verified.

Where pricing information is missing or uncertain, the application should communicate the limitation rather than silently assuming a price.

## 10. Last Updated

**Last verified:** 20/12/2026

**Pricing catalogue:** Supabase PostgreSQL

**Verification status:** Pending model-by-model comparison against official provider pricing sources.