import { WebPartContext } from "@microsoft/sp-webpart-base";
import { MSGraphClientV3 } from "@microsoft/sp-http";

export default class GraphService {

	constructor(private context: WebPartContext) { }

	private async getClient(): Promise<MSGraphClientV3>{

		return await this.context.msGraphClientFactory.getClient("3");

	}

	private async executeGraphRequest<T>(request: () => Promise<T>, friendlyMessage: string): Promise<T> {
		try{

			return await request();

		}

		catch(error){

			console.log(error);
			throw new Error(friendlyMessage);

		}
	}

	private async queryUsers(searchText:string, filter?:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();
			const safeSearchText = searchText.trim().replace(/"/g, '\\"');
			const searchQuery = [
				`"givenName:${safeSearchText}"`,
				`"surname:${safeSearchText}"`,
				`"displayName:${safeSearchText}"`,
				`"mail:${safeSearchText}"`,
				`"userPrincipalName:${safeSearchText}"`
			].join(' OR ');

			let request = client
				.api("/users")
				.header("ConsistencyLevel","eventual")
				.search(searchQuery)
				.select("id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,businessPhones,streetAddress,city,state,postalCode,employeeOrgData,userType,officeLocation")
				.top(999);

			if (filter) {
				request = request.filter(filter);
			}

			// fetch first page then follow @odata.nextLink until all pages retrieved
			let response = await request.get();
			const allUsers: any[] = [...(response?.value || [])];

			while (response?.['@odata.nextLink']) {
				response = await client.api(response['@odata.nextLink']).get();
				allUsers.push(...(response?.value || []));
			}

			const value = allUsers.map((user: any) => {
				const businessPhone = Array.isArray(user.businessPhones) && user.businessPhones.length > 0 ? user.businessPhones[0] : '';
				const businessUnit = user?.employeeOrgData?.division || '';

				return {
					...user,
					workPhone: user.mobilePhone || businessPhone,
					businessUnit
				};
			});

			return {
				...response,
				value
			};
		}, 'Unable to load users right now. Please try again.');

	}


	public async searchUsers(searchText:string){

		return await this.searchAllUsers(searchText);

	}

	public async searchAllUsers(searchText:string){

		return await this.queryUsers(searchText, "userType eq 'Member' or userType eq 'Guest'");

	}


	public async searchMemberUsers(searchText:string){

		return await this.queryUsers(searchText, "userType eq 'Member'");

	}


	public async searchGuestUsers(searchText:string){

		return await this.queryUsers(searchText, "userType eq 'Guest'");

	}

	public async getPhoto(id:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();

			return await client
				.api(`/users/${id}/photo/$value`)
				.get();
		}, 'Unable to load profile photo right now.');

	}

	public async getManager(id:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();
			const selectFields = 'id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,officeLocation,userType';

			const managerAsUser = await client
				.api(`/users/${id}/manager/microsoft.graph.user`)
				.select(selectFields)
				.get()
				.catch(() => undefined);

			if (managerAsUser) {
				return managerAsUser;
			}

			return await client
				.api(`/users/${id}/manager`)
				.select(selectFields)
				.get();
		}, 'Unable to load manager details right now. Please try again.');

	}

	public async getDirectReports(id:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();
			const selectFields = 'id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,officeLocation,userType';

			const userReports = await client
				.api(`/users/${id}/directReports/microsoft.graph.user`)
				.select(selectFields)
				.top(100)
				.get()
				.catch(() => ({ value: [] }));

			if (Array.isArray(userReports?.value) && userReports.value.length > 0) {
				return userReports;
			}

			return await client
				.api(`/users/${id}/directReports`)
				.select(selectFields)
				.top(100)
				.get();
		}, 'Unable to load direct reports right now. Please try again.');

	}

	public async getPresence(id:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();

			return await client
				.api(`/users/${id}/presence`)
				.get();
		}, 'Unable to load presence status right now.');

	}

	public async getWorksWith(id:string, department?:string){

		return await this.executeGraphRequest(async () => {
			const client = await this.getClient();
			const peopleResult = await client
				.api(`/users/${id}/people`)
				.select('id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,businessPhones')
				.top(8)
				.get()
				.catch(() => ({ value: [] }));

			const people = Array.isArray(peopleResult?.value)
				? peopleResult.value.filter((person: any) => Boolean(person?.id && person?.displayName))
				: [];

			if (people.length > 0) {
				return {
					value: people.map((person: any) => {
						const businessPhone = Array.isArray(person?.businessPhones) && person.businessPhones.length > 0
							? person.businessPhones[0]
							: '';

						return {
							...person,
							workPhone: person?.mobilePhone || businessPhone
						};
					})
				};
			}

			const manager = await client
				.api(`/users/${id}/manager`)
				.select('id')
				.get()
				.catch(() => undefined);

			if (manager?.id) {
				const peersResult = await client
					.api(`/users/${manager.id}/directReports`)
					.select('id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,businessPhones')
					.top(25)
					.get()
					.catch(() => ({ value: [] }));

				const peers = Array.isArray(peersResult?.value)
					? peersResult.value.filter((person: any) => Boolean(person?.id && person?.displayName) && person.id !== id)
					: [];

				if (peers.length > 0) {
					return {
						value: peers.map((person: any) => {
							const businessPhone = Array.isArray(person?.businessPhones) && person.businessPhones.length > 0
								? person.businessPhones[0]
								: '';

							return {
								...person,
								workPhone: person?.mobilePhone || businessPhone
							};
						})
					};
				}
			}

			const normalizedDepartment = (department || '').trim();

			if (normalizedDepartment) {
				const escapedDepartment = normalizedDepartment.replace(/'/g, "''");
				const sameDepartmentResult = await client
					.api('/users')
					.select('id,displayName,mail,userPrincipalName,jobTitle,department,companyName,mobilePhone,businessPhones')
					.filter(`department eq '${escapedDepartment}'`)
					.top(12)
					.get()
					.catch(() => ({ value: [] }));

				const sameDepartmentUsers = Array.isArray(sameDepartmentResult?.value)
					? sameDepartmentResult.value.filter((person: any) => Boolean(person?.id && person?.displayName) && person.id !== id)
					: [];

				if (sameDepartmentUsers.length > 0) {
					return {
						value: sameDepartmentUsers.map((person: any) => {
							const businessPhone = Array.isArray(person?.businessPhones) && person.businessPhones.length > 0
								? person.businessPhones[0]
								: '';

							return {
								...person,
								workPhone: person?.mobilePhone || businessPhone
							};
						})
					};
				}
			}

			return { value: [] };
		}, 'Unable to load works-with details right now.');

	}

}
