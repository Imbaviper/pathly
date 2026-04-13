import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from 'react-native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { supabase } from '../lib/supabase'
import { colors } from '../constants/colors'

type Roadmap = {
  id: string
  title: string
  type: 'skill' | 'habit' | 'custom'
  steps_count: number | null
  created_at: string
}

type StepProgress = {
  roadmap_id: string
  is_completed: boolean
}

type Props = {
  navigation: NativeStackNavigationProp<any>
}

const TYPE_LABELS = {
  skill: { label: 'Skill', emoji: '🧠' },
  habit: { label: 'Habit', emoji: '🔥' },
  custom: { label: 'Custom', emoji: '✨' },
}

export default function HomeScreen({ navigation }: Props) {
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([])
  const [progressMap, setProgressMap] = useState<Record<string, { completed: number; total: number }>>({})
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  async function fetchRoadmaps() {
    const { data, error } = await supabase
      .from('roadmaps')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data && data.length > 0) {
      setRoadmaps(data)

      const ids = data.map((r: Roadmap) => r.id)
      const { data: stepsData } = await supabase
        .from('steps')
        .select('roadmap_id, is_completed')
        .in('roadmap_id', ids)

      if (stepsData) {
        const map: Record<string, { completed: number; total: number }> = {}
        for (const id of ids) {
          const roadmapSteps = (stepsData as StepProgress[]).filter(s => s.roadmap_id === id)
          map[id] = {
            completed: roadmapSteps.filter(s => s.is_completed).length,
            total: roadmapSteps.length,
          }
        }
        setProgressMap(map)
      }
    } else if (!error) {
      setRoadmaps([])
    }

    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => {
    fetchRoadmaps()
    const unsubscribe = navigation.addListener('focus', fetchRoadmaps)
    return unsubscribe
  }, [navigation])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchRoadmaps()
  }, [])

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Plans</Text>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => supabase.auth.signOut()}
        >
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      {roadmaps.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🗺️</Text>
          <Text style={styles.emptyTitle}>No active plans</Text>
          <Text style={styles.emptySubtitle}>
            Create your first roadmap and start leveling up today
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('CreatePlan')}
          >
            <Text style={styles.createButtonText}>+ Create plan</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={roadmaps}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            }
            renderItem={({ item }) => {
              const typeInfo = TYPE_LABELS[item.type]
              const prog = progressMap[item.id]
              const total = prog?.total ?? 0
              const completed = prog?.completed ?? 0
              const percent = total > 0 ? Math.round((completed / total) * 100) : 0
              const isGenerating = total < (item.steps_count ?? 0)

              return (
                <Pressable
                  style={styles.card}
                  onPress={() => navigation.navigate('Roadmap', { id: item.id })}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeBadgeText}>
                        {typeInfo.emoji} {typeInfo.label}
                      </Text>
                    </View>
                    {percent === 100 && (
                      <View style={styles.doneBadge}>
                        <Text style={styles.doneBadgeText}>✓ Done</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.cardTitle}>{item.title}</Text>

                  {item.type !== 'habit' ? (
                    <>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${percent}%` }]} />
                      </View>
                      <View style={styles.progressRow}>
                        <Text style={styles.progressText}>
                          {completed}/{total} steps
                        </Text>
                        <Text style={[styles.progressText, percent === 100 && styles.progressTextDone]}>
                          {percent}%
                          {isGenerating && total === 0 ? ' · generating…' : ''}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.progressText}>🔄 Habit tracking</Text>
                  )}
                </Pressable>
              )
            }}
          />

          <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('CreatePlan')}
          >
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  logoutBtn: {
    padding: 8,
  },
  logoutText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  createButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  typeBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  typeBadgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  doneBadge: {
    backgroundColor: colors.success + '22',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  doneBadgeText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 14,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  progressTextDone: {
    color: colors.success,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '300',
    marginTop: -2,
  },
})
