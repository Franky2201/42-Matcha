import { useState, type KeyboardEvent } from 'react';
import { useFilter, type SortBy } from '../../context/FilterContext';
import { useUser } from '../../context/UserContext';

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

	const [isAdvancedOpen, setIsAdvancedOpen] = useState(filters.mode === 'search');
	const [tagInput, setTagInput] = useState('');
	const [cityInput, setCityInput] = useState(filters.searchCity);
	const [isGeocoding, setIsGeocoding] = useState(false);
	const [cityError, setCityError] = useState('');

	const userTags = user?.tags ?? [];
	const availableTags = Array.from(
		new Map(
			[...userTags, ...filters.tags].map((tag) => [tag.toLowerCase(), tag])
		).values()
	);

	const hasActiveCriteria =
		filters.ageMin !== '' ||
		filters.ageMax !== '' ||
		filters.fameMin !== '' ||
		filters.fameMax !== '' ||
		filters.distanceMax !== '' ||
		filters.commonTagsMin !== '' ||
		filters.sortBy !== null ||
		filters.tags.length > 0 ||
		Boolean(filters.searchCity);

	const handleToggleAdvanced = () => {
		const nextOpen = !isAdvancedOpen;
		setIsAdvancedOpen(nextOpen);
		setMode(nextOpen ? 'search' : 'suggested');
	};

	const handleSortChange = (value: string) => {
		const nextSort = (value || null) as SortBy;
		updateFilter('sortBy', nextSort);
		if (nextSort === 'fame' || nextSort === 'tags') {
			updateFilter('sortOrder', 'desc');
		} else if (nextSort === 'age' || nextSort === 'distance') {
			updateFilter('sortOrder', 'asc');
		}
	};

	const handleAddTag = () => {
		const trimmed = tagInput.trim();
		if (!trimmed) return;
		addTag(trimmed);
		setTagInput('');
	};

	const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			handleAddTag();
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
			if (Array.isArray(data) && data.length > 0) {
				const lat = Number.parseFloat(data[0].lat);
				const lon = Number.parseFloat(data[0].lon);
				const label = String(data[0].display_name).split(',')[0];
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

	const handleResetAll = () => {
		setCityInput('');
		setCityError('');
		setTagInput('');
		resetFilters();
	};

	return (
		<section className="mb-8 w-full rounded-3xl border border-white/60 bg-white/75 p-6 shadow-sm backdrop-blur-lg">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h2 className="text-xl font-bold text-neutral-900">Profils suggérés</h2>
					<p className="mt-0.5 text-sm text-neutral-500">
						Triés par proximité, tags en commun puis popularité selon votre orientation.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-3">
					{hasActiveCriteria && (
						<button
							type="button"
							onClick={handleResetAll}
							className="cursor-pointer rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
						>
							Réinitialiser
						</button>
					)}

					<button
						type="button"
						onClick={handleToggleAdvanced}
						aria-expanded={isAdvancedOpen}
						className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${isAdvancedOpen
							? 'bg-primary text-white shadow-xs hover:bg-primary-hover'
							: 'border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-100'
							}`}
					>
						<span>Recherche avancée</span>
						<svg
							className={`h-4 w-4 transition-transform duration-200 ${isAdvancedOpen ? 'rotate-180' : ''}`}
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="m6 9 6 6 6-6" />
						</svg>
					</button>
				</div>
			</div>

			<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
				<div className="flex flex-col gap-1.5">
					<label className="text-sm font-semibold text-neutral-700">Âge</label>
					<div className="flex items-center gap-2">
						<input
							type="number"
							min="18"
							max="99"
							placeholder="Min"
							value={filters.ageMin}
							onChange={(e) =>
								updateFilter('ageMin', e.target.value !== '' ? Number(e.target.value) : '')
							}
							className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
						/>
						<input
							type="number"
							min="18"
							max="99"
							placeholder="Max"
							value={filters.ageMax}
							onChange={(e) =>
								updateFilter('ageMax', e.target.value !== '' ? Number(e.target.value) : '')
							}
							className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
						/>
					</div>
				</div>

				<div className="flex flex-col gap-1.5">
					<label className="text-sm font-semibold text-neutral-700">Popularité</label>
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
							className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
						/>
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
							className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
						/>
					</div>
				</div>

				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between text-sm font-semibold text-neutral-700">
						<span>Distance max</span>
						<span className="text-primary">
							{filters.distanceMax !== '' ? `${filters.distanceMax} km` : 'Toutes'}
						</span>
					</div>
					<div className="flex h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5">
						<input
							type="range"
							min="5"
							max="500"
							step="5"
							value={filters.distanceMax !== '' ? filters.distanceMax : 500}
							onChange={(e) => updateFilter('distanceMax', Number(e.target.value))}
							className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-neutral-200 accent-primary"
						/>
						{filters.distanceMax !== '' && (
							<button
								type="button"
								onClick={() => updateFilter('distanceMax', '')}
								className="cursor-pointer text-sm font-bold text-neutral-400 hover:text-neutral-700"
								title="Retirer la limite"
							>
								×
							</button>
						)}
					</div>
				</div>

				<div className="flex flex-col gap-1.5">
					<label className="text-sm font-semibold text-neutral-700">Tags communs</label>
					<div className="relative">
						<select
							value={filters.commonTagsMin}
							onChange={(e) =>
								updateFilter(
									'commonTagsMin',
									e.target.value !== '' ? Number(e.target.value) : ''
								)
							}
							className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white pr-11 pl-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
						>
							<option value="">Tous</option>
							<option value="1">1+ en commun</option>
							<option value="2">2+ en commun</option>
							<option value="3">3+ en commun</option>
						</select>
						<svg
							className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500"
							xmlns="http://www.w3.org/2000/svg"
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

				<div className="flex flex-col gap-1.5">
					<label className="text-sm font-semibold text-neutral-700">Trier par</label>
					<div className="flex items-center gap-2">
						<div className="relative w-full">
							<select
								value={filters.sortBy || ''}
								onChange={(e) => handleSortChange(e.target.value)}
								className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white pr-11 pl-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
							>
								<option value="">Pertinence</option>
								<option value="distance">Localisation</option>
								<option value="tags">Tags</option>
								<option value="fame">Popularité</option>
								<option value="age">Âge</option>
							</select>
							<svg
								className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500"
								xmlns="http://www.w3.org/2000/svg"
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
						<button
							type="button"
							onClick={() =>
								updateFilter('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')
							}
							disabled={!filters.sortBy}
							title={filters.sortOrder === 'asc' ? 'Croissant' : 'Décroissant'}
							className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-neutral-200 bg-white font-bold text-neutral-800 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
						>
							{filters.sortOrder === 'asc' ? '↑' : '↓'}
						</button>
					</div>
				</div>
			</div>

			{isAdvancedOpen && (
				<div className="mt-6 space-y-5 rounded-2xl border border-neutral-200/80 bg-neutral-50/90 p-5">
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
						<div className="flex flex-col gap-1.5">
							<label className="text-sm font-semibold text-neutral-700">
								Localisation cible
							</label>
							<div className="flex items-center gap-2">
								<input
									type="text"
									placeholder="Ville (ex: Paris, Bruxelles...)"
									value={cityInput}
									onChange={(e) => {
										const nextValue = e.target.value;
										setCityInput(nextValue);
										if (!nextValue.trim()) {
											setCityError('');
											setSearchLocation('', null, null);
										}
									}}
									onKeyDown={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault();
											void handleCitySearch();
										}
									}}
									className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
								/>
								<button
									type="button"
									onClick={() => void handleCitySearch()}
									disabled={isGeocoding}
									className="h-11 shrink-0 cursor-pointer rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
								>
									{isGeocoding ? '...' : 'Chercher'}
								</button>
							</div>
							{cityError && <span className="text-xs text-amber-600">{cityError}</span>}
						</div>

						<div className="flex flex-col gap-1.5">
							<label className="text-sm font-semibold text-neutral-700">
								Tags d&apos;intérêt
							</label>
							<div className="flex items-center gap-2">
								<input
									type="text"
									placeholder="Ajouter un tag (Entrée)"
									value={tagInput}
									onChange={(e) => setTagInput(e.target.value)}
									onKeyDown={handleTagKeyDown}
									className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-900 focus:border-primary focus:outline-hidden"
								/>
								<button
									type="button"
									onClick={handleAddTag}
									className="h-11 shrink-0 cursor-pointer rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
								>
									Ajouter
								</button>
							</div>
						</div>
					</div>

					{availableTags.length > 0 && (
						<div className="flex flex-wrap gap-2.5">
							{availableTags.map((tag) => {
								const normalized = tag.toLowerCase();
								const active = filters.tags.includes(normalized);
								return (
									<button
										key={normalized}
										type="button"
										onClick={() => (active ? removeTag(normalized) : addTag(tag))}
										className={`cursor-pointer rounded-2xl px-4 py-2 text-base font-semibold transition ${active
											? 'bg-primary text-white shadow-xs hover:bg-neutral-900'
											: 'border border-neutral-200 bg-white text-neutral-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary'
											}`}
									>
										#{tag}
									</button>
								);
							})}
						</div>
					)}
				</div>
			)}
		</section>
	);
}
