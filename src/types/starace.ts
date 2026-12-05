export interface FundingInfo {
  latest_round?: string | null;
  amount?: number | null;
  currency?: string | null;
  announced_at?: string | null;
  investors?: string[] | null;
  valuation?: number | null;
}

export type AiCategory = 'AI_HARDWARE' | 'AI_SOFTWARE' | 'HYBRID';
export type VerificationTier = 'VERIFIED_CORPUS' | 'UNVERIFIED_DRAFT';

export interface CompanyRecord {
  slug: string;
  name: string;
  legalEntity: string;
  websiteUrl: string;
  hq: string;
  country?: string;
  aiCategory?: AiCategory;
  verificationTier?: VerificationTier;
  techStack?: string[];
  foundedAt: string;
  oneLiner: string;
  sector: string;
  batch: string;
  funding: FundingInfo | null;
}

export interface ClaimRecord {
  id: string;
  companySlug: string;
  claimType: string;
  claimText: string;
  dimensions: string[];
  status: string;
  evidenceIds: string[];
  sourceUrl: string;
  artifactSha256: string;
  quoteVerbatim: string;
  batch: string;
}

export interface BmModuleStatus {
  status: 'COVERED' | 'PARTIAL' | 'UNKNOWN' | string;
  claimCount: number;
  missingTypes: string[];
}

export interface BmProfile {
  companySlug: string;
  generatedAt: string;
  modules: Record<string, BmModuleStatus>;
}

export interface ArticleSentence {
  sid: string;
  text: string;
  binding: 'CLAIM' | 'INFERENCE' | 'UNKNOWN' | 'METHOD' | string;
  evidenceIds: string[];
}

export interface ArticleSection {
  no: number;
  key: string;
  visibility: string;
  sentences: ArticleSentence[];
}

export interface DimensionScore {
  score: number;
  rationale: string;
  confidence: number;
  basis: string;
}

export interface ChinaComparable {
  usCompanySlug: string;
  chinaCompanySlug: string;
  relationType: string;
  productSimilarity: number;
  customerSimilarity: number;
  pricingSimilarity: number;
  rationale: string;
  sourceUrl: string;
}

export interface ArticleRecord {
  articleSlug: string;
  companySlug: string;
  status: string;
  draftedAt: string;
  publicReady: boolean;
  bindingStats: {
    claim: number;
    inference: number;
    unknown: number;
  };
  scores: Record<string, DimensionScore>;
  comparables: ChinaComparable[];
  sections: ArticleSection[];
}

export interface SignalRecord {
  id: string;
  companySlug: string;
  companyName: string;
  signalType: string;
  sourceClass: string;
  title: string;
  summary: string;
  occurredAt: string;
  detectedAt: string;
  sourceUrl: string;
  confidence: string;
  reviewStatus: 'NEW' | 'APPROVED' | 'REJECTED' | string;
  priorityBand: string;
}

export interface PricingPlan {
  amount_cents: number;
  code: string;
  entitlement: string;
  interval: string;
  name: string;
}

export interface RepoAuditMetrics {
  base64CorruptedFiles: string[];
  seedScripts: string[];
  checkScripts: string[];
  publicPyLines: number;
  legacyTemplates: string[];
  publicTemplates: string[];
  ormTablesCount: number;
  migrationsCount: number;
}

export interface StaraceCorpus {
  meta: {
    sourceRepo: string;
    baselineCommit: string;
    branch: string;
    generatedAt: string;
    totalCompanies: number;
    totalClaims: number;
    totalArticles: number;
    totalBmProfiles: number;
    totalSignals: number;
  };
  audit: RepoAuditMetrics;
  pricing: {
    currency: string;
    mode: string;
    note: string;
    plans: PricingPlan[];
  };
  companies: CompanyRecord[];
  bmProfiles: Record<string, BmProfile>;
  articles: ArticleRecord[];
  claims: ClaimRecord[];
  signals: SignalRecord[];
}

export type RagSourceType =
  | 'COMPANY_PROFILE'
  | 'CLAIM_EVIDENCE'
  | 'BM_DNA'
  | 'TEARDOWN_SECTION'
  | 'SIGNAL'
  | 'CN_COMPARABLE'
  | 'PAPER_PATENT';

export interface RagChunk {
  chunkId: string;
  companySlug: string;
  companyName: string;
  macroDomain: string;
  subSector: string;
  sourceType: RagSourceType;
  title: string;
  content: string;
  quoteVerbatim?: string;
  evidenceIds: string[];
  sourceUrl?: string;
  sha256?: string;
  metadata: Record<string, string | number>;
}

export interface RetrievalHit {
  chunk: RagChunk;
  lexicalScore: number;
  semanticScore: number;
  rrfScore: number;
  citationKey: string;
}

export interface KnowledgeCompanyNode {
  slug: string;
  name: string;
  sector: string;
  macroDomain: string;
  subSector: string;
  hq: string;
  country: string;
  aiCategory: AiCategory;
  verificationTier: VerificationTier;
  techStack: string[];
  oneLiner: string;
  fundingRound: string;
  fundingAmountUsd: number | null;
  valuationUsd?: number | null;
  foundedAt?: string;
  fundingAnnouncedAt?: string;
  investors?: string[];
  bmCoveragePct: number;
  coveredModules: number;
  missingModules: string[];
  claimCount: number;
  signalCount: number;
  comparableCount: number;
  avgScore: number | null;
  batch?: string;
  reclusteredByRag?: boolean;
  ragAffinityScore?: number;
}

export interface KnowledgeSubSectorNode {
  id: string;
  name: string;
  macroDomain: string;
  defaultMacroDomain?: string;
  isReparented?: boolean;
  avgBmCoveragePct: number;
  totalClaims: number;
  totalSignals: number;
  companies: KnowledgeCompanyNode[];
  topMissingModules: string[];
}

export interface KnowledgeDomainNode {
  id: string;
  name: string;
  description: string;
  companyCount: number;
  claimCount: number;
  signalCount: number;
  avgBmCoveragePct: number;
  subSectors: KnowledgeSubSectorNode[];
}

export interface KnowledgeTreePayload {
  reconstructedAt: string;
  mode: 'RULE_BASELINE' | 'RAG_AUTO_RECONSTRUCTED';
  totalDomains: number;
  totalSubSectors: number;
  totalCompanies: number;
  avgBmCoveragePct: number;
  totalEvidenceGaps: number;
  reclusteredCount: number;
  reconstructionLog: string[];
  subSectorParentOverrides?: Record<string, string>;
  domains: KnowledgeDomainNode[];
}

export interface CompanyDossier {
  company: CompanyRecord;
  macroDomain: string;
  subSector: string;
  bmProfile: BmProfile | null;
  bmCoveragePct: number;
  article: ArticleRecord | null;
  claims: ClaimRecord[];
  signals: SignalRecord[];
  relatedCompanies: Array<{
    slug: string;
    name: string;
    sector: string;
    similarity: number;
    sharedReason: string;
  }>;
  competitorPeers?: Array<{
    slug: string;
    name: string;
    country: string;
    hq: string;
    subSector: string;
    fundingRound: string;
    fundingAmountUsd: number | null;
    foundedAt: string;
    oneLiner: string;
    techStack: string[];
    investors: string[];
    similarity: number;
    relationLabel: string;
  }>;
  deepReportLocked?: boolean;
  deepReportCostPoints?: number;
  deepReportTotalSections?: number;
  deepReportFreeUnlimited?: boolean;
  draftDueDiligence?: DraftDueDiligenceReport;
  techAssessment?: CompanyTechAssessment;
  isGuestWeeklySample?: boolean;
  weeklySampleWeekKey?: string;
}

export interface SciencePaperRecord {
  id: string;
  title: string;
  authors: string[];
  publishedAt: string;
  source: 'arXiv' | 'Crossref' | 'DomainKB';
  categories: string[];
  summary: string;
  url: string;
  pdfUrl?: string;
}

export interface ScienceResearchPayload {
  companySlug: string;
  companyName: string;
  subSector: string;
  queryUsed: string;
  source: 'LIVE_ARXIV' | 'LIVE_CROSSREF' | 'CURATED_FALLBACK';
  fetchedAt: string;
  livePapersCount: number;
  papers: SciencePaperRecord[];
  technicalSynthesisZh: string;
  researchDirections: string[];
}

export interface LiveBrokerageHeadline {
  id: string;
  institution: string;
  title: string;
  publishedAt: string;
  source: string;
  summary: string;
  url: string;
}

export interface BrokerageResearchLivePayload {
  companySlug: string;
  subSector: string;
  queryUsed: string;
  source: 'LIVE_RSS_BROKERAGE' | 'CURATED_KB_ONLY';
  fetchedAt: string;
  liveCount: number;
  headlines: LiveBrokerageHeadline[];
}

export interface DdReportRequest {
  id: string;
  userId: string;
  userDisplayName: string;
  userPhone?: string;
  companySlug: string;
  companyName: string;
  subSector: string;
  note: string;
  purpose?: string;
  urgency?: 'STANDARD' | 'URGENT';
  status: 'PENDING' | 'APPROVED' | 'DELIVERED' | 'REJECTED';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export interface ResearchFinding {
  headline: string;
  analysis: string;
  citations: string[];
}

export interface ResearchSynthesis {
  query: string;
  model: string;
  generatedAt: string;
  executiveSummary: string;
  keyFindings: ResearchFinding[];
  chinaMarketOpportunity: string;
  evidenceGaps: string[];
  recommendedCollections: string[];
  hits: RetrievalHit[];
}

export interface CollectionCandidate {
  companySlug: string;
  recordKind: 'CLAIM' | 'SIGNAL';
  claimType: string;
  signalType: string;
  title: string;
  text: string;
  quoteVerbatim: string;
  sourceUrl: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface RedundancyAuditItem {
  id: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  title: string;
  baselineEvidence: string;
  optimizationAction: string;
  status: 'RESOLVED_IN_V2' | 'ACTION_READY';
}

export type UserRole = 'USER' | 'ADMIN';
export type MembershipTier = 'FREE' | 'MEMBER';
export type PersonaType = 'READER' | 'FOUNDER' | 'INVESTOR' | 'EXPERT' | 'INSTITUTION' | 'ANALYST';
export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface VerificationProfile {
  organization: string;
  title: string;
  workEmail?: string;
  proofUrl?: string;
  businessCardUrl?: string;
  businessCardFileKey?: string;
  businessCardFileName?: string;
  businessCardMime?: string;
  focusTracks: string;
  bio: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userDisplayName: string;
  userPhone: string;
  personaType: PersonaType;
  organization: string;
  title: string;
  workEmail?: string;
  proofUrl?: string;
  businessCardUrl?: string;
  businessCardFileKey?: string;
  businessCardFileName?: string;
  businessCardMime?: string;
  focusTracks: string;
  bio: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export type PointsLedgerCategory =
  | 'CHECKIN'
  | 'VERIFICATION'
  | 'INTERACTION_LIKE'
  | 'EDITORIAL_PICK'
  | 'TIP_ADOPTED'
  | 'SUGGESTION_REWARD'
  | 'SUBSCRIPTION_BONUS'
  | 'POINTS_PACK'
  | 'INVITE_REWARD'
  | 'DEEP_REPORT_UNLOCK'
  | 'CUSTOM_RAG_REPORT'
  | 'ADMIN_ADJUST';

export interface PointsLedgerEntry {
  id: string;
  userId: string;
  userDisplayName?: string;
  delta: number;
  balanceAfter: number;
  category: PointsLedgerCategory;
  title: string;
  idempotencyKey?: string;
  relatedId?: string;
  createdAt: string;
}

export interface PointsPack {
  code: string;
  name: string;
  points: number;
  amountCny: number;
  subtitle: string;
  recommended?: boolean;
}

export interface CompanyTipSubmission {
  id: string;
  userId: string;
  userDisplayName: string;
  tipKind: 'NEW_COMPANY' | 'EVIDENCE_CORRECTION';
  companyName: string;
  companySlug?: string;
  sourceUrl?: string;
  summary: string;
  status: 'PENDING' | 'ADOPTED' | 'ARCHIVED';
  rewardPoints: number;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export type SuggestionCategory =
  | 'FEATURE'
  | 'DATA_COVERAGE'
  | 'UX_TYPOGRAPHY'
  | 'BUG_FIX'
  | 'OTHER';

export interface MemberSuggestion {
  id: string;
  userId: string;
  userDisplayName: string;
  category: SuggestionCategory;
  title: string;
  content: string;
  pageContext?: string;
  rewardPoints: number;
  status: 'RECEIVED' | 'PLANNED' | 'SHIPPED';
  createdAt: string;
  dateStr: string;
  editorialReply?: string;
}

export interface CustomRagReportRecord {
  id: string;
  userId: string;
  companySlug: string;
  companyName: string;
  query: string;
  executiveSummary: string;
  keyFindings: ResearchFinding[];
  chinaMarketOpportunity: string;
  costPoints: number;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  phone: string;
  email: string;
  displayName: string;
  role: UserRole;
  membershipTier: MembershipTier;
  membershipPlan: string | null;
  membershipExpiresAt: string | null;
  balanceCny: number;
  personaType: PersonaType;
  verificationStatus: VerificationStatus;
  verificationProfile: VerificationProfile | null;
  authorBadge: string;
  pointsBalance: number;
  inviteCode: string;
  invitedCount: number;
  checkinStreak: number;
  checkedInToday: boolean;
  unlockedDeepReports: string[];
  createdAt: string;
  followedSlugs: string[];
  followedSubSectors?: string[];
  unreadMailCount: number;
  unreadDmCount: number;
  adminRolePreset?: import('../lib/adminPermissions').AdminRolePreset;
  adminPermissions?: import('../lib/adminPermissions').AdminPermissionKey[];
  adminDisabled?: boolean;
  adminNote?: string;
}

export interface AdminAccountSummary {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  adminRolePreset: import('../lib/adminPermissions').AdminRolePreset;
  adminPermissions: import('../lib/adminPermissions').AdminPermissionKey[];
  adminDisabled: boolean;
  adminNote?: string;
  isPrimaryAdmin: boolean;
  createdAt: string;
  createdBy?: string;
  updatedAt?: string;
}

export interface AdminPermissionAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: 'CREATE_ADMIN' | 'UPDATE_PERMISSIONS' | 'DISABLE_ADMIN' | 'ENABLE_ADMIN' | 'DELETE_ADMIN';
  targetAdminId: string;
  targetAdminName: string;
  targetEmail: string;
  detail: string;
  createdAt: string;
}

export interface EditorialVoiceTelemetry {
  activeRuleCount: number;
  sampledCount: number;
  passedCount: number;
  passRatePct: number;
  avgScore: number;
  verbatimQuotePolicyZh: string;
}

export interface HarvesterModuleTelemetryItem {
  moduleId: string;
  code: string;
  nameZh: string;
  nameEn: string;
  category: 'GLOBAL_DEALS' | 'CN_MEDIA' | 'VC_PORTFOLIO' | 'EARLY_AI' | 'LIVE_WEB' | 'RESEARCH_KB' | 'VOICE_ENGINE';
  status: 'HEALTHY' | 'PARTIAL' | 'IDLE' | 'ERROR';
  totalRuns: number;
  lastRunAt: string | null;
  lastDurationMs: number;
  ingestedCount: number;
  totalCoveredRecords: number;
  blockedOrFilteredCount: number;
  successRatePct: number;
  summaryZh: string;
  workflowKind?: WorkflowKind;
  recentChannels?: Array<{
    name: string;
    status: 'OK' | 'PARTIAL' | 'ERROR';
    fetched: number;
    accepted: number;
    durationMs: number;
    note?: string;
  }>;
}

export interface CollectModuleTelemetryPayload {
  generatedAt: string;
  totalCompanies: number;
  totalClaims: number;
  totalSignals: number;
  totalWorkflowRuns: number;
  activeModulesCount: number;
  healthyModulesCount: number;
  editorialVoice: EditorialVoiceTelemetry;
  modules: HarvesterModuleTelemetryItem[];
}

export interface UserMail {
  id: string;
  title: string;
  body: string;
  time: string;
  companySlug?: string;
  read: boolean;
}

export interface UserAlertRule {
  id: string;
  name: string;
  description: string;
  signalFilter: 'ALL' | 'FUNDING' | 'PRICING_CHANGE' | 'PRODUCT_LAUNCH';
  enabled: boolean;
}

export interface BillingOrder {
  id: string;
  planCode: string;
  planName: string;
  amountCny: number;
  mode: string;
  status: 'PAID_SANDBOX';
  createdAt: string;
}

export type BbsCategory = '找服务' | '找合作' | '找投资' | '找人才';

export interface BbsReply {
  id: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  content: string;
  createdAt: string;
}

export interface BbsThread {
  id: string;
  category: BbsCategory;
  title: string;
  content: string;
  track: string;
  stageOrBudget: string;
  relatedCompanySlug?: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  pinned?: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  replies: BbsReply[];
}

export interface DmMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface DmThread {
  id: string;
  participantIds: string[];
  peerName: string;
  peerBadge: string;
  subject: string;
  unreadByUserIds: string[];
  updatedAt: string;
  messages: DmMessage[];
}

export type WorkflowKind =
  | 'GLOBAL_6REGION_HARDTECH_HARVEST'
  | 'CN_ZERO2IPO_MEDIA_HARVEST'
  | 'VC_HARDTECH_HARVEST'
  | 'AI_EARLY_STAGE_HARVEST'
  | 'SECTOR_STAGE_COLLECTION'
  | 'COMPANY_COLLECTION'
  | 'TECH_RAG_KB'
  | 'COMPANY_DEEP_RESEARCH';

export interface CnMediaChannelTelemetry {
  channelId: string;
  channelName: string;
  channelType:
    | 'WECHAT_OFFICIAL'
    | 'WECHAT_SUBSCRIPTION'
    | 'XIAOHONGSHU'
    | 'WECHAT_CHANNELS'
    | 'DIRECT_RSS_DB';
  status: 'OK' | 'PARTIAL' | 'ERROR';
  rawFetched: number;
  parsedDeals: number;
  zero2ipoMatched: number;
  durationMs: number;
  rootCauseHint?: string;
  error?: string;
}

export interface VcSourceTelemetry {
  vcId: string;
  vcName: string;
  vcNameZh: string;
  region: 'US' | 'CN' | 'US_CN';
  sourceUrl: string;
  status: 'OK' | 'PARTIAL' | 'ERROR';
  rawFetched: number;
  hardTechMatched: number;
  preSeriesCEligible: number;
  durationMs: number;
  error?: string;
}

export interface WorkflowStepDeliverable {
  label: string;
  value: string;
}

export interface WorkflowStepLog {
  nodeId?: string;
  name: string;
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'WARN' | 'FAILED' | 'REPAIRED';
  detail: string;
  durationMs: number;
  toolsUsed?: string[];
  deliverables?: WorkflowStepDeliverable[];
  blockerReason?: string;
  repairHint?: string;
  repairedAt?: string;
  repairActionLog?: string;
}

export interface WorkflowRunRecord {
  id: string;
  kind: WorkflowKind;
  title: string;
  params: Record<string, string>;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
  createdBy: string;
  createdAt: string;
  durationMs: number;
  steps: WorkflowStepLog[];
  summary: string;
  repairedCount?: number;
  repairedAt?: string;
  repairActionLog?: string;
  matchedCompanies: Array<{
    slug: string;
    name: string;
    subSector: string;
    bmCoveragePct: number;
  }>;
  resultPayload: Record<string, unknown>;
}

export interface PublicHomePayload {
  meta: {
    totalCompanies: number;
    totalClaims: number;
    totalSignals: number;
    totalComparables: number;
    avgBmCoveragePct: number;
  };
  domains: Array<{
    id: string;
    name: string;
    description: string;
    companyCount: number;
  }>;
  teaserCompanies: KnowledgeCompanyNode[];
  weeklySample?: {
    slug: string;
    name: string;
    subSector: string;
    macroDomain: string;
    fundingRound: string;
    fundingAmountUsd: number | null;
    oneLiner: string;
    claimCount: number;
    bmCoveragePct: number;
    avgScore: number | null;
    weekKey: string;
    reasonZh: string;
    reasonEn: string;
  } | null;
  pricing: {
    currency: string;
    mode: string;
    note: string;
    plans: PricingPlan[];
  };
  hasAdminConfigured: boolean;
}

export interface AnnotationReply {
  id: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  content: string;
  createdAt: string;
}

export type AnnotationKind = 'HIGHLIGHT' | 'COMMENT';

export interface CompanyAnnotation {
  id: string;
  companySlug: string;
  companyName: string;
  anchorId: string;
  anchorLabel: string;
  quoteText: string;
  comment: string;
  annotationKind?: AnnotationKind;
  linkedTopicId?: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  pinned?: boolean;
  status: 'ACTIVE' | 'HIDDEN';
  moderationNote?: string;
  likedByUserIds?: string[];
  isEditorialPick?: boolean;
  createdAt: string;
  updatedAt?: string;
  replies: AnnotationReply[];
}

export type DiscussionTag = '商业模式' | '定价策略' | '中国复刻' | '竞品对比' | '风险质疑';

export interface CompanyDiscussionTopic {
  id: string;
  companySlug: string;
  companyName: string;
  tag: DiscussionTag;
  title: string;
  content: string;
  quotedText?: string;
  anchorLabel?: string;
  sourceAnnotationId?: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  pinned?: boolean;
  status: 'ACTIVE' | 'HIDDEN';
  moderationNote?: string;
  likedByUserIds?: string[];
  isEditorialPick?: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  replies: BbsReply[];
}

export type AdminCommentKind = 'ANNOTATION' | 'DISCUSSION';
export type CommentRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface AdminManagedComment {
  id: string;
  kind: AdminCommentKind;
  companySlug: string;
  companyName: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  title?: string;
  quoteText?: string;
  anchorLabel?: string;
  tag?: DiscussionTag;
  content: string;
  status: 'ACTIVE' | 'HIDDEN';
  pinned: boolean;
  isEditorialPick: boolean;
  moderationNote?: string;
  likeCount: number;
  replyCount: number;
  riskLevel: CommentRiskLevel;
  riskFlags: string[];
  createdAt: string;
  updatedAt: string;
}

export type CommentGovernanceAction =
  | 'CREATE'
  | 'UPDATE'
  | 'PIN'
  | 'UNPIN'
  | 'HIDE'
  | 'RESTORE'
  | 'DELETE'
  | 'BATCH_HIDE'
  | 'BATCH_RESTORE'
  | 'BATCH_PIN'
  | 'BATCH_UNPIN'
  | 'BATCH_DELETE'
  | 'AUTO_HIDE_RISKY';

export interface CommentGovernanceAuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: CommentGovernanceAction;
  targetKind: AdminCommentKind | 'BATCH';
  targetId: string;
  companySlug?: string;
  companyName?: string;
  authorName?: string;
  reason: string;
  createdAt: string;
}

export interface CommentGovernanceMetrics {
  total: number;
  active: number;
  hidden: number;
  pinned: number;
  flaggedHigh: number;
  flaggedMedium: number;
  uniqueCompanies: number;
  uniqueUsers: number;
  healthScore: number;
  topCompanies: Array<{ slug: string; name: string; count: number; flaggedCount: number }>;
  topUsers: Array<{ userId: string; name: string; count: number; flaggedCount: number }>;
}

export interface AdminCommentFilter {
  companySlug?: string;
  authorId?: string;
  status?: 'ALL' | 'ACTIVE' | 'HIDDEN';
  kind?: 'ALL' | AdminCommentKind;
  pinnedOnly?: boolean;
  flaggedOnly?: boolean;
  query?: string;
}

export interface AdminCommentsPayload {
  comments: AdminManagedComment[];
  metrics: CommentGovernanceMetrics;
  auditLogs: CommentGovernanceAuditLog[];
  companyOptions: Array<{ slug: string; name: string; count: number }>;
  userOptions: Array<{ userId: string; name: string; count: number }>;
}

export interface CreateAdminCommentInput {
  companySlug: string;
  kind: AdminCommentKind;
  content: string;
  title?: string;
  quoteText?: string;
  anchorLabel?: string;
  tag?: DiscussionTag;
  pinned?: boolean;
}

export interface UpdateAdminCommentInput {
  kind?: AdminCommentKind;
  content?: string;
  title?: string;
  status?: 'ACTIVE' | 'HIDDEN';
  pinned?: boolean;
  moderationNote?: string;
}

export type BatchCommentGovernanceAction =
  | 'HIDE'
  | 'RESTORE'
  | 'PIN'
  | 'UNPIN'
  | 'DELETE'
  | 'AUTO_HIDE_RISKY';

export interface BatchGovernCommentsInput {
  action: BatchCommentGovernanceAction;
  ids?: string[];
  reason?: string;
}

export interface AdminModerationPayload {
  annotations: CompanyAnnotation[];
  discussions: CompanyDiscussionTopic[];
  bbsThreads: BbsThread[];
  dmThreads: Array<DmThread & { ownerName: string }>;
}

export interface WalletPayload {
  user: PublicUser;
  packs: PointsPack[];
  ledger: PointsLedgerEntry[];
  verificationRequests: VerificationRequest[];
  tips: CompanyTipSubmission[];
  suggestions?: MemberSuggestion[];
  suggestionRewardQuota?: {
    rewardPoints: number;
    dailyLimit: number;
    rewardedToday: number;
    remainingRewardedToday: number;
  };
  customRagReports: CustomRagReportRecord[];
  orders: BillingOrder[];
}

export interface AdminGovernancePayload {
  users: PublicUser[];
  verificationRequests: VerificationRequest[];
  companyTips: CompanyTipSubmission[];
  memberSuggestions?: MemberSuggestion[];
  recentLedger: PointsLedgerEntry[];
  ddReportRequests?: DdReportRequest[];
}

// ---- Standardized Due Diligence Draft Report, BP Uploads & Tech RAG KB ----

export interface VerifiedEvidenceItem {
  claimId: string;
  claimType: string;
  claimText: string;
  quoteVerbatim?: string;
  sourceUrl?: string;
  artifactSha256?: string;
  evidenceIds?: string[];
  status: string;
}

export interface DueDiligenceSection {
  no: string;
  key: string;
  titleZh: string;
  titleEn: string;
  summary: string;
  bullets: string[];
  verificationStatus: 'VERIFIED' | 'UNVERIFIED_DRAFT' | 'NEEDS_DD';
  verifiedEvidence?: VerifiedEvidenceItem[];
}

export type UnverifiedNarrativeSectionKey =
  | 'intro'
  | 'product'
  | 'highlights'
  | 'shareholders'
  | 'competitors';

export interface UnverifiedNarrativeSection {
  no: string;
  key: UnverifiedNarrativeSectionKey;
  titleZh: string;
  titleEn: string;
  body: string;
}

export interface UnverifiedNarrativeSummary {
  text: string;
  charCount: number;
  dimensionsCovered: string[];
  sections: UnverifiedNarrativeSection[];
  generatedAt: string;
}

export interface DraftDueDiligenceReport {
  companySlug: string;
  companyName: string;
  verificationTier: VerificationTier;
  generatedAt: string;
  disclaimerZh: string;
  disclaimerEn: string;
  unverifiedNarrativeSummary: UnverifiedNarrativeSummary;
  verifiedHighConfidenceSummary: {
    verifiedClaimCount: number;
    verifiedSignalCount: number;
    primarySourceCount: number;
    verifiedSectionsCount: number;
  };
  metadata: {
    country: string;
    aiCategory: AiCategory;
    fundingRound: string;
    fundingAmountUsd: number | null;
    macroDomain: string;
    subSector: string;
    hq: string;
  };
  sections: DueDiligenceSection[];
  ddInterviewQuestions: string[];
}

export interface CompanyBpRecord {
  id: string;
  companySlug: string;
  companyName: string;
  title: string;
  versionLabel: string;
  fundingTarget: string;
  highlights: string;
  fileName?: string;
  fileMime?: string;
  fileSizeBytes?: number;
  storedFileKey?: string;
  externalUrl?: string;
  visibility: 'MEMBERS_ONLY' | 'VERIFIED_INVESTORS_ONLY';
  uploaderId: string;
  uploaderName: string;
  uploaderBadge: string;
  uploaderPersona: PersonaType;
  createdAt: string;
}

export type TechProgressStage =
  | 'RESEARCH_PROTOTYPE'
  | 'ENGINEERING_PILOT'
  | 'COMMERCIAL_SCALE'
  | 'INDUSTRY_BENCHMARK';

export type TechCapabilityLevel = 'L1' | 'L2' | 'L3' | 'L4';

export interface TechKnowledgeDoc {
  id: string;
  domainId: string;
  macroDomain: string;
  subSector: string;
  aiCategory: AiCategory;
  titleZh: string;
  titleEn: string;
  trlRange: string;
  summaryZh: string;
  summaryEn: string;
  keyTechnologies: string[];
  maturityBenchmarks: string[];
  keywords: string;
}

export interface TaxonomyReviewRecommendation {
  currentMacroDomain: string;
  currentSubSector: string;
  recommendedMacroDomain: string;
  recommendedSubSector: string;
  confidencePct: number;
  isMismatch: boolean;
  rationale: string;
  supportingTechIds: string[];
  overrideApplied?: boolean;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface TechPaperRecord {
  id: string;
  title: string;
  venue: string;
  year: string;
  authorsOrTeam: string;
  coreContributionZh: string;
  productRelevanceZh: string;
  citationImpact: string;
  sourceUrl?: string;
  origin: 'COLLECTED_CLAIM' | 'DOMAIN_KB';
}

export interface TechPatentRecord {
  patentNo: string;
  jurisdiction: string;
  title: string;
  status: 'GRANTED' | 'PUBLISHED' | 'PENDING';
  filingYear: string;
  coreClaimZh: string;
  moatAnalysisZh: string;
  riskOrWhitespaceZh: string;
  origin: 'COLLECTED_CLAIM' | 'DOMAIN_KB';
}

export interface TechPaperPatentAnalysis {
  papers: TechPaperRecord[];
  patents: TechPatentRecord[];
  academicDepthScore: number;
  patentMoatScore: number;
  translationVelocityZh: string;
  ipSynthesisZh: string;
  ipRiskAlerts: string[];
}

export interface CompanyTechAssessment {
  companySlug: string;
  companyName: string;
  aiCategory: AiCategory;
  progressStage: TechProgressStage;
  progressLabelZh: string;
  progressLabelEn: string;
  progressRationale: string;
  capabilityLevel: TechCapabilityLevel;
  capabilityLabelZh: string;
  capabilityLabelEn: string;
  capabilityScore: number;
  techDirections: Array<{
    docId: string;
    titleZh: string;
    titleEn: string;
    aiCategory: AiCategory;
    trlRange: string;
    relevancePct: number;
    matchedTags: string[];
    summaryZh: string;
    summaryEn: string;
  }>;
  paperPatentAnalysis: TechPaperPatentAnalysis;
  taxonomyReview: TaxonomyReviewRecommendation;
  evaluatedAt: string;
}

// ---- Model API Adapter Layer & Hierarchical Multi-Agent Site Orchestrator ----

export type ModelProviderId = 'gemini' | 'openai_compatible' | 'anthropic' | 'deepseek' | 'ollama_local';

export type ModelAdapterSlotId =
  | 'gemini_hydrogen'
  | 'gemini_flash_lite'
  | 'openai_compat'
  | 'anthropic_claude'
  | 'deepseek_reasoner'
  | 'ollama_local';

export interface ModelAdapterStatus {
  slotId: ModelAdapterSlotId;
  provider: ModelProviderId;
  labelZh: string;
  labelEn: string;
  modelId: string;
  envVarName: string;
  configured: boolean;
  isDefaultPrimary: boolean;
  capabilities: string[];
  recommendedForZh: string;
  recommendedForEn: string;
  lastPingStatus?: 'OK' | 'UNCONFIGURED' | 'ERROR';
  lastPingLatencyMs?: number;
  lastPingMessage?: string;
}

export type SubAgentId =
  | 'collection'
  | 'knowledge_rag'
  | 'moderation'
  | 'governance'
  | 'editorial_spotlight';

export type OrchestratorRunMode = 'AUDIT_ONLY' | 'AUTO_REMEDIATE';

export type ModelProviderProtocol = 'openai_compatible' | 'anthropic' | 'gemini';

export type AgentRuntimeHarness =
  | 'native_starace'
  | 'claude_code'
  | 'openai_codex'
  | 'pi_agent';

export interface CustomModelProviderRecord {
  id: string;
  name: string;
  protocol: ModelProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  apiKeyEnvVar: string;
  configuredInEnv?: boolean;
  enabled: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  lastPingStatus?: 'OK' | 'UNCONFIGURED' | 'ERROR';
  lastPingLatencyMs?: number;
  lastPingMessage?: string;
}

export interface AgentHarnessProfile {
  id: AgentRuntimeHarness;
  nameZh: string;
  nameEn: string;
  vendor: string;
  strengthsZh: string;
  strengthsEn: string;
  recommendedModels: string[];
}

export interface SubAgentConfig {
  id: SubAgentId;
  nameZh: string;
  nameEn: string;
  sectionZh: string;
  sectionEn: string;
  descriptionZh: string;
  descriptionEn: string;
  enabled: boolean;
  modelSlot: ModelAdapterSlotId;
  runtimeHarness?: AgentRuntimeHarness;
  customProviderId?: string;
  autoRemediateAllowed: boolean;
}

export interface SiteOrchestratorConfig {
  masterModelSlot: ModelAdapterSlotId;
  masterCustomProviderId?: string;
  fallbackModelSlot: ModelAdapterSlotId;
  autopilotEnabled: boolean;
  runMode: OrchestratorRunMode;
  scheduleIntervalMinutes: number;
  maxConcurrentAgents: number;
  subAgents: SubAgentConfig[];
  updatedAt: string;
}

export interface SubAgentExecutionReport {
  agentId: SubAgentId;
  agentNameZh: string;
  agentNameEn: string;
  modelSlot: ModelAdapterSlotId;
  modelUsed: string;
  runtimeHarness?: AgentRuntimeHarness;
  providerLabel?: string;
  toolsInvoked?: string[];
  status: 'COMPLETED' | 'SKIPPED' | 'WARNING';
  durationMs: number;
  findingsCount: number;
  actionsTakenCount: number;
  summary: string;
  actions: string[];
  recommendations: string[];
}

export interface SiteAgentRunRecord {
  id: string;
  trigger: 'MANUAL_MASTER' | 'SINGLE_SUB_AGENT' | 'AUTOPILOT';
  targetSubAgent?: SubAgentId;
  mode: OrchestratorRunMode;
  masterModel: string;
  plannerSource: 'LLM_GEMINI' | 'LLM_CUSTOM_PROVIDER' | 'STRUCTURED_SUPERVISOR';
  status: 'COMPLETED' | 'PARTIAL';
  createdAt: string;
  createdBy: string;
  durationMs: number;
  masterPlanSummary: string;
  siteHealthBefore: number;
  siteHealthAfter: number;
  subReports: SubAgentExecutionReport[];
}

export interface SiteOrchestratorPayload {
  config: SiteOrchestratorConfig;
  adapters: ModelAdapterStatus[];
  customProviders: CustomModelProviderRecord[];
  harnesses: AgentHarnessProfile[];
  autopilotStatus?: {
    active: boolean;
    intervalMinutes: number;
    nextRunAt: string | null;
    lastRunAt: string | null;
    totalAutopilotRuns: number;
  };
  wiredPipelines?: Array<{
    id: string;
    labelZh: string;
    status: 'CONNECTED' | 'STANDBY';
    detailZh: string;
  }>;
  editorialVoice?: EditorialVoiceTelemetry;
  telemetry: {
    totalCompanies: number;
    unverifiedDrafts: number;
    taxonomyMismatches: number;
    flaggedComments: number;
    hiddenComments: number;
    pendingVerifications: number;
    pendingTips: number;
    unreadDmThreads: number;
    siteHealthScore: number;
  };
  runs: SiteAgentRunRecord[];
}
