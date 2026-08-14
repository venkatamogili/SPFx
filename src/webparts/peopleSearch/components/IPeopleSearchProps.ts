import type { WebPartContext } from '@microsoft/sp-webpart-base';

export interface IPeopleSearchProps {
  description: string;
  isDarkTheme: boolean;
  environmentMessage: string;
  userDisplayName: string;
  context: WebPartContext;
  resultsPageUrl: string;
}
