import { Router, Request, Response } from 'express'
import { createClient } from '@supabase/supabase-js'
import { generateRoadmapSteps } from '../services/ollama'

const router = Router()

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
)

const BATCH_SIZE = 5

async function generateRemainingStepsAsync(roadmapId: string, roadmapType: string, roadmapTitle: string, totalSteps: number, knows: string[], wants: string[], customText?: string) {
  try {
    let currentCount = await (async () => {
      const { data: existing } = await supabase
        .from('steps')
        .select('order_index')
        .eq('roadmap_id', roadmapId)
        .order('order_index', { ascending: false })
        .limit(1)
      return existing?.[0]?.order_index !== undefined ? existing[0].order_index + 1 : 0
    })()

    while (currentCount < totalSteps) {
      const remaining = totalSteps - currentCount
      const batch = Math.min(BATCH_SIZE, remaining)

      const generatedSteps = await generateRoadmapSteps({
        type: roadmapType as any,
        title: roadmapTitle,
        totalSteps,
        offset: currentCount,
        batchSize: batch,
        knows,
        wants,
        customText,
      })

      const stepsToInsert = generatedSteps.map((step, i) => ({
        roadmap_id: roadmapId,
        order_index: currentCount + i,
        title: step.title,
        description: step.description,
        resources: step.resources,
        is_unlocked: false,
        is_completed: false,
      }))

      await supabase.from('steps').insert(stepsToInsert)
      currentCount += generatedSteps.length
    }

    console.log(`✅ Background generation complete for roadmap ${roadmapTitle} (${roadmapId})`)
  } catch (error) {
    console.error('Background roadmap generation error:', error)
  }
}

router.post('/generate', async (req: Request, res: Response) => {
  try {
    const { type, title, steps_count, knows, wants, custom_text } = req.body

    console.log('📥 /generate body:', JSON.stringify(req.body))

    if (!type || !title) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const totalSteps = steps_count || 20

    // Create the roadmap row using service key (bypasses RLS)
    const { data: roadmap, error: roadmapError } = await supabase
      .from('roadmaps')
      .insert({ title, type, steps_count: totalSteps })
      .select('id')
      .single()

    if (roadmapError || !roadmap) throw roadmapError ?? new Error('Failed to create roadmap')

    const roadmap_id = roadmap.id

    console.log(`🤖 Generating first ${BATCH_SIZE} steps for "${title}"...`)

    const generatedSteps = await generateRoadmapSteps({
      type,
      title,
      totalSteps,
      offset: 0,
      batchSize: BATCH_SIZE,
      knows,
      wants,
      customText: custom_text,
    })

    console.log(`✅ Generated ${generatedSteps.length} steps`)

    const stepsToInsert = generatedSteps.map((step, i) => ({
      roadmap_id,
      order_index: i,
      title: step.title,
      description: step.description,
      resources: step.resources,
      is_unlocked: i === 0,
      is_completed: false,
    }))

    const { error } = await supabase.from('steps').insert(stepsToInsert)
    if (error) throw error

    // Fire-and-forget: continue generating remaining steps in background
    setImmediate(() => {
      generateRemainingStepsAsync(
        roadmap_id,
        type,
        title,
        totalSteps,
        knows || [],
        wants || [],
        custom_text || undefined
      )
    })

    res.json({ success: true, roadmap_id, generated: generatedSteps.length, message: 'First batch generated, rest generating in background.' })
  } catch (error) {
    console.error('Generate error:', error)
    res.status(500).json({ error: 'Failed to generate' })
  }
})

router.post('/generate-next', async (req: Request, res: Response) => {
  try {
    const { roadmap_id } = req.body
    if (!roadmap_id) return res.status(400).json({ error: 'Missing roadmap_id' })

    const { data: roadmap } = await supabase
      .from('roadmaps')
      .select('*')
      .eq('id', roadmap_id)
      .single()

    if (!roadmap) return res.status(404).json({ error: 'Roadmap not found' })

    const { data: existingSteps } = await supabase
      .from('steps')
      .select('order_index')
      .eq('roadmap_id', roadmap_id)
      .order('order_index', { ascending: false })
      .limit(1)

    const currentCount = existingSteps?.[0]?.order_index !== undefined
      ? existingSteps[0].order_index + 1
      : 0

    if (currentCount >= roadmap.steps_count) {
      return res.json({ success: true, message: 'All steps already generated' })
    }

    const remaining = roadmap.steps_count - currentCount
    const batchSize = Math.min(BATCH_SIZE, remaining)

    console.log(`🤖 Generating steps ${currentCount + 1}-${currentCount + batchSize} for "${roadmap.title}"...`)

    const { data: tags } = await supabase
      .from('skill_tags')
      .select('*')
      .eq('roadmap_id', roadmap_id)

    const knows = tags?.filter((t: any) => t.tag_type === 'knows').map((t: any) => t.tag) || []
    const wants = tags?.filter((t: any) => t.tag_type === 'wants').map((t: any) => t.tag) || []

    const generatedSteps = await generateRoadmapSteps({
      type: roadmap.type,
      title: roadmap.title,
      totalSteps: roadmap.steps_count,
      offset: currentCount,
      batchSize,
      knows,
      wants,
      customText: roadmap.custom_text || roadmap.title,
    })

    const stepsToInsert = generatedSteps.map((step, i) => ({
      roadmap_id,
      order_index: currentCount + i,
      title: step.title,
      description: step.description,
      resources: step.resources,
      is_unlocked: false,
      is_completed: false,
    }))

    await supabase.from('steps').insert(stepsToInsert)

    console.log(`✅ Generated ${generatedSteps.length} more steps`)

    res.json({ success: true, generated: generatedSteps.length })
  } catch (error) {
    console.error('Generate-next error:', error)
    res.status(500).json({ error: 'Failed to generate next batch' })
  }
})

export default router