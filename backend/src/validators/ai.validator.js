const Joi = require('joi');
const ApiError = require('../utils/apiError');

/**
 * Joi Schema for validating structured AI Daily Advisor response.
 */
const dailyAdvisorResponseSchema = Joi.object({
  summary: Joi.string().required().trim(),
  recommendedTasks: Joi.array().items(
    Joi.object({
      subTaskId: Joi.string().required().trim(),
      reason: Joi.string().required().trim(),
      suggestedOrder: Joi.number().integer().min(1).required(),
      estimatedMinutes: Joi.number().min(0).default(0)
    })
  ).default([]),
  capacity: Joi.object({
    availableMinutes: Joi.number().min(0).required(),
    plannedMinutes: Joi.number().min(0).required(),
    overCapacity: Joi.boolean().required()
  }).required(),
  warnings: Joi.array().items(Joi.string().trim()).default([]),
  insights: Joi.array().items(Joi.string().trim()).default([])
});

/**
 * Validates and sanitizes AI Daily Advisor response payload against candidate tasks.
 * Ensures returned subTaskIds actually exist in candidate task list and belong to the user context.
 *
 * @param {Object} rawAiResponse - The raw JSON output from Gemini.
 * @param {Array<Object>} candidateTasks - List of task objects built by context builder.
 * @returns {Object} Validated and sanitized daily advisor response.
 */
function validateAndSanitizeAdvisorResponse(rawAiResponse, candidateTasks = []) {
  // 1. Schema Validation
  const { error, value } = dailyAdvisorResponseSchema.validate(rawAiResponse, {
    stripUnknown: true,
    abortEarly: false
  });

  if (error) {
    console.error('❌ AI Daily Advisor Output Schema Validation Failed:', error.details);
    throw ApiError.internal(`AI response schema validation failed: ${error.message}`);
  }

  // 2. Validate returned IDs against candidate tasks
  const candidateMap = new Map(candidateTasks.map(t => [t.id.toString(), t]));

  const validRecommendedTasks = [];
  const seenTaskIds = new Set();

  for (const item of value.recommendedTasks) {
    const candidate = candidateMap.get(item.subTaskId);

    // Filter out non-existent tasks or completed tasks or duplicates
    if (candidate && candidate.status !== 'Completed' && !seenTaskIds.has(item.subTaskId)) {
      seenTaskIds.add(item.subTaskId);
      validRecommendedTasks.push({
        subTaskId: item.subTaskId,
        title: candidate.title,
        reason: item.reason,
        suggestedOrder: item.suggestedOrder,
        estimatedMinutes: item.estimatedMinutes || candidate.estimateMin || 0
      });
    }
  }

  // Re-order by suggestedOrder
  validRecommendedTasks.sort((a, b) => a.suggestedOrder - b.suggestedOrder);

  return {
    summary: value.summary,
    recommendedTasks: validRecommendedTasks,
    capacity: value.capacity,
    warnings: value.warnings,
    insights: value.insights
  };
}

module.exports = {
  dailyAdvisorResponseSchema,
  validateAndSanitizeAdvisorResponse
};
