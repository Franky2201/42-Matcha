import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { ApiResponse } from '@matcha/shared';

const app = express();
const PORT = Number(process.env.BACKEND_PORT) || 8000;

app.use(
	cors({
		origin: process.env.FRONTEND_URL || 'http://localhost:5173',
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

app.listen(PORT, '0.0.0.0', () => {
	console.log(`Server listening on port ${PORT}`);
});
