export interface IUser {
    id: string;
    displayName: string;
    mail: string;
    userPrincipalName: string;
    jobTitle: string;
    department: string;
    officeLocation: string;
    mobilePhone: string;
    workPhone?: string;
    streetAddress?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    businessUnit?: string;
    userType: string;
    companyName?: string;
    photoUrl?: string;
    presenceAvailability?: string;
    presenceActivity?: string;
    reportsToName?: string;
    reportsToEmail?: string;
    worksWith?: IWorkWithUser[];
}

export interface IWorkWithUser {
    id: string;
    displayName: string;
    mail?: string;
    userPrincipalName?: string;
    jobTitle?: string;
    department?: string;
    companyName?: string;
    mobilePhone?: string;
    workPhone?: string;
    photoUrl?: string;
}
