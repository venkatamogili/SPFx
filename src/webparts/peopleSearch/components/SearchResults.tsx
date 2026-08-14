import * as React from 'react';
import { LivePersona } from '@pnp/spfx-controls-react/lib/controls/LivePersona/LivePersona';
import type { IUser } from './models/IUser';
import styles from './PeopleSearch.module.scss';

export interface ISearchResultsProps {
	users: IUser[];
	serviceScope: unknown;
	searchText: string;
	onViewOrgChart: (user: IUser) => void;
}

const highlight = (text: string, query: string): React.ReactNode => {
	if (!query.trim()) return text;
	const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
	const parts = text.split(regex);
	return parts.map((part, i) =>
		regex.test(part) ? <strong key={i}>{part}</strong> : part
	);
};

const getEmail = (user: IUser): string => {
	return user.mail || user.userPrincipalName;
};

const getInitials = (displayName: string): string => {
	const parts = displayName.trim().split(' ').filter(Boolean);

	if (parts.length === 0) {
		return '?';
	}

	if (parts.length === 1) {
		return parts[0].charAt(0).toUpperCase();
	}

	return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const getChatText = (user: IUser): string => {
	const email = getEmail(user);

	if (!email) {
		return '';
	}

	const atIndex = email.indexOf('@');

	if (atIndex > 0) {
		return email.substring(0, atIndex);
	}

	return email;
};

const SearchResults: React.FC<ISearchResultsProps> = ({ users, serviceScope, searchText, onViewOrgChart }) => {
	return (
		<div className={styles.resultsList}>
			{users.map((user) => {
				const email = getEmail(user);
				const phone = user.workPhone || user.mobilePhone || '';
				const chatText = getChatText(user);
				const upn = user.userPrincipalName || user.mail;

				return (
					<article key={user.id} className={styles.personRow}>
						<LivePersona
							// eslint-disable-next-line @typescript-eslint/no-explicit-any
							serviceScope={serviceScope as any}
							upn={upn}
							template={
								<div className={styles.personRowPersona}>
									<div className={styles.personRowAvatar}>
										{user.photoUrl ? (
											<img src={user.photoUrl} alt={user.displayName} className={styles.personAvatar} />
										) : (
											<div className={styles.personAvatarFallback}>{getInitials(user.displayName)}</div>
										)}
									</div>
									<div className={styles.personRowIdentity}>
										<div className={styles.personName}>{highlight(user.displayName, searchText)}</div>
										{user.jobTitle && <div className={styles.personMeta}>{user.jobTitle}</div>}
										{user.department && <div className={styles.personMeta}>{user.department}</div>}
										{user.officeLocation && <div className={styles.personMetaLight}>{user.officeLocation}</div>}
									</div>
								</div>
							}
						/>

						<div className={styles.personRowContacts}>
							{email && (
								<div className={styles.contactRow}>
									<svg className={styles.contactIcon} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="3" width="14" height="10" rx="1.5" stroke="#7b7cc4" strokeWidth="1.2"/><path d="M1.5 4L8 9.5L14.5 4" stroke="#7b7cc4" strokeWidth="1.2" strokeLinecap="round"/></svg>
									<a href={`mailto:${email}`} className={styles.contactLinkPurple}>{highlight(email, searchText)}</a>
								</div>
							)}
							{chatText && (
								<div className={styles.contactRow}>
									<svg className={styles.contactIcon} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 3.5A1.5 1.5 0 013.5 2h9A1.5 1.5 0 0114 3.5v6A1.5 1.5 0 0112.5 11H9l-3 3v-3H3.5A1.5 1.5 0 012 9.5v-6z" stroke="#7b7cc4" strokeWidth="1.2"/></svg>
									<a href={`im:${chatText}`} className={styles.contactLinkGray}>{chatText}</a>
								</div>
							)}
							{phone && (
								<div className={styles.contactRow}>
									<svg className={styles.contactIcon} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 2h3l1.5 3.5-1.5 1a7 7 0 003.5 3.5l1-1.5L14 10v3a1 1 0 01-1 1A11 11 0 012 3a1 1 0 011-1z" stroke="#7b7cc4" strokeWidth="1.2" strokeLinejoin="round"/></svg>
									<span className={styles.contactText}>{phone}</span>
								</div>
							)}
						</div>
					</article>
				);
			})}
		</div>
	);
};

export default SearchResults;
