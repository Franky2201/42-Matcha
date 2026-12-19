import { Router } from 'express';
import {
	forgotPasswordHandler,
	fortyTwoCallbackHandler,
	fortyTwoLoginHandler,
	googleCallbackHandler,
	googleLoginHandler,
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
authRouter.get('/login/42', fortyTwoLoginHandler);
authRouter.get('/callback/42', fortyTwoCallbackHandler);
authRouter.get('/login/google', googleLoginHandler);
authRouter.get('/callback/google', googleCallbackHandler);
authRouter.get('/me', requireAuth, meHandler);
