import { useContext } from 'react';
import { ProfileContext } from '../context/ProfileContext';

export const useProfile = () => {
	const context = useContext(ProfileContext);
	if (!context) {
		throw new Error('useProfile doit être utilisé dans un ProfileProvider');
	}
	return context;
};
