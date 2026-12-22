import { Router } from 'express';
import {
	createOAuthCallbackHandler,
	createOAuthLoginHandler,
	forgotPasswordHandler,
	loginHandler,
	logoutHandler,
	meHandler,
	registerHandler,
	resetPasswordHandler,
	verifyEmailHandler,
} from './auth.controller.js';
import { requireAuth } from '../../middlewares/auth.middleware.js';

export const authRouter = Router();

authRouter.post('/register', registerHandler);
authRouter.post('/login', loginHandler);
authRouter.post('/logout', logoutHandler);
authRouter.post('/verify-email', verifyEmailHandler);
authRouter.post('/forgot-password', forgotPasswordHandler);
authRouter.post('/reset-password', resetPasswordHandler);
authRouter.get('/login/42', createOAuthLoginHandler('42'));
authRouter.get('/callback/42', createOAuthCallbackHandler('42'));
authRouter.get('/login/google', createOAuthLoginHandler('google'));
authRouter.get('/callback/google', createOAuthCallbackHandler('google'));
authRouter.get('/me', requireAuth, meHandler);
