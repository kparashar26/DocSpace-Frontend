import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Bot, FileText, Plus, Send, Sparkles, User } from 'lucide-react'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { useApp } from '../store/context'
import { GREETING } from '../lib/seed'
import { cn } from '../lib/cn'
import { formatClock } from '../lib/format'
import { useBase } from '../lib/useBase'
import { USE_DEMO } from '../api/http'

// The demo documents are known, so the demo can suggest specific questions.
const SUGGESTIONS = USE_DEMO
  ? [
      'Which documents do I have?',
      'What is the main risk in the project report?',
      'What was decided about the mobile release?',
      'What do the authors recommend?',
    ]
  : [
      'Which documents do I have?',
      'Summarize my most recent document.',
      'What are the key points across my documents?',
    ]

export default function AIChat() {
  const { conversations, conversationsLoading, sendMessage, openConversation, isTyping } = useApp()
  const { chatId } = useParams()
  const navigate = useNavigate()
  const base = useBase()

  const activeChat = conversations.find((c) => c.id === chatId) ?? null
  // True while the chat list or this chat's messages are still being fetched.
  const needsLoad = activeChat?.messagesLoaded === false
  const loadingChat = Boolean(chatId) && (conversationsLoading || needsLoad)
  const messages = loadingChat ? [] : (activeChat?.messages ?? [GREETING])
  const isNew = !loadingChat && (!activeChat || messages.length <= 1)

  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isTyping])

  // Fetch this chat's messages when opening one that came from the server's list.
  useEffect(() => {
    if (chatId && needsLoad) void openConversation(chatId)
  }, [chatId, needsLoad, openConversation])

  // Start every fresh chat with the cursor ready.
  useEffect(() => {
    inputRef.current?.focus()
  }, [chatId])

  const send = async (text: string) => {
    if (!text.trim() || isTyping) return
    const id = await sendMessage(text, activeChat?.id ?? null)
    if (!id) return // failed: keep the text so the user can retry
    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'
    if (id !== chatId) navigate(`${base}/chat/${id}`, { replace: true })
  }

  return (
    <div className="flex h-[calc(100dvh-7rem)] sm:h-[calc(100dvh-8.5rem)] lg:h-[calc(100dvh-5rem)] min-h-[28rem] flex-col gap-6">
      <PageHeader
        title="AI Chat"
        description="Chat with your documents using artificial intelligence."
      />

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-lg bg-primary-soft p-2 text-primary-soft-fg">
              <Sparkles size={20} aria-hidden />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-semibold text-fg">
                {activeChat ? activeChat.title : 'DocSpace Assistant'}
              </h2>
              <p className="text-xs text-muted">Answers come from your uploaded documents</p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setInput('')
              navigate(`${base}/chat`)
            }}
          >
            <Plus size={15} aria-hidden /> New chat
          </Button>
        </div>

        {/* aria-live so assistant replies are announced */}
        <div
          role="log"
          aria-live="polite"
          aria-label="Conversation"
          className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
        >
          {loadingChat && (
            <p role="status" className="py-8 text-center text-sm text-muted">
              Loading conversation…
            </p>
          )}

          {messages.map((message, index) => {
            const mine = message.role === 'user'
            return (
              <div key={index} className={cn('flex gap-3', mine ? 'justify-end' : 'justify-start')}>
                {!mine && (
                  <div className="h-fit rounded-lg bg-primary-soft p-2 text-primary-soft-fg">
                    <Bot size={18} aria-hidden />
                  </div>
                )}

                <div
                  className={cn(
                    'flex max-w-[85%] flex-col sm:max-w-[75%]',
                    mine ? 'items-end' : 'items-start',
                  )}
                >
                  <div
                    className={cn(
                      'rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
                      mine ? 'bg-primary text-primary-fg' : 'bg-surface-2 text-fg',
                    )}
                  >
                    {message.content}
                  </div>
                  {message.source && (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                      <FileText size={12} aria-hidden /> Source: {message.source}
                    </span>
                  )}
                  {message.at && (
                    <span className="mt-1 text-xs text-muted">{formatClock(message.at)}</span>
                  )}
                </div>

                {mine && (
                  <div className="h-fit rounded-lg bg-surface-2 p-2 text-muted">
                    <User size={18} aria-hidden />
                  </div>
                )}
              </div>
            )
          })}

          {isNew && !isTyping && (
            <div className="pt-2">
              <p className="mb-2 text-xs font-medium text-muted">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => void send(s)}
                    className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-fg transition-colors hover:border-primary hover:bg-primary-soft"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isTyping && (
            <div className="flex gap-3">
              <div className="h-fit rounded-lg bg-primary-soft p-2 text-primary-soft-fg">
                <Bot size={18} aria-hidden />
              </div>
              <div
                className="flex items-center gap-1 rounded-xl bg-surface-2 px-4 py-4"
                role="status"
                aria-label="Assistant is typing"
              >
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="h-2 w-2 animate-bounce rounded-full bg-muted"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        <div className="border-t border-line p-3 sm:p-4">
          <div className="flex items-end gap-2 rounded-xl border border-line bg-surface p-2 focus-within:border-primary">
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void send(input)
                }
              }}
              placeholder="Ask something about your documents…  (Shift+Enter for a new line)"
              className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-fg outline-none"
            />
            <Button
              onClick={() => void send(input)}
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="h-10 w-10 shrink-0 !p-0"
            >
              <Send size={18} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}