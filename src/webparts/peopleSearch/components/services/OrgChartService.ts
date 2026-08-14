import type { IUser } from '../models/IUser';
import type { IOrgChartNode } from '../OrgChart';
import GraphService from './GraphService';

export interface IFullOrgChart {
	managementChain: IUser[];
	orgChartTree: IOrgChartNode;
}

export default class OrgChartService {
	constructor(private graphService: GraphService) { }

	private getPhotoUrl(photoData: unknown): string | undefined {
		if (photoData instanceof Blob) {
			return URL.createObjectURL(photoData);
		}

		if (photoData instanceof ArrayBuffer) {
			return URL.createObjectURL(new Blob([photoData]));
		}

		return undefined;
	}

	private toPresence(value: unknown): Pick<IUser, 'presenceAvailability' | 'presenceActivity'> {
		if (!value || typeof value !== 'object') {
			return {};
		}

		const presence = value as Record<string, unknown>;
		const presenceAvailability = typeof presence.availability === 'string' ? presence.availability : undefined;
		const presenceActivity = typeof presence.activity === 'string' ? presence.activity : undefined;

		return {
			presenceAvailability,
			presenceActivity
		};
	}

	private async enrichUser(user: IUser): Promise<IUser> {
		const enrichedUser: IUser = { ...user };

		try {
			const photoResult = await this.graphService.getPhoto(user.id);
			enrichedUser.photoUrl = this.getPhotoUrl(photoResult);
		} catch {
			// Ignore photo failures and continue rendering the chart.
		}

		try {
			const presenceResult = await this.graphService.getPresence(user.id);
			const presence = this.toPresence(presenceResult);
			enrichedUser.presenceAvailability = presence.presenceAvailability;
			enrichedUser.presenceActivity = presence.presenceActivity;
		} catch {
			// Ignore presence failures and continue rendering the chart.
		}

		return enrichedUser;
	}

	private toUser(value: unknown): IUser | undefined {
		if (!value || typeof value !== 'object') {
			return undefined;
		}

		const graphUser = value as Record<string, unknown>;
		const id = typeof graphUser.id === 'string' ? graphUser.id : '';
		const displayName = typeof graphUser.displayName === 'string' ? graphUser.displayName : '';

		if (!id || !displayName) {
			return undefined;
		}

		return {
			id,
			displayName,
			mail: typeof graphUser.mail === 'string' ? graphUser.mail : '',
			userPrincipalName: typeof graphUser.userPrincipalName === 'string' ? graphUser.userPrincipalName : '',
			jobTitle: typeof graphUser.jobTitle === 'string' ? graphUser.jobTitle : '',
			department: typeof graphUser.department === 'string' ? graphUser.department : '',
			companyName: typeof graphUser.companyName === 'string' ? graphUser.companyName : '',
			officeLocation: typeof graphUser.officeLocation === 'string' ? graphUser.officeLocation : '',
			mobilePhone: typeof graphUser.mobilePhone === 'string' ? graphUser.mobilePhone : '',
			userType: typeof graphUser.userType === 'string' ? graphUser.userType : ''
		};
	}

	private getCollection(result: unknown): unknown[] {
		if (!result || typeof result !== 'object') {
			return [];
		}

		const value = (result as Record<string, unknown>).value;
		return Array.isArray(value) ? value : [];
	}

	private async getManagementChain(userId: string): Promise<IUser[]> {
		const managementChain: IUser[] = [];
		const visited = new Set<string>([userId]);
		let currentUserId = userId;

		while (currentUserId) {
			let managerResult: unknown;

			try {
				managerResult = await this.graphService.getManager(currentUserId);
			} catch {
				break;
			}

			const manager = this.toUser(managerResult);

			if (!manager || visited.has(manager.id)) {
				break;
			}

			visited.add(manager.id);
			managementChain.push(await this.enrichUser(manager));
			currentUserId = manager.id;
		}

		return managementChain.reverse();
	}

	private async buildDirectReportsTree(user: IUser, visited: Set<string>): Promise<IOrgChartNode> {
		const enrichedUser = await this.enrichUser(user);

		if (visited.has(user.id)) {
			return { user: enrichedUser, directReports: [] };
		}

		visited.add(user.id);
		let directReportsResult: unknown;

		try {
			directReportsResult = await this.graphService.getDirectReports(user.id);
		} catch {
			return { user: enrichedUser, directReports: [] };
		}

		const reportUsers = this.getCollection(directReportsResult)
			.map((value) => this.toUser(value))
			.filter((candidate): candidate is IUser => !!candidate);

		const directReportTrees = await Promise.all(
			reportUsers.map((reportUser) => this.buildDirectReportsTree(reportUser, new Set(visited)))
		);

		return {
			user: enrichedUser,
			directReports: directReportTrees
		};
	}

	public async getFullOrgChart(user: IUser): Promise<IFullOrgChart> {
		const [managementChain, orgChartTree] = await Promise.all([
			this.getManagementChain(user.id).catch(() => []),
			this.buildDirectReportsTree(user, new Set<string>())
		]);

		return {
			managementChain,
			orgChartTree
		};
	}
}
