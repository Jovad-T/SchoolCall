export async function onRequestPost(context) {
  const { request } = context;
  const corsHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  try {
    const body = await request.json();
    const { provider, apiKey, model, prompt, base64Data, mimeType, jsonMode = true } = body || {};

    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: `${provider || 'AI'} API 키가 입력되지 않았습니다.` }),
        { status: 400, headers: corsHeaders }
      );
    }

    const isPdf = mimeType === 'application/pdf';
    const hasFile = Boolean(base64Data && mimeType);

    if (provider === 'claude') {
      const content = [];
      if (hasFile) {
        content.push({
          type: isPdf ? 'document' : 'image',
          source: { type: 'base64', media_type: mimeType, data: base64Data },
        });
      }
      content.push({ type: 'text', text: prompt });

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          messages: [{ role: 'user', content }],
        }),
      });
      const raw = await res.text();
      let data = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
      if (!res.ok) {
        return new Response(
          JSON.stringify({ success: false, error: data?.error?.message || raw || `Claude HTTP ${res.status}` }),
          { status: res.status, headers: corsHeaders }
        );
      }
      const text = (data.content || []).map((c) => c.text || '').join('').trim();
      return new Response(JSON.stringify({ success: true, text }), { status: 200, headers: corsHeaders });
    }

    if (provider === 'groq' && isPdf) {
      return new Response(
        JSON.stringify({ success: false, error: 'Groq는 PDF 직접 인식을 지원하지 않습니다. AI 공급자를 Gemini로 바꾸거나 이미지(PNG/JPG)로 올려주세요.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    const endpointMap = {
      openrouter: 'https://openrouter.ai/api/v1/chat/completions',
      chatgpt: 'https://api.openai.com/v1/chat/completions',
      groq: 'https://api.groq.com/openai/v1/chat/completions',
    };
    const endpoint = endpointMap[provider];
    if (!endpoint) {
      return new Response(
        JSON.stringify({ success: false, error: `지원하지 않는 AI 공급자입니다: ${provider}` }),
        { status: 400, headers: corsHeaders }
      );
    }

    let finalModel = model;
    if (provider === 'groq' && hasFile && !/vision|llama-4/i.test(finalModel || '')) {
      finalModel = 'meta-llama/llama-4-scout-17b-16e-instruct';
    }

    const userContent = [];
    if (hasFile) {
      if (isPdf) {
        userContent.push({
          type: 'file',
          file: {
            filename: 'meal.pdf',
            file_data: `data:${mimeType};base64,${base64Data}`,
          },
        });
      } else {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${base64Data}` },
        });
      }
    }
    userContent.push({ type: 'text', text: prompt });

    const reqBody = {
      model: finalModel,
      messages: [{ role: 'user', content: hasFile ? userContent : prompt }],
      temperature: 0.1,
    };
    if (jsonMode && !/deepseek-r1|qwq|^o1|^o3/i.test(finalModel || '')) {
      reqBody.response_format = { type: 'json_object' };
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://schoolcall.pages.dev';
      headers['X-Title'] = 'SchoolCall';
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(reqBody),
    });
    const raw = await res.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}

    if (!res.ok) {
      return new Response(
        JSON.stringify({ success: false, error: data?.error?.message || raw || `${provider} HTTP ${res.status}` }),
        { status: res.status, headers: corsHeaders }
      );
    }

    const text = (data.choices?.[0]?.message?.content || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .trim();

    return new Response(JSON.stringify({ success: true, text }), { status: 200, headers: corsHeaders });
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'AI 서버 호출 중 오류가 발생했습니다.' }),
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
