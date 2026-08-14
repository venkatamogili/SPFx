import * as React from 'react';
import { Spinner, SpinnerSize } from '@fluentui/react';
import styles from './PeopleSearch.module.scss';
import type { IPeopleSearchProps } from './IPeopleSearchProps';
import SearchBox from './SearchBox';
import Filters, { UserFilter } from './Filters';
import GraphService from './services/GraphService';
import type { IUser, IWorkWithUser } from './models/IUser';
import SearchResults from './SearchResults';
import OrgChartService from './services/OrgChartService';

interface IPeopleSearchState {
  searchText: string;
  selectedFilter: UserFilter;
  users: IUser[];
  isLoading: boolean;
  error?: string;
  showOrgChart: boolean;
  orgChartLoading: boolean;
  orgChartError?: string;
  managementChain: IUser[];
  currentPage: number;
}

const PAGE_SIZE = 15;

export default class PeopleSearch extends React.Component<IPeopleSearchProps, IPeopleSearchState> {
  private graphService: GraphService;
  private orgChartService: OrgChartService;

  constructor(props: IPeopleSearchProps) {
    super(props);

    this.graphService = new GraphService(props.context);
    this.orgChartService = new OrgChartService(this.graphService);

    const initialQuery = PeopleSearch.getQueryParam('psq');
    this.state = {
      searchText: initialQuery,
      selectedFilter: 'all',
      users: [],
      isLoading: false,
      showOrgChart: false,
      orgChartLoading: false,
      managementChain: [],
      currentPage: 1
    };
  }

  private static getQueryParam(name: string): string {
    try {
      const href = window.location.href;
      const url = new URL(href);
      return url.searchParams.get(name) || '';
    } catch {
      return '';
    }
  }

  public componentDidMount(): void {
    const q = PeopleSearch.getQueryParam('psq');
    if (q) {
      void this.searchUsers(q);
    }
    window.addEventListener('popstate', this._onPopState);
  }

  private _onPopState = (): void => {
    const q = PeopleSearch.getQueryParam('psq');
    void this.searchUsers(q);
  };

  private getGraphQueryForFilter(filter: UserFilter): (searchText: string) => Promise<any> {
    if (filter === 'members') {
      return this.graphService.searchMemberUsers.bind(this.graphService);
    }

    if (filter === 'guests') {
      return this.graphService.searchGuestUsers.bind(this.graphService);
    }

    return this.graphService.searchAllUsers.bind(this.graphService);
  }

  private getPhotoUrl(photoData: unknown): string | undefined {
    if (photoData instanceof Blob) {
      return URL.createObjectURL(photoData);
    }

    if (photoData instanceof ArrayBuffer) {
      return URL.createObjectURL(new Blob([photoData]));
    }

    return undefined;
  }

  private revokePhotoUrls(users: IUser[]): void {
    users.forEach((user) => {
      if (user.photoUrl && user.photoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(user.photoUrl);
      }

      (user.worksWith || []).forEach((person) => {
        if (person.photoUrl && person.photoUrl.startsWith('blob:')) {
          URL.revokeObjectURL(person.photoUrl);
        }
      });
    });
  }

  private getFirstNameFromDisplayName(displayName?: string): string {
    const value = (displayName || '').trim();

    if (!value) {
      return '';
    }

    return value.split(/\s+/)[0].toLowerCase();
  }

  private getFirstName(user: IUser): string {
    return this.getFirstNameFromDisplayName(user.displayName);
  }

  private sortWorksWithByFirstName(users: IWorkWithUser[]): IWorkWithUser[] {
    return [...users].sort((left, right) => {
      const firstNameCompare = this.getFirstNameFromDisplayName(left.displayName)
        .localeCompare(this.getFirstNameFromDisplayName(right.displayName));

      if (firstNameCompare !== 0) {
        return firstNameCompare;
      }

      return (left.displayName || '').localeCompare(right.displayName || '');
    });
  }

  private async mapWorksWithUsers(users: IWorkWithUser[]): Promise<IWorkWithUser[]> {
    return await Promise.all(
      users.map(async (person) => {
        const photoData = await this.graphService.getPhoto(person.id).catch(() => undefined);
        const photoUrl = this.getPhotoUrl(photoData);

        return {
          ...person,
          photoUrl
        };
      })
    );
  }

  private sortUsersByFirstName(users: IUser[]): IUser[] {
    return [...users].sort((left, right) => {
      const firstNameCompare = this.getFirstName(left).localeCompare(this.getFirstName(right));

      if (firstNameCompare !== 0) {
        return firstNameCompare;
      }

      return (left.displayName || '').localeCompare(right.displayName || '');
    });
  }

  private async mapUsersWithPhotos(users: IUser[]): Promise<IUser[]> {
    return await Promise.all(
      users.map(async (user) => {
        try {
          const [photoData, manager, worksWithResult] = await Promise.all([
            this.graphService.getPhoto(user.id).catch(() => undefined),
            this.graphService.getManager(user.id).catch(() => undefined),
            this.graphService.getWorksWith(user.id, user.department).catch(() => undefined)
          ]);
          const photoUrl = this.getPhotoUrl(photoData);
          const reportsToName = manager?.displayName || '';
          const reportsToEmail = manager?.mail || manager?.userPrincipalName || '';
          const worksWithRaw: IWorkWithUser[] = (worksWithResult?.value || [])
            .filter((person: IWorkWithUser) => Boolean(person?.displayName))
            .map((person: IWorkWithUser) => ({
              id: person.id,
              displayName: person.displayName,
              mail: person.mail,
              userPrincipalName: person.userPrincipalName,
              jobTitle: person.jobTitle,
              department: person.department,
              companyName: person.companyName,
              mobilePhone: person.mobilePhone,
              workPhone: person.workPhone
            }));
          const worksWithSorted = this.sortWorksWithByFirstName(worksWithRaw).slice(0, 5);
          const worksWith = await this.mapWorksWithUsers(worksWithSorted);

          return {
            ...user,
            photoUrl,
            reportsToName,
            reportsToEmail,
            worksWith
          };
        } catch {
          return user;
        }
      })
    );
  }

  private updateUrlQuery(searchText: string): void {
    const params = new URLSearchParams(window.location.search);
    if (searchText) {
      params.set('psq', searchText);
    } else {
      params.delete('psq');
    }
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    history.pushState(null, '', newUrl);
  }

  private navigateToResultsPage(searchText: string): void {
    const base = this.props.resultsPageUrl.replace(/\/$/, '');
    window.open(`${base}?psq=${encodeURIComponent(searchText)}`, '_blank', 'noopener,noreferrer');
  }

  private searchUsers = async (searchText: string, filterOverride?: UserFilter): Promise<void> => {
    if (this.props.resultsPageUrl && searchText) {
      this.navigateToResultsPage(searchText);
      return;
    }
    this.updateUrlQuery(searchText);
    this.setState({ searchText, isLoading: true, error: undefined });

    try {
      const activeFilter = filterOverride || this.state.selectedFilter;
      const query = this.getGraphQueryForFilter(activeFilter);
      const result = await query(searchText);
      const sortedUsers = this.sortUsersByFirstName(result?.value || []);

      // Show text results immediately, then load photos in background
      this.revokePhotoUrls(this.state.users);
      this.setState({ users: sortedUsers, isLoading: false, currentPage: 1 });
      void this.loadPhotosInBackground(sortedUsers);
    } catch (error) {
      console.log(error);
      this.revokePhotoUrls(this.state.users);
      this.setState({ users: [], isLoading: false });
    }
  };

  private async loadPhotosInBackground(users: IUser[]): Promise<void> {
    const BATCH = 5;
    for (let i = 0; i < users.length; i += BATCH) {
      const batch = users.slice(i, i + BATCH);
      const loaded = await Promise.all(
        batch.map(async (user) => {
          const photoData = await this.graphService.getPhoto(user.id).catch(() => undefined);
          return { ...user, photoUrl: this.getPhotoUrl(photoData) };
        })
      );
      this.setState((prev) => ({
        users: prev.users.map((u) => loaded.find((l) => l.id === u.id) || u)
      }));
    }
  }

  private onFilterChange = async (filter: UserFilter): Promise<void> => {
    this.setState({ selectedFilter: filter });
    await this.searchUsers(this.state.searchText, filter);
  };

  private onSearchInputChange = (searchText: string): void => {
    this.setState({ searchText });
  };

  private onViewOrgChart = async (user: IUser): Promise<void> => {
    this.setState({
      showOrgChart: true,
      orgChartLoading: true,
      orgChartError: undefined,
      managementChain: []
    });

    try {
      const fullOrgChart = await this.orgChartService.getFullOrgChart(user);

      this.setState({
        orgChartLoading: false,
        managementChain: fullOrgChart.managementChain
      });
    } catch (error) {
      console.log(error);
      this.setState({
        orgChartLoading: false,
        orgChartError: 'Sorry, we could not load org chart data. Please try again.',
        managementChain: []
      });
    }
  };

  private onCloseOrgChart = (): void => {
    this.setState({
      showOrgChart: false,
      orgChartLoading: false,
      orgChartError: undefined,
      managementChain: []
    });
  };

  public componentWillUnmount(): void {
    this.revokePhotoUrls(this.state.users);
    window.removeEventListener('popstate', this._onPopState);
  }

  public render(): React.ReactElement<IPeopleSearchProps> {
    const {
      users,
      isLoading,
      error,
      selectedFilter,
      currentPage
    } = this.state;
    const isSearchBoxMode = Boolean(this.props.resultsPageUrl);
    const totalPages = Math.ceil(users.length / PAGE_SIZE);
    const pagedUsers = users.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
    return (
      <section className={styles.peopleSearch}>
        <div className={styles.pageHeader}>
          <span className={styles.pageHeaderTitle}>People Search</span>
        </div>
        <div className={isSearchBoxMode ? styles.searchAreaWidget : styles.searchArea}>
          <SearchBox
            searchText={this.state.searchText}
            onSearch={(value) => this.searchUsers(value || '')}
            onInputChange={(value) => this.onSearchInputChange(value || '')}
          />
        </div>

        {!isSearchBoxMode && (
          <>
            <div>
              {isLoading && (
                <Spinner
                  label="Loading..."
                  size={SpinnerSize.large}
                  styles={{
                    circle: { borderTopColor: '#6b2d8b', borderRightColor: '#6b2d8b', width: 36, height: 36 },
                    label: { color: '#6b2d8b', fontWeight: 600, fontSize: 14 },
                    root: { padding: '24px 0' }
                  }}
                />
              )}
              {!isLoading && users.length > 0 && (
                <div className={styles.resultCount}>{users.length} result{users.length !== 1 ? 's' : ''} found</div>
              )}
              {!isLoading && !error && users.length === 0 && this.state.searchText && (
                <div className={styles.emptyState}>
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="21" cy="21" r="13" stroke="#c8b8d4" strokeWidth="3"/><path d="M30 30L40 40" stroke="#c8b8d4" strokeWidth="3" strokeLinecap="round"/></svg>
                  <div className={styles.emptyStateText}>No results found for <strong>&ldquo;{this.state.searchText}&rdquo;</strong></div>
                  <div className={styles.emptyStateSub}>Try a different name, email, or department</div>
                </div>
              )}
            </div>
            {!error && pagedUsers.length > 0 && <SearchResults users={pagedUsers} serviceScope={this.props.context.serviceScope} searchText={this.state.searchText} onViewOrgChart={() => undefined} />}
            {!error && totalPages > 1 && (
              <div className={styles.pagination}>
                <button className={styles.pageBtn} disabled={currentPage === 1} onClick={() => this.setState({ currentPage: currentPage - 1 })}>&lsaquo;</button>
                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    className={n === currentPage ? `${styles.pageBtn} ${styles.pageBtnActive}` : styles.pageBtn}
                    onClick={() => this.setState({ currentPage: n })}
                  >{n}</button>
                ))}
                <button className={styles.pageBtn} disabled={currentPage === totalPages} onClick={() => this.setState({ currentPage: currentPage + 1 })}>&rsaquo;</button>
              </div>
            )}
          </>
        )}
      </section>
    );
  }
}
