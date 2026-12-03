import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Bot,
  FileText,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  User,
  X,
} from 'lucide-react'
import { askPolicyQuestion } from '../services/chatApi'

const WELCOME_MESSAGE = {
  id: 'welcome-msg',
  sender: 'assistant',
  text: 'Hi! How can I help you with company policies today?',
  time: null,
  sources: [],
}

function formatCurrentTime() {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function extractErrorMessage(err) {
  if (err?.response?.data?.message) {
    return err.response.data.message
  }
  if (err?.response?.status === 503) {
    return 'PolicyBot AI services are currently unavailable. Please ensure Ollama and ChromaDB are running.'
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out while waiting for PolicyBot. Please try again.'
  }
  if (err?.request && !err?.response) {
    return 'Unable to connect to the PolicyBot backend at http://localhost:8080.'
  }
  return 'Something went wrong while fetching a response. Please try again.'
}

/**
 * Floating AI chatbot launcher and slide-over right-side assistant panel
 * connected to the Spring Boot RAG backend via Axios.
 */
export default function PolicyBotAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [lastFailedQuestion, setLastFailedQuestion] = useState(null)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages, isLoading, errorMessage])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const submitQuestion = async (questionText, { appendUserMessage = true } = {}) => {
    const trimmed = questionText.trim()
    if (!trimmed || isLoading) return

    setErrorMessage(null)
    setLastFailedQuestion(null)

    if (appendUserMessage) {
      const userMessage = {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        time: formatCurrentTime(),
      }
      setMessages((prev) => [...prev, userMessage])
      setInputValue('')
    }

    setIsLoading(true)
    try {
      const data = await askPolicyQuestion(trimmed)
      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text:
          data?.answer?.trim() ||
          'I could not find relevant information in the uploaded company policy documents to answer your question.',
        time: formatCurrentTime(),
        sources: Array.isArray(data?.sources) ? data.sources : [],
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (err) {
      setErrorMessage(extractErrorMessage(err))
      setLastFailedQuestion(trimmed)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendMessage = (event) => {
    event.preventDefault()
    submitQuestion(inputValue, { appendUserMessage: true })
  }

  const handleRetry = () => {
    if (!lastFailedQuestion || isLoading) return
    submitQuestion(lastFailedQuestion, { appendUserMessage: false })
  }

  return (
    <>
      {/* Floating bottom-right launcher button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open PolicyBot Assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-indigo-600 px-4 py-3 text-sm font-medium text-white shadow-lg transition-all hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none sm:right-6 sm:bottom-6"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="hidden sm:inline">PolicyBot Assistant</span>
        </button>
      )}

      {/* Subtle backdrop when panel is open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px] transition-opacity"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Right-side slide-over chatbot panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="PolicyBot Assistant"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out sm:w-[400px] ${
          isOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                PolicyBot Assistant
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                HR Policy Helper
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close PolicyBot Assistant"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Chat message area */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-5 sm:px-5">
          {messages.map((message) => {
            const isUser = message.sender === 'user'

            return (
              <div
                key={message.id}
                className={`flex items-end gap-2.5 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs ${
                    isUser
                      ? 'rounded-br-sm bg-indigo-600 text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                  }`}
                >
                  <p className="whitespace-pre-line">{message.text}</p>

                  {!isUser && message.sources?.length > 0 && (
                    <div className="mt-2.5 border-t border-slate-100 pt-2">
                      <p className="mb-1.5 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                        Sources
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {message.sources.map((source, index) => (
                          <span
                            key={`${source.documentId ?? source.filename}-${source.pageNumber ?? index}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            <FileText className="h-3 w-3 shrink-0 text-indigo-600" />
                            <span className="max-w-[175px] truncate">
                              {source.filename}
                            </span>
                            {source.pageNumber != null && (
                              <span className="text-slate-400">
                                · p.{source.pageNumber}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {message.time && (
                    <span
                      className={`mt-1.5 block text-[10px] ${
                        isUser ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {message.time}
                    </span>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            )
          })}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex items-end justify-start gap-2.5" aria-live="polite">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-2xs">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                <span>Searching policy documents...</span>
              </div>
            </div>
          )}

          {/* Error banner */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="flex-1">
                  <p className="leading-relaxed">{errorMessage}</p>
                  {lastFailedQuestion && (
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="mt-1.5 inline-flex items-center gap-1 font-medium text-rose-800 underline underline-offset-2 hover:text-rose-900"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSendMessage}
          className="border-t border-slate-200/80 bg-white p-3.5 sm:p-4"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              disabled={isLoading}
              placeholder="Ask about company policies..."
              aria-label="Type your message"
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </aside>
    </>
  )
}
