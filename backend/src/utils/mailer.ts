import net from 'node:net';

interface SendMailOptions {
	to: string;
	subject: string;
	html: string;
}

export async function sendMail({ to, subject, html }: SendMailOptions): Promise<void> {
	const host = process.env.SMTP_HOST || 'mailpit';
	const port = Number(process.env.SMTP_PORT) || 1025;
	const from = process.env.FROM_EMAIL || 'noreply@matcha.local';

	await new Promise<void>((resolve, reject) => {
		const socket = net.createConnection({ host, port });
		let step = 0;

		const message = [
			`From: Matcha <${from}>`,
			`To: <${to}>`,
			`Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`,
			'MIME-Version: 1.0',
			'Content-Type: text/html; charset=UTF-8',
			'',
			html,
			'.',
		].join('\r\n');

		const commands = [
			`HELO matcha.local`,
			`MAIL FROM:<${from}>`,
			`RCPT TO:<${to}>`,
			`DATA`,
			message,
			`QUIT`,
		];

		socket.setEncoding('utf8');

		socket.on('data', (chunk: string) => {
			const code = Number(chunk.slice(0, 3));
			if (code >= 400) {
				socket.destroy();
				reject(new Error(`SMTP error ${code}: ${chunk.trim()}`));
				return;
			}

			if (step < commands.length) {
				socket.write(`${commands[step]}\r\n`);
				step += 1;
			} else {
				socket.end();
				resolve();
			}
		});

		socket.on('error', (err) => {
			reject(err);
		});
	});
}
