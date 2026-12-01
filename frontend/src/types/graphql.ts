/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  DateTime: { input: unknown; output: unknown; }
};

export type AuthPayload = {
  __typename?: 'AuthPayload';
  message: Scalars['String']['output'];
  token?: Maybe<Scalars['String']['output']>;
};

export type ChatMessageNode = {
  __typename?: 'ChatMessageNode';
  content: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  isRead: Scalars['Boolean']['output'];
  receiverId: Scalars['String']['output'];
  senderId: Scalars['String']['output'];
};

export type ConversationNode = {
  __typename?: 'ConversationNode';
  age: Scalars['Int']['output'];
  avatarPath?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  fameRating: Scalars['Float']['output'];
  firstname: Scalars['String']['output'];
  isOnline: Scalars['Boolean']['output'];
  lastConnection?: Maybe<Scalars['DateTime']['output']>;
  lastMessage?: Maybe<Scalars['String']['output']>;
  lastMessageAt?: Maybe<Scalars['DateTime']['output']>;
  lastMessageSenderId?: Maybe<Scalars['String']['output']>;
  lastname: Scalars['String']['output'];
  unreadCount: Scalars['Int']['output'];
  userId: Scalars['String']['output'];
  username: Scalars['String']['output'];
};

export type ExploreProfileNode = {
  __typename?: 'ExploreProfileNode';
  age: Scalars['Int']['output'];
  city?: Maybe<Scalars['String']['output']>;
  commonTagsCount: Scalars['Int']['output'];
  distanceKm?: Maybe<Scalars['Int']['output']>;
  fameRating: Scalars['Float']['output'];
  firstname: Scalars['String']['output'];
  gender?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  lastname: Scalars['String']['output'];
  latitude?: Maybe<Scalars['Float']['output']>;
  longitude?: Maybe<Scalars['Float']['output']>;
  photos: Array<Scalars['String']['output']>;
  tags: Array<Scalars['String']['output']>;
};

export type FieldError = {
  __typename?: 'FieldError';
  field: Scalars['String']['output'];
  message: Scalars['String']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  blockUser: SocialActionPayload;
  clearLocation: User;
  likeUser: SocialActionPayload;
  login: AuthPayload;
  logout: Scalars['String']['output'];
  markMessagesRead: Scalars['Boolean']['output'];
  markNotificationRead: Scalars['Boolean']['output'];
  markNotificationsRead: Scalars['Boolean']['output'];
  register: UserPayload;
  reportUser: SocialActionPayload;
  requestPasswordReset: Scalars['String']['output'];
  resetPassword: Scalars['String']['output'];
  sendMessage: ChatMessageNode;
  unblockUser: SocialActionPayload;
  unlikeUser: SocialActionPayload;
  updateGdprConsent: User;
  updateLocation: User;
  updateProfile: UserPayload;
  validateRegisterStep: StepValidationPayload;
  verifyEmail: Scalars['String']['output'];
};


export type MutationBlockUserArgs = {
  userId: Scalars['String']['input'];
};


export type MutationLikeUserArgs = {
  userId: Scalars['String']['input'];
};


export type MutationLoginArgs = {
  password: Scalars['String']['input'];
  username: Scalars['String']['input'];
};


export type MutationMarkMessagesReadArgs = {
  userId: Scalars['String']['input'];
};


export type MutationMarkNotificationReadArgs = {
  notificationId: Scalars['String']['input'];
};


export type MutationRegisterArgs = {
  email: Scalars['String']['input'];
  firstname: Scalars['String']['input'];
  gdprConsent?: Scalars['Boolean']['input'];
  gender: Scalars['String']['input'];
  lastname: Scalars['String']['input'];
  password: Scalars['String']['input'];
  preference: Scalars['String']['input'];
  username: Scalars['String']['input'];
};


export type MutationReportUserArgs = {
  reason?: InputMaybe<Scalars['String']['input']>;
  userId: Scalars['String']['input'];
};


export type MutationRequestPasswordResetArgs = {
  email: Scalars['String']['input'];
};


export type MutationResetPasswordArgs = {
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
};


export type MutationSendMessageArgs = {
  content: Scalars['String']['input'];
  userId: Scalars['String']['input'];
};


export type MutationUnblockUserArgs = {
  userId: Scalars['String']['input'];
};


export type MutationUnlikeUserArgs = {
  userId: Scalars['String']['input'];
};


export type MutationUpdateGdprConsentArgs = {
  consent: Scalars['Boolean']['input'];
};


export type MutationUpdateLocationArgs = {
  city?: InputMaybe<Scalars['String']['input']>;
  latitude: Scalars['Float']['input'];
  locationConsent?: Scalars['Boolean']['input'];
  longitude: Scalars['Float']['input'];
};


export type MutationUpdateProfileArgs = {
  age: Scalars['Int']['input'];
  biography?: InputMaybe<Scalars['String']['input']>;
  email: Scalars['String']['input'];
  firstname: Scalars['String']['input'];
  gender?: InputMaybe<Scalars['String']['input']>;
  lastname: Scalars['String']['input'];
  newPhotos?: InputMaybe<Array<Scalars['String']['input']>>;
  photoMapping?: InputMaybe<Scalars['String']['input']>;
  preference?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type MutationValidateRegisterStepArgs = {
  email?: InputMaybe<Scalars['String']['input']>;
  firstname?: InputMaybe<Scalars['String']['input']>;
  gdprConsent?: InputMaybe<Scalars['Boolean']['input']>;
  gender?: InputMaybe<Scalars['String']['input']>;
  lastname?: InputMaybe<Scalars['String']['input']>;
  password?: InputMaybe<Scalars['String']['input']>;
  preference?: InputMaybe<Scalars['String']['input']>;
  step: Scalars['Int']['input'];
  username?: InputMaybe<Scalars['String']['input']>;
};


export type MutationVerifyEmailArgs = {
  token: Scalars['String']['input'];
};

export type NotificationNode = {
  __typename?: 'NotificationNode';
  actorAvatar?: Maybe<Scalars['String']['output']>;
  actorId: Scalars['String']['output'];
  actorName: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  isRead: Scalars['Boolean']['output'];
  message: Scalars['String']['output'];
  type: Scalars['String']['output'];
};

export type ProfileSummaryNode = {
  __typename?: 'ProfileSummaryNode';
  age: Scalars['Int']['output'];
  avatarPath?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  fameRating: Scalars['Float']['output'];
  firstname: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isOnline: Scalars['Boolean']['output'];
  lastConnection?: Maybe<Scalars['DateTime']['output']>;
  lastname: Scalars['String']['output'];
  username: Scalars['String']['output'];
};

export type PublicUserProfile = {
  __typename?: 'PublicUserProfile';
  age: Scalars['Int']['output'];
  biography?: Maybe<Scalars['String']['output']>;
  canChat: Scalars['Boolean']['output'];
  canLike: Scalars['Boolean']['output'];
  city?: Maybe<Scalars['String']['output']>;
  commonTagsCount: Scalars['Int']['output'];
  distanceKm?: Maybe<Scalars['Int']['output']>;
  fameRating: Scalars['Float']['output'];
  firstname: Scalars['String']['output'];
  gender?: Maybe<Scalars['String']['output']>;
  hasBlockedMe: Scalars['Boolean']['output'];
  iLiked: Scalars['Boolean']['output'];
  id: Scalars['String']['output'];
  isBlockedByMe: Scalars['Boolean']['output'];
  isConnected: Scalars['Boolean']['output'];
  isOnline: Scalars['Boolean']['output'];
  isReportedByMe: Scalars['Boolean']['output'];
  lastConnection?: Maybe<Scalars['DateTime']['output']>;
  lastname: Scalars['String']['output'];
  likedMe: Scalars['Boolean']['output'];
  photos: Array<Scalars['String']['output']>;
  preference: Scalars['String']['output'];
  tags: Array<Scalars['String']['output']>;
  username: Scalars['String']['output'];
};

export type Query = {
  __typename?: 'Query';
  chatMessages: Array<ChatMessageNode>;
  exploreProfiles: Array<ExploreProfileNode>;
  exploreProfilesCount: Scalars['Int']['output'];
  me?: Maybe<User>;
  myBlockedUsers: Array<ProfileSummaryNode>;
  myConnections: Array<ProfileSummaryNode>;
  myConversations: Array<ConversationNode>;
  myLikers: Array<ProfileSummaryNode>;
  myLikes: Array<ProfileSummaryNode>;
  myNotifications: Array<NotificationNode>;
  myVisitHistory: Array<ProfileSummaryNode>;
  myVisitors: Array<ProfileSummaryNode>;
  ping: Scalars['String']['output'];
  realtimeStatus: RealtimeSummary;
  userProfile: PublicUserProfile;
};


export type QueryChatMessagesArgs = {
  userId: Scalars['String']['input'];
};


export type QueryExploreProfilesArgs = {
  ageMax?: InputMaybe<Scalars['Int']['input']>;
  ageMin?: InputMaybe<Scalars['Int']['input']>;
  commonTagsMin?: InputMaybe<Scalars['Int']['input']>;
  distanceMax?: InputMaybe<Scalars['Float']['input']>;
  fameMax?: InputMaybe<Scalars['Float']['input']>;
  fameMin?: InputMaybe<Scalars['Float']['input']>;
  limit: Scalars['Int']['input'];
  offset: Scalars['Int']['input'];
  searchCity?: InputMaybe<Scalars['String']['input']>;
  searchLat?: InputMaybe<Scalars['Float']['input']>;
  searchLng?: InputMaybe<Scalars['Float']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type QueryExploreProfilesCountArgs = {
  ageMax?: InputMaybe<Scalars['Int']['input']>;
  ageMin?: InputMaybe<Scalars['Int']['input']>;
  commonTagsMin?: InputMaybe<Scalars['Int']['input']>;
  distanceMax?: InputMaybe<Scalars['Float']['input']>;
  fameMax?: InputMaybe<Scalars['Float']['input']>;
  fameMin?: InputMaybe<Scalars['Float']['input']>;
  searchCity?: InputMaybe<Scalars['String']['input']>;
  searchLat?: InputMaybe<Scalars['Float']['input']>;
  searchLng?: InputMaybe<Scalars['Float']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type QueryMyConnectionsArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryMyLikersArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryMyLikesArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryMyNotificationsArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryMyVisitHistoryArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryMyVisitorsArgs = {
  limit?: Scalars['Int']['input'];
};


export type QueryUserProfileArgs = {
  recordVisit?: Scalars['Boolean']['input'];
  userId: Scalars['String']['input'];
};

export type RealtimeSummary = {
  __typename?: 'RealtimeSummary';
  recentNotifications: Array<NotificationNode>;
  unreadMessagesCount: Scalars['Int']['output'];
  unreadNotificationsCount: Scalars['Int']['output'];
};

export type SocialActionPayload = {
  __typename?: 'SocialActionPayload';
  message: Scalars['String']['output'];
  profile?: Maybe<PublicUserProfile>;
  success: Scalars['Boolean']['output'];
};

export type StepValidationPayload = {
  __typename?: 'StepValidationPayload';
  errors: Array<FieldError>;
  message?: Maybe<Scalars['String']['output']>;
  valid: Scalars['Boolean']['output'];
};

export type User = {
  __typename?: 'User';
  age: Scalars['Int']['output'];
  biography?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  fameRating: Scalars['Float']['output'];
  firstname: Scalars['String']['output'];
  gdprConsent: Scalars['Boolean']['output'];
  gdprConsentAt?: Maybe<Scalars['DateTime']['output']>;
  gender?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  isOnline: Scalars['Boolean']['output'];
  isVerified: Scalars['Boolean']['output'];
  lastConnection?: Maybe<Scalars['DateTime']['output']>;
  lastname: Scalars['String']['output'];
  latitude?: Maybe<Scalars['Float']['output']>;
  locationConsent: Scalars['Boolean']['output'];
  longitude?: Maybe<Scalars['Float']['output']>;
  photos: Array<Scalars['String']['output']>;
  preference: Scalars['String']['output'];
  tags: Array<Scalars['String']['output']>;
  updatedAt: Scalars['DateTime']['output'];
  username: Scalars['String']['output'];
};

export type UserPayload = {
  __typename?: 'UserPayload';
  errors: Array<FieldError>;
  message: Scalars['String']['output'];
  user?: Maybe<User>;
};

export type LoginMutationVariables = Exact<{
  username: string;
  password: string;
}>;


export type LoginMutation = { login: { token: string | null, message: string } };

export type ValidateRegisterStepMutationVariables = Exact<{
  step: number;
  email?: string | null | undefined;
  password?: string | null | undefined;
  firstname?: string | null | undefined;
  lastname?: string | null | undefined;
  username?: string | null | undefined;
  gender?: string | null | undefined;
  preference?: string | null | undefined;
  gdprConsent?: boolean | null | undefined;
}>;


export type ValidateRegisterStepMutation = { validateRegisterStep: { valid: boolean, message: string | null, errors: Array<{ field: string, message: string }> } };

export type RegisterMutationVariables = Exact<{
  email: string;
  username: string;
  firstname: string;
  lastname: string;
  password: string;
  gender: string;
  preference: string;
  gdprConsent: boolean;
}>;


export type RegisterMutation = { register: { message: string, user: { id: number } | null, errors: Array<{ field: string, message: string }> } };

export type LogoutMutationVariables = Exact<{ [key: string]: never; }>;


export type LogoutMutation = { logout: string };

export type ExploreProfilesQueryVariables = Exact<{
  limit: number;
  offset: number;
  ageMin?: number | null | undefined;
  ageMax?: number | null | undefined;
  fameMin?: number | null | undefined;
  fameMax?: number | null | undefined;
  distanceMax?: number | null | undefined;
  tags?: Array<string> | string | null | undefined;
  commonTagsMin?: number | null | undefined;
  searchLat?: number | null | undefined;
  searchLng?: number | null | undefined;
  searchCity?: string | null | undefined;
  sortBy?: string | null | undefined;
  sortOrder?: string | null | undefined;
}>;


export type ExploreProfilesQuery = { exploreProfilesCount: number, exploreProfiles: Array<{ id: string, firstname: string, lastname: string, age: number, gender: string | null, fameRating: number, distanceKm: number | null, city: string | null, commonTagsCount: number, tags: Array<string>, photos: Array<string>, latitude: number | null, longitude: number | null }> };

export type UpdateProfileMutationVariables = Exact<{
  firstname: string;
  lastname: string;
  email: string;
  age: number;
  gender?: string | null | undefined;
  preference?: string | null | undefined;
  biography?: string | null | undefined;
  tags?: Array<string> | string | null | undefined;
  newPhotos?: Array<string> | string | null | undefined;
  photoMapping?: string | null | undefined;
}>;


export type UpdateProfileMutation = { updateProfile: { message: string, user: { id: number, firstname: string, lastname: string, email: string, age: number, gender: string | null, preference: string, biography: string | null, tags: Array<string>, photos: Array<string> } | null } };

export type PublicProfileFieldsFragment = { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean };

export type UserProfileQueryVariables = Exact<{
  userId: string;
  recordVisit?: boolean | null | undefined;
}>;


export type UserProfileQuery = { userProfile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } };

export type LikeUserMutationVariables = Exact<{
  userId: string;
}>;


export type LikeUserMutation = { likeUser: { success: boolean, message: string, profile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } | null } };

export type UnlikeUserMutationVariables = Exact<{
  userId: string;
}>;


export type UnlikeUserMutation = { unlikeUser: { success: boolean, message: string, profile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } | null } };

export type BlockUserMutationVariables = Exact<{
  userId: string;
}>;


export type BlockUserMutation = { blockUser: { success: boolean, message: string, profile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } | null } };

export type UnblockUserMutationVariables = Exact<{
  userId: string;
}>;


export type UnblockUserMutation = { unblockUser: { success: boolean, message: string, profile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } | null } };

export type ReportUserMutationVariables = Exact<{
  userId: string;
  reason?: string | null | undefined;
}>;


export type ReportUserMutation = { reportUser: { success: boolean, message: string, profile: { id: string, username: string, firstname: string, lastname: string, age: number, gender: string | null, preference: string, biography: string | null, fameRating: number, city: string | null, distanceKm: number | null, isOnline: boolean, lastConnection: unknown, tags: Array<string>, photos: Array<string>, commonTagsCount: number, iLiked: boolean, likedMe: boolean, isConnected: boolean, isBlockedByMe: boolean, hasBlockedMe: boolean, isReportedByMe: boolean, canLike: boolean, canChat: boolean } | null } };

export type ChatMessagesQueryVariables = Exact<{
  userId: string;
}>;


export type ChatMessagesQuery = { chatMessages: Array<{ id: string, senderId: string, receiverId: string, content: string, isRead: boolean, createdAt: unknown }> };

export type SendMessageMutationVariables = Exact<{
  userId: string;
  content: string;
}>;


export type SendMessageMutation = { sendMessage: { id: string, senderId: string, receiverId: string, content: string, isRead: boolean, createdAt: unknown } };

export type MyConversationsQueryVariables = Exact<{ [key: string]: never; }>;


export type MyConversationsQuery = { myConversations: Array<{ userId: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, lastMessage: string | null, lastMessageSenderId: string | null, lastMessageAt: unknown, unreadCount: number }> };

export type MarkMessagesReadMutationVariables = Exact<{
  userId: string;
}>;


export type MarkMessagesReadMutation = { markMessagesRead: boolean };

export type RealtimeStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type RealtimeStatusQuery = { realtimeStatus: { unreadNotificationsCount: number, unreadMessagesCount: number, recentNotifications: Array<{ id: string, actorId: string, actorName: string, actorAvatar: string | null, type: string, message: string, isRead: boolean, createdAt: unknown }> } };

export type ProfileSummaryFieldsFragment = { id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown };

export type MySocialDashboardQueryVariables = Exact<{ [key: string]: never; }>;


export type MySocialDashboardQuery = { myVisitors: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }>, myVisitHistory: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }>, myConnections: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }>, myLikers: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }>, myLikes: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }>, myBlockedUsers: Array<{ id: string, username: string, firstname: string, lastname: string, age: number, fameRating: number, city: string | null, isOnline: boolean, lastConnection: unknown, avatarPath: string | null, createdAt: unknown }> };

export type MyNotificationsQueryVariables = Exact<{ [key: string]: never; }>;


export type MyNotificationsQuery = { myNotifications: Array<{ id: string, actorId: string, actorName: string, actorAvatar: string | null, type: string, message: string, isRead: boolean, createdAt: unknown }> };

export type MarkNotificationsReadMutationVariables = Exact<{ [key: string]: never; }>;


export type MarkNotificationsReadMutation = { markNotificationsRead: boolean };

export type MarkNotificationReadMutationVariables = Exact<{
  notificationId: string;
}>;


export type MarkNotificationReadMutation = { markNotificationRead: boolean };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { me: { id: number, username: string, email: string, firstname: string, lastname: string, age: number, fameRating: number, gender: string | null, preference: string, biography: string | null, tags: Array<string>, photos: Array<string>, latitude: number | null, longitude: number | null, city: string | null, gdprConsent: boolean, locationConsent: boolean } | null };

export type RequestPasswordResetMutationVariables = Exact<{
  email: string;
}>;


export type RequestPasswordResetMutation = { requestPasswordReset: string };

export type VerifyEmailMutationVariables = Exact<{
  token: string;
}>;


export type VerifyEmailMutation = { verifyEmail: string };

export type ResetPasswordMutationVariables = Exact<{
  token: string;
  newPassword: string;
}>;


export type ResetPasswordMutation = { resetPassword: string };

export type UpdateLocationMutationVariables = Exact<{
  latitude: number;
  longitude: number;
  city?: string | null | undefined;
  locationConsent: boolean;
}>;


export type UpdateLocationMutation = { updateLocation: { id: number, latitude: number | null, longitude: number | null, city: string | null, locationConsent: boolean, fameRating: number } };

export type ClearLocationMutationVariables = Exact<{ [key: string]: never; }>;


export type ClearLocationMutation = { clearLocation: { id: number, latitude: number | null, longitude: number | null, city: string | null, locationConsent: boolean, fameRating: number } };

export type UpdateGdprConsentMutationVariables = Exact<{
  consent: boolean;
}>;


export type UpdateGdprConsentMutation = { updateGdprConsent: { id: number, gdprConsent: boolean } };
