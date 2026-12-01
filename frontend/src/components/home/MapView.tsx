import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import MapboxMap, { Marker, Popup, NavigationControl } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { GridProfile } from '../../types/ui';

interface MapViewProps {
	profiles: GridProfile[];
	userLat?: number | null;
	userLng?: number | null;
}

export function MapView({ profiles, userLat, userLng }: MapViewProps) {
	const [selectedProfile, setSelectedProfile] = useState<GridProfile | null>(null);

	const initialViewState = useMemo(() => ({
		longitude: userLng ?? 4.3517,
		latitude: userLat ?? 50.8503,
		zoom: userLat != null && userLng != null ? 4 : 2,
	}), [userLat, userLng]);

	return (
		<div className="h-full w-full bg-transparent">
			<MapboxMap
				mapboxAccessToken={import.meta.env.VITE_MAPBOX_TOKEN}
				initialViewState={initialViewState}
				mapStyle="mapbox://styles/mapbox/streets-v12"
				projection="globe"
				fog={{
					'space-color': 'rgba(0, 0, 0, 0)',
					'star-intensity': 0,
					'horizon-blend': 0.04,
				}}
			>
				<NavigationControl position="bottom-right" />

				{userLat != null && userLng != null && (
					<Marker longitude={userLng} latitude={userLat} anchor="center">
						<div className="relative flex items-center justify-center" title="Votre position">
							<span className="absolute h-7 w-7 animate-ping rounded-full bg-blue-500/40" />
							<span className="relative h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow-md" />
						</div>
					</Marker>
				)}

				{profiles.map((profile) => {
					if (profile.latitude == null || profile.longitude == null) return null;

					return (
						<Marker
							key={profile.id}
							longitude={profile.longitude}
							latitude={profile.latitude}
							anchor="bottom"
							onClick={(e) => {
								e.originalEvent.stopPropagation();
								setSelectedProfile(profile);
							}}
						>
							<div className="group flex cursor-pointer flex-col items-center transition-transform hover:scale-110">
								<div className="relative">
									<img
										src={profile.avatarUrl}
										alt={profile.firstname}
										className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-lg"
									/>
									{profile.distanceKm !== null && (
										<div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
											{profile.distanceKm} km
										</div>
									)}
								</div>
							</div>
						</Marker>
					);
				})}

				{selectedProfile && selectedProfile.longitude != null && selectedProfile.latitude != null && (
					<Popup
						longitude={selectedProfile.longitude}
						latitude={selectedProfile.latitude}
						anchor="bottom"
						offset={48}
						onClose={() => setSelectedProfile(null)}
						closeOnClick={false}
						className="z-50"
					>
						<Link
							to={`/profile/${selectedProfile.id}`}
							className="flex flex-col items-center px-2 py-1 text-center"
						>
							<img
								src={selectedProfile.avatarUrl}
								alt={selectedProfile.firstname}
								className="mb-2 h-14 w-14 rounded-full object-cover shadow-sm"
							/>

							<h3 className="text-sm font-bold text-neutral-800 hover:text-primary">
								{selectedProfile.firstname} {selectedProfile.lastname}, {selectedProfile.age}
							</h3>

							{selectedProfile.city && (
								<p className="text-xs font-medium text-neutral-500">
									{selectedProfile.city}
								</p>
							)}

							<div className="mt-2 flex flex-wrap justify-center gap-1">
								{selectedProfile.tags.slice(0, 2).map((tag: string) => (
									<span key={tag} className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[9px] font-semibold text-neutral-600">
										#{tag}
									</span>
								))}
							</div>
						</Link>
					</Popup>
				)}
			</MapboxMap>
		</div>
	);
}
