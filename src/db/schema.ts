import { sql } from 'drizzle-orm'
import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import type { AnswerValue, QuestionConfig, QuestionType, Vibe, VibeScores } from '~/lib/types'

export const surveys = sqliteTable('surveys', {
  id: integer('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  adminKey: text('admin_key').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  allowMultiple: integer('allow_multiple', { mode: 'boolean' }).notNull().default(false),
  trinityEnabled: integer('trinity_enabled', { mode: 'boolean' }).notNull().default(true),
  isOpen: integer('is_open', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
})

export const questions = sqliteTable(
  'questions',
  {
    id: integer('id').primaryKey(),
    surveyId: integer('survey_id')
      .notNull()
      .references(() => surveys.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    type: text('type', { enum: ['slider', 'radio', 'checkbox', 'text'] }).$type<QuestionType>().notNull(),
    prompt: text('prompt').notNull(),
    config: text('config', { mode: 'json' }).$type<QuestionConfig>().notNull(),
  },
  (t) => [index('questions_survey').on(t.surveyId, t.position)],
)

export const responses = sqliteTable(
  'responses',
  {
    id: integer('id').primaryKey(),
    surveyId: integer('survey_id')
      .notNull()
      .references(() => surveys.id, { onDelete: 'cascade' }),
    participantId: text('participant_id').notNull(),
    shareId: text('share_id').notNull().unique(),
    name: text('name').notNull().default(''),
    vibe: text('vibe', { enum: ['atzig', 'fotzig', 'mausig'] }).$type<Vibe>(),
    vibeScores: text('vibe_scores', { mode: 'json' }).$type<VibeScores>(),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index('responses_participant').on(t.surveyId, t.participantId)],
)

export const answers = sqliteTable(
  'answers',
  {
    responseId: integer('response_id')
      .notNull()
      .references(() => responses.id, { onDelete: 'cascade' }),
    questionId: integer('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    value: text('value', { mode: 'json' }).$type<AnswerValue>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.responseId, t.questionId] }), index('answers_question').on(t.questionId)],
)
