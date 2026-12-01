import { gql, type TypedDocumentNode } from '@apollo/client';
import type {
	LoginMutation, LoginMutationVariables,
	RegisterMutation, RegisterMutationVariables,
	ValidateRegisterStepMutation, ValidateRegisterStepMutationVariables,
	LogoutMutation, LogoutMutationVariables
} from '../types/graphql';

export const LOGIN_MUTATION: TypedDocumentNode<LoginMutation, LoginMutationVariables> = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      message
    }
  }
`;

export const VALIDATE_REGISTER_STEP_MUTATION: TypedDocumentNode<
  ValidateRegisterStepMutation,
  ValidateRegisterStepMutationVariables
> = gql`
  mutation ValidateRegisterStep(
    $step: Int!
    $email: String
    $password: String
    $firstname: String
    $lastname: String
    $username: String
    $gender: String
    $preference: String
    $gdprConsent: Boolean
  ) {
    validateRegisterStep(
      step: $step
      email: $email
      password: $password
      firstname: $firstname
      lastname: $lastname
      username: $username
      gender: $gender
      preference: $preference
      gdprConsent: $gdprConsent
    ) {
      valid
      message
      errors {
        field
        message
      }
    }
  }
`;

export const REGISTER_MUTATION: TypedDocumentNode<RegisterMutation, RegisterMutationVariables> = gql`
  mutation Register(
    $email: String!
    $username: String!
    $firstname: String!
    $lastname: String!
    $password: String!
    $gender: String!
    $preference: String!
    $gdprConsent: Boolean!
  ) {
    register(
      email: $email
      username: $username
      firstname: $firstname
      lastname: $lastname
      password: $password
      gender: $gender
      preference: $preference
      gdprConsent: $gdprConsent
    ) {
      user {
        id
      }
      message
      errors {
        field
        message
      }
    }
  }
`;

export const LOGOUT_MUTATION: TypedDocumentNode<LogoutMutation, LogoutMutationVariables> = gql`
  mutation Logout {
    logout
  }
`;
