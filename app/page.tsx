'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { FiPlus, FiSend, FiCopy, FiCheck, FiChevronRight, FiChevronLeft, FiEdit3, FiHash, FiClock, FiZap, FiTarget, FiFileText, FiX, FiMessageSquare, FiRefreshCw, FiChevronDown, FiChevronUp, FiTrash2 } from 'react-icons/fi'

// ─── Constants ───────────────────────────────────────────────────────────────
const AGENT_ID = '69a019d68b888baee3576cc4'
const STORAGE_KEY = 'content-craft-campaigns'

// ─── Types ───────────────────────────────────────────────────────────────────
interface Topic {
  topic_number: number
  title: string
  hook: string
  description: string
  themes: string[]
}

interface Draft {
  topic_title: string
  draft_number: number
  post_text: string
  hashtags: string[]
  call_to_action: string
  character_count: number
  platform: string
}

interface OptimizedPost {
  original_topic: string
  post_text: string
  hashtags: string[]
  call_to_action: string
  character_count: number
  platform: string
  optimization_notes: string
  tone_applied: string
}

interface AgentData {
  topics: Topic[]
  drafts: Draft[]
  optimized_posts: OptimizedPost[]
  summary: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  data?: AgentData
  timestamp: string
}

interface Campaign {
  id: string
  name: string
  date: string
  goal: string
  audience: string
  platform: string
  tones: string[]
  keywords: string[]
  messages: ChatMessage[]
  optimizedPosts: OptimizedPost[]
  sessionId: string
}

// ─── Sample Data ─────────────────────────────────────────────────────────────
const SAMPLE_TOPICS: Topic[] = [
  {
    topic_number: 1,
    title: 'The Future of Remote Work Culture',
    hook: 'Is your office just a Zoom link? The future of work is already here.',
    description: 'Exploring how hybrid and remote work models are reshaping company culture, productivity, and employee well-being in 2025.',
    themes: ['Remote Work', 'Productivity', 'Company Culture']
  },
  {
    topic_number: 2,
    title: 'AI-Powered Personal Branding',
    hook: 'Your personal brand is your new resume. Are you using AI to build it?',
    description: 'How professionals leverage AI tools to craft, maintain, and amplify their personal brand across social platforms.',
    themes: ['AI', 'Personal Branding', 'Career Growth']
  },
  {
    topic_number: 3,
    title: 'Sustainable Business Practices That Drive Revenue',
    hook: 'Going green is not just ethical -- it is profitable. Here is the data to prove it.',
    description: 'Case studies and strategies showing how sustainability initiatives directly contribute to revenue growth and customer loyalty.',
    themes: ['Sustainability', 'Revenue', 'Business Strategy']
  }
]

const SAMPLE_DRAFTS: Draft[] = [
  {
    topic_title: 'The Future of Remote Work Culture',
    draft_number: 1,
    post_text: 'The office as we knew it is evolving. In 2025, 67% of knowledge workers prefer hybrid models. Companies that embrace this shift see 23% higher retention rates.\n\nThe secret? It is not about where you work -- it is about how you connect.\n\nThree pillars of remote-first culture:\n- Async communication by default\n- Intentional in-person gatherings\n- Results over hours logged',
    hashtags: ['#RemoteWork', '#FutureOfWork', '#HybridWork', '#Leadership'],
    call_to_action: 'What does your ideal work setup look like? Share below.',
    character_count: 420,
    platform: 'LinkedIn'
  },
  {
    topic_title: 'AI-Powered Personal Branding',
    draft_number: 2,
    post_text: 'Your personal brand is your new resume.\n\nBut most professionals are building it wrong.\n\nAI can help you:\n- Analyze what content resonates with your audience\n- Generate consistent posting schedules\n- Identify trending topics in your niche\n- Optimize your profile for discoverability\n\nThe professionals winning in 2025 are not just skilled -- they are visible.',
    hashtags: ['#PersonalBranding', '#AI', '#CareerGrowth', '#LinkedIn'],
    call_to_action: 'Follow for more AI-powered career tips.',
    character_count: 385,
    platform: 'LinkedIn'
  }
]

const SAMPLE_OPTIMIZED: OptimizedPost[] = [
  {
    original_topic: 'The Future of Remote Work Culture',
    post_text: 'The office as we knew it? Gone.\n\nIn 2025, 67% of knowledge workers choose hybrid. Companies that get it see 23% higher retention.\n\nThe real secret is not location -- it is connection.\n\nThree pillars of a thriving remote culture:\n\n1. Async-first communication\n2. Intentional gatherings (not forced fun)\n3. Measure results, not hours\n\nThe companies winning the talent war figured this out early.',
    hashtags: ['#RemoteWork', '#FutureOfWork', '#HybridWork', '#Leadership', '#TalentRetention'],
    call_to_action: 'What does your ideal work model look like? Drop your thoughts below.',
    character_count: 445,
    platform: 'LinkedIn',
    optimization_notes: 'Shortened opening for stronger hook. Added numbered list for scannability. Strengthened CTA with specific action. Added closing statement for authority.',
    tone_applied: 'Professional'
  },
  {
    original_topic: 'AI-Powered Personal Branding',
    post_text: 'Hot take: Your resume is dead.\n\nYour personal brand is what gets you hired in 2025.\n\nBut here is the thing -- most people build it manually. That is slow.\n\nSmart professionals use AI to:\n- Decode what content actually resonates\n- Stay consistent without burning out\n- Spot trends before they peak\n- Get discovered by the right people\n\nVisibility is the new credential.',
    hashtags: ['#PersonalBranding', '#AI', '#CareerGrowth', '#ContentStrategy'],
    call_to_action: 'Follow for weekly AI-powered career strategies.',
    character_count: 410,
    platform: 'LinkedIn',
    optimization_notes: 'Added bold opening hook. Restructured for mobile readability. Removed jargon. Made CTA more specific with frequency promise.',
    tone_applied: 'Bold'
  },
  {
    original_topic: 'Sustainable Business Practices That Drive Revenue',
    post_text: 'Sustainability is not charity. It is strategy.\n\nThe data:\n- 73% of consumers prefer sustainable brands\n- Green companies outperform peers by 4.8% annually\n- Employee engagement rises 16% with ESG commitments\n\nThree moves that pay for themselves:\n\n1. Circular packaging (saves 30% on materials)\n2. Carbon-neutral shipping (customers pay premium)\n3. Transparent supply chains (builds trust at scale)\n\nGoing green is not a cost center. It is a growth engine.',
    hashtags: ['#Sustainability', '#BusinessStrategy', '#ESG', '#GreenBusiness', '#Revenue'],
    call_to_action: 'Which sustainable practice has driven the most ROI for your business?',
    character_count: 520,
    platform: 'LinkedIn',
    optimization_notes: 'Led with contrarian framing. Added specific data points for credibility. Used numbered actionable list. Closed with engaging question CTA.',
    tone_applied: 'Professional'
  }
]

const SAMPLE_SUMMARY = 'Generated 3 topic ideas, 2 draft posts, and 3 optimized final posts for your LinkedIn campaign targeting tech professionals. Topics cover remote work culture, AI-powered personal branding, and sustainable business practices. All posts are optimized for engagement with strong hooks, scannable formatting, and clear calls to action.'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function parseAgentResponse(result: any): AgentData | null {
  let parsed = result?.response?.result
  if (!parsed) return null
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      return null
    }
  }
  return {
    topics: Array.isArray(parsed?.topics) ? parsed.topics : [],
    drafts: Array.isArray(parsed?.drafts) ? parsed.drafts : [],
    optimized_posts: Array.isArray(parsed?.optimized_posts) ? parsed.optimized_posts : [],
    summary: parsed?.summary ?? ''
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── Tone Chips ──────────────────────────────────────────────────────────────
const TONE_OPTIONS = ['Professional', 'Casual', 'Witty', 'Inspirational', 'Bold']
const PLATFORM_OPTIONS = [
  { value: 'general', label: 'General Social Media' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
]

// ─── Sub-Components ──────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

function TopicCard({ topic }: { topic: Topic }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="border border-border bg-card p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-xs rounded-none">#{topic?.topic_number ?? 0}</Badge>
            <h4 className="font-serif font-bold text-sm tracking-tight">{topic?.title ?? 'Untitled'}</h4>
          </div>
          <p className="text-xs text-muted-foreground italic leading-relaxed">{topic?.hook ?? ''}</p>
        </div>
        <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
          {expanded ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
        </button>
      </div>
      {expanded && (
        <div className="space-y-2 pt-2 border-t border-border">
          <p className="text-sm leading-relaxed">{topic?.description ?? ''}</p>
          <div className="flex flex-wrap gap-1">
            {Array.isArray(topic?.themes) && topic.themes.map((theme, i) => (
              <Badge key={i} variant="secondary" className="text-xs rounded-none">{theme}</Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function DraftCard({ draft }: { draft: Draft }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="border border-border bg-card p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="outline" className="font-mono text-xs rounded-none">Draft #{draft?.draft_number ?? 0}</Badge>
            <span className="text-xs text-muted-foreground font-mono truncate">{draft?.topic_title ?? ''}</span>
          </div>
        </div>
        <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground hover:text-foreground transition-colors p-1 flex-shrink-0">
          {expanded ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
        </button>
      </div>
      {expanded && (
        <div className="space-y-3 pt-2 border-t border-border">
          <div className="text-sm leading-relaxed whitespace-pre-wrap">{draft?.post_text ?? ''}</div>
          <div className="flex flex-wrap gap-1">
            {Array.isArray(draft?.hashtags) && draft.hashtags.map((tag, i) => (
              <Badge key={i} className="bg-secondary text-secondary-foreground text-xs rounded-none">{tag}</Badge>
            ))}
          </div>
          {draft?.call_to_action && (
            <p className="text-xs text-muted-foreground border-l-2 border-border pl-3 italic">{draft.call_to_action}</p>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
            <span className="flex items-center gap-1"><FiHash size={10} /> {draft?.character_count ?? 0} chars</span>
            <span>{draft?.platform ?? 'N/A'}</span>
          </div>
        </div>
      )}
    </div>
  )
}

function OutputPostCard({ post, index }: { post: OptimizedPost; index: number }) {
  const [copied, setCopied] = useState(false)
  const [notesExpanded, setNotesExpanded] = useState(false)

  const handleCopy = async () => {
    const text = `${post?.post_text ?? ''}\n\n${Array.isArray(post?.hashtags) ? post.hashtags.join(' ') : ''}\n\n${post?.call_to_action ?? ''}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="font-mono text-xs rounded-none">Post {index + 1}</Badge>
          {post?.platform && <Badge variant="secondary" className="text-xs rounded-none">{post.platform}</Badge>}
          {post?.tone_applied && <Badge className="bg-foreground text-background text-xs rounded-none">{post.tone_applied}</Badge>}
        </div>
        <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors p-1">
          {copied ? <><FiCheck size={12} className="text-green-600" /> <span className="text-green-600">Copied</span></> : <><FiCopy size={12} /> <span>Copy</span></>}
        </button>
      </div>
      <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans">{post?.post_text ?? ''}</div>
      <div className="flex flex-wrap gap-1">
        {Array.isArray(post?.hashtags) && post.hashtags.map((tag, i) => (
          <Badge key={i} className="bg-secondary text-secondary-foreground text-xs rounded-none">{tag}</Badge>
        ))}
      </div>
      {post?.call_to_action && (
        <p className="text-xs text-muted-foreground border-l-2 border-border pl-3 italic">{post.call_to_action}</p>
      )}
      <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
        <span className="flex items-center gap-1"><FiHash size={10} /> {post?.character_count ?? 0} chars</span>
        <span>{post?.original_topic ?? ''}</span>
      </div>
      {post?.optimization_notes && (
        <div className="pt-1">
          <button onClick={() => setNotesExpanded(!notesExpanded)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            {notesExpanded ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
            <span>Optimization Notes</span>
          </button>
          {notesExpanded && (
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{post.optimization_notes}</p>
          )}
        </div>
      )}
    </div>
  )
}

function AgentStatusPanel({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: 'orchestrator', name: 'Content Orchestrator', purpose: 'Routes briefs and aggregates output' },
    { id: 'brainstorm', name: 'Topic Brainstormer', purpose: 'Generates topic ideas and hooks' },
    { id: 'drafter', name: 'Content Drafter', purpose: 'Creates draft posts from topics' },
    { id: 'optimizer', name: 'Post Optimizer', purpose: 'Polishes and optimizes final posts' },
  ]

  return (
    <div className="border border-border bg-card p-3 space-y-2">
      <h4 className="font-serif font-bold text-xs tracking-tight uppercase text-muted-foreground">Agent Pipeline</h4>
      <div className="space-y-1">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2 text-xs py-1">
            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${loading && activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
            <span className="font-medium text-foreground">{agent.name}</span>
            <span className="text-muted-foreground hidden lg:inline">-- {agent.purpose}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-none text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function Page() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)

  // Form state
  const [goal, setGoal] = useState('')
  const [audience, setAudience] = useState('')
  const [platform, setPlatform] = useState('linkedin')
  const [tones, setTones] = useState<string[]>([])
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [refinementInput, setRefinementInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string>('')

  // Output state
  const [optimizedPosts, setOptimizedPosts] = useState<OptimizedPost[]>([])
  const [allCopied, setAllCopied] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  // ── Effects ────────────────────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true)
    setSessionId(generateId())
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setCampaigns(parsed)
        }
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (mounted && campaigns.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns))
      } catch { /* ignore */ }
    }
  }, [campaigns, mounted])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // ── Sample mode ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (sampleMode) {
      setGoal('Create a LinkedIn content series about future workplace trends and professional growth strategies')
      setAudience('Tech professionals, startup founders, career-driven millennials')
      setPlatform('linkedin')
      setTones(['Professional', 'Bold'])
      setKeywords(['remote work', 'AI', 'personal branding', 'sustainability'])
      const sampleData: AgentData = {
        topics: SAMPLE_TOPICS,
        drafts: SAMPLE_DRAFTS,
        optimized_posts: SAMPLE_OPTIMIZED,
        summary: SAMPLE_SUMMARY,
      }
      const sampleMessages: ChatMessage[] = [
        {
          id: 'sample-user-1',
          role: 'user',
          content: 'Campaign Goal: Create a LinkedIn content series about future workplace trends and professional growth strategies\nTarget Audience: Tech professionals, startup founders, career-driven millennials\nPlatform: LinkedIn\nPreferred Tone: Professional, Bold\nKeywords: remote work, AI, personal branding, sustainability\n\nPlease generate topic ideas, draft posts, and optimized final posts for this campaign.',
          timestamp: new Date().toISOString(),
        },
        {
          id: 'sample-assistant-1',
          role: 'assistant',
          content: '',
          data: sampleData,
          timestamp: new Date().toISOString(),
        },
      ]
      setMessages(sampleMessages)
      setOptimizedPosts(SAMPLE_OPTIMIZED)
    } else {
      if (!activeCampaignId) {
        setGoal('')
        setAudience('')
        setPlatform('linkedin')
        setTones([])
        setKeywords([])
        setMessages([])
        setOptimizedPosts([])
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleMode])

  // ── Campaign helpers ───────────────────────────────────────────────────────
  const saveCampaign = useCallback((msgs: ChatMessage[], posts: OptimizedPost[]) => {
    if (!goal.trim()) return
    const id = activeCampaignId || generateId()
    const campaign: Campaign = {
      id,
      name: goal.substring(0, 50),
      date: new Date().toISOString(),
      goal,
      audience,
      platform,
      tones,
      keywords,
      messages: msgs,
      optimizedPosts: posts,
      sessionId,
    }
    setCampaigns(prev => {
      const existing = prev.findIndex(c => c.id === id)
      if (existing >= 0) {
        const updated = [...prev]
        updated[existing] = campaign
        return updated
      }
      return [campaign, ...prev]
    })
    if (!activeCampaignId) {
      setActiveCampaignId(id)
    }
  }, [activeCampaignId, goal, audience, platform, tones, keywords, sessionId])

  const loadCampaign = (campaign: Campaign) => {
    setActiveCampaignId(campaign.id)
    setGoal(campaign.goal)
    setAudience(campaign.audience)
    setPlatform(campaign.platform)
    setTones(Array.isArray(campaign.tones) ? campaign.tones : [])
    setKeywords(Array.isArray(campaign.keywords) ? campaign.keywords : [])
    setMessages(Array.isArray(campaign.messages) ? campaign.messages : [])
    setOptimizedPosts(Array.isArray(campaign.optimizedPosts) ? campaign.optimizedPosts : [])
    setSessionId(campaign.sessionId || generateId())
    setSampleMode(false)
    setError(null)
  }

  const startNewCampaign = () => {
    setActiveCampaignId(null)
    setGoal('')
    setAudience('')
    setPlatform('linkedin')
    setTones([])
    setKeywords([])
    setMessages([])
    setOptimizedPosts([])
    setSessionId(generateId())
    setSampleMode(false)
    setError(null)
    setRefinementInput('')
  }

  const deleteCampaign = (id: string) => {
    setCampaigns(prev => prev.filter(c => c.id !== id))
    if (activeCampaignId === id) {
      startNewCampaign()
    }
  }

  // ── Tone toggle ────────────────────────────────────────────────────────────
  const toggleTone = (tone: string) => {
    setTones(prev => prev.includes(tone) ? prev.filter(t => t !== tone) : [...prev, tone])
  }

  // ── Keyword management ─────────────────────────────────────────────────────
  const addKeyword = () => {
    const kw = keywordInput.trim()
    if (kw && !keywords.includes(kw)) {
      setKeywords(prev => [...prev, kw])
      setKeywordInput('')
    }
  }

  const removeKeyword = (kw: string) => {
    setKeywords(prev => prev.filter(k => k !== kw))
  }

  const handleKeywordKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addKeyword()
    }
  }

  // ── Generate content ──────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!goal.trim()) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const platformLabel = PLATFORM_OPTIONS.find(p => p.value === platform)?.label ?? platform
    const message = `Campaign Goal: ${goal}\nTarget Audience: ${audience || 'General audience'}\nPlatform: ${platformLabel}\nPreferred Tone: ${tones.length > 0 ? tones.join(', ') : 'Professional'}\nKeywords: ${keywords.length > 0 ? keywords.join(', ') : 'None specified'}\n\nPlease generate topic ideas, draft posts, and optimized final posts for this campaign.`

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)

    try {
      const result = await callAIAgent(message, AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = parseAgentResponse(result)
        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: data?.summary ?? '',
          data: data ?? undefined,
          timestamp: new Date().toISOString(),
        }
        const updatedMessages = [...newMessages, assistantMsg]
        setMessages(updatedMessages)
        const posts = data?.optimized_posts ?? []
        if (posts.length > 0) {
          setOptimizedPosts(posts)
        }
        saveCampaign(updatedMessages, posts.length > 0 ? posts : optimizedPosts)
      } else {
        setError(result.error ?? 'Failed to generate content. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  // ── Refinement ─────────────────────────────────────────────────────────────
  const handleRefinement = async () => {
    if (!refinementInput.trim() || loading) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: refinementInput,
      timestamp: new Date().toISOString(),
    }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    const currentInput = refinementInput
    setRefinementInput('')

    try {
      const result = await callAIAgent(currentInput, AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = parseAgentResponse(result)
        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: data?.summary ?? '',
          data: data ?? undefined,
          timestamp: new Date().toISOString(),
        }
        const updatedMessages = [...newMessages, assistantMsg]
        setMessages(updatedMessages)
        const posts = data?.optimized_posts ?? []
        if (posts.length > 0) {
          setOptimizedPosts(posts)
        }
        saveCampaign(updatedMessages, posts.length > 0 ? posts : optimizedPosts)
      } else {
        setError(result.error ?? 'Refinement failed. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleRefinementKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleRefinement()
    }
  }

  // ── Copy all ───────────────────────────────────────────────────────────────
  const handleCopyAll = async () => {
    const allText = optimizedPosts.map((post, i) => {
      const hashtags = Array.isArray(post?.hashtags) ? post.hashtags.join(' ') : ''
      return `--- Post ${i + 1} ---\n${post?.post_text ?? ''}\n\n${hashtags}\n\n${post?.call_to_action ?? ''}`
    }).join('\n\n')
    const success = await copyToClipboard(allText)
    if (success) {
      setAllCopied(true)
      setTimeout(() => setAllCopied(false), 2000)
    }
  }

  if (!mounted) return null

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen flex flex-col bg-background text-foreground font-sans" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        {/* Top bar */}
        <header className="h-12 flex-shrink-0 border-b border-border flex items-center justify-between px-6 bg-card">
          <div className="flex items-center gap-3">
            <FiEdit3 size={18} className="text-foreground" />
            <h1 className="font-serif font-bold text-lg tracking-tight">Content Craft</h1>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* ── Left Sidebar ────────────────────────────────────────────── */}
          <aside className="w-[280px] flex-shrink-0 border-r border-border bg-secondary/30 flex flex-col">
            <div className="p-4 border-b border-border">
              <Button onClick={startNewCampaign} variant="outline" className="w-full rounded-none justify-start gap-2 text-sm font-medium">
                <FiPlus size={14} />
                New Campaign
              </Button>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {campaigns.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-8 px-4">No campaigns yet. Create one to get started.</p>
                )}
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    className={`group flex items-start gap-2 p-3 cursor-pointer transition-colors border ${activeCampaignId === c.id ? 'border-foreground bg-card' : 'border-transparent hover:bg-card hover:border-border'}`}
                    onClick={() => loadCampaign(c)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{c.name || 'Untitled Campaign'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                          <FiClock size={10} />
                          {new Date(c.date).toLocaleDateString()}
                        </span>
                        {(c.optimizedPosts?.length ?? 0) > 0 && (
                          <Badge variant="secondary" className="text-xs rounded-none py-0 px-1">{c.optimizedPosts.length} posts</Badge>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteCampaign(c.id) }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive p-1"
                    >
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
            {/* Agent status */}
            <div className="p-3 border-t border-border">
              <AgentStatusPanel activeAgentId={activeAgentId} loading={loading} />
            </div>
          </aside>

          {/* ── Center Panel ────────────────────────────────────────────── */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Campaign Brief Form */}
            <div className="border-b border-border bg-card p-6 flex-shrink-0">
              <div className="max-w-3xl mx-auto space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <FiTarget size={16} className="text-muted-foreground" />
                  <h2 className="font-serif font-bold text-base tracking-tight">Campaign Brief</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Campaign Goal</Label>
                    <Textarea
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      placeholder="Describe your campaign objective..."
                      className="rounded-none resize-none text-sm min-h-[80px] leading-relaxed"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Target Audience</Label>
                    <Input
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="e.g., Tech professionals, Gen Z consumers"
                      className="rounded-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Platform</Label>
                    <Select value={platform} onValueChange={setPlatform}>
                      <SelectTrigger className="rounded-none text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        {PLATFORM_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value} className="text-sm">{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {/* Tone chips */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Preferred Tone</Label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((tone) => {
                      const selected = tones.includes(tone)
                      return (
                        <button
                          key={tone}
                          onClick={() => toggleTone(tone)}
                          className={`px-3 py-1.5 text-xs font-medium border transition-colors ${selected ? 'bg-foreground text-background border-foreground' : 'bg-transparent text-foreground border-border hover:border-foreground'}`}
                        >
                          {tone}
                        </button>
                      )
                    })}
                  </div>
                </div>
                {/* Keywords */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Optional Keywords</Label>
                  <div className="flex gap-2">
                    <Input
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={handleKeywordKeyDown}
                      placeholder="Type a keyword and press Enter"
                      className="rounded-none text-sm flex-1"
                    />
                    <Button onClick={addKeyword} variant="outline" size="sm" className="rounded-none px-3">
                      <FiPlus size={14} />
                    </Button>
                  </div>
                  {keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {keywords.map((kw) => (
                        <Badge key={kw} variant="secondary" className="rounded-none text-xs gap-1 pr-1">
                          {kw}
                          <button onClick={() => removeKeyword(kw)} className="hover:text-destructive transition-colors ml-1">
                            <FiX size={10} />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                {/* Generate button */}
                <Button
                  onClick={handleGenerate}
                  disabled={loading || !goal.trim()}
                  className="w-full rounded-none h-11 text-sm font-medium gap-2"
                >
                  {loading ? (
                    <>
                      <FiRefreshCw size={14} className="animate-spin" />
                      Generating Content...
                    </>
                  ) : (
                    <>
                      <FiZap size={14} />
                      Generate Content
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Chat / Response Area */}
            <div className="flex-1 flex flex-col min-h-0">
              <ScrollArea className="flex-1">
                <div className="max-w-3xl mx-auto p-6 space-y-4">
                  {messages.length === 0 && !loading && (
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                      <div className="w-16 h-16 border border-border flex items-center justify-center bg-card">
                        <FiEdit3 size={24} className="text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="font-serif font-bold text-lg tracking-tight mb-1">Describe your campaign to get started</h3>
                        <p className="text-sm text-muted-foreground max-w-md">Fill in the brief above and click Generate Content. The AI will brainstorm topics, draft posts, and optimize them for your platform.</p>
                      </div>
                    </div>
                  )}

                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {msg.role === 'user' ? (
                        <div className="max-w-[80%] bg-foreground text-background p-4 text-sm whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="w-full space-y-4">
                          {/* Summary */}
                          {(msg.data?.summary || msg.content) && (
                            <div className="border border-border bg-card p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <FiFileText size={14} className="text-muted-foreground" />
                                <h3 className="font-serif font-bold text-sm tracking-tight">Summary</h3>
                              </div>
                              <div className="text-sm text-muted-foreground leading-relaxed">
                                {renderMarkdown(msg.data?.summary || msg.content)}
                              </div>
                            </div>
                          )}

                          {/* Topics */}
                          {Array.isArray(msg.data?.topics) && msg.data.topics.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <FiTarget size={14} className="text-muted-foreground" />
                                <h3 className="font-serif font-bold text-sm tracking-tight">Topics ({msg.data.topics.length})</h3>
                              </div>
                              <div className="space-y-2">
                                {msg.data.topics.map((topic, i) => (
                                  <TopicCard key={i} topic={topic} />
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Drafts */}
                          {Array.isArray(msg.data?.drafts) && msg.data.drafts.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <FiMessageSquare size={14} className="text-muted-foreground" />
                                <h3 className="font-serif font-bold text-sm tracking-tight">Drafts ({msg.data.drafts.length})</h3>
                              </div>
                              <div className="space-y-2">
                                {msg.data.drafts.map((draft, i) => (
                                  <DraftCard key={i} draft={draft} />
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Optimized Posts */}
                          {Array.isArray(msg.data?.optimized_posts) && msg.data.optimized_posts.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <FiZap size={14} className="text-muted-foreground" />
                                <h3 className="font-serif font-bold text-sm tracking-tight">Final Posts ({msg.data.optimized_posts.length})</h3>
                              </div>
                              <div className="space-y-2">
                                {msg.data.optimized_posts.map((post, i) => (
                                  <OutputPostCard key={i} post={post} index={i} />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}

                  {loading && (
                    <div className="flex justify-start">
                      <div className="border border-border bg-card p-4 space-y-3 w-full">
                        <div className="flex items-center gap-2">
                          <FiRefreshCw size={14} className="text-muted-foreground animate-spin" />
                          <span className="text-sm text-muted-foreground font-medium">Generating content</span>
                        </div>
                        <TypingIndicator />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full rounded-none" />
                          <Skeleton className="h-4 w-3/4 rounded-none" />
                          <Skeleton className="h-4 w-5/6 rounded-none" />
                        </div>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="border border-destructive bg-destructive/5 p-4 space-y-2">
                      <p className="text-sm text-destructive font-medium">{error}</p>
                      <Button onClick={handleGenerate} variant="outline" size="sm" className="rounded-none gap-2 text-xs border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">
                        <FiRefreshCw size={12} />
                        Retry
                      </Button>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              </ScrollArea>

              {/* Refinement input */}
              {messages.length > 0 && (
                <div className="border-t border-border p-4 bg-card flex-shrink-0">
                  <div className="max-w-3xl mx-auto flex gap-2">
                    <Input
                      value={refinementInput}
                      onChange={(e) => setRefinementInput(e.target.value)}
                      onKeyDown={handleRefinementKeyDown}
                      placeholder="Refine your content... e.g., 'Make the tone more casual' or 'Add a post about AI ethics'"
                      className="rounded-none text-sm flex-1"
                      disabled={loading}
                    />
                    <Button
                      onClick={handleRefinement}
                      disabled={loading || !refinementInput.trim()}
                      size="sm"
                      className="rounded-none px-4"
                    >
                      <FiSend size={14} />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </main>

          {/* ── Right Panel ─────────────────────────────────────────────── */}
          <div className={`flex-shrink-0 border-l border-border bg-card flex transition-all duration-200 ${rightPanelOpen ? 'w-[360px]' : 'w-10'}`}>
            {/* Toggle button */}
            <button
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
              className="w-10 flex-shrink-0 border-r border-border flex items-center justify-center hover:bg-secondary transition-colors"
            >
              {rightPanelOpen ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
            </button>

            {rightPanelOpen && (
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <FiZap size={14} className="text-muted-foreground" />
                    <h2 className="font-serif font-bold text-sm tracking-tight">Final Posts</h2>
                    {optimizedPosts.length > 0 && (
                      <Badge variant="secondary" className="rounded-none text-xs font-mono">{optimizedPosts.length}</Badge>
                    )}
                  </div>
                  {optimizedPosts.length > 0 && (
                    <button
                      onClick={handleCopyAll}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {allCopied ? <><FiCheck size={12} className="text-green-600" /><span className="text-green-600">Copied All</span></> : <><FiCopy size={12} /><span>Copy All</span></>}
                    </button>
                  )}
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-4 space-y-3">
                    {optimizedPosts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
                        <div className="w-12 h-12 border border-border flex items-center justify-center bg-secondary/50">
                          <FiFileText size={20} className="text-muted-foreground" />
                        </div>
                        <p className="text-xs text-muted-foreground max-w-[200px]">Generate content to see your optimized posts here</p>
                      </div>
                    ) : (
                      optimizedPosts.map((post, i) => (
                        <OutputPostCard key={i} post={post} index={i} />
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
