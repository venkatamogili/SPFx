import * as React from 'react';
import { SearchBox as FluentSearchBox } from '@fluentui/react';

export interface ISearchBoxProps {
	searchText: string;
	onSearch: (newValue?: string) => void;
	onInputChange: (newValue?: string) => void;
}

const SearchBox: React.FC<ISearchBoxProps> = ({ searchText, onSearch, onInputChange }) => {
	const searchBoxStyles = React.useMemo(
		() => ({
			root: {
				width: '100%',
				border: 'none',
				borderBottom: 'none',
				selectors: {
					'::after': { display: 'none' },
					':hover': { border: 'none' },
					':focus-within': { border: 'none' }
				}
			},
			field: { color: '#323130', backgroundColor: '#ffffff', fontSize: 14, padding: '6px 2px 6px 12px' },
			icon: { color: '#605e5c', fontSize: 16 },
			clearButton: { selectors: { '.ms-Button': { color: '#605e5c' } } }
		}),
		[]
	);

	return (
		<div
			title="Search by first name, last name or email"
			style={{ position: 'relative' }}
			onKeyDown={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
			onKeyUp={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
			onKeyPress={(e) => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }}
			onInput={(e) => e.nativeEvent.stopImmediatePropagation()}
		>
			<FluentSearchBox
				placeholder="Search by first name, last name or email"
				value={searchText}
				styles={searchBoxStyles}
				onChange={(event, value) => {
					onInputChange(value || '');
				}}
				onSearch={(value) => onSearch(value || searchText || '')}
				onClear={() => {
					onInputChange('');
					onSearch('');
				}}
			/>
			<style>{`
				.ms-SearchBox-icon {
					left: auto !important;
					right: 12px !important;
				}
			`}</style>
		</div>
	);
};

export default SearchBox;
