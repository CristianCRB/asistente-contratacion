// Processing
export type ProcessingStage =
  | "extracting"
  | "evaluating"
  | "done"
  | "error"

export interface ProcessingStatus {
  stage: ProcessingStage
  progress: number
  message: string
}

// Batch processing
export interface BatchProcessingStatus {
  currentCandidate: number
  totalCandidates: number
  candidateStatus: ProcessingStatus
}

// Resume
export interface ParsedResume {
  name: string
  contact: string
  summary: string
  experience: string
  education: string
  certifications: string
  skills: string
  raw_text: string
}

// Personal Info
export interface PersonalInfo {
  full_name: string
  email: string
  phone: string
  location: string
  linkedin: string
  current_position: string
  years_of_experience: number
}

// Work Experience (simplified for evaluation)
export interface WorkExperience {
  company: string
  position: string
  duration: string
  relevance: string
}

// Education
export interface Education {
  institution: string
  degree: string
  field: string
}

// Dimension Scores
export interface DimensionScores {
  skills: number
  experience: number
  education: number
  culture_fit: number
}

// ATS Analysis
export interface ATSAnalysis {
  compatibility_score: number
  missing_keywords: string[]
  red_flags: string[]
  summary: string
}

// Candidate Evaluation (new)
export interface CandidateEvaluation {
  overall_score: number
  dimension_scores: DimensionScores
  personal_info: PersonalInfo
  skills: {
    matched: string[]
    missing_critical: string[]
    additional: string[]
  }
  work_experience: WorkExperience[]
  education: Education[]
  strengths: string[]
  weaknesses: string[]
  hiring_recommendation: "SI" | "NO" | "CONDICIONAL"
  risks: string[]
  interview_questions: string[]
  ats_analysis: ATSAnalysis
  professional_summary: string
}

// Pipeline statuses
export type PipelineStatus =
  | "NEW"
  | "REVIEWED"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED"

export const PIPELINE_STATUSES: PipelineStatus[] = [
  "NEW",
  "REVIEWED",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
]

export const PIPELINE_LABELS: Record<PipelineStatus, string> = {
  NEW: "Nuevo",
  REVIEWED: "Revisado",
  SHORTLISTED: "Preseleccionado",
  INTERVIEW: "Entrevista",
  OFFER: "Oferta",
  HIRED: "Contratado",
  REJECTED: "Rechazado",
}

// Job statuses
export type JobStatus = "ACTIVE" | "PAUSED" | "CLOSED" | "FILLED"

export const JOB_STATUSES: JobStatus[] = ["ACTIVE", "PAUSED", "CLOSED", "FILLED"]

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  ACTIVE: "Activo",
  PAUSED: "En pausa",
  CLOSED: "Cerrado",
  FILLED: "Meta cumplida",
}

export const JOB_STATUS_BADGE_CLASSES: Record<JobStatus, string> = {
  ACTIVE: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  PAUSED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  CLOSED: "bg-red-500/10 text-red-400 border-red-500/20",
  FILLED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
}

// Job
export interface Job {
  id: string
  title: string
  company: string
  description: string
  skillsRequired: string[]
  status: JobStatus
  createdAt: string
  updatedAt: string
  candidateCount?: number
}

// Candidate (DB model)
export interface Candidate {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  location: string | null
  linkedin: string | null
  currentPosition: string | null
  yearsExperience: number | null
  skills: string[]
  source: string | null
  createdAt: string
  evaluation?: EvaluationResult | null
  status?: PipelineStatus
}

// Evaluation Result
export interface EvaluationResult {
  id: string
  overallScore: number
  dimensionScores: DimensionScores
  strengths: string[]
  weaknesses: string[]
  hiringRecommendation: string
  risks: string[]
  interviewQuestions: string[]
  missingKeywords: string[]
  atsSummary: string
  createdAt: string
}

// Note
export interface Note {
  id: string
  content: string
  createdAt: string
}
