import { getQuizById } from './src/data/quizzes.js'

export const WEBSOCKET_PUBLIC_URL = "http://192.168.0.208:5505/"
export const WEBSOCKET_SERVER_PORT = 5505

// Function to get quiz configuration by ID
export const getQuizConfig = (quizId) => {
  const quiz = getQuizById(quizId)
  if (!quiz) {
    throw new Error(`Quiz with ID "${quizId}" not found`)
  }
  
  return {
    password: quiz.password,
    subject: quiz.subject,
    questions: quiz.questions
  }
}

// Default quiz configuration (fallback)
const DEFAULT_QUIZ_CONFIG = {
  password: "PASSWORD",
  subject: "Português",
  questions: []
}

// DONT CHANGE
export const GAME_STATE_INIT = {
  started: false,
  players: [],
  playersAnswer: [],
  manager: null,
  room: null,
  currentQuestion: 0,
  roundStartTime: 0,
  ...DEFAULT_QUIZ_CONFIG,
}
