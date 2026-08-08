require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function testGemini() {
  const modelsToTest = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-3.6-flash"];
  for (const model of modelsToTest) {
    try {
      console.log(`Testing model: ${model}...`);
      const response = await ai.models.generateContent({
        model: model,
        contents: "Reply with exactly: Gemini API is working!",
      });

      console.log(`✅ ${model} Success:`, response.text?.trim());
      break;
    } catch (error) {
      console.error(`❌ ${model} Error:`, error.message);
    }
  }
}

testGemini();