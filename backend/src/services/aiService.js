const { GoogleGenAI } = require('@google/genai');
const ApiError = require('../utils/apiError');

/**
 * AI Service for Gemini integration in Personal Execution System backend.
 * Uses process.env.GEMINI_API_KEY strictly on the server side.
 */
class AIService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    if (!this.apiKey) {
      console.warn('⚠️ WARNING: GEMINI_API_KEY environment variable is not set.');
    }
    this.client = new GoogleGenAI({ apiKey: this.apiKey || '' });
    this.modelName = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
  }

  /**
   * Generates Daily Advisor recommendations based on user context.
   *
   * @param {Object} context - Compact context payload built by aiContextBuilder.
   * @returns {Promise<Object>} Structured daily advisor output along with prompt and token usage metadata.
   */
  async getDailyAdvisorRecommendation(context) {
    if (!this.apiKey) {
      throw ApiError.internal('Gemini API key is not configured on the server');
    }

    const fullPrompt = `
SYSTEM INSTRUCTIONS:
You are an elite productivity advisor in a Personal Execution System.
Your job is to answer: "Given my goals, available time, planned tasks, deadlines, priorities, and historical work performance, what should I work on today, and why?"

RULES:
1. ADVISORY ONLY: Recommend tasks and order. Never alter database tasks or plans directly.
2. CAPACITY AWARENESS: Compare availableMinutes vs plannedMinutes. Identify overplanning clearly.
3. HISTORICAL ACCURACY: Consider historical estimate accuracy (e.g. if multiplier is > 1.0, user takes longer than estimated). Apply this when evaluating capacity.
4. HIGH IMPACT & DEADLINES: Prioritize Critical/High priority items, impending deadlines, and next actions.
5. NO COMPLETED TASKS: Never recommend tasks with status "Completed".
6. JSON OUTPUT ONLY: You MUST respond ONLY with valid JSON matching the specified JSON schema. Do not include markdown code blocks or text outside the JSON.

REQUIRED JSON RESPONSE SCHEMA:
{
  "summary": "Strategic overview of today's recommended execution plan.",
  "recommendedTasks": [
    {
      "subTaskId": "Exact string ID of task from candidate list",
      "reason": "Specific rationale for why this task is recommended in this order",
      "suggestedOrder": 1,
      "estimatedMinutes": 45
    }
  ],
  "capacity": {
    "availableMinutes": 480,
    "plannedMinutes": 350,
    "overCapacity": false
  },
  "warnings": [
    "Warning text if over capacity or missing critical deadlines"
  ],
  "insights": [
    "Observation based on historical performance or work patterns"
  ]
}

USER CONTEXT FOR DATE (${context.targetDate}):

Capacity & Time:
- Available Minutes: ${context.capacity.availableMinutes} (${(context.capacity.availableMinutes / 60).toFixed(1)} hours)
- Planned Minutes: ${context.capacity.plannedMinutes} (${(context.capacity.plannedMinutes / 60).toFixed(1)} hours)
- Over Capacity: ${context.capacity.overCapacity}

Historical Work Patterns (Past 14 Days):
- Productive sessions completed: ${context.historicalPerformance.past14DaysProductiveSessionsCount}
- Avg productive minutes/day: ${context.historicalPerformance.averageProductiveMinutesPerDay}
- Estimate accuracy multiplier: ${context.historicalPerformance.estimateAccuracyMultiplier}
- Note: ${context.historicalPerformance.performanceNote}

Candidate Tasks:
${JSON.stringify(context.tasks, null, 2)}

Produce the structured JSON response now:
`.trim();

    try {
      const response = await this.client.models.generateContent({
        model: this.modelName,
        contents: fullPrompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const responseText = response.text?.trim() || '';

      // Clean potential markdown wrapping if returned
      const cleanedJsonText = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsedData = JSON.parse(cleanedJsonText);
      
      const usageMetadata = response.usageMetadata || {
        promptTokenCount: 0,
        candidatesTokenCount: 0,
        totalTokenCount: 0
      };

      return {
        data: parsedData,
        meta: {
          model: this.modelName,
          promptSent: fullPrompt,
          usageMetadata
        }
      };
    } catch (error) {
      console.error('❌ Gemini Daily Advisor API Error:', error.message);
      if (error instanceof SyntaxError) {
        throw ApiError.internal('AI model returned an invalid JSON payload');
      }
      throw ApiError.internal(`AI Service Error: ${error.message}`);
    }
  }
}

module.exports = new AIService();
