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
  photos: Array<Scalars['String']['output']>;
  tags: Array<Scalars['String']['output']>;
};

export type Mutation = {
  __typename?: 'Mutation';
  clearLocation: User;
  login: AuthPayload;
  logout: Scalars['String']['output'];
  register: UserPayload;
  requestPasswordReset: Scalars['String']['output'];
  resetPassword: Scalars['String']['output'];
  updateGdprConsent: User;
  updateLocation: User;
  updateProfile: UserPayload;
  verifyEmail: Scalars['String']['output'];
};


export type MutationLoginArgs = {
  password: Scalars['String']['input'];
  username: Scalars['String']['input'];
};


export type MutationRegisterArgs = {
  email: Scalars['String']['input'];
  firstname: Scalars['String']['input'];
  gdprConsent?: Scalars['Boolean']['input'];
  lastname: Scalars['String']['input'];
  password: Scalars['String']['input'];
  username: Scalars['String']['input'];
};


export type MutationRequestPasswordResetArgs = {
  email: Scalars['String']['input'];
};


export type MutationResetPasswordArgs = {
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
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


export type MutationVerifyEmailArgs = {
  token: Scalars['String']['input'];
};

export type Query = {
  __typename?: 'Query';
  exploreProfiles: Array<ExploreProfileNode>;
  exploreProfilesCount: Scalars['Int']['output'];
  me?: Maybe<User>;
  ping: Scalars['String']['output'];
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
  message: Scalars['String']['output'];
  user?: Maybe<User>;
};

export type LoginMutationVariables = Exact<{
  username: string;
  password: string;
}>;


export type LoginMutation = { login: { token: string | null, message: string } };

export type RegisterMutationVariables = Exact<{
  email: string;
  username: string;
  firstname: string;
  lastname: string;
  password: string;
  gdprConsent: boolean;
}>;


export type RegisterMutation = { register: { message: string, user: { id: number } | null } };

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


export type ExploreProfilesQuery = { exploreProfilesCount: number, exploreProfiles: Array<{ id: string, firstname: string, lastname: string, age: number, gender: string | null, fameRating: number, distanceKm: number | null, city: string | null, commonTagsCount: number, tags: Array<string>, photos: Array<string> }> };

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
