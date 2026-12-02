export type DepartmentTestId = 'linux' | 'aws' | 'azure'
export type TestDifficulty = 'mixed' | 'easy' | 'medium' | 'hard'
export type QuestionDifficulty = Exclude<TestDifficulty, 'mixed'>

export interface TestTopicSummary {
  id: string
  name: string
  question_count: number
  difficulty_counts: Record<QuestionDifficulty, number>
}

export interface TestDepartmentSummary {
  id: DepartmentTestId
  name: string
  description: string
  question_count: number
  topic_count: number
  topics: TestTopicSummary[]
  difficulty_counts: Record<QuestionDifficulty, number>
}

export interface PublicTestQuestion {
  id: string
  topic_id: string
  topic: string
  difficulty: QuestionDifficulty
  question: string
  options: { id: 'A' | 'B' | 'C' | 'D'; text: string }[]
}

export interface TestAttemptResponse {
  id: string
  department: DepartmentTestId
  department_name: string
  question_count: number
  started_at: string
  time_limit_minutes: number | null
  remaining_seconds: number | null
  status: 'in_progress' | 'submitted'
  questions: PublicTestQuestion[]
}

export interface TestStartRequest {
  department: DepartmentTestId
  topic_id: string | null
  difficulty: TestDifficulty
  question_count: number
  time_limit_minutes: number | null
}

export interface TestSubmission {
  answers: Record<string, string[]>
  marked_for_review: string[]
}

export interface TestResultResponse {
  id: string
  department: DepartmentTestId
  department_name: string
  submitted_at: string
  question_count: number
  correct: number
  incorrect: number
  unanswered: number
  percentage: number
  earned_marks: number
  available_marks: number
  time_taken_seconds: number
  topic_performance: { topic_id: string; topic: string; correct: number; total: number; percentage: number }[]
  questions: {
    id: string
    topic_id: string
    topic: string
    difficulty: QuestionDifficulty
    question: string
    options: { id: 'A' | 'B' | 'C' | 'D'; text: string }[]
    selected_answer: string | null
    correct_answer: string
    is_correct: boolean
    explanation: string
    marked_for_review: boolean
  }[]
}
