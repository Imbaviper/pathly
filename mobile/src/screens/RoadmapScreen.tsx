import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { supabase } from '../lib/supabase'
import { colors } from '../constants/colors'

type Step = {
  id: string
  roadmap_id: string
  order_index: number
  title: string
  description: string
  resources: string[]
  is_unlocked: boolean
  is_completed: boolean
  completed_at: string | null
}

type Roadmap = {
  id: string
  title: string
  type: 'skill' | 'habit' | 'custom'
  steps_count: number
}

type Props = {
  navigation: NativeStackNavigationProp<any>
  route: RouteProp<any>
}

const BACKEND_URL = 'http://10.0.2.2:3000'
const TRIGGER_AT = 2

export default function RoadmapScreen({ navigation, route }: Props) {
  const { id } = route.params as { id: string }
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showPrevious, setShowPrevious] = useState(false)
  const [generatingNext, setGeneratingNext] = useState(false)

  async function fetchData() {
    const [{ data: roadmapData }, { data: stepsData }] = await Promise.all([
      supabase.from('roadmaps').select('*').eq('id', id).single(),
      supabase.from('steps').select('*').eq('roadmap_id', id).order('order_index'),
    ])
    if (roadmapData) setRoadmap(roadmapData)
    if (stepsData) setSteps(stepsData)
    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => { fetchData() }, [id])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchData()
  }, [id])

  async function completeStep(step: Step) {
    Alert.alert(
      'Отметить выполненным?',
      `"${step.title}"`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Выполнено ✓',
          onPress: async () => {
            await supabase
              .from('steps')
              .update({ is_completed: true, completed_at: new Date().toISOString() })
              .eq('id', step.id)

            const nextStep = steps.find(s => s.order_index === step.order_index + 1)
            if (nextStep) {
              await supabase
                .from('steps')
                .update({ is_unlocked: true })
                .eq('id', nextStep.id)
            }

            // Считаем оставшиеся незавершённые шаги
            const uncompletedGenerated = steps.filter(
              s => !s.is_completed && s.id !== step.id
            ).length

            const totalSteps = roadmap?.steps_count || 0

            // Если мало шагов осталось и есть ещё негенерированные — генерируем следующую порцию
            if (uncompletedGenerated <= TRIGGER_AT && steps.length < totalSteps) {
              console.log('🔄 Triggering next batch generation...')
              setGeneratingNext(true)
              fetch(`${BACKEND_URL}/api/roadmap/generate-next`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roadmap_id: id }),
              })
                .then(() => {
                  fetchData()
                  setGeneratingNext(false)
                })
                .catch(e => {
                  console.error(e)
                  setGeneratingNext(false)
                })
            }

            setShowPrevious(false)
            fetchData()
          },
        },
      ]
    )
  }

  function getProgressPercent() {
    if (!roadmap || roadmap.steps_count === 0) return 0
    return Math.round((steps.filter(s => s.is_completed).length / roadmap.steps_count) * 100)
  }

  function getResourceLabel(url: string) {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return '▶️ YouTube'
    if (url.includes('mdn')) return '📖 MDN'
    if (url.includes('habr')) return '📝 Habr'
    if (url.includes('github')) return '💻 GitHub'
    if (url.includes('medium')) return '📝 Medium'
    return '🔗 Ресурс'
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    )
  }

  const completedSteps = steps.filter(s => s.is_completed)
  const currentStep = steps.find(s => s.is_unlocked && !s.is_completed)
  const progress = getProgressPercent()
  const isFinished = completedSteps.length === roadmap?.steps_count

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            Alert.alert('Удалить роадмап?', 'Это действие нельзя отменить', [
              { text: 'Отмена', style: 'cancel' },
              {
                text: 'Удалить',
                style: 'destructive',
                onPress: async () => {
                  await supabase.from('roadmaps').delete().eq('id', id)
                  navigation.replace('Home')
                },
              },
            ])
          }
        >
          <Text style={styles.deleteText}>Удалить</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <Text style={styles.roadmapTitle}>{roadmap?.title}</Text>

        {/* Прогресс */}
        <View style={styles.progressSection}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {completedSteps.length} из {roadmap?.steps_count} шагов
            </Text>
            <Text style={styles.progressPercent}>{progress}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        {isFinished && (
          <View style={styles.completedBanner}>
            <Text style={styles.completedBannerText}>🎉 Роадмап завершён!</Text>
          </View>
        )}

        {/* Текущий шаг */}
        {currentStep && (
          <View style={styles.currentStepSection}>
            <Text style={styles.sectionLabel}>ТЕКУЩИЙ ШАГ</Text>
            <View style={styles.currentCard}>
              <View style={styles.currentCardHeader}>
                <View style={styles.currentBadge}>
                  <Text style={styles.currentBadgeText}>
                    Шаг {currentStep.order_index + 1} из {roadmap?.steps_count}
                  </Text>
                </View>
              </View>

              <Text style={styles.currentTitle}>{currentStep.title}</Text>
              <Text style={styles.currentDescription}>{currentStep.description}</Text>

              {currentStep.resources && currentStep.resources.length > 0 && (
                <View style={styles.resourcesSection}>
                  <Text style={styles.resourcesLabel}>Полезные ресурсы:</Text>
                  {currentStep.resources.map((url, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.resourceLink}
                      onPress={() => Linking.openURL(url)}
                    >
                      <Text style={styles.resourceLinkText}>
                        {getResourceLabel(url)}  {url.length > 45 ? url.slice(0, 45) + '...' : url}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.completeBtn}
                onPress={() => completeStep(currentStep)}
              >
                <Text style={styles.completeBtnText}>Отметить выполненным ✓</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Индикатор фоновой генерации */}
        {generatingNext && (
          <View style={styles.generatingBanner}>
            <ActivityIndicator color={colors.primary} size="small" />
            <Text style={styles.generatingText}>AI генерирует следующие шаги...</Text>
          </View>
        )}

        {/* Предыдущие шаги */}
        {completedSteps.length > 0 && (
          <View style={styles.previousSection}>
            <TouchableOpacity
              style={styles.previousToggle}
              onPress={() => setShowPrevious(!showPrevious)}
            >
              <Text style={styles.previousToggleText}>
                {showPrevious ? '▼' : '▶'} Предыдущие шаги ({completedSteps.length})
              </Text>
            </TouchableOpacity>

            {showPrevious && (
              <View style={styles.previousList}>
                {[...completedSteps].reverse().map((step) => (
                  <View key={step.id} style={styles.completedCard}>
                    <View style={styles.completedDot}>
                      <Text style={styles.completedDotIcon}>✓</Text>
                    </View>
                    <View style={styles.completedInfo}>
                      <Text style={styles.completedStepNum}>Шаг {step.order_index + 1}</Text>
                      <Text style={styles.completedTitle}>{step.title}</Text>
                      {step.completed_at && (
                        <Text style={styles.completedDate}>
                          {new Date(step.completed_at).toLocaleDateString('ru-RU')}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Оставшиеся заблокированные */}
        {steps.filter(s => !s.is_unlocked).length > 0 && !generatingNext && (
          <View style={styles.lockedSection}>
            <Text style={styles.lockedLabel}>
              🔒 Ещё {(roadmap?.steps_count || 0) - steps.length} шагов будет открыто по мере прохождения
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 8,
  },
  backText: { color: colors.primary, fontSize: 16 },
  deleteText: { color: colors.error, fontSize: 14 },
  scrollContent: { padding: 24, paddingBottom: 48 },
  roadmapTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 20,
  },
  progressSection: { marginBottom: 20 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 14, color: colors.textSecondary },
  progressPercent: { fontSize: 14, fontWeight: '700', color: colors.primary },
  progressBar: { height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  completedBanner: {
    backgroundColor: colors.success,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  completedBannerText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  currentStepSection: { marginBottom: 24 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  currentCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  currentCardHeader: { flexDirection: 'row', marginBottom: 12 },
  currentBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  currentBadgeText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  currentTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
    lineHeight: 24,
  },
  currentDescription: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: 16,
  },
  resourcesSection: { marginBottom: 16 },
  resourcesLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  resourceLink: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  resourceLinkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '500',
  },
  completeBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  completeBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  generatingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  generatingText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '500',
  },
  previousSection: { marginBottom: 16 },
  previousToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previousToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  previousList: { marginTop: 8 },
  completedCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.success + '44',
    flexDirection: 'row',
    alignItems: 'center',
  },
  completedDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  completedDotIcon: { color: '#fff', fontSize: 13, fontWeight: '700' },
  completedInfo: { flex: 1 },
  completedStepNum: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  completedTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 2 },
  completedDate: { fontSize: 11, color: colors.success, marginTop: 2 },
  lockedSection: {
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockedLabel: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
})