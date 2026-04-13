import dotenv from 'dotenv'
dotenv.config()

import { tavily } from '@tavily/core'

const client = tavily({ apiKey: process.env.TAVILY_API_KEY! })

async function testSearch() {
  console.log('🔍 Ищем ресурсы для Frontend роадмапа...\n')

  const queries = [
    'CSS Flexbox tutorial beginner 2024',
    'JavaScript DOM manipulation tutorial',
    'React hooks tutorial for beginners',
    'TypeScript basics tutorial 2024',
    'Git basics for developers tutorial',
  ]

  for (let i = 0; i < queries.length; i++) {
    const query = queries[i]
    console.log(`📌 Шаг ${i + 1}: ${query}`)

    const result = await client.search(query, {
      maxResults: 2,
      includeAnswer: true,
      searchDepth: 'basic',
    })

    if (result.answer) {
      console.log(`💡 Резюме: ${result.answer.slice(0, 150)}...`)
    }

    result.results.forEach((r, idx) => {
      console.log(`   🔗 ${idx + 1}. ${r.title}`)
      console.log(`      ${r.url}`)
    })

    console.log()
  }
}

testSearch().catch(console.error)