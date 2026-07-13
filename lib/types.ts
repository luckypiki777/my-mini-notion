export interface Page {
  id: string;
  icon: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface PersistedState {
  pages: Page[];
  nickname: string;
  authed: boolean;
}
