import { useState } from 'react';
import { useFilter, type SortBy } from '../../context/FilterContext';
import { useUser } from '../../context/UserContext';
import { Tag } from '../ui/Tag';

export function FilterSection() {
	const { user } = useUser();
	const {
		filters,
		setMode,
		updateFilter,
		setSearchLocation,
		addTag,
		removeTag,
		resetFilters,
	} = useFilter();

	const [tagInput, setTagInput] = useState('');
	const [cityInput, setCityInput] = useState(filters.searchCity);
	const [isGeocoding, setIsGeocoding] = useState(false);
	const [cityError, setCityError] = useState('');
	const [isOpen, setIsOpen] = useState(false);

	const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			addTag(tagInput);
			setTagInput('');
		}
	};

	const handleAddTagClick = () => {
		addTag(tagInput);
		setTagInput('');
	};

	const handleSortByChange = (value: string) => {
		const nextSort = (value || null) as SortBy;
		updateFilter('sortBy', nextSort);
		if (nextSort === 'fame' || nextSort === 'tags') {
			updateFilter('sortOrder', 'desc');
		} else if (nextSort === 'age' || nextSort === 'distance') {
			updateFilter('sortOrder', 'asc');
		}
	};

	const handleCitySearch = async () => {
		const query = cityInput.trim();
		if (!query) {
			setSearchLocation('', null, null);
			setCityError('');
			return;
		}
		setIsGeocoding(true);
		setCityError('');
		try {
			const res = await fetch(
				`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`
			);
			const data = await res.json();
			if (data && data.length > 0) {
				const lat = parseFloat(data[0].lat);
				const lon = parseFloat(data[0].lon);
				const label = data[0].display_name.split(',')[0];
				setSearchLocation(label, lat, lon);
				setCityInput(label);
			} else {
				setSearchLocation(query, null, null);
				setCityError('Ville non géocodée : filtrage textuel appliqué.');
			}
		} catch {
			setSearchLocation(query, null, null);
			setCityError('Géocodage indisponible : filtrage textuel appliqué.');
		} finally {
			setIsGeocoding(false);
		}
	};

	const handleClearCity = () => {
		setCityInput('');
		setCityError('');
		setSearchLocation('', null, null);
	};

	const userTags = user?.tags || [];

	return (
		<section className="mb-8 w-full rounded-2xl border border-white/50 bg-white/60 p-5 shadow-sm backdrop-blur-lg transition-all">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex items-center gap-2 rounded-xl bg-neutral-200/70 p-1">
					<button
						type="button"
						onClick={() => setMode('suggested')}
						className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition ${filters.mode === 'suggested'
								? 'bg-primary text-white shadow-xs'
								: 'text-neutral-700 hover:bg-white/60'
							}`}
					>
						Profils suggérés
					</button>
					<button
						type="button"
						onClick={() => setMode('search')}
						className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition ${filters.mode === 'search'
								? 'bg-primary text-white shadow-xs'
								: 'text-neutral-700 hover:bg-white/60'
							}`}
					>
						Recherche avancée
					</button>
				</div>

				<div className="flex items-center gap-4">
					{isOpen && (
						<button
							onClick={() => {
								setCityInput('');
								setCityError('');
								resetFilters();
							}}
							className="cursor-pointer text-sm font-medium text-primary hover:underline focus:outline-hidden"
							type="button"
						>
							Réinitialiser
						</button>
					)}
					<button
						type="button"
						onClick={() => setIsOpen(!isOpen)}
						className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-neutral-700 hover:text-neutral-900"
					>
						{isOpen ? 'Masquer les critères' : 'Afficher les critères'}
						<svg
							className={`h-5 w-5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
							xmlns="http://www.w3.org/2000/svg"
							width="24"
							height="24"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="m6 9 6 6 6-6" />
						</svg>
					</button>
				</div>
			</div>

			<p className="mt-2 text-xs text-neutral-600">
				{filters.mode === 'suggested'
					? 'Suggestions intelligentes selon votre orientation, priorité à votre zone géographique, tags partagés et popularité.'
					: 'Recherchez librement par tranche d’âge, popularité, localisation cible et tags d’intérêt.'}
			</p>

			{isOpen && (
				<div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
						<div className="flex flex-col gap-1">
							<label className="text-xs font-semibold text-neutral-600">Âge (min - max)</label>
							<div className="flex items-center gap-2">
								<input
									type="number"
									min="18"
									max="99"
									placeholder="18"
									value={filters.ageMin}
									onChange={(e) =>
										updateFilter('ageMin', e.target.value !== '' ? Number(e.target.value) : '')
									}
									className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
								/>
								<span className="text-neutral-400">-</span>
								<input
									type="number"
									min="18"
									max="99"
									placeholder="99"
									value={filters.ageMax}
									onChange={(e) =>
										updateFilter('ageMax', e.target.value !== '' ? Number(e.target.value) : '')
									}
									className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
								/>
							</div>
						</div>

						<div className="flex flex-col gap-1">
							<label className="text-xs font-semibold text-neutral-600">Popularité (0 - 5)</label>
							<div className="flex items-center gap-2">
								<input
									type="number"
									min="0"
									max="5"
									step="0.1"
									placeholder="0.0"
									value={filters.fameMin}
									onChange={(e) =>
										updateFilter('fameMin', e.target.value !== '' ? Number(e.target.value) : '')
									}
									className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
								/>
								<span className="text-neutral-400">-</span>
								<input
									type="number"
									min="0"
									max="5"
									step="0.1"
									placeholder="5.0"
									value={filters.fameMax}
									onChange={(e) =>
										updateFilter('fameMax', e.target.value !== '' ? Number(e.target.value) : '')
									}
									className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
								/>
							</div>
						</div>

						<div className="flex flex-col gap-1">
							<div className="flex items-center justify-between">
								<label className="text-xs font-semibold text-neutral-600">
									{filters.searchCity ? `Rayon autour de ${filters.searchCity}` : 'Distance max'}
								</label>
								<div className="flex items-center gap-2">
									<span className="text-xs font-bold text-primary">
										{filters.distanceMax !== '' ? `${filters.distanceMax} km` : 'Illimité'}
									</span>
									{filters.distanceMax !== '' && (
										<button
											type="button"
											onClick={() => updateFilter('distanceMax', '')}
											className="cursor-pointer text-xs font-bold text-neutral-400 hover:text-neutral-700"
											title="Retirer la limite de distance"
										>
											×
										</button>
									)}
								</div>
							</div>
							<div className="flex h-10 items-center px-1">
								<input
									type="range"
									min="5"
									max="500"
									step="5"
									value={filters.distanceMax !== '' ? filters.distanceMax : 500}
									onChange={(e) => updateFilter('distanceMax', Number(e.target.value))}
									className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-neutral-200 accent-primary"
								/>
							</div>
						</div>

						<div className="flex flex-col gap-1">
							<label className="text-xs font-semibold text-neutral-600">Trier par</label>
							<div className="flex items-center gap-2">
								<div className="relative w-full">
									<select
										value={filters.sortBy || ''}
										onChange={(e) => handleSortByChange(e.target.value)}
										className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white/50 pr-10 pl-3 text-sm font-medium text-primary focus:border-primary focus:outline-hidden"
									>
										<option value="">Pertinence (Suggestions)</option>
										<option value="age">Âge</option>
										<option value="distance">Localisation</option>
										<option value="fame">Popularité</option>
										<option value="tags">
											{filters.tags.length > 0 ? "Tags d'intérêt" : 'Tags en commun'}
										</option>
									</select>
									<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-primary">
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="16"
											height="16"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2.5"
											strokeLinecap="round"
											strokeLinejoin="round"
										>
											<path d="m6 9 6 6 6-6" />
										</svg>
									</div>
								</div>
								<button
									type="button"
									onClick={() =>
										updateFilter('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')
									}
									disabled={!filters.sortBy}
									title={filters.sortOrder === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
									className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-neutral-200 bg-white/50 font-bold text-primary transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
								>
									{filters.sortOrder === 'asc' ? '↑' : '↓'}
								</button>
							</div>
						</div>
					</div>

					<div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
						{filters.mode === 'search' ? (
							<div className="flex flex-col gap-1">
								<label className="text-xs font-semibold text-neutral-600">
									Localisation cible (ville ou zone)
								</label>
								<div className="flex items-center gap-2">
									<input
										type="text"
										placeholder="Ex: Paris, Lyon, Bruxelles..."
										value={cityInput}
										onChange={(e) => setCityInput(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												handleCitySearch();
											}
										}}
										className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
									/>
									<button
										type="button"
										onClick={handleCitySearch}
										disabled={isGeocoding}
										className="h-10 cursor-pointer rounded-xl bg-neutral-800 px-4 text-sm font-semibold text-white transition hover:bg-neutral-900 disabled:opacity-50"
									>
										{isGeocoding ? '...' : 'Chercher'}
									</button>
									{(filters.searchCity || cityInput) && (
										<button
											type="button"
											onClick={handleClearCity}
											className="h-10 cursor-pointer rounded-xl border border-neutral-200 bg-white/70 px-3 text-sm font-semibold text-neutral-600 hover:bg-white"
											title="Revenir à ma position"
										>
											×
										</button>
									)}
								</div>
								{cityError && <span className="text-xs text-amber-600">{cityError}</span>}
							</div>
						) : (
							<div className="flex flex-col gap-1">
								<label className="text-xs font-semibold text-neutral-600">
									Filtrer par tags en commun avec votre profil
								</label>
								<div className="relative w-full">
									<select
										value={filters.commonTagsMin}
										onChange={(e) =>
											updateFilter(
												'commonTagsMin',
												e.target.value !== '' ? Number(e.target.value) : ''
											)
										}
										className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white/50 pr-10 pl-3 text-sm font-medium text-primary focus:border-primary focus:outline-hidden"
									>
										<option value="">Peu importe</option>
										<option value="1">Au moins 1 tag en commun</option>
										<option value="2">Au moins 2 tags en commun</option>
										<option value="3">Au moins 3 tags en commun</option>
									</select>
									<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-primary">
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="16"
											height="16"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2.5"
											strokeLinecap="round"
											strokeLinejoin="round"
										>
											<path d="m6 9 6 6 6-6" />
										</svg>
									</div>
								</div>
							</div>
						)}

						<div className="flex flex-col gap-1">
							<label className="text-xs font-semibold text-neutral-600">
								Tags d'intérêt spécifiques
							</label>
							<div className="flex items-center gap-2">
								<input
									type="text"
									placeholder="Ajouter un tag et appuyer sur Entrée..."
									value={tagInput}
									onChange={(e) => setTagInput(e.target.value)}
									onKeyDown={handleTagKeyDown}
									className="h-10 w-full rounded-xl border border-neutral-200 bg-white/50 px-3 text-sm font-medium text-primary placeholder-primary/50 focus:border-primary focus:outline-hidden"
								/>
								<button
									type="button"
									onClick={handleAddTagClick}
									className="h-10 cursor-pointer rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
								>
									Ajouter
								</button>
							</div>
						</div>
					</div>

					{(filters.tags.length > 0 || userTags.length > 0) && (
						<div className="mt-3 flex flex-col gap-2">
							{userTags.length > 0 && (
								<div className="flex flex-wrap items-center gap-1.5">
									<span className="text-[11px] font-semibold text-neutral-500">
										Vos tags :
									</span>
									{userTags.map((tag) => {
										const isActive = filters.tags.includes(tag.toLowerCase());
										return (
											<button
												key={tag}
												type="button"
												onClick={() =>
													isActive ? removeTag(tag.toLowerCase()) : addTag(tag)
												}
												className={`cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${isActive
														? 'bg-primary text-white'
														: 'bg-white/70 text-neutral-700 hover:bg-white'
													}`}
											>
												#{tag}
											</button>
										);
									})}
								</div>
							)}

							{filters.tags.length > 0 && (
								<div className="flex flex-wrap gap-2">
									{filters.tags.map((tag) => (
										<Tag key={tag} tag={tag} onRemove={removeTag} />
									))}
								</div>
							)}
						</div>
					)}
				</div>
			)}
		</section>
	);
}
