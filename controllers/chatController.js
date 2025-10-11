const { ChatMessage } = require('../models');
const { sendMessage } = require('../services/chat');

exports.postMessage = async (req, res) => {
  try{
    const userId = req.user ? req.user.id : null;
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Missing text' });

    // store user message
    const userMsg = await ChatMessage.create({ userId, role: 'user', content: text });

    // build conversation snippet (last 8 messages)
    const recent = [{ role: 'system', content: 'You are LearnVibe assistant. Help learners and tutors.' }, { role: 'user', content: text }];

    const responseText = await sendMessage({ userId, messages: recent });

    // store assistant reply
    const assistantMsg = await ChatMessage.create({ userId, role: 'assistant', content: responseText });

    // if the user asked to find a tutor, try to notify matching teachers
    try{
      const txt = (text||'').toLowerCase();
      if (txt.includes('find a tutor') || txt.includes('find tutor') || txt.includes('tutor')){
        // naive subject extraction: look for known subjects
        const { TeacherSubject, Subject } = require('../models');
        const subjects = await Subject.findAll();
        let matchedSubj = null;
        for (const s of subjects){ if (txt.includes(s.name.toLowerCase())) { matchedSubj = s; break; } }
        if (matchedSubj){
          const teachers = await TeacherSubject.findAll({ where: { subjectId: matchedSubj.id }, include: [{ model: require('../models').User }] });
          const { notifyUserById } = require('../services/notification');
          for (const t of teachers){ if (t && t.User) await notifyUserById(t.User.id, 'tutor_request', `A learner is looking for a ${matchedSubj.name} tutor: "${text.substring(0,200)}"`, { subjectId: matchedSubj.id }); }
        }
      }
    }catch(e){ console.warn('Tutor notify failed', e); }

    return res.json({ reply: responseText, assistantMsg, userMsg });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'Internal error' }); }
};
