import { Outlet } from "react-router-dom";
import { RealtimeProvider } from "../context/RealtimeContext";

export default function RootWrapper() {
    return (
        <RealtimeProvider>
            <div className="min-h-screen bg-slate-900 text-white flex flex-col">
                <main className="flex-1">
                    <Outlet />
                </main>
            </div>
        </RealtimeProvider>
    );
}
