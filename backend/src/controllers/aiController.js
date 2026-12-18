const breakdownGoal = async (req, res) => {
  try {
    const goal = typeof req.body.goal === 'string' ? req.body.goal.trim() : '';

    if (!goal) {
      return res.status(400).json({ message: 'Please enter a project goal.' });
    }
    if (goal.length > 2000) {
      return res.status(400).json({ message: 'Goal must be 2,000 characters or fewer.' });
    }
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ message: 'AI task generation is not configured on the server.' });
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          {
            role: 'system',
            content: 'You are a project manager. Return only a valid JSON array. Do not use markdown.',
          },
          {
            role: 'user',
            content: `Break down this goal into exactly 5 actionable software development tasks. Return a JSON array of objects with title (string), description (string), and priority (low, medium, or high). Goal: ${goal}`,
          },
        ],
        temperature: 0.4,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Groq API error:', data?.error?.message || response.status);
      return res.status(502).json({ message: 'The AI service could not generate tasks. Please try again.' });
    }

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return res.status(502).json({ message: 'The AI service returned an empty response.' });
    }

    const cleaned = content.replace(/```(?:json)?/gi, '').trim();
    const jsonText = cleaned.slice(cleaned.indexOf('['), cleaned.lastIndexOf(']') + 1);
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed) || parsed.length !== 5) {
      return res.status(502).json({ message: 'The AI service returned an invalid task list. Please try again.' });
    }

    const tasks = parsed.map((task) => ({
      title: String(task.title || '').trim().slice(0, 120),
      description: String(task.description || '').trim().slice(0, 1000),
      priority: ['low', 'medium', 'high'].includes(String(task.priority).toLowerCase())
        ? String(task.priority).toLowerCase()
        : 'medium',
    })).filter((task) => task.title);

    if (tasks.length !== 5) {
      return res.status(502).json({ message: 'The AI service returned incomplete tasks. Please try again.' });
    }

    return res.json({ tasks });
  } catch (error) {
    console.error('AI breakdown failed:', error.message);
    return res.status(502).json({ message: 'Unable to generate tasks right now. Please try again.' });
  }
};

module.exports = { breakdownGoal };
