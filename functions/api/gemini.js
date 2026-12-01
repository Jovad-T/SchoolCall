let modelCache = { keyHint: '', expiresAt: 0, models: [] };

async function fetchAvailableGeminiModels(apiKey) {
  const keyHint = apiKey.slice(-6);
  if (modelCache.keyHint === keyHint && Date.now() < modelCache.expiresAt && modelCache.models.length > 0) {
    return modelCache.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const list = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter(
        (id) =>
          id.startsWith('gemini-') &&
          !/embedding|imagen|veo|tts|audio|live|aqa|robotics|computer-use|image-generation|image-preview|exp-image/i.test(
            id
          )
      );

    const score = (id) => {
      let s = 0;
      if (/flash/i.test(id)) s += 100;
      if (/lite/i.test(id)) s -= 5;
      if (/pro/i.test(id)) s += 30;
      if (/preview|exp/i.test(id)) s -= 15;
      else s += 20;
      const verMatch = id.match(/gemini-(\d+)(?:\.(\d+))?/);
      if (verMatch) {
        s += parseInt(verMatch[1], 10) * 10 + parseInt(verMatch[2] || '0', 10);
      }
      return s;
    };

    const sorted = list.sort((a, b) => score(b) - score(a));
    modelCache = { keyHint, expiresAt: Date.now() + 10 * 60 * 1000, models: sorted };
    return sorted;
  } catch (_) {
    return [];
  }
}

function buildGenerationConfig(modelName, jsonMode, responseSchema, fastNoThinking) {
  const cfg = { temperature: 0.1 };
  if (jsonMode) {
    cfg.responseMimeType = 'application/json';
  }
  if (responseSchema) {
    cfg.responseSchema = responseSchema;
  }
  if (fastNoThinking) {
    if (/gemini-2\.5-flash/i.test(modelName)) {
      cfg.thinkingConfig = { thinkingBudget: 0 };
    } else if (/gemini-3.*flash/i.test(modelName)) {
      cfg.thinkingConfig = { thinkingLevel: 'MINIMAL' };
    }
  }
  return cfg;
}

async function callSingleGeminiModel(apiKey, modelName, contents, generationConfig) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents, generationConfig }),
      signal: controller.signal,
    });
    const rawText = await res.text();
    let parsed = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch (_) {}
    return { res, rawText, parsed };
  } finally {
    clearTimeout(timer);
  }
}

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
          error:
            'Gemini API 키가 설정되지 않았습니다. 관리자 설정 또는 Cloudflare 환경변수(GEMINI_API_KEY)에 키를 등록해주세요.',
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

    const requestedModel = (model || '').trim().replace(/^models\//, '');
    const liveModels = await fetchAvailableGeminiModels(apiKey);

    const rawCandidates = [];
    if (requestedModel && (liveModels.length === 0 || liveModels.includes(requestedModel))) {
      rawCandidates.push(requestedModel);
    }
    if (liveModels.length > 0) {
      rawCandidates.push(...liveModels.slice(0, 5));
    } else {
      rawCandidates.push('gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash');
    }

    const candidateModels = Array.from(new Set(rawCandidates)).slice(0, 4);
    const attemptErrors = [];

    for (const m of candidateModels) {
      try {
        let genCfg = buildGenerationConfig(m, jsonMode, responseSchema, true);
        let { res, rawText, parsed } = await callSingleGeminiModel(apiKey, m, normalizedContents, genCfg);

        if (!res.ok && res.status === 400 && /thinking/i.test(parsed?.error?.message || rawText)) {
          genCfg = buildGenerationConfig(m, jsonMode, responseSchema, false);
          ({ res, rawText, parsed } = await callSingleGeminiModel(apiKey, m, normalizedContents, genCfg));
        }

        if (res.ok && parsed) {
          const parts = parsed.candidates?.[0]?.content?.parts || [];
          const text = parts.map((p) => p.text || '').join('').trim();
          if (text) {
            return new Response(
              JSON.stringify({ success: true, text, model: m }),
              { status: 200, headers: corsHeaders }
            );
          }
          attemptErrors.push(`[${m}] 빈 응답`);
          continue;
        }

        const errMsg = parsed?.error?.message || rawText || `HTTP ${res.status}`;
        attemptErrors.push(`[${m}] (${res.status}) ${errMsg}`);

        if (res.status === 401 || res.status === 403) break;
        if (
          res.status === 404 ||
          res.status === 429 ||
          res.status === 503 ||
          /not found|not supported|quota|overloaded/i.test(errMsg)
        ) {
          continue;
        }
        break;
      } catch (e) {
        attemptErrors.push(`[${m}] ${e?.name === 'AbortError' ? '응답 시간 초과(28초)' : (e?.message || '요청 오류')}`);
        continue;
      }
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: attemptErrors.join(' | ') || 'Gemini API 호출에 실패했습니다.',
      }),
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
