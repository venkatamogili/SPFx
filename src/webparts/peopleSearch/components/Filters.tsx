import * as React from 'react';
import { ChoiceGroup, IChoiceGroupOption } from '@fluentui/react';

export type UserFilter = 'all' | 'members' | 'guests';

export interface IFiltersProps {
	selectedKey: UserFilter;
	onFilterChange: (filter: UserFilter) => void;
}

const options: IChoiceGroupOption[] = [
	{ key: 'all', text: 'All' },
	{ key: 'members', text: 'Members' },
	{ key: 'guests', text: 'Guests' }
];

const Filters: React.FC<IFiltersProps> = ({ selectedKey, onFilterChange }) => {
	return (
		<ChoiceGroup
			label="User Type"
			selectedKey={selectedKey}
			options={options}
			onChange={(_, option) => {
				if (option) {
					onFilterChange(option.key as UserFilter);
				}
			}}
		/>
	);
};

export default Filters;
