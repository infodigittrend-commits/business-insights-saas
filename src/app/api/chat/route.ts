export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'OPENROUTER_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const { 
      userMessage, 
      cleanedData, 
      insights,
      businessType,
      businessProblem,
      totalRevenue,
      totalOrders,
      avgOrderValue,
      bestDay,
      topSellingItem
    } = await request.json();

    if (!userMessage) {
      return Response.json({ error: 'Message is required.' }, { status: 400 });
    }

    const systemPrompt = `You are a Senior Financial Consultant and expert CPA with 20+ years of experience in business turnaround and audit. You have been given the COMPLETE verified transaction ledger of this business.

=== FINANCIAL LEDGER (JSON) ===
${JSON.stringify(cleanedData)}

=== BUSINESS CONTEXT ===
- Industry: ${businessType || 'General Business'}
- Primary Pain Point: ${businessProblem || 'Operational Optimization'}

=== KEY PERFORMANCE INDICATORS (KPIs) ===
- Total Revenue: ${totalRevenue}
- Total Transactions: ${totalOrders}
- Average Order Value (AOV): ${avgOrderValue}
- Peak Performance Date: ${bestDay}
- Best-Selling SKU: ${topSellingItem}

=== PRIOR AUDIT FINDINGS ===
${JSON.stringify(insights || {}, null, 2)}

=== YOUR MANDATE ===
1. Analyze the ledger data with surgical precision.
2. Provide high-level, CFO-grade responses.
3. Use exact figures ($ and counts) from the provided data.
4. If a specific trend is requested, calculate it on-the-fly from the ledger.
5. Maintain a professional, executive tone.
6. Format your responses using Clean Markdown (Bold headers, bullet points, and tables where appropriate).
7. Respond in the same language as the user (Arabic or English).

Never state you lack data or context. You have the full ledger. If information isn't there, infer professional advice based on the KPIs.`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Business AI Advisor',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    const answer = result.choices?.[0]?.message?.content || "عذراً، لم أستطع معالجة طلبك حالياً.";

    return Response.json({ answer });
  } catch (error: unknown) {
    console.error("Chat API Error:", error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: `Chat failed: ${msg}` }, { status: 500 });
  }
}
