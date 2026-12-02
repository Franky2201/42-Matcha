import http from 'node:http';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { ApiResponse } from '@matcha/shared';
import { initWebSocket } from './ws.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';

const app = express();
const PORT = Number(process.env.BACKEND_PORT) || 8000;
const FRONTEND_PORT = process.env.FRONTEND_PORT || '5173';

app.use(
	cors({
		origin: `http://localhost:${FRONTEND_PORT}`,
		credentials: true,
	}),
);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.resolve('uploads')));

app.get('/api/health', (_req, res) => {
	const payload: ApiResponse<{ status: string }> = {
		data: { status: 'ok' },
	};
	res.json(payload);
});

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);

const server = http.createServer(app);
initWebSocket(server);

server.listen(PORT, '0.0.0.0', () => {
	console.log(`Server listening on port ${PORT}`);
});
