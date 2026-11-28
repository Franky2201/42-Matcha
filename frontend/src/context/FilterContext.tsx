/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from 'react';

export type ExploreMode = 'suggested' | 'search';
export type SortBy = 'age' | 'distance' | 'fame' | 'tags' | null;
export type SortOrder = 'asc' | 'desc';

export interface FilterState {
	mode: ExploreMode;
	ageMin: number | '';
	ageMax: number | '';
	fameMin: number | '';
	fameMax: number | '';
	distanceMax: number | '';
	commonTagsMin: number | '';
	tags: string[];
	searchCity: string;
	searchLat: number | null;
	searchLng: number | null;
	sortBy: SortBy;
	sortOrder: SortOrder;
}

interface FilterContextType {
	filters: FilterState;
	currentPage: number;
	setCurrentPage: (page: number) => void;
	setMode: (mode: ExploreMode) => void;
	updateFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
	setSearchLocation: (city: string, lat: number | null, lng: number | null) => void;
	addTag: (tag: string) => void;
	removeTag: (tag: string) => void;
	resetFilters: () => void;
}

const defaultState: FilterState = {
	mode: 'suggested',
	ageMin: '',
	ageMax: '',
	fameMin: '',
	fameMax: '',
	distanceMax: '',
	commonTagsMin: '',
	tags: [],
	searchCity: '',
	searchLat: null,
	searchLng: null,
	sortBy: null,
	sortOrder: 'desc',
};

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: ReactNode }) {
	const [filters, setFilters] = useState<FilterState>(defaultState);
	const [currentPage, setCurrentPage] = useState(1);

	const setMode = (mode: ExploreMode) => {
		setFilters((prev) => ({
			...prev,
			mode,
			...(mode === 'suggested'
				? { searchCity: '', searchLat: null, searchLng: null }
				: {}),
		}));
		setCurrentPage(1);
	};

	const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
		setFilters((prev) => ({ ...prev, [key]: value }));
		setCurrentPage(1);
	};

	const setSearchLocation = (city: string, lat: number | null, lng: number | null) => {
		setFilters((prev) => ({
			...prev,
			searchCity: city,
			searchLat: lat,
			searchLng: lng,
		}));
		setCurrentPage(1);
	};

	const addTag = (tag: string) => {
		const cleanTag = tag.trim().toLowerCase();
		if (cleanTag && !filters.tags.includes(cleanTag)) {
			setFilters((prev) => ({ ...prev, tags: [...prev.tags, cleanTag] }));
			setCurrentPage(1);
		}
	};

	const removeTag = (tag: string) => {
		setFilters((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }));
		setCurrentPage(1);
	};

	const resetFilters = () => {
		setFilters((prev) => ({ ...defaultState, mode: prev.mode }));
		setCurrentPage(1);
	};

	return (
		<FilterContext.Provider
			value={{
				filters,
				currentPage,
				setCurrentPage,
				setMode,
				updateFilter,
				setSearchLocation,
				addTag,
				removeTag,
				resetFilters,
			}}
		>
			{children}
		</FilterContext.Provider>
	);
}

export const useFilter = () => {
	const context = useContext(FilterContext);
	if (!context) {
		throw new Error('useFilter must be used within a FilterProvider');
	}
	return context;
};
