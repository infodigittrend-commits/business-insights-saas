import { CleanedRow } from '@/lib/dataParser';

export interface InsightItem {
  title: string;
  description: string;
}

export interface NextStepItem {
  action: string;
  reason: string;
}

export interface InsightsResponse {
  problems: InsightItem[];
  opportunities: InsightItem[];
  nextSteps: NextStepItem[];
}

const SYSTEM_PROMPT = `You are a business analyst. 
You will receive cleaned JSON sales or operations data from a business.
Analyze it deeply and return ONLY a valid JSON object with exactly this structure, no markdown, no explanation:
{
  "problems": [
    { "title": "string", "description": "string" }
  ],
  "opportunities": [
    { "title": "string", "description": "string" }
  ],
  "nextSteps": [
    { "action": "string", "reason": "string" }
  ]
}
Be specific and data-driven. Reference actual numbers, item names, and dates from the data. No generic advice.
IMPORTANT: You MUST write the content for the titles, descriptions, actions, and reasons IN ARABIC. Keep the JSON keys in English.`;

function stripMarkdownFences(text: string): string {
  return text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'OPENROUTER_API_KEY is not configured. Add it to your .env.local file.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { data, businessType, businessProblem } = body;

    if (!Array.isArray(data) || data.length === 0) {
      return Response.json({ error: 'No cleaned data provided.' }, { status: 400 });
    }

    const businessContext = `Business Type: ${businessType || 'General'}
Biggest Problem reported by owner: ${businessProblem || 'None specified'}

Focus your analysis on this specific problem.
Tailor all insights, opportunities, and next steps to this type of business.`;

    const userMessage = `Here is the business operations data (${data.length} rows):\n${JSON.stringify(data, null, 2)}\n\nAnalyze this data and return the JSON insights object as instructed.`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Restaurant Insights',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          { role: 'system', content: `${businessContext}\n\n${SYSTEM_PROMPT}` },
          { role: 'user', content: userMessage }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    const rawText = result.choices?.[0]?.message?.content || "";
    
    const cleaned = stripMarkdownFences(rawText);

    let insights: InsightsResponse;
    try {
      insights = JSON.parse(cleaned);
    } catch {
      return Response.json(
        {
          error: `Failed to parse OpenRouter response as JSON. Raw response: ${rawText.slice(0, 500)}`,
        },
        { status: 500 }
      );
    }

    // Validate structure
    if (!insights.problems || !insights.opportunities || !insights.nextSteps) {
      return Response.json(
        { error: 'OpenRouter returned an invalid insights structure.' },
        { status: 500 }
      );
    }

    return Response.json(insights);
  } catch (error: unknown) {
    console.error("OpenRouter API Error details:", error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: `Analysis failed: ${msg}` }, { status: 500 });
  }
}
