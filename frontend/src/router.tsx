import { createBrowserRouter } from "react-router-dom";
import Home from "./page/Home";
import Login from "./page/Login";
import Register from "./page/Register";
import RootWrapper from "./components/RootWrapper";
import ForgotPassword from "./page/ForgotPassword";
import VerifyEmail from "./page/VerifyEmail";
import ResetPassword from "./page/ResetPassword";
import Profile from "./page/Profile";
import UserProfile from "./page/UserProfile";
import Chat from "./page/Chat";
import OAuthCallback from "./page/OAuthCallback";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <RootWrapper />,
        children: [
            {
                path: "",
                element: <Home />,
            },
            {
                path: "login",
                element: <Login />,
            },
            {
                path: "register",
                element: <Register />,
            },
            {
                path: "verify-email",
                element: <VerifyEmail />
            },
            {
                path: "forgot-password",
                element: <ForgotPassword />
            },
            {
                path: "reset-password",
                element: <ResetPassword />
            },
            {
                path: "/oauth/callback",
                element: <OAuthCallback />
            },
            {
                path: "profile",
                element: <Profile />
            },
            {
                path: "profile/:id",
                element: <UserProfile />
            },
            {
                path: "chat",
                element: <Chat />
            },
            {
                path: "chat/:id",
                element: <Chat />
            }
        ],
    },
]);
