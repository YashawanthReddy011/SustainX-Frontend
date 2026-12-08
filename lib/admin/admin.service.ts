import api from "./api";
import type { AdminChallengeStats, Challenge } from "../../types";
import type { HomePageContent } from "../home-page";

export interface AdminActivity { id: string; title: string; description: string; sdg: number; points: number; quantity: number; status: "PENDING" | "VERIFIED" | "REJECTED"; student: string; email: string; evidence: string; location: string; submitted: string; reviewNote?: string }
export interface AdminReport { id: string; isDemo?: boolean; title: string; description: string; category: string; priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT"; location: string; publicLocation?: string; status: "PENDING_REVIEW" | "NEEDS_INFO" | "APPROVED" | "UNDER_INVESTIGATION" | "RESOLVED" | "REJECTED" | "SUBMITTED" | "UNDER_REVIEW" | "INVESTIGATING"; createdAt: string; reviewNote?: string; imageUrls?: string[]; latitude?: number; longitude?: number; sdgNumbers?: number[]; relatedProjectIds?: string[]; relatedChallengeIds?: string[]; resolutionDetails?: string; resolutionEvidenceUrl?: string; resolutionEvidencePublic?: boolean; resolutionVerificationReason?: string; assignedTeam?: string; assignedToName?: string; reporterName?: string; reporterEmail?: string; updates?: Array<{ id: string; message: string; status?: string; isPublic?: boolean; authorName?: string; createdAt: string }>; statusHistory?: Array<{ status: string; changedByName?: string; note: string; createdAt: string }> }
export interface AdminReportCategory { id: string; name: string; description: string; icon: string; relatedSdgNumbers: number[]; active: boolean }
export interface AdminCommunityActivity { id: string; isDemo?: boolean; title: string; description: string; sdgNumbers: number[]; relatedProjectIds?: string[]; relatedChallengeIds?: string[]; location: string; eventDate: string; registrationDeadline: string; maxParticipants?: number | null; registeredCount: number; requiredMaterials: string[]; safetyInstructions: string[]; coverImageUrl?: string; organizerName?: string; rewardPoints?: number; status: "DRAFT" | "PUBLISHED" | "ONGOING" | "COMPLETED" | "CANCELLED" }
export interface AdminCommunityRegistration { id: string; activityId: string; studentId: string; studentName: string; studentEmail: string; status: "REGISTERED" | "ATTENDED" | "EVIDENCE_SUBMITTED" | "VERIFIED" | "CANCELLED"; registeredAt: string; evidence?: Array<{ id: string; description: string; evidenceUrls: string[]; status: string; reviewComment?: string; createdAt?: string }> }
export interface AdminUser { id: string; isDemo?: boolean; name: string; email: string; role: "STUDENT" | "COMMUNITY" | "ADMIN"; phoneNumber?: string; department?: string; permissions?: string[]; points: number; activities: number; status: string; emailVerified?: boolean }
export interface AdminOverview {
	stats: { users: number; students: number; publicUsers: number; activeUsers: number; totalActivities: number; pendingActivities: number; verifiedActivities: number; rejectedActivities: number; pendingSubmissions: number; approvedSubmissions: number; rejectedSubmissions: number; totalPoints: number; totalBadgesEarned: number; challenges: number; activeChallenges: number; challengeParticipation: number; activeProjects: number; completedProjects: number; certificates: number; pendingCertificates: number; sdgsCovered: number; projects: number; participants: number; reports: number; pendingReports: number; reportsUnderReview: number; resolvedReports: number; environmentalSubmissions: number };
	activityGrowth: Array<{ month: string; activities: number; verifiedActivities: number; users: number }>;
	sdgImpact: Array<{ name: string; value: number }>;
	projectCreationTrends: Array<{ month: string; projects: number }>;
	challengeParticipationTrends: Array<{ month: string; participants: number }>;
	environmentalTrends: Array<{ month: string; verifiedActivities: number }>;
	submissionStatuses: Array<{ status: string; count: number }>;
	pointsDistribution: Array<{ source: string; points: number; transactions: number }>;
	userEngagementTrends: Array<{ month: string; engagedUsers: number }>;
	projectStatuses: Array<{ status: string; count: number }>;
	reportStatuses: Array<{ status: string; count: number }>;
	environmentalImpact: { trees: number; litres: number; wasteKg: number; speciesObservations: number; verifiedSubmissions: number };
	recentAuditLogs: Array<{ id: string; actor: string; action: string; targetType: string; targetId: string; details: string; createdAt: string }>;
	pending: AdminActivity[];
}
export interface AdminRewardSettings {
	rules: { activityVerification: { pointsPerUnit: number; minimum: number; maximum: number }; ecoGuardVerification: number; challengeCompletion: number; projectParticipation: number; communityReportResolved: number; sdgLearningCompletion: number };
	badges: Array<{ id: string; slug: string; name: string; description: string; icon: string; pointsRequired: number; isActive: boolean }>;
}
export interface AdminEnvironmentalSubmission { id: string; userId: string; type: "TREE_PLANTATION" | "TREE_SURVIVAL" | "WATER_CONSERVATION" | "RENEWABLE_ENERGY" | "WASTE_REDUCTION" | "CLIMATE_ACTION" | "MARINE_PROTECTION" | "BIODIVERSITY"; title: string; description: string; location: string; activityDate?: string; quantity: number; unit: string; measurementMethod?: string; speciesName?: string; evidenceUrls: string[]; beforeImageUrl?: string; afterImageUrl?: string; sdgNumbers?: number[]; status: "PENDING" | "VERIFIED" | "REJECTED"; reviewNote?: string | null; submittedAt: string; reviewedAt?: string; student: string; email: string; reviewedBy?: string }
export interface AdminEnvironmentalStats { totalActivities: number; verifiedActivities: number; pendingActivities: number; rejectedActivities: number; treePlantation: number; treeSurvival: number; waterSaved: number; renewableEnergy: number; wasteReduced: number; climateActions: number; marineActions: number; biodiversityObservations: number; environmentalSDGs: number[] }
export interface AdminChatReport { id: string; messageId: string; conversationId: string; category: string; reason: string; createdAt: string; reporter: { id: string; name: string; email: string }; author: { id: string; name: string; email: string }; content: string; attachmentUrl?: string; conversation: string }
export type AdminChatReportAction = "DISMISS" | "REMOVE_MESSAGE" | "WARN_USER" | "RESTRICT_USER" | "ESCALATE";
export interface AdminCommunicationOverview {
	stats: { totalConversations: number; activeGroups: number; messagesToday: number; pendingReports: number; activeUsersLast30Days: number; averageModerationResponseMinutes: number };
	messagesPerDay: Array<{ date: string; count: number }>;
	conversationsByType: Array<{ type: string; count: number }>;
	reportsByCategory: Array<{ category: string; count: number }>;
	groupParticipationByDay: Array<{ date: string; count: number }>;
	fileUploadsByType: Array<{ type: string; count: number }>;
}
export interface AdminChatConversation { id: string; isDemo?: boolean; name: string; type: string; members: number; createdBy: string; createdAt: string; status: string }
export interface AdminChatMember { id: string; name: string; role: string; joinedAt?: string }
export interface AdminChatConversationDetail { conversation: AdminChatConversation & { description?: string; category?: string; visibility?: string; joinPermission?: string; messagePermission?: string; groupAdminIds?: string[] }; members: AdminChatMember[] }
export interface AdminOfficialGroup {
	id: string; isDemo?: boolean; title: string; description: string; category: string; imageUrl?: string;
	visibility: "PUBLIC" | "PRIVATE"; joinPermission: "OPEN" | "INVITE_ONLY" | "REQUEST";
	messagePermission: "ALL_MEMBERS" | "ADMINS_ONLY"; status: string; memberCount: number;
}
export type AdminChatRestrictionType = "WARNING" | "TEMPORARY_MESSAGING_RESTRICTION" | "GROUP_RESTRICTION" | "COMMUNICATION_SUSPENSION" | "PERMANENT_COMMUNICATION_BAN";
export interface AdminChatRestriction {
	id: string; userId: string; userName: string; type: AdminChatRestrictionType; reason: string;
	startsAt: string; expiresAt: string | null; appliedBy: string; appealStatus: string; status: string;
	reviewHistory: Array<{ action: string; actorId: string; reason: string; createdAt: string }>;
}
export interface AdminReportedChatFile { messageId: string; reportId: string; conversationId: string; fileName: string; mimeType: string; size: number; uploadedAt: string; reportReason: string; attachmentUrl?: string }
export interface AdminChatAuditEntry { id: string; actor: string; action: string; targetType: string; targetId: string; reason: string; createdAt: string }
export interface AdminChatSettings {
	maxMessageLength: number; messagesPerMinute: number; maxAttachmentSizeMb: number;
	allowedAttachmentTypes: string[]; allowDirectMessages: boolean; allowGroupCreation: boolean;
}
export interface AdminChallenge extends Challenge { slug: string; createdAt: string; updatedAt?: string; createdBy?: string }
export interface AdminChallengeParticipant { userId: string; name: string; email: string; status: string; progress: number; joinedAt: string | null }
export interface AdminChallengeSubmission { id: string; isDemo?: boolean; challengeId: string; challengeTitle?: string; challengeSlug?: string; title: string; description: string; studentId?: string; studentNumber?: string; studentName: string; studentEmail: string; evidenceUrl?: string; evidenceUrls?: string[]; measurableResult?: string; completionDate?: string; completedTaskIds?: string[]; quantity?: number; status: "PENDING" | "NEEDS_INFO" | "VERIFIED" | "REJECTED"; createdAt?: string; reviewedAt?: string; reviewNote?: string; reviewHistory?: Array<{ status: string; note?: string; reviewedBy?: string; createdAt?: string }> }
export interface AdminChallengeInput { title: string; description: string; objective: string; termsAndSafety: string; instructions: string[]; requirements: string[]; tasks?: Array<{ title: string; instructions: string; evidenceType?: NonNullable<Challenge["evidenceType"]> }>; coverImageUrl?: string; category: string; evidenceType: NonNullable<Challenge["evidenceType"]>; sdgNumbers: number[]; difficulty: "Easy" | "Medium" | "Hard"; points: number; startDate: string; endDate: string; durationDays: number; requiredSubmissions: number; maxParticipants?: number | null; relatedProjectId?: string; relatedProjectIds?: string[] }
export interface AdminProject { id: string; isDemo?: boolean; title: string; description: string; problem?: string; objective?: string; solution?: string; teamSize?: number; skillsRequired?: string[]; expectedImpact?: string; objectives?: string[]; category: string; sdgId: number; sdgNumbers: number[]; imageUrl?: string; visibility?: "PUBLIC" | "PRIVATE"; ownerId: string; submittedBy?: string; reviewedBy?: string | null; reviewedAt?: string | null; approvalStatus?: "PENDING_REVIEW" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "ARCHIVED"; ownerName: string; ownerEmail: string; status: "DRAFT" | "PENDING" | "CHANGES_REQUESTED" | "PUBLISHED" | "REJECTED" | "ARCHIVED" | "ACTIVE" | "COMPLETED"; computedStatus: string; participantCount: number; progress: number; startDate?: string; endDate?: string; reviewNote?: string; createdAt?: string }
export interface AdminProjectEvidence { id: string; isDemo?: boolean; projectId: string; projectTitle: string; submittedBy: string; submitterName: string; submitterEmail: string; milestoneId?: string; description: string; files: Array<{ url: string }>; sdgNumbers: number[]; status: "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "REVIEWING"; createdAt?: string; reviewedAt?: string; reviewComment?: string }
export interface AdminProjectStats { totalProjects: number; pendingReview: number; published: number; active: number; completed: number; approvedMembers: number }
export interface AdminProjectMembership { id: string; isDemo?: boolean; projectId: string; userId: string; studentName: string; studentEmail: string; status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED" | "INVITED"; role: "OWNER" | "MEMBER" | "LEADER"; requestDate?: string; joinedAt?: string; reviewedAt?: string }
export interface AdminProjectActivity { id: string; isDemo?: boolean; projectId?: string; recordType?: "TASK" | "SUBMISSION"; title: string; description: string; studentName: string; studentEmail: string; assignedStudents?: string[]; status: string; sdgId?: number; points?: number; evidenceUrl?: string; dueDate?: string; createdAt?: string; reviewedAt?: string; reviewNote?: string }
export interface AdminFrontendPage { id: string; label: string; path: string; description: string; visible: boolean }
export interface AdminHomePageChoices {
	sdgs: Array<{ id: number; title: string }>;
	projects: Array<{ id: string; title: string }>;
	challenges: Array<{ id: string; title: string }>;
}
export interface AdminHomePage {
	draft: HomePageContent;
	published: HomePageContent;
	updatedAt: string | null;
	publishedAt: string | null;
	choices: AdminHomePageChoices;
}
export interface AdminCertificate { id: string; certificateNumber: string; title: string; status: "PENDING" | "ACTIVE" | "REJECTED" | "REVOKED"; issuedAt: string; createdAt?: string; activityId: string; activityTitle: string; userId: string; student: string; email: string; reviewNote?: string; reviewedAt?: string }

export async function getAdminOverview() { return (await api.get<AdminOverview>("/admin/overview")).data; }
export async function getAdminRewardSettings() { return (await api.get<AdminRewardSettings>("/admin/rewards")).data; }
export async function updateAdminRewardSettings(input: AdminRewardSettings) { return (await api.patch<AdminRewardSettings>("/admin/rewards", input)).data; }
export async function getAdminFrontendPages() { return (await api.get<{ pages: AdminFrontendPage[] }>("/admin/site-pages")).data.pages; }
export async function setAdminFrontendPageVisibility(id: string, visible: boolean) { return (await api.patch<AdminFrontendPage>(`/admin/site-pages/${encodeURIComponent(id)}`, { visible })).data; }
export async function getAdminHomePage() { return (await api.get<AdminHomePage>("/admin/home-page")).data; }
export async function saveAdminHomePageDraft(content: HomePageContent) { return (await api.put<{ draft: HomePageContent; updatedAt: string }>("/admin/home-page/draft", content)).data; }
export async function publishAdminHomePage() { return (await api.post<{ published: HomePageContent; publishedAt: string }>("/admin/home-page/publish", {})).data; }
export async function getAdminCertificates(status = "PENDING") { return (await api.get<AdminCertificate[]>("/admin/certificates", { params: { status } })).data; }
export async function reviewAdminCertificate(id: string, decision: "APPROVE" | "REJECT", reviewNote = "") { return (await api.patch<AdminCertificate>(`/admin/certificates/${encodeURIComponent(id)}/review`, { decision, reviewNote })).data; }
export async function getAdminActivities() { return (await api.get<AdminActivity[]>("/admin/activities")).data; }
export async function reviewAdminActivity(id: string, status: "VERIFIED" | "REJECTED", reviewNote?: string) { return (await api.patch<AdminActivity>(`/admin/activities/${encodeURIComponent(id)}/review`, { status, reviewNote })).data; }
export async function getAdminUsers() { return (await api.get<AdminUser[]>("/admin/users")).data; }
export async function createAdminUser(input: Pick<AdminUser, "name" | "email" | "role"> & Partial<Pick<AdminUser, "phoneNumber" | "department">> & { password: string }) { return (await api.post<AdminUser>("/admin/users", input)).data; }
export async function updateAdminUser(id: string, input: Partial<Pick<AdminUser, "role" | "status">>) { return (await api.patch<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, input)).data; }
export async function getAdminReports(filters: { status?: string; search?: string; page?: number; limit?: number } = {}) { return (await api.get<{ items: AdminReport[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>("/reports/admin", { params: { limit: 10, ...filters } })).data; }
export async function getAdminCommunityReportStats() { return (await api.get<{ total: number; pendingReview: number; needsInfo: number; approved: number; underInvestigation: number; resolved: number; rejected: number; resolutionRate: number; reportsByCategory: Array<{ category: string; count: number }>; reportsBySdg: Array<{ sdgNumber: number; count: number }>; monthlyReports: Array<{ month: string; count: number }> }>("/community/reports/stats")).data; }
export async function setAdminReportStatus(id: string, status: "UNDER_REVIEW" | "INVESTIGATING" | "RESOLVED" | "REJECTED", reviewNote?: string, resolutionDetails?: string, resolutionEvidenceUrl?: string) { return (await api.patch<AdminReport>(`/reports/${encodeURIComponent(id)}/status`, { status, reviewNote, resolutionDetails, resolutionEvidenceUrl })).data; }
export async function updateAdminReportLifecycle(id: string, input: { status: AdminReport["status"]; reviewNote?: string; publicUpdate?: string; publicUpdateVisible?: boolean; assignedTeam?: string; assignedToName?: string; publicLocation?: string; relatedProjectIds?: string[]; relatedChallengeIds?: string[]; resolutionDetails?: string; resolutionVerificationReason?: string; resolutionEvidenceUrl?: string; resolutionEvidencePublic?: boolean }) { return (await api.patch<AdminReport>("/reports/" + encodeURIComponent(id) + "/status", input)).data; }
export async function reopenAdminReport(id: string, reason: string) { return (await api.patch<AdminReport>("/reports/" + encodeURIComponent(id) + "/reopen", { reason })).data; }
export async function getAdminReportCategories(includeInactive = true) { return (await api.get<AdminReportCategory[]>("/reports/admin/categories", { params: { includeInactive: String(includeInactive) } })).data; }
export async function createAdminReportCategory(input: Omit<AdminReportCategory, "id">) { return (await api.post<AdminReportCategory>("/reports/admin/categories", input)).data; }
export async function updateAdminReportCategory(id: string, input: Partial<Omit<AdminReportCategory, "id">>) { return (await api.patch<AdminReportCategory>("/reports/admin/categories/" + encodeURIComponent(id), input)).data; }
export async function getAdminCommunityActivities() { return (await api.get<AdminCommunityActivity[]>("/community/activities/admin")).data; }
export async function getAdminCommunityActivityStats() { return (await api.get<{ activities: number; published: number; ongoing: number; upcoming: number; completed: number; registrations: number; verifiedRegistrations: number; volunteers: number; drafts: number; cancelled: number }>("/community/activities/admin/stats")).data; }
export async function saveAdminCommunityActivity(input: Partial<AdminCommunityActivity> & Pick<AdminCommunityActivity, "title" | "description" | "sdgNumbers" | "location" | "eventDate" | "registrationDeadline">) { return (await api.post<AdminCommunityActivity>("/community/activities/admin", input)).data; }
export async function updateAdminCommunityActivity(id: string, input: Partial<AdminCommunityActivity>) { return (await api.patch<AdminCommunityActivity>("/community/activities/admin/" + encodeURIComponent(id), input)).data; }
export async function getAdminCommunityRegistrations(id?: string) { return (await api.get<AdminCommunityRegistration[]>(id ? "/community/activities/admin/" + encodeURIComponent(id) + "/registrations" : "/community/activities/admin/registrations")).data; }
export async function markAdminCommunityAttendance(registrationId: string) { return (await api.patch("/community/activities/admin/registrations/" + encodeURIComponent(registrationId) + "/attendance", {})).data; }
export async function reviewAdminCommunityEvidence(evidenceId: string, status: "VERIFIED" | "CHANGES_REQUESTED" | "REJECTED", reviewComment: string) { return (await api.patch("/community/activities/admin/evidence/" + encodeURIComponent(evidenceId) + "/review", { status, reviewComment })).data; }

export async function getAdminProjects(status = "ALL") { return (await api.get<AdminProject[]>("/admin/projects", { params: { status } })).data; }
export async function getAdminProjectStats() { return (await api.get<AdminProjectStats>("/admin/projects/stats")).data; }
export async function getAdminProjectMemberships(id: string) { return (await api.get<AdminProjectMembership[]>(`/admin/projects/${encodeURIComponent(id)}/memberships`)).data; }
export async function updateAdminProjectMembership(id: string, memberId: string, status: "APPROVED" | "REJECTED" | "REMOVED") { return (await api.patch(`/admin/projects/${encodeURIComponent(id)}/memberships/${encodeURIComponent(memberId)}`, { status })).data; }
export async function getAdminProjectActivities(id: string) { return (await api.get<AdminProjectActivity[]>(`/admin/projects/${encodeURIComponent(id)}/activities`)).data; }
export async function getAdminProjectEvidence(filters: { projectId?: string; status?: string } = {}) { return (await api.get<AdminProjectEvidence[]>("/admin/project-evidence", { params: filters })).data; }
export async function reviewAdminProject(id: string, decision: "APPROVE" | "REQUEST_CHANGES" | "REJECT" | "ARCHIVE", reviewNote = "") { return (await api.patch<AdminProject>(`/admin/projects/${encodeURIComponent(id)}/review`, { decision, reviewNote })).data; }
export async function reviewAdminProjectEvidence(id: string, status: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED", reviewComment = "") { return (await api.patch<AdminProjectEvidence>(`/admin/project-evidence/${encodeURIComponent(id)}/review`, { status, reviewComment })).data; }
export type AdminSdgStatus = "DRAFT" | "PENDING" | "PUBLISHED" | "REJECTED" | "ARCHIVED";
export interface AdminSdgTranslationContent {
	title: string; shortDescription: string; overview: string;
	problems: string[]; examples: string[]; causes: string[]; affectedGroups: string[];
	consequences: string[]; whyItMatters: string; solutions: string[]; projectIdeas: string[];
	targets: string[]; references: string[];
}
export interface AdminSdgContent {
	title: string; shortDescription: string; bannerImageUrl: string; overview: string;
	problems: string[]; examples: string[]; causes: string[]; affectedGroups: string[];
	consequences: string[]; whyItMatters: string; solutions: string[]; projectIdeas: string[];
	targets: string[]; references: string[]; language: "en"; kannadaContent?: AdminSdgTranslationContent;
}
export interface AdminSdg extends AdminSdgContent {
	id: number; code: string; color?: string; category?: string; targetCount?: number;
	status: AdminSdgStatus; isActive: boolean; hasPublishedContent: boolean; updatedAt?: string;
	publishedAt?: string; submittedAt?: string; reviewNote?: string; draftContent?: AdminSdgContent; publishedContent?: AdminSdgContent;
}
export interface AdminSdgList {
	sdgs: AdminSdg[];
	stats: { total: number; published: number; drafts: number; pendingReview: number; lastUpdated: string | null };
	availableGoals: Array<Pick<AdminSdg, "id" | "code" | "title" | "shortDescription" | "color" | "category" | "targetCount">>;
}
export async function getAdminSdgs() { return (await api.get<AdminSdgList>("/sdgs/admin")).data; }
export async function createAdminSdg(goalNumber: number, content: AdminSdgContent) { return (await api.post<AdminSdg>("/sdgs", { goalNumber, content })).data; }
export async function saveAdminSdgDraft(id: number, content: AdminSdgContent) { return (await api.patch<AdminSdg>(`/sdgs/${id}`, content)).data; }
export async function submitAdminSdg(id: number) { return (await api.post<AdminSdg>(`/sdgs/${id}/submit`, {})).data; }
export async function reviewAdminSdg(id: number, decision: "APPROVE" | "REJECT", reviewNote = "") { return (await api.post<AdminSdg>(`/sdgs/${id}/review`, { decision, reviewNote })).data; }
export async function archiveAdminSdg(id: number) { return (await api.post<AdminSdg>(`/sdgs/${id}/archive`, {})).data; }
export async function restoreAdminSdg(id: number) { return (await api.post<AdminSdg>(`/sdgs/${id}/restore`, {})).data; }
export async function updateAdminProject(id: string, input: { status: "ACTIVE" | "COMPLETED" | "ARCHIVED"; progress: number }) { return (await api.patch(`/projects/${encodeURIComponent(id)}`, input)).data; }
export async function getEnvironmentalStats() { return (await api.get<AdminEnvironmentalStats>("/ecoguard/stats")).data; }
export async function getEnvironmentalSubmissions(status = "ALL") { return (await api.get<AdminEnvironmentalSubmission[]>("/ecoguard/admin/submissions", { params: { status, limit: 100 } })).data; }
export async function reviewEnvironmentalSubmission(id: string, status: "VERIFIED" | "REJECTED", reviewNote: string) { return (await api.patch<AdminEnvironmentalSubmission>(`/environmental/submissions/${encodeURIComponent(id)}/review`, { status, reviewNote })).data; }
export async function getAdminChatReports() { return (await api.get<AdminChatReport[]>("/chat/admin/reports")).data; }
export async function moderateAdminChatReport(id: string, action: AdminChatReportAction, note: string, restrictionHours?: number) { return (await api.patch(`/chat/admin/reports/${encodeURIComponent(id)}`, { action, note, restrictionHours })).data; }
export async function getAdminCommunicationOverview() { return (await api.get<AdminCommunicationOverview>("/chat/admin/overview")).data; }
export async function getAdminChatConversations() { return (await api.get<AdminChatConversation[]>("/chat/admin/conversations")).data; }
export async function getAdminChatConversation(id: string) { return (await api.get<AdminChatConversationDetail>(`/chat/admin/conversations/${encodeURIComponent(id)}`)).data; }
export async function updateAdminChatConversation(id: string, status: "ACTIVE" | "RESTRICTED" | "ARCHIVED", reason: string) { return (await api.patch(`/chat/admin/conversations/${encodeURIComponent(id)}`, { status, reason })).data; }
export async function removeAdminChatConversationMember(id: string, userId: string, reason: string) { return (await api.delete(`/chat/admin/conversations/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, { data: { reason } })).data; }
export async function getAdminOfficialGroups() { return (await api.get<AdminOfficialGroup[]>("/chat/admin/groups")).data; }
export async function createAdminOfficialGroup(input: Omit<AdminOfficialGroup, "id" | "status" | "memberCount"> & { memberIds: string[] }) { return (await api.post<AdminOfficialGroup>("/chat/admin/groups", input)).data; }
export async function updateAdminOfficialGroup(id: string, input: Partial<Omit<AdminOfficialGroup, "id" | "status" | "memberCount">> & { groupAdminIds?: string[]; reason: string }) { return (await api.patch(`/chat/admin/groups/${encodeURIComponent(id)}`, input)).data; }
export async function addAdminOfficialGroupMembers(id: string, memberIds: string[], reason: string) { return (await api.post(`/chat/admin/groups/${encodeURIComponent(id)}/members`, { memberIds, reason })).data; }
export async function removeAdminOfficialGroupMember(id: string, userId: string, reason: string) { return (await api.delete(`/chat/admin/groups/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, { data: { reason } })).data; }
export async function getAdminChatRestrictions() { return (await api.get<AdminChatRestriction[]>("/chat/admin/restrictions")).data; }
export async function createAdminChatRestriction(input: { userId: string; type: AdminChatRestrictionType; reason: string; startsAt?: string; expiresAt?: string; conversationId?: string }) { return (await api.post("/chat/admin/restrictions", input)).data; }
export async function reviewAdminChatRestriction(id: string, input: { status?: "ACTIVE" | "REVOKED"; appealStatus?: "NONE" | "PENDING" | "ACCEPTED" | "REJECTED"; reason: string }) { return (await api.patch(`/chat/admin/restrictions/${encodeURIComponent(id)}`, input)).data; }
export async function getAdminReportedChatFiles() { return (await api.get<AdminReportedChatFile[]>("/chat/admin/files")).data; }
export async function getAdminChatHistory() { return (await api.get<AdminChatAuditEntry[]>("/chat/admin/history")).data; }
export async function getAdminChatSettings() { return (await api.get<AdminChatSettings>("/chat/admin/settings")).data; }
export async function saveAdminChatSettings(input: AdminChatSettings) { return (await api.put<AdminChatSettings>("/chat/admin/settings", input)).data; }
export async function getAdminChallenges() { return (await api.get<AdminChallenge[]>("/admin/challenges")).data; }
export async function getAdminChallengeStats() { return (await api.get<AdminChallengeStats>("/admin/challenges/stats")).data; }
export async function createAdminChallenge(input: AdminChallengeInput) { return (await api.post<AdminChallenge>("/admin/challenges", input)).data; }
export async function updateAdminChallenge(id: string, input: Partial<AdminChallengeInput> & { status?: "DRAFT" | "PENDING_REVIEW" | "ACTIVE" | "PAUSED" | "COMPLETED" }) { return (await api.patch<AdminChallenge>(`/admin/challenges/${encodeURIComponent(id)}`, input)).data; }
export async function archiveAdminChallenge(id: string) { return (await api.delete(`/admin/challenges/${encodeURIComponent(id)}`)).data; }
export async function getAdminChallengeParticipants(id: string) { return (await api.get<AdminChallengeParticipant[]>(`/admin/challenges/${encodeURIComponent(id)}/participants`)).data; }
export async function getAdminChallengeSubmissions(id: string) { return (await api.get<AdminChallengeSubmission[]>(`/admin/challenges/${encodeURIComponent(id)}/submissions`)).data; }
export async function getAllAdminChallengeSubmissions() { return (await api.get<AdminChallengeSubmission[]>("/admin/challenge-submissions", { params: { limit: 500 } })).data; }
export async function reviewAdminChallengeSubmission(id: string, submissionId: string, status: "VERIFIED" | "REJECTED" | "NEEDS_INFO", reviewNote = "") { return (await api.patch<AdminChallengeSubmission>(`/admin/challenges/${encodeURIComponent(id)}/submissions/${encodeURIComponent(submissionId)}/review`, { status, reviewNote })).data; }

export function adminError(error: unknown, fallback: string) {
	if (typeof error === "object" && error !== null && "response" in error) {
		const data = (error as { response?: { data?: { error?: unknown; message?: string } } }).response?.data;
		if (typeof data?.error === "string") return data.error;
		if (typeof data?.message === "string") return data.message;
	}
	return fallback;
}
