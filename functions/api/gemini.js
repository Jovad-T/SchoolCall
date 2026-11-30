export async function onRequestPost(context) {
  const { request, env } = context;
  const corsHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  try {
    const body = await request.json();
    const { contents, responseSchema, jsonMode = true, model, customApiKey } = body || {};

    const apiKey = (customApiKey || env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Gemini API 키가 설정되지 않았습니다. 관리자 설정 또는 Cloudflare 환경변수(GEMINI_API_KEY)에 키를 등록해주세요.',
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    let normalizedContents;
    if (typeof contents === 'string') {
      normalizedContents = [{ role: 'user', parts: [{ text: contents }] }];
    } else if (Array.isArray(contents)) {
      if (contents.length > 0 && contents[0] && Array.isArray(contents[0].parts)) {
        normalizedContents = contents;
      } else {
        const parts = contents.map((item) => (typeof item === 'string' ? { text: item } : item));
        normalizedContents = [{ role: 'user', parts }];
      }
    } else if (contents && typeof contents === 'object') {
      normalizedContents = [contents];
    } else {
      return new Response(
        JSON.stringify({ success: false, error: '요청 내용(contents)이 비어 있습니다.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    const generationConfig = { temperature: 0.1 };
    if (jsonMode) {
      generationConfig.responseMimeType = 'application/json';
    }
    if (responseSchema) {
      generationConfig.responseSchema = responseSchema;
    }

    const requestedModel = (model || 'gemini-2.5-flash').trim().replace(/^models\//, '');
    const candidateModels = Array.from(
      new Set([requestedModel, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'])
    );

    let lastError = 'Gemini API 호출에 실패했습니다.';

    for (const m of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: normalizedContents,
          generationConfig,
        }),
      });

      const rawText = await res.text();
      let parsed = null;
      try {
        parsed = rawText ? JSON.parse(rawText) : null;
      } catch (_) {}

      if (res.ok && parsed) {
        const parts = parsed.candidates?.[0]?.content?.parts || [];
        const text = parts.map((p) => p.text || '').join('').trim();
        if (text) {
          return new Response(
            JSON.stringify({ success: true, text, model: m }),
            { status: 200, headers: corsHeaders }
          );
        }
        lastError = 'Gemini 응답 텍스트가 비어 있습니다.';
        continue;
      }

      const errMsg = parsed?.error?.message || rawText || `HTTP ${res.status}`;
      lastError = `[${m}] ${errMsg}`;

      if (res.status === 404 || res.status === 429 || res.status === 503 || /not found|not supported/i.test(errMsg)) {
        continue;
      }
      break;
    }

    return new Response(
      JSON.stringify({ success: false, error: lastError }),
      { status: 500, headers: corsHeaders }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message || '서버 내부 오류가 발생했습니다.' }),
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
