const asyncWrapper = require('../utils/asyncWrapper');
const { buildDailyAdvisorContext } = require('../services/aiContextBuilder');
const aiService = require('../services/aiService');
const { validateAndSanitizeAdvisorResponse } = require('../validators/ai.validator');

/**
 * @desc    Get AI Daily Advisor Recommendations
 * @route   POST /api/v1/ai/daily-advisor
 * @access  Private
 */
const getDailyAdvisor = asyncWrapper(async (req, res) => {
  const userId = req.user._id || req.user.id;
  const dateStr = req.body?.date || req.query?.date;

  // 1. Build compact AI context
  const context = await buildDailyAdvisorContext(userId, dateStr);

  // 2. Short-circuit if no candidate tasks exist
  if (!context.tasks || context.tasks.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        summary: "You currently have no planned tasks or high-priority items pending for today.",
        recommendedTasks: [],
        capacity: context.capacity,
        warnings: ["No tasks found in plan or backlog for today."],
        insights: ["Great time to plan your upcoming goals or add new subtasks!"],
        _meta: {
          model: 'n/a',
          promptSent: 'No candidate tasks found for today. Prompt was not sent.',
          usageMetadata: {
            promptTokenCount: 0,
            candidatesTokenCount: 0,
            totalTokenCount: 0
          }
        }
      }
    });
  }

  // 3. Request Gemini AI recommendation
  const { data: rawAiResponse, meta } = await aiService.getDailyAdvisorRecommendation(context);

  // 4. Validate AI output schema and sanitize task IDs
  const sanitizedResponse = validateAndSanitizeAdvisorResponse(rawAiResponse, context.tasks);

  // 5. Return structured response along with metadata
  res.status(200).json({
    success: true,
    data: {
      ...sanitizedResponse,
      _meta: meta
    }
  });
});

module.exports = {
  getDailyAdvisor
};
