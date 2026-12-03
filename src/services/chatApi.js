import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
})

/**
 * Sends a policy question to the PolicyBot RAG endpoint.
 * @param {string} question
 * @returns {Promise<{ answer: string, sources: Array<{ documentId?: number, filename: string, pageNumber?: number }> }>}
 */
export async function askPolicyQuestion(question) {
  const response = await apiClient.post('/api/chat/ask', { question })
  return response.data
}
