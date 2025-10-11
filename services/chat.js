const OPENAI_KEY = process.env.OPENAI_API_KEY || null;

async function sendMessage({ userId = null, messages = [] }){
  // messages: [{role: 'user'|'assistant'|'system', content: '...'}]
  if (OPENAI_KEY){
    try{
      const OpenAI = require('openai');
      const client = new OpenAI({ apiKey: OPENAI_KEY });
      // use chat completions or responses depending on client lib
      const resp = await client.chat.completions.create({ model: 'gpt-4o-mini', messages, max_tokens: 500 });
      const out = resp.choices && resp.choices[0] && resp.choices[0].message && resp.choices[0].message.content;
      return out || 'Sorry, I could not generate a response.';
    }catch(e){ console.warn('OpenAI chat failed', e); }
  }

  // fallback canned responses
  const last = messages[messages.length-1] || { role: 'user', content: '' };
  const text = (last.content || '').toLowerCase();
  if (text.includes('explain')) return 'Here is a quick explanation: ...';
  if (text.includes('tutor')) return 'You can find tutors under the Tutors page; try searching by subject and location.';
  if (text.includes('quiz')) return 'I can generate a 5-question quiz for your topic. Tell me which topic and difficulty.';
  return "I'm online but the AI backend isn't configured. Set OPENAI_API_KEY to enable full assistant features.";
}

module.exports = { sendMessage };
