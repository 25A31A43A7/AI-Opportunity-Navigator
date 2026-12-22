import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { ChatMessage, EligibilityRules } from '../lib/types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('citizen'), // 'citizen' | 'admin'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  persona: text('persona').notNull().default('general'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  fullName: text('full_name').notNull().default(''),
  age: integer('age'),
  gender: text('gender').notNull().default(''),
  state: text('state').notNull().default(''),
  district: text('district').notNull().default(''),
  educationLevel: text('education_level').notNull().default(''),
  currentCourse: text('current_course').notNull().default(''),
  academicScore: integer('academic_score'),
  annualIncome: integer('annual_income'),
  occupation: text('occupation').notNull().default(''),
  landAcres: text('land_acres'),
  cropInsured: text('crop_insured').notNull().default('unknown'),
  technicalSkills: jsonb('technical_skills').$type<string[]>().notNull().default([]),
  nonTechnicalSkills: jsonb('non_technical_skills').$type<string[]>().notNull().default([]),
  certifications: jsonb('certifications').$type<string[]>().notNull().default([]),
  workExperience: text('work_experience').notNull().default(''),
  projects: jsonb('projects').$type<string[]>().notNull().default([]),
  careerInterests: jsonb('career_interests').$type<string[]>().notNull().default([]),
  preferredCategories: jsonb('preferred_categories').$type<string[]>().notNull().default([]),
  consentGiven: boolean('consent_given').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameTe: text('name_te'),
  nameHi: text('name_hi'),
  kind: text('kind').notNull().default('service'), // 'service' | 'opportunity'
  category: text('category').notNull(),
  subCategory: text('sub_category'),
  description: text('description').notNull(),
  descriptionTe: text('description_te'),
  descriptionHi: text('description_hi'),
  department: text('department').notNull(),
  scope: text('scope').notNull().default('national'), // 'national' | 'state'
  states: jsonb('states').$type<string[]>().notNull().default([]),
  beneficiaryCategory: text('beneficiary_category').notNull(),
  eligibilityRules: jsonb('eligibility_rules').$type<EligibilityRules>().notNull().default({}),
  eligibilitySummary: text('eligibility_summary').notNull(),
  requiredDocuments: jsonb('required_documents').$type<string[]>().notNull().default([]),
  mandatorySkills: jsonb('mandatory_skills').$type<string[]>().notNull().default([]),
  recommendedSkills: jsonb('recommended_skills').$type<string[]>().notNull().default([]),
  applicationSteps: jsonb('application_steps').$type<string[]>().notNull().default([]),
  commonMistakes: jsonb('common_mistakes').$type<string[]>().notNull().default([]),
  officialUrl: text('official_url').notNull(),
  sourceUrl: text('source_url').notNull(),
  contactInfo: text('contact_info'),
  deadline: text('deadline'),
  lastVerifiedDate: text('last_verified_date').notNull(),
  infoStatus: text('info_status').notNull().default('demo_sample'), // 'verified_official' | 'demo_sample' | 'expired'
  isActive: boolean('is_active').notNull().default(true),
  updatedByEmail: text('updated_by_email'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedItems = pgTable(
  'saved_items',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    opportunityId: integer('opportunity_id')
      .references(() => opportunities.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_user_opp_idx').on(table.userId, table.opportunityId)]
);

export const roadmapProgress = pgTable(
  'roadmap_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    stepId: text('step_id').notNull(),
    completed: boolean('completed').notNull().default(false),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('roadmap_user_step_idx').on(table.userId, table.stepId)]
);

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  language: text('language').notNull().default('en'),
  title: text('title').notNull(),
  intent: text('intent'),
  category: text('category'),
  messages: jsonb('messages').$type<ChatMessage[]>().notNull().default([]),
  matchedIds: jsonb('matched_ids').$type<number[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supportedLanguages = pgTable('supported_languages', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  nativeName: text('native_name').notNull(),
  status: text('status').notNull().default('planned_bhashini'), // 'active' | 'planned_bhashini'
  speechCode: text('speech_code').notNull(),
});

export const feedbackReports = pgTable('feedback_reports', {
  id: serial('id').primaryKey(),
  opportunityId: integer('opportunity_id')
    .references(() => opportunities.id, { onDelete: 'cascade' })
    .notNull(),
  userEmail: text('user_email').notNull(),
  issueNote: text('issue_note').notNull(),
  status: text('status').notNull().default('open'), // 'open' | 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
