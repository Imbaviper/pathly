import axios from 'axios'

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434'
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'hf.co/unsloth/Qwen3.5-9B-GGUF:Q4_K_S'

export async function generateRoadmapSteps(params: {
  type: 'skill' | 'habit' | 'custom'
  title: string
  totalSteps: number
  offset: number
  batchSize: number
  knows?: string[]
  wants?: string[]
  customText?: string
}): Promise<{ title: string; description: string; resources: string[] }[]> {
  const { type, title, totalSteps, offset, batchSize, knows = [], wants = [], customText } = params

  const from = offset + 1
  const to = Math.min(offset + batchSize, totalSteps)

  let context = ''
  if (type === 'skill') {
    context = `Навык: "${title}".
${knows.length > 0 ? `Студент уже знает: ${knows.join(', ')}.` : 'Студент начинает с нуля.'}
${wants.length > 0 ? `Хочет научиться: ${wants.join(', ')}.` : ''}`
  } else if (type === 'custom') {
    context = `Цель пользователя: "${customText}".`
  }

  const prompt = `/no_think
Ты опытный ментор. ${context}

Весь роадмап рассчитан на ${totalSteps} шагов от новичка до уверенного уровня.
Сгенерируй шаги с ${from} по ${to} из ${totalSteps}.

Требования:
- Каждый шаг конкретный и actionable (не "изучи основы", а "изучи CSS Flexbox: flex-direction, justify-content, align-items — сделай 3 макета")
- Практическое задание в каждом шаге
- 2 реальные ссылки: документация, YouTube (Traversy Media, Fireship, The Net Ninja), habr.com

Ответь ТОЛЬКО валидным JSON массивом из ${to - offset} элементов:
[
  {
    "title": "Название шага до 70 символов",
    "description": "Что делать, как делать, какой результат. Минимум 3 предложения.",
    "resources": ["https://ссылка1.com", "https://ссылка2.com"]
  }
]

Только JSON, никакого другого текста.`

  try {
    const response = await axios.post(`${OLLAMA_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: {
        temperature: 0.4,
        num_predict: 4000,
      },
    })

    const text: string = response.data.response
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error('JSON not found')

    const steps = JSON.parse(jsonMatch[0])
    if (!Array.isArray(steps)) throw new Error('Not an array')

    return steps.slice(0, batchSize).map((s: any) => ({
      title: String(s.title || 'Шаг'),
      description: String(s.description || ''),
      resources: Array.isArray(s.resources) ? s.resources.map(String) : [],
    }))
  } catch (error) {
    console.error('Ollama error:', error)
    return Array.from({ length: batchSize }, (_, i) => ({
      title: `Шаг ${offset + i + 1}`,
      description: 'Описание генерируется...',
      resources: [],
    }))
  }
}