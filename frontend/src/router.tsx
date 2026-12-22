import { createBrowserRouter } from 'react-router-dom';
import {
	ProtectedRoute,
	PublicOnlyRoute,
} from './components/auth/RouteGuards';
import RootWrapper from './components/RootWrapper';
import Chat from './page/Chat';
import ForgotPassword from './page/ForgotPassword';
import Home from './page/Home';
import Login from './page/Login';
import Profile from './page/Profile';
import Register from './page/Register';
import ResetPassword from './page/ResetPassword';
import UserProfile from './page/UserProfile';
import VerifyEmail from './page/VerifyEmail';

export const router = createBrowserRouter([
	{
		path: '/',
		element: <RootWrapper />,
		children: [
			{
				element: <ProtectedRoute />,
				children: [
					{ path: '', element: <Home /> },
					{ path: 'profile', element: <Profile /> },
					{ path: 'profile/:id', element: <UserProfile /> },
					{ path: 'chat', element: <Chat /> },
					{ path: 'chat/:id', element: <Chat /> },
				],
			},
			{
				element: <PublicOnlyRoute />,
				children: [
					{ path: 'login', element: <Login /> },
					{ path: 'register', element: <Register /> },
					{ path: 'forgot-password', element: <ForgotPassword /> },
					{ path: 'reset-password', element: <ResetPassword /> },
				],
			},
			{
				path: 'verify-email',
				element: <VerifyEmail />,
			},
		],
	},
]);
