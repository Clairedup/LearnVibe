const OPENAI_KEY = process.env.OPENAI_API_KEY || null;

// Simple subject list - can be expanded or loaded from DB
const SUBJECTS = [
  'Mathematics', 'English', 'Afrikaans', 'Science', 'Biology', 'Physics', 'Chemistry',
  'Geography', 'History', 'Computer Science', 'Economics', 'Business Studies', 'Life Skills', 'Art', 'Music'
];

function simpleKeywords(text){
  const t = (text || '').toLowerCase();
  const tags = [];
  if (/math|algebra|geometry|calculus|number|sum|subtract|multiply|divide/.test(t)) tags.push('Mathematics');
  if (/geograph|map|continent|country|river|mountain/.test(t)) tags.push('Geography');
  if (/history|war|empire|ancient|colonial/.test(t)) tags.push('History');
  if (/physics|force|energy|motion|velocity|acceleration/.test(t)) tags.push('Physics');
  if (/chemistry|molecule|atom|reaction|periodic/.test(t)) tags.push('Chemistry');
  if (/biology|cell|organism|plant|animal|ecosystem/.test(t)) tags.push('Biology');
  if (/english|grammar|vocabulary|literature|poem|essay/.test(t)) tags.push('English');
  if (/computer|program|code|algorithm|data structure|python|javascript|java/.test(t)) tags.push('Computer Science');
  return Array.from(new Set(tags));
}

async function classify({ title, text }){
  // try using OpenAI classification if available
  if (OPENAI_KEY){
    try{
      const OpenAI = require('openai');
      const client = new OpenAI({ apiKey: OPENAI_KEY });
      const prompt = `Classify the following content's subject and difficulty level. Respond as JSON: {"subject": "...", "confidence": 0.95, "difficulty":"beginner|intermediate|advanced", "tags":["tag1","tag2"]}\n\nContent: ${title}\n\n${text || ''}`;
      const resp = await client.responses.create({ model: 'gpt-4o-mini', input: prompt, max_output_tokens: 200 });
      const out = (resp.output && resp.output[0] && resp.output[0].content && resp.output[0].content[0] && resp.output[0].content[0].text) || '';
      try{
        const parsed = JSON.parse(out);
        return {
          subject: parsed.subject || null,
          confidence: parsed.confidence || 0,
          difficulty: parsed.difficulty || null,
          tags: parsed.tags || []
        };
      }catch(e){ /* fallthrough to heuristic */ }
    }catch(e){ console.warn('OpenAI classification failed', e); }
  }

  // fallback heuristic based on title/text keywords
  const tags = simpleKeywords(title + ' ' + (text||''));
  const subject = tags[0] || 'Uncategorized';
  // estimate difficulty by presence of advanced keywords
  const t = (title + ' ' + (text||'')).toLowerCase();
  let difficulty = 'beginner';
  if (/advanced|complex|proof|theorem|derivative|integral|differential|analysis/.test(t)) difficulty = 'advanced';
  else if (/intermediate|concept|theory|apply|application|problem/.test(t)) difficulty = 'intermediate';

  return { subject, confidence: tags.length ? 0.6 : 0.2, difficulty, tags };
}

module.exports = { classify };
