import { gql, type TypedDocumentNode } from '@apollo/client';
import type {
  ClearLocationMutation, ClearLocationMutationVariables,
  MeQuery, MeQueryVariables,
  RequestPasswordResetMutation, RequestPasswordResetMutationVariables,
  ResetPasswordMutation, ResetPasswordMutationVariables,
  UpdateGdprConsentMutation, UpdateGdprConsentMutationVariables,
  UpdateLocationMutation, UpdateLocationMutationVariables,
  VerifyEmailMutation, VerifyEmailMutationVariables
} from '../types/graphql';

export const ME_QUERY: TypedDocumentNode<MeQuery, MeQueryVariables> = gql`
  query Me {
    me {
      id
      username
      email
      firstname
      lastname
      age
      fameRating
      gender
      preference
      biography
      tags
      photos
      latitude
      longitude
      city
      gdprConsent
      locationConsent
    }
  }
`;

export const FORGOT_PASSWORD_MUTATION: TypedDocumentNode<RequestPasswordResetMutation, RequestPasswordResetMutationVariables> = gql`
  mutation RequestPasswordReset($email: String!) {
    requestPasswordReset(email: $email)
  }
`;

export const VERIFY_EMAIL_MUTATION: TypedDocumentNode<VerifyEmailMutation, VerifyEmailMutationVariables> = gql`
  mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token)
  }
`;

export const RESET_PASSWORD_MUTATION: TypedDocumentNode<ResetPasswordMutation, ResetPasswordMutationVariables> = gql`
  mutation ResetPassword($token: String!, $newPassword: String!) {
    resetPassword(token: $token, newPassword: $newPassword)
  }
`;

export const UPDATE_LOCATION_MUTATION: TypedDocumentNode<
  UpdateLocationMutation,
  UpdateLocationMutationVariables
> = gql`
  mutation UpdateLocation($latitude: Float!, $longitude: Float!, $city: String, $locationConsent: Boolean!) {
    updateLocation(latitude: $latitude, longitude: $longitude, city: $city, locationConsent: $locationConsent) {
      id
      latitude
      longitude
      city
      locationConsent
      fameRating
    }
  }
`;

export const CLEAR_LOCATION_MUTATION: TypedDocumentNode<
  ClearLocationMutation,
  ClearLocationMutationVariables
> = gql`
  mutation ClearLocation {
    clearLocation {
      id
      latitude
      longitude
      city
      locationConsent
      fameRating
    }
  }
`;

export const UPDATE_GDPR_CONSENT_MUTATION: TypedDocumentNode<
  UpdateGdprConsentMutation,
  UpdateGdprConsentMutationVariables
> = gql`
  mutation UpdateGdprConsent($consent: Boolean!) {
    updateGdprConsent(consent: $consent) {
      id
      gdprConsent
    }
  }
`;
