import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { colors } from '../constants/colors'
import { PREDEFINED_SKILLS, LEVELS, LevelKey } from '../constants/skillTopics'

type Props = {
  navigation: NativeStackNavigationProp<any>
}

const BACKEND_URL = 'http://10.0.2.2:3000'

export default function CreatePlanScreen({ navigation }: Props) {
  const [type, setType] = useState<'skill' | 'habit' | 'custom'>('skill')
  const [wizardStep, setWizardStep] = useState<1 | 2>(1)

  // Step 1
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null)
  const [customTitle, setCustomTitle] = useState('')

  // Step 2
  const [knownTopics, setKnownTopics] = useState<Set<string>>(new Set())
  const [selectedLevel, setSelectedLevel] = useState<LevelKey | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const title = selectedSkill ?? customTitle.trim()
  const skillData = selectedSkill
    ? PREDEFINED_SKILLS.find(s => s.label === selectedSkill) ?? null
    : null
  const isPredefined = !!skillData

  function pickSkill(label: string) {
    setSelectedSkill(label)
    setCustomTitle('')
    setKnownTopics(new Set())
    setSelectedLevel(null)
  }

  function onCustomInput(text: string) {
    setCustomTitle(text)
    setSelectedSkill(null)
    setKnownTopics(new Set())
    setSelectedLevel(null)
  }

  function toggleTopic(topic: string) {
    setKnownTopics(prev => {
      const next = new Set(prev)
      next.has(topic) ? next.delete(topic) : next.add(topic)
      return next
    })
  }

  function goNext() {
    if (!title) {
      Alert.alert('Pick a skill or type your own first')
      return
    }
    setWizardStep(2)
  }

  async function generate() {
    if (!title) return
    if (!isPredefined && !selectedLevel) {
      Alert.alert('Pick your current level to continue')
      return
    }

    setIsSubmitting(true)
    setStatusMessage('Setting up your roadmap…')

    try {
      const payload: Record<string, unknown> = {
        type,
        title,
        steps_count: 20,
      }

      if (type === 'skill') {
        if (isPredefined) {
          if (knownTopics.size > 0) {
            payload.knows = Array.from(knownTopics)
          }
          const remaining = (skillData?.subtopics ?? []).filter(t => !knownTopics.has(t))
          if (remaining.length > 0) {
            payload.wants = remaining
          }
        } else if (selectedLevel) {
          payload.knows = [`Current level: ${selectedLevel}`]
        }
      }

      if (type === 'custom') {
        payload.custom_text = title
      }

      const res = await fetch(`${BACKEND_URL}/api/roadmap/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) throw new Error(await res.text())

      setStatusMessage('✅ Generating your personalised roadmap…')
      setTimeout(() => {
        setIsSubmitting(false)
        navigation.replace('Home')
      }, 1600)
    } catch (err) {
      setStatusMessage('')
      setIsSubmitting(false)
      Alert.alert('Error', (err as Error).message)
    }
  }

  // ─── Step 1 ───────────────────────────────────────────────────────────────

  if (wizardStep === 1) {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>New Roadmap</Text>

        {/* Type tabs */}
        <View style={styles.typeRow}>
          {(['skill', 'habit', 'custom'] as const).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.typeBtn, type === t && styles.typeBtnActive]}
              onPress={() => {
                setType(t)
                setSelectedSkill(null)
                setCustomTitle('')
              }}
            >
              <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
                {t === 'skill' ? '🧠 Skill' : t === 'habit' ? '🔥 Habit' : '✨ Custom'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* SKILL */}
        {type === 'skill' && (
          <>
            <Text style={styles.sectionLabel}>Popular skills</Text>
            <View style={styles.bubblesWrap}>
              {PREDEFINED_SKILLS.map(skill => {
                const active = selectedSkill === skill.label
                return (
                  <TouchableOpacity
                    key={skill.label}
                    style={[styles.bubble, active && styles.bubbleActive]}
                    onPress={() => pickSkill(skill.label)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.bubbleText, active && styles.bubbleTextActive]}>
                      {skill.emoji} {skill.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Or type your own</Text>
            <TextInput
              style={[
                styles.input,
                !selectedSkill && customTitle.length > 0 && styles.inputActive,
              ]}
              placeholder="e.g. Machine Learning, Guitar, Chess…"
              placeholderTextColor={colors.textSecondary}
              value={selectedSkill ? '' : customTitle}
              onChangeText={onCustomInput}
            />
          </>
        )}

        {/* HABIT */}
        {type === 'habit' && (
          <>
            <Text style={styles.sectionLabel}>What habit do you want to build?</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Morning run, Daily reading, Meditation…"
              placeholderTextColor={colors.textSecondary}
              value={customTitle}
              onChangeText={setCustomTitle}
            />
          </>
        )}

        {/* CUSTOM */}
        {type === 'custom' && (
          <>
            <Text style={styles.sectionLabel}>Describe your goal</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g. Prepare for a job interview, build a side project…"
              placeholderTextColor={colors.textSecondary}
              value={customTitle}
              onChangeText={setCustomTitle}
              multiline
              numberOfLines={4}
            />
          </>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, !title && styles.primaryBtnDisabled]}
          onPress={type === 'skill' ? goNext : generate}
          disabled={!title || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {type === 'skill' ? 'Next →' : 'Generate roadmap'}
            </Text>
          )}
        </TouchableOpacity>

        {!!statusMessage && (
          <View style={styles.statusBox}>
            <Text style={styles.statusText}>{statusMessage}</Text>
          </View>
        )}
      </ScrollView>
    )
  }

  // ─── Step 2 ───────────────────────────────────────────────────────────────

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity
        style={styles.backLink}
        onPress={() => setWizardStep(1)}
        disabled={isSubmitting}
      >
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.step2Header}>
        <Text style={styles.step2Skill}>{title}</Text>
        <Text style={styles.heading}>What do you already know?</Text>
        <Text style={styles.hint}>
          Tap everything you're familiar with — we'll skip those and build on top.
        </Text>
      </View>

      {isPredefined && skillData ? (
        /* ── Predefined skill: topic bubbles ── */
        <>
          <View style={styles.bubbleActions}>
            <TouchableOpacity
              onPress={() => setKnownTopics(new Set(skillData.subtopics))}
              style={styles.selectAllBtn}
            >
              <Text style={styles.selectAllText}>Select all</Text>
            </TouchableOpacity>
            {knownTopics.size > 0 && (
              <TouchableOpacity
                onPress={() => setKnownTopics(new Set())}
                style={styles.clearBtn}
              >
                <Text style={styles.clearBtnText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.bubblesWrap}>
            {skillData.subtopics.map(topic => {
              const active = knownTopics.has(topic)
              return (
                <TouchableOpacity
                  key={topic}
                  style={[styles.bubble, active && styles.bubbleActive]}
                  onPress={() => toggleTopic(topic)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.bubbleText, active && styles.bubbleTextActive]}>
                    {active ? '✓ ' : ''}{topic}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {knownTopics.size === 0 && (
            <Text style={styles.beginnerNote}>
              Nothing selected → roadmap starts from scratch
            </Text>
          )}

          {knownTopics.size > 0 && (
            <Text style={styles.beginnerNote}>
              {knownTopics.size} topic{knownTopics.size !== 1 ? 's' : ''} known ·{' '}
              {skillData.subtopics.length - knownTopics.size} remaining to learn
            </Text>
          )}
        </>
      ) : (
        /* ── Custom skill: level cards ── */
        <View style={styles.levelGrid}>
          {LEVELS.map(l => (
            <TouchableOpacity
              key={l.key}
              style={[styles.levelCard, selectedLevel === l.key && styles.levelCardActive]}
              onPress={() => setSelectedLevel(l.key)}
              activeOpacity={0.75}
            >
              <View style={styles.levelCardLeft}>
                <Text style={[
                  styles.levelCardTitle,
                  selectedLevel === l.key && styles.levelCardTitleActive,
                ]}>
                  {l.label}
                </Text>
                <Text style={styles.levelCardDesc}>{l.desc}</Text>
              </View>
              {selectedLevel === l.key && (
                <View style={styles.levelCardCheck}>
                  <Text style={styles.levelCardCheckText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.primaryBtn,
          styles.primaryBtnSpaced,
          (isSubmitting || (!isPredefined && !selectedLevel)) && styles.primaryBtnDisabled,
        ]}
        onPress={generate}
        disabled={isSubmitting || (!isPredefined && !selectedLevel)}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryBtnText}>Generate roadmap</Text>
        )}
      </TouchableOpacity>

      {!!statusMessage && (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 40,
  },
  backLink: {
    marginBottom: 16,
  },
  backText: {
    color: colors.primary,
    fontSize: 16,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 20,
  },

  // Type tabs
  typeRow: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    backgroundColor: colors.card,
  },
  typeBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeBtnText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  typeBtnTextActive: {
    color: '#fff',
  },

  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },

  // Input
  input: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 13,
    marginBottom: 20,
    color: colors.text,
    fontSize: 15,
  },
  inputActive: {
    borderColor: colors.primary,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },

  // Primary button
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnSpaced: {
    marginTop: 24,
  },
  primaryBtnDisabled: {
    opacity: 0.45,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  // Status
  statusBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
  },
  statusText: {
    color: colors.primary,
    textAlign: 'center',
    fontWeight: '500',
  },

  // ── Step 2 ──────────────────────────────

  step2Header: {
    marginBottom: 20,
  },
  step2Skill: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  hint: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: 4,
  },

  // Bubble controls
  bubbleActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  selectAllBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
  },
  selectAllText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
  clearBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearBtnText: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },

  // Bubbles
  bubblesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bubble: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
  },
  bubbleActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  bubbleText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  bubbleTextActive: {
    color: '#fff',
    fontWeight: '600',
  },

  beginnerNote: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },

  // Level cards
  levelGrid: {
    gap: 10,
  },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
  },
  levelCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  levelCardLeft: {
    flex: 1,
  },
  levelCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  levelCardTitleActive: {
    color: colors.primary,
  },
  levelCardDesc: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  levelCardCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  levelCardCheckText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
})
