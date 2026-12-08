export type Role = "STUDENT" | "COMMUNITY" | "ADMIN";

export interface StudentProfile {
	collegeName: string;
	department: string;
	semester: number;
	studentId: string;
}

export type ActivityStatus =
	| "PENDING"
	| "VERIFIED"
	| "REJECTED"
	| "NEEDS_INFO";

export type ReportStatus =
	| "PENDING_REVIEW"
	| "NEEDS_INFO"
	| "APPROVED"
	| "UNDER_INVESTIGATION"
	| "SUBMITTED"
	| "UNDER_REVIEW"
	| "INVESTIGATING"
	| "RESOLVED"
	| "REJECTED";

export interface User {
	id: string;
	name: string;
	email: string;
	role: Role;
	isDemo?: boolean;
	points?: number;
	impactPoints?: number;
	avatarUrl?: string;
	studentProfile?: StudentProfile;
}

export type SDGWorkflowStatus = "DRAFT" | "PENDING" | "PUBLISHED" | "REJECTED" | "ARCHIVED";

export interface SDGTranslationContent {
	title: string;
	shortDescription: string;
	overview: string;
	problems: string[];
	examples: string[];
	causes: string[];
	affectedGroups: string[];
	consequences: string[];
	whyItMatters: string;
	solutions: string[];
	projectIdeas: string[];
	targets: string[];
	references: string[];
}

export interface SDGContent extends SDGTranslationContent {
	bannerImageUrl: string;
	language: "en" | "kn";
	kannadaContent?: SDGTranslationContent;
}

export interface SDG extends SDGContent {
	id: number;
	code: string;
	description?: string;
	color?: string;
	icon?: string;
	actions?: string[];
	targetCount?: number;
	category?: "People" | "Prosperity" | "Planet" | "Peace" | "Partnership";
	status?: SDGWorkflowStatus;
	isActive?: boolean;
	hasPublishedContent?: boolean;
	updatedAt?: string;
	publishedAt?: string;
	submittedAt?: string;
	reviewedAt?: string;
	reviewNote?: string;
	draftContent?: SDGContent;
	publishedContent?: SDGContent;
	progress?: number;
	completedActions?: number;
	totalActions?: number;
	relatedChallenges?: Challenge[];
	relatedProjects?: Project[];
	relatedActivities?: Activity[];
}

export interface SDGStats {
	totalGoals: number;
	totalPillars: number;
	totalTargets: number;
}

export interface ChallengeTask {
	id: string;
	title: string;
	instructions: string;
	evidenceType?: "PHOTO_AND_DESCRIPTION" | "PHOTO" | "DESCRIPTION" | "DOCUMENT" | "DAILY_LOG";
}

export interface ChallengeTaskProgress {
	taskId: string;
	completed: boolean;
	description?: string;
	evidenceUrls?: string[];
	completedAt?: string | null;
	updatedAt?: string;
}

export interface Challenge {
	id: string;
	slug?: string;
	title: string;
	isDemo?: boolean;
	description: string;
	objective?: string;
	termsAndSafety?: string;
	organizerName?: string;
	coverImageUrl?: string;
	category?: string;
	evidenceType?: "PHOTO_AND_DESCRIPTION" | "PHOTO" | "DESCRIPTION" | "DOCUMENT" | "DAILY_LOG";
	sdgId: number;
	sdgNumbers?: number[];
	points: number;
	deadline?: string;
	startDate?: string;
	endDate?: string;
	durationDays?: number;
	maxParticipants?: number | null;
	participants?: number;
	status?: string;
	computedStatus?: "ACTIVE" | "UPCOMING" | "COMPLETED" | "DRAFT" | "PENDING_REVIEW" | "PAUSED" | "ARCHIVED";
	difficulty?: "Easy" | "Medium" | "Hard";
	instructions?: string[];
	requirements?: string[];
	tasks?: ChallengeTask[];
	requiredSubmissions?: number;
	isFull?: boolean;
	joined?: boolean;
	myParticipationStatus?: "JOINED" | "IN_PROGRESS" | "COMPLETED" | "WITHDRAWN" | string;
	relatedProject?: { id: string; title: string; description: string; imageUrl?: string } | null;
	relatedProjectId?: string | null;
	relatedProjectIds?: string[];
	relatedProjects?: Array<{ id: string; title: string; description: string; imageUrl?: string }>;
	myTaskProgress?: ChallengeTaskProgress[];
	mySubmissions?: Activity[];
	challengePointsEarned?: number;
	myProgress?: {
		submitted: number;
		pending: number;
		verified: number;
		completionPercent: number;
		requiredSubmissions: number;
	};
}

export interface ChallengeListResponse {
	items: Challenge[];
	pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ChallengeStats {
	activeChallenges: number;
	upcomingChallenges: number;
	completedChallenges: number;
	participants: number;
	verifiedActions: number;
}

export interface AdminChallengeStats {
	total: number;
	drafts: number;
	pendingReview: number;
	published: number;
	active: number;
	upcoming: number;
	completed: number;
	expired: number;
	archived: number;
	pendingSubmissions: number;
}

export interface Activity {
	id: string;
	title: string;
	isDemo?: boolean;
	description: string;
	sdgId: number;
	userId?: string;
	challengeId?: string;
	evidenceUrl?: string;
	evidenceUrls?: string[];
	measurableResult?: string;
	completionDate?: string;
	completedTaskIds?: string[];
	status: ActivityStatus;
	points?: number;
	createdAt?: string;
	reviewedAt?: string;
	rejectionReason?: string;
	reviewNote?: string;
	location?: string;
	category?: string;
	quantity?: number;
	latitude?: number;
	longitude?: number;
	projectId?: string;
}

export type EnvironmentalActivityType =
	| "TREE_PLANTATION"
	| "TREE_SURVIVAL"
	| "WATER_CONSERVATION"
	| "RENEWABLE_ENERGY"
	| "WASTE_REDUCTION"
	| "CLIMATE_ACTION"
	| "MARINE_PROTECTION"
	| "BIODIVERSITY";

export interface EnvironmentalSubmission {
	id: string;
	type: EnvironmentalActivityType;
	title: string;
	description: string;
	location: string;
	activityDate?: string;
	quantity: number;
	unit: string;
	measurementMethod?: string;
	speciesName?: string;
	evidenceUrls: string[];
	beforeImageUrl?: string;
	afterImageUrl?: string;
	status: "PENDING" | "VERIFIED" | "REJECTED";
	reviewNote?: string | null;
	submittedAt: string;
	reviewedAt?: string;
}

export interface EnvironmentalSummary {
	totalActivities: number;
	verifiedActivities: number;
	pendingActivities: number;
	rejectedActivities: number;
	treePlantation: number;
	treeSurvival: number;
	waterSaved: number;
	renewableEnergy: number;
	wasteReduced: number;
	climateActions: number;
	marineActions: number;
	biodiversityObservations: number;
	environmentalSDGs: number[];
	totals: {
		trees: number;
		treeSurvival: number;
		litres: number;
		kwh: number;
		wasteKg: number;
		climateActions: number;
		marineActions: number;
		speciesObservations: number;
		verifiedSubmissions: number;
	};
	monthlyAnalytics: Array<{
		month: string;
		trees: number;
		treeSurvival: number;
		litres: number;
		kwh: number;
		wasteKg: number;
		climateActions: number;
		marineActions: number;
		speciesObservations: number;
		verifiedSubmissions: number;
	}>;
	sdgNumbers: number[];
}

export interface Project {
	id: string;
	message?: string;
	title: string;
	isDemo?: boolean;
	description: string;
	sdgId: number;
	ownerId?: string;
	ownerName?: string;
	imageUrl?: string;
	category?: "Environment" | "Education" | "Community" | "Health" | "Technology" | "Agriculture" | "Water Conservation" | "Energy" | "Other";
	problem?: string;
	objective?: string;
	solution?: string;
	teamSize?: number;
	skillsRequired?: string[];
	expectedImpact?: string;
	objectives?: string[];
	visibility?: "PUBLIC" | "PRIVATE";
	status?: "DRAFT" | "PENDING" | "CHANGES_REQUESTED" | "PUBLISHED" | "REJECTED" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
	approvalStatus?: "PENDING_REVIEW" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "ARCHIVED";
	submittedBy?: string;
	reviewedBy?: string | null;
	reviewedAt?: string | null;
	reviewNote?: string;
	computedStatus?: "DRAFT" | "PENDING" | "CHANGES_REQUESTED" | "PUBLISHED" | "REJECTED" | "ACTIVE" | "UPCOMING" | "COMPLETED" | "ARCHIVED";
	participantCount?: number;
	members?: number;
	progress?: number;
	location?: string;
	startDate?: string;
	endDate?: string;
	joined?: boolean;
	canParticipate?: boolean;
	sdgNumbers?: number[];
	membershipStatus?: "NONE" | "PENDING" | "INVITED" | "APPROVED" | "REJECTED" | "REMOVED";
	milestones?: Array<{ id: string; title: string; description?: string; status: "PENDING" | "IN_PROGRESS" | "COMPLETED"; dueDate?: string; assignedTo?: string; completedAt?: string }>;
	discussions?: Array<{ id: string; authorName: string; message: string; createdAt: string }>;
	team?: Array<{ id: string; membershipId?: string; name: string; email?: string; role: "OWNER" | "LEADER" | "MEMBER"; status?: string }>;
	membershipRequests?: Array<{ id: string; membershipId: string; name: string; email: string; createdAt?: string }>;
	evidence?: ProjectEvidence[];
	activities?: Activity[];
	relatedChallenges?: Array<{ id: string; title: string; description: string; sdgId: number; endDate?: string }>;
}

export interface ProjectEvidence {
	id: string;
	projectId: string;
	isDemo?: boolean;
	milestoneId?: string | null;
	submittedBy?: string;
	description: string;
	files: Array<{ url: string; publicId?: string; resourceType?: string }>;
	sdgNumbers: number[];
	status: "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "REVIEWING";
	reviewComment?: string;
	createdAt?: string;
	projectTitle?: string;
	submitterName?: string;
	submitterEmail?: string;
}

export interface ProjectListResponse {
	items: Project[];
	pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ProjectStats {
	publishedProjects: number;
	activeProjects: number;
	upcomingProjects: number;
	completedProjects: number;
	uniqueParticipants: number;
	verifiedSdgs: number;
}

export interface CommunityReport {
	id: string;
	title: string;
	isDemo?: boolean;
	description: string;
	category: string;
	priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
	location?: string;
	latitude?: number;
	longitude?: number;
	sdgNumbers?: number[];
	status: ReportStatus;
	createdAt?: string;
	createdBy?: string;
	reviewNote?: string;
	assignedTeam?: string;
	assignedToName?: string;
	reporterName?: string;
	reporterEmail?: string;
	imageUrls?: string[];
	resolutionDetails?: string;
	resolutionEvidenceUrl?: string;
	resolutionVerificationReason?: string;
	relatedProjectIds?: string[];
	relatedChallengeIds?: string[];
	updates?: Array<{ id: string; message: string; status?: ReportStatus; isPublic?: boolean; authorName?: string; createdAt: string }>;
	upvotes?: number;
	upvoted?: boolean;
	comments?: Array<{ id: string; userId: string; authorName: string; message: string; createdAt: string }>;
	statusHistory?: Array<{ status: ReportStatus; changedByName?: string; note: string; createdAt: string }>;
}

export interface CommunityReportListResponse {
	items: CommunityReport[];
	pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CommunityReportStats {
	total: number;
	pendingReview?: number;
	needsInfo?: number;
	approved?: number;
	underInvestigation?: number;
	submitted?: number;
	underReview?: number;
	investigating?: number;
	resolved: number;
	rejected?: number;
	resolutionRate?: number;
	reportsByCategory?: Array<{ category: string; count: number }>;
	reportsBySdg?: Array<{ sdgNumber: number; count: number }>;
	monthlyReports?: Array<{ month: string; count: number }>;
}

export interface ReportCategory {
	id: string;
	name: string;
	slug: string;
	description: string;
	icon: string;
	relatedSdgNumbers: number[];
	active: boolean;
}

export interface CommunityActivity {
	id: string;
	title: string;
	description: string;
	sdgNumbers: number[];
	relatedProjectIds?: string[];
	relatedChallengeIds?: string[];
	location: string;
	eventDate: string;
	registrationDeadline: string;
	maxParticipants?: number | null;
	registeredCount: number;
	requiredMaterials: string[];
	safetyInstructions: string[];
	coverImageUrl?: string;
	status: "DRAFT" | "PUBLISHED" | "ONGOING" | "COMPLETED" | "CANCELLED";
	organizerName?: string;
	rewardPoints?: number;
	isDemo?: boolean;
	myRegistration?: { id: string; status: string; registeredAt: string } | null;
}

export interface CommunityActivityRegistration {
	id: string;
	activityId: string;
	studentId: string;
	studentName?: string;
	studentEmail?: string;
	status: "REGISTERED" | "ATTENDED" | "EVIDENCE_SUBMITTED" | "VERIFIED" | "CANCELLED";
	registeredAt: string;
	evidence?: Array<{ id: string; description: string; evidenceUrls: string[]; status: string; reviewComment?: string }>;
	activity?: CommunityActivity | null;
}

export interface ChatMessage {
	id: string;
	conversationId?: string;
	content: string;
	createdAt: string;
	attachmentUrl?: string;
	attachmentType?: "IMAGE" | "FILE";
	attachmentName?: string;
	attachmentMimeType?: string;
	attachmentSize?: number;
	deliveredTo?: string[];
	readBy?: string[];
	author: {
		id: string;
		name: string;
		role: Role;
		avatarUrl?: string;
	};
}

export type ChatConversationKind = "DIRECT" | "GROUP" | "COMMUNITY" | "SDG" | "PROJECT" | "CHALLENGE";

export interface ChatConversation {
	id: string;
	type: ChatConversationKind;
	title: string;
	createdBy?: string;
	contextId?: string;
	createdAt: string;
	updatedAt?: string;
	lastActivityAt?: string;
	lastMessage?: ChatMessage | null;
	unreadCount: number;
	muted?: boolean;
	otherUserId?: string;
	members: Array<{ id: string; name: string; role: Role; avatarUrl?: string }>;
}

export interface ChatUser {
	id: string;
	name: string;
	email: string;
	role: Role;
	avatarUrl?: string;
}

export interface ChatModerationReport {
	id: string;
	messageId: string;
	conversationId: string;
	reason: string;
	createdAt: string;
	content: string;
	attachmentUrl?: string;
	conversation: string;
	reporter: { id: string; name: string; email: string };
	author: { id: string; name: string; email: string };
}

export interface Certificate {
	id: string;
	certificateNumber: string;
	title: string;
	issuedAt: string;
	status: "PENDING" | "ACTIVE" | "REJECTED" | "REVOKED";
	verificationUrl?: string;
	activityId?: string;
	userId?: string;
}

export interface ImpactStats {
	totalActivities: number;
	verifiedActivities: number;
	totalPoints: number;
	projects: number;
	trees: number;
	communityReports: number;
	sdgsImpacted: number;
}

export interface LeaderboardUser {
	id: string;
	name: string;
	points: number;
	activities: number;
	rank: number;
}

export interface DashboardData {
	user: User | null;
	stats: {
		totalActivities: number;
		verifiedActivities: number;
		approvedActivities: number;
		pendingSubmissions: number;
		totalPoints: number;
		projects: number;
		activeProjects: number;
		challenges: number;
		completedChallenges: number;
		certificates: number;
		earnedBadges: number;
		sdgsImpacted: number;
		environmentalSubmissions: number;
		reportsSubmitted: number;
		reportsResolved: number;
	};
	activities: Activity[];
	notifications: Array<{ id: string; title: string; message: string; createdAt: string; read: boolean }>;
	pointsHistory: Array<{ id: string; points: number; reason: string; sourceType: string; sourceId: string; createdAt: string }>;
	badges: Array<{ id: string; name: string; description: string; icon: string; pointsRequired: number; earned: boolean; awardedAt: string | null }>;
	activityGrowth: Array<{ month: string; activities: number }>;
	sdgImpact: Array<{ name: string; value: number }>;
	joinedChallenges: Array<{ id: string; title: string; status: string; points: number; participants: number; progress: number }>;
	recommendedSdgs: Array<{ id: number; title: string; category: string; shortDescription: string }>;
	recommendedChallenges: Array<{ id: string; title: string; difficulty: string; points: number; participants: number; sdgNumbers: number[] }>;
	projectProgress: Array<{ id: string; title: string; status: string; progress: number; milestones: number; completedMilestones: number }>;
	environmentalImpact: {
		trees: number;
		litres: number;
		wasteKg: number;
		speciesObservations: number;
		verifiedSubmissions: number;
		monthly: Array<{ month: string; verifiedSubmissions: number }>;
	};
	communityAnalytics: {
		reportsByStatus: Array<{ status: string; count: number }>;
		monthlyReports: Array<{ month: string; reports: number }>;
		recentReports: Array<{ id: string; title: string; status: ReportStatus; createdAt: string }>;
	};
	leaderboard: {
		userRank: number;
		topUsers: Array<{ id: string; name: string; points: number; rank: number }>;
	};
}

export interface AdminDashboardData {
	stats: {
		users: number;
		activeUsers: number;
		totalActivities: number;
		pendingActivities: number;
		verifiedActivities: number;
		rejectedActivities: number;
		totalPoints: number;
		certificates: number;
		sdgsCovered: number;
		projects: number;
		participants: number;
		reports: number;
		pendingReports: number;
		reportsUnderReview: number;
		resolvedReports: number;
		environmentalSubmissions: number;
	};
	activityGrowth: Array<{ month: string; activities: number; verifiedActivities: number; users: number }>;
	sdgImpact: Array<{ name: string; value: number }>;
	projectStatuses: Array<{ status: string; count: number }>;
	reportStatuses: Array<{ status: string; count: number }>;
	environmentalImpact: { trees: number; litres: number; wasteKg: number; speciesObservations: number; verifiedSubmissions: number };
	recentAuditLogs: Array<{ id: string; actor: string; action: string; targetType: string; targetId: string; details: string; createdAt: string }>;
}
